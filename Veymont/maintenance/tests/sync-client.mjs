import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';
import { unpack } from '../school/progress.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('public/sync.js');
const fixture=(n,offset)=>Array.from({length:n},(_,i)=>(i+offset).toString(16).padStart(32,'0'));
const books=fixture(1255,1),place=fixture(36,2001);
const cloud=()=>({userId:'one',username:'reader',revision:0,data:null});
const date='2026-12-26',other='2026-12-25';
function counter(n){
 return {paused:false,days:{[date]:n*10},lessons:{1:[n,n,0,0]},recent:'10111'};
}
function pair(table,n){const {done,pass}=unpack('',table).with(n);return {pass,done}}
function browser(remote,initial={},panel=true){
 const nodes={},storage=new Map(),cookie={},timers=new Map(),events={},requests=[],intervals=[];
 const controllers={offline:false,guest:false,reload:0};
 const put=(k,v)=>storage.set('veymont-'+k,JSON.stringify(v));
 const get=k=>JSON.parse(storage.get('veymont-'+k)||'null');
 const mark=(k,v)=>{put(k,v);cookie['vm_'+k]=v.pass};
 for(const [k,v] of Object.entries(initial)){
  if(['books','place'].includes(k))mark(k,v);else put(k,v);
 }
 if(panel)for(const name of ['panel','enable','disable','now','restore','status','login','join']){
  nodes['sync-'+name]={hidden:name!=='status',disabled:false,textContent:''};
 }
 const node=name=>nodes['sync-'+name];
 const addEventListener=(name,fn)=>{events[name]=fn};
 const document={addEventListener,getElementById:k=>nodes[k],hidden:false,
  get cookie(){return Object.entries(cookie).map(([k,v])=>k+'='+v).join('; ')},
  set cookie(pair){const [k,v]=pair.split(';')[0].split('=');cookie[k]=v}};
 const window={addEventListener,dispatchEvent(e){events[e.type]?.(e)},validStudyRecord:x=>!!x.days,
  setInterval(fn,delay){intervals.push([fn,delay])}};
 const ledger=()=>structuredClone(remote);
 async function fetch(path,opts){
  assert.equal(path,'/api/progress');assert.equal(opts.credentials,'same-origin');assert.equal(opts.cache,'no-store');
  requests.push(opts);
  if(controllers.offline)throw Error('offline');
  if(controllers.guest)return {ok:false,status:401};
  const result=status=>({status,ok:status===200,json:ledger});
  if(opts.method==='POST'){
   const body=JSON.parse(opts.body);
   if(controllers.before){const f=controllers.before;controllers.before=null;f()}
   if(body.userId!==remote.userId)return {ok:false,status:403};
   if(body.revision!==remote.revision)return result(409);
   for(const [k,table] of Object.entries({books,place})){
    const old=remote.data?.[k];
    if(old){
     const {done,pass}=unpack(old.pass,table).union(unpack(body.data[k]?.pass||'',table));
     body.data[k]={done,pass};
    }
   }
   remote.data=body.data;remote.revision++;
   if(controllers.drop){controllers.drop=false;throw Error('lost response')}
  }
  return result(200);
 }
 const localStorage={getItem:k=>storage.get(k)??null,setItem(k,v){
  if(k===controllers.quota){controllers.quota=null;throw Error('full')}
  storage.set(k,v)
 },removeItem:k=>storage.delete(k)};
 const location={protocol:'https:',pathname:panel?'/my-study':'/guided/1',reload(){controllers.reload++}};
 const context={window,document,localStorage,location,fetch,crypto:webcrypto,navigator:{onLine:true},confirm:()=>true,
  AbortController,StorageEvent:class{constructor(type,options){Object.assign(this,{type},options)}},
  setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(fn){timers.delete(fn)}};
 runInNewContext(source,context);
 async function flush(){
  for(let i=0;i<12;i++){
   const next=[...timers].find(([,delay])=>delay<15000);
   if(!next)return;
   const [fn]=next;timers.delete(fn);await fn();
  }
  assert.fail('sync did not settle');
 }
 async function click(name){
  assert.equal(node(name).hidden,false,name+' should be visible');
  assert.equal(node(name).disabled,false);
  await node(name).onclick();await flush();
 }
 async function event(name){events[name]({});await flush()}
 const open=async()=>{await flush();await click('enable')};
 return {node,storage,requests,controllers,put,get,cookie,flush,click,event,open,mark,document,intervals};
}

test('sync requires consent on each browser and joins both sets of course and seminar marks',async()=>{
 const r=cloud(),A=browser(r,{
  books:pair(books,1),place:pair(place,3),guided:{last:3,lessons:{1:3,3:2}},daily:{pace:365,done:{1:date}},record:counter(3),
  chapter:{url:'/bible/john/3',name:'PRIVATE',verse:16,last:19},'study-location':{url:'/courses/song-of-solomon/7',name:'PRIVATE'},
  'close-location':'/close-reading/ruth/3/2',entries:{'42:3:16':{bookmark:true,text:'PRIVATE',note:'PRIVATE'}},
  studies:{notes:'PRIVATE'},journal:'PRIVATE','response-1':'PRIVATE'
 });
 const B=browser(r,{books:pair(books,50),place:pair(place,7),record:counter(1),
  guided:{last:1,lessons:{1:2,3:3}},daily:{pace:730,done:{1:other,3:date}},
  entries:{'0:1:1':{bookmark:true,note:'PRIVATE'},'42:3:16':{note:'PRIVATE'}}});
 await A.flush();assert.equal(r.revision,0);
 await A.click('enable');
 await B.flush();
 assert.equal(B.get('chapter'),null);assert.equal(B.get('books').done,1);
 await B.click('enable');await A.event('focus');
 for(const t of [A,B]){
  assert.equal(t.get('books').done,2);assert.equal(t.get('place').done,2);
  assert.equal(t.cookie.vm_books,t.get('books').pass);assert.equal(t.cookie.vm_place,t.get('place').pass);
  assert.ok(unpack(t.cookie.vm_books,books).has(50));
  assert.deepEqual(t.get('daily'),{pace:365,done:{1:other,3:date}});
  assert.deepEqual(t.get('guided'),{last:3,lessons:{1:3,3:3}});
  assert.deepEqual(t.get('record'),counter(3));
  assert.equal(t.get('entries')['42:3:16'].note,'PRIVATE');
  assert.equal(t.get('entries')['42:3:16'].bookmark,true);
  assert.equal(t.get('entries')['0:1:1'].bookmark,true);
  assert.doesNotMatch(JSON.stringify(t.requests),/PRIVATE|10111|journal|response-1/);
 }
 assert.equal(B.get('chapter').verse,16);assert.equal(B.get('study-location').name,'Song of Solomon 7');
 assert.equal(B.get('close-location'),'/close-reading/ruth/3/2');
 assert.equal(B.get('entries')['42:3:16'].text,undefined);
 assert.equal(A.get('journal'),'PRIVATE');assert.equal(B.get('journal'),null);
 const rev=r.revision;await A.click('now');await B.click('now');assert.equal(r.revision,rev);
});

test('offline progress joins by stable ID and counts only new time and attempts, even after a lost response',async()=>{
 const r=cloud(),a=browser(r,{record:counter(1)}),b=browser(r,{});
 await a.open();await b.open();
 b.controllers.offline=true;b.put('record',counter(4));b.put('guided',{last:3,lessons:{3:2}});
 await b.event('click');assert.match(b.node('status').textContent,/retry/);
 a.put('record',counter(2));a.put('guided',{last:5,lessons:{5:3}});await a.event('change');
 b.controllers.offline=false;b.controllers.drop=true;await b.event('online');
 assert.equal(r.data.record.days[date],50);
 b.put('record',counter(5));await b.event('online');await a.event('focus');
 assert.equal(a.get('record').days[date],60);assert.equal(a.get('record').lessons[1][0],6);
 assert.deepEqual(a.get('guided').lessons,{3:2,5:3});
 await b.event('pageshow');assert.equal(r.data.record.days[date],60);
});

test('optimistic conflicts retry with both changes and preserve newer local edits made during upload',async()=>{
 const r=cloud(),a=browser(r,{record:counter(1)});
 await a.open();a.put('record',counter(3));
 a.controllers.before=()=>{r.data.record={...counter(2),recent:''};r.revision++};
 await a.event('click');
 assert.equal(r.data.record.days[date],40);
 a.put('record',counter(5));a.controllers.before=()=>{a.put('record',counter(7))};
 await a.event('click');assert.equal(r.data.record.days[date],70);assert.equal(a.get('record').days[date],70);
});

test('bookmark removal travels while private verse notes and pause settings remain per browser',async()=>{
 const r=cloud(),a=browser(r,{entries:{'1:2:3':{bookmark:true,note:'A'}},record:{...counter(2),paused:true}}),b=browser(r,{entries:{'1:2:3':{note:'B'}}});
 await a.open();await b.open();
 assert.equal(b.get('record').paused,false);
 b.put('entries',{'1:2:3':{bookmark:false,note:'B'}});await b.event('click');await a.event('online');
 assert.deepEqual(a.get('entries'),{'1:2:3':{bookmark:false,note:'A'}});
 assert.equal(a.get('record').paused,true);assert.equal(b.get('entries')['1:2:3'].note,'B');
});

test('guest browsing stays local, disconnect and changed credentials never copy one account into another',async()=>{
 const r=cloud(),guest=browser(r,{},false);await guest.flush();assert.equal(guest.requests.length,0);
 const a=browser(r,{guided:{last:7,lessons:{7:1}}});a.controllers.guest=true;
 await a.flush();assert.equal(a.node('login').hidden,false);assert.equal(a.node('enable').hidden,true);
 a.controllers.guest=false;await a.event('focus');await a.click('enable');
 Object.assign(r,{userId:'two',username:'other',revision:0,data:{guided:{last:3,lessons:{3:2}}}});
 await a.event('focus');assert.equal(r.revision,0);assert.deepEqual(a.get('guided').lessons,{7:1});
 assert.match(a.node('status').textContent,/another study account/);
 await a.click('disable');a.put('guided',{last:7,lessons:{7:3}});await a.event('online');
 assert.equal(r.revision,0);assert.equal(a.node('enable').hidden,true);
});

test('a local rollback undoes only the first import, never overwriting new work or removing the cloud copy',async()=>{
 const r=cloud(),a=browser(r,{books:pair(books,1),guided:{last:2,lessons:{2:1}}});
 await a.open();
 const b=browser(r,{daily:{pace:365,done:{3:date}}});await b.open();
 await b.click('restore');assert.equal(b.get('books'),null);assert.equal(b.get('guided'),null);
 assert.equal(b.get('daily').done[3],date);assert.equal(r.data.books.done,1);
 const c=browser(r,{});await c.open();
 c.put('guided',{last:2,lessons:{2:3}});await c.click('restore');
 assert.equal(c.get('guided').lessons[2],3);assert.match(c.node('status').textContent,/newer work/);
});

test('storage failure rolls back partially applied changes without affecting a note',async()=>{
 const r=cloud(),a=browser(r,{guided:{last:3,lessons:{3:3}},daily:{pace:365,done:{1:date}}});await a.open();
 const b=browser(r,{journal:'note'});b.controllers.quota='veymont-guided';await b.open();
 assert.equal(b.get('daily'),null);assert.equal(b.get('guided'),null);assert.equal(b.get('journal'),'note');
 assert.match(b.node('status').textContent,/Sync paused/);
 await b.event('online');assert.equal(b.get('guided').lessons[3],3);
});

test('backgrounding sends a pending local save immediately with keepalive, even if its response is lost',async()=>{
 const r=cloud(),a=browser(r,{record:counter(2)});await a.open();
 a.put('record',counter(3));a.controllers.drop=true;a.document.hidden=true;
 await a.event('visibilitychange');
 assert.equal(a.requests.at(-1).method,'POST');assert.equal(a.requests.at(-1).keepalive,true);
 assert.equal(r.data.record.days[date],30);
 a.document.hidden=false;await a.event('pageshow');await a.event('focus');
 assert.equal(r.data.record.days[date],30);
});

test('two browsers retain subject marks and the best exam total without transmitting drafts or local plans',async()=>{
 const r=cloud();
 const a=browser(r,{academics:{'3-1':1,'3-17':7,'s2-17':6,'s5-7':1},studies:{'seminary-teaching-practice':{body:'PRIVATE'},'topic-bibliology-paper':{body:'PRIVATE'}},'academic-plan':{3:['2028-01-01',2]}});
 const b=browser(r,{academics:{'3-16':1,'3-17':5,'3-18':1,'s2-17':8,'s6-18':1}});
 await a.open();await b.open();await a.event('focus');
 for(const profile of [a,b]){
  assert.deepEqual(profile.get('academics'),{'3-1':1,'3-16':1,'3-17':7,'3-18':1,'s2-17':8,'s6-18':1,'s5-7':1});
  assert.doesNotMatch(JSON.stringify(profile.requests),/PRIVATE|academic-plan|2028-01-01/);
 }
 assert.equal(b.get('academic-plan'),null);
});

test('New Testament daily lessons, seminars and best exam scores merge without sending notes',async()=>{
 const r=cloud(),marks={};
 for(let i=1;i<=260;i++){
  for(let d=1;d<=5;d++)marks['t'+i+'-'+d]=1;
  marks['t'+i+'-17']=4;
 }
 for(let i=1;i<=27;i++){marks['b'+i+'-1']=1;marks['b'+i+'-2']=1}
 for(let i=1;i<=14;i++)marks['d'+i+'-1']=1;
 const a=browser(r,{academics:marks,studies:{'nt-jude-paper':{body:'PRIVATE'}}});
 const b=browser(r,{academics:{'t260-17':5}});
 await a.open();await b.open();await a.event('focus');
 for(const profile of [a,b]){
  assert.deepEqual(profile.get('academics'),{...marks,'t260-17':5});
  assert.doesNotMatch(JSON.stringify(profile.requests),/PRIVATE|nt-jude-paper/);
 }
});
