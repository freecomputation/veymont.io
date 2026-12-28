import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync,readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';
import { unpack, publicPosition, mergePositions, studentRecords } from '../school/progress.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('public/sync.js');
const student=read(existsSync(new URL('../public/student.js',import.meta.url))?'public/student.js':'../public/student.js');
// In a preservation kit the optional sync example lives under maintenance/.
const player=read(existsSync(new URL('../public/resume.js',import.meta.url))?'public/resume.js':'../public/resume.js');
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
 const elements={},createElement=()=>({setAttribute(){},append(...args){for(const a of args)if(a.id)elements[a.id]=a}});
 if(panel)node('status').parentNode=createElement();
 const document={addEventListener,getElementById:k=>nodes[k],createElement,hidden:false,readyState:'loading',
  get cookie(){return Object.entries(cookie).map(([k,v])=>k+'='+v).join('; ')},
  set cookie(pair){const [k,v]=pair.split(';')[0].split('=');cookie[k]=v}};
 const window={addEventListener,dispatchEvent(e){events[e.type]?.(e)},validStudyRecord:x=>!!x.days,
  setInterval(fn,delay){intervals.push([fn,delay])}};
 function ledger(opts){
  const copy=structuredClone(remote);
  if(copy.data&&opts.headers?.['X-Veymont-Positions']!==copy.userId)delete copy.data.resume;
  if(copy.data&&opts.headers?.['X-Veymont-Diplomas']!==copy.userId)delete copy.data.diplomas;
  return copy;
 }
 async function fetch(path,opts){
  assert.equal(path,'/api/progress');assert.equal(opts.credentials,'same-origin');assert.equal(opts.cache,'no-store');
  requests.push(opts);
  if(controllers.offline)throw Error('offline');
  if(controllers.guest)return {ok:false,status:401};
  const result=status=>({status,ok:status===200,json:()=>ledger(opts)});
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
   if(body.data.resume)assert.equal(opts.headers?.['X-Veymont-Positions'],remote.userId);
   if(body.data.resume||remote.data?.resume)body.data.resume=mergePositions(remote.data?.resume,body.data.resume);
   if(body.data.diplomas)assert.equal(opts.headers?.['X-Veymont-Diplomas'],remote.userId);
   if(remote.data?.diplomas&&!body.data.diplomas)body.data.diplomas=remote.data.diplomas;
   remote.data=body.data;remote.revision++;
   if(controllers.drop){controllers.drop=false;throw Error('lost response')}
  }
  return result(200);
 }
 const localStorage={get length(){return storage.size},key:i=>[...storage.keys()][i],getItem:k=>storage.get(k)??null,setItem(k,v){
  if(k===controllers.quota){controllers.quota=null;throw Error('full')}
  storage.set(k,v)
 },removeItem:k=>storage.delete(k)};
 const location={protocol:'https:',pathname:panel?'/my-study':'/guided/1',reload(){controllers.reload++}};
 const context={window,document,localStorage,location,fetch,crypto:webcrypto,navigator:{onLine:true},confirm:()=>true,
  AbortController,Event,StorageEvent:class{constructor(type,options){Object.assign(this,{type},options)}},
  setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(fn){timers.delete(fn)}};
 runInNewContext(student,context);
 runInNewContext(player,context);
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
 async function positions(enable=true){
  const checkbox=elements['sync-places'];
  assert.equal(checkbox.disabled,false);
  checkbox.checked=enable;await checkbox.onchange();await flush();
 }
 return {node,storage,requests,controllers,put,get,cookie,flush,click,event,open,mark,document,intervals,
  positions,window,places:window.VeymontResume,elements};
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

test('the server and standalone browser use identical position and merge rules',()=>{
 assert.ok(source.includes(publicPosition.toString()));
 assert.ok(source.includes(mergePositions.toString()));
});
test('existing clients need separate opt-in and only bounded public references cross devices',async()=>{
 const r=cloud(),a=browser(r),b=browser(r);
 const key='sermon:719221852104774',title='PRIVATE';
 const records=[
  [key,'/watch/creation'],['media:/lectures/readings/001','/lectures/readings/001'],
  ['reading:/bible/john/3','/bible/john/3',{anchor:'v16',offset:4,ratio:.25,verse:16}],
  ['bible:john/3','/bible/john/3#reading-actions',{track:'lv-kjv-003',mode:'chapter',verse:16}],
  ['music:/listen/matins.mp3','/music#matins'],['desk-audio:bible_003_kjv_128kb.mp3','/desk-tools#read/1/1/0/003'],
  ['lecture:/watch/waters','/watch/waters#scene-3'],['nt:/new-testament/john/3/4:1-3','/new-testament/john/3/4#nt-listening'],
  ['clip:/watch/waters:john/3/1-3','/watch/waters#scene-2'],['film:creation','/watch/creation'],
  ['youtube:abcdefg1234','/watch/jesus'],['publisher:719221852104774','/watch/creation#publisher-player'],
  ['reading:/library/pg-111','/library/pg-111?offset=40'],['desk-voice:/desk-tools#academy/1','/desk-tools#academy/1']
 ];
 await a.open();await b.open();
 for(const [k,href,extra] of records)assert.ok(a.places.save(k,3,240,title,{href,...extra,note:'PRIVATE'}));
 a.places.save('local:john/3:46932:567',4,100,title,{href:'/bible/john/3'});
 a.storage.set('vm-position:reading:/notebook',JSON.stringify({time:1,duration:12,href:'/notebook',updated:1}));
 a.storage.set('vm-position:film:bad',JSON.stringify({time:1,duration:12,href:'/watch/bad?q=PRIVATE',updated:1}));
 await a.click('now');assert.equal(r.data?.resume,undefined);
 await a.positions();assert.equal(Object.keys(r.data.resume.items).length,records.length);
 assert.doesNotMatch(JSON.stringify(a.requests),/PRIVATE|46932|local:|\.mp3|\/notebook|\?q=|title|note/);
 await b.click('now');assert.equal(b.places.read(key),null);
 assert.doesNotMatch(JSON.stringify(b.requests),/resume|X-Veymont-Positions/);
 let redraws=0;b.window.addEventListener('veymont:places',()=>redraws++);
 await b.positions();
 for(const [k,href] of records)assert.equal(b.places.read(k)?.href,href,k);
 assert.equal(redraws,1);
 assert.equal(b.places.read('bible:john/3').track,'lv-kjv-003');
 assert.equal(b.places.read('reading:/bible/john/3').anchor,'v16');
 await b.positions(false);b.places.save(key,7,99,'PRIVATE',{href:'/watch/creation'});await b.click('now');
 assert.equal(r.data.resume.items[key].time,3);
 await a.click('disable');await a.click('enable');assert.equal(a.elements['sync-places'].checked,false);
});

test('a newer rewind beats a stale device and a cleared recording stays cleared after offline retry',async()=>{
 const r=cloud(),a=browser(r),b=browser(r),key='film:waters',name='vm-position:'+key;
 function set(t,updated,time){t.storage.set(name,JSON.stringify({time,duration:112,href:'/watch/waters',title:'PRIVATE',updated}))}
 await a.open();await b.open();set(a,100,70);
 await a.positions();await b.positions();
 set(a,210,12);set(b,200,50);await a.event('focus');await b.event('focus');
 assert.equal(b.places.read(key).time,12);
 b.controllers.offline=true;b.places.clear(key);await b.flush();
 set(a,300,45);await a.event('focus');b.controllers.offline=false;b.controllers.drop=true;await b.event('online');
 await b.event('focus');await a.event('focus');
 assert.equal(a.places.read(key),null);assert.equal(b.places.read(key),null);
 assert.ok(r.data.resume.removed[key]);assert.equal(r.data.resume.items[key],undefined);
 b.window.VeymontPositionChange(null);await b.flush();await a.event('focus');
 assert.ok(r.data.resume.clear.all);assert.deepEqual(r.data.resume.removed,{});
});
test('account change unlinks position sync and removes account-only imports',async()=>{
 const r=cloud(),a=browser(r),b=browser(r),key='film:waters';
 await a.open();await b.open();
 a.places.save(key,45,112,'PRIVATE',{href:'/watch/waters'});await a.positions();await b.positions();
 assert.equal(b.places.read(key).time,45);
 Object.assign(r,{userId:'two',username:'second',data:null,revision:0});
 await b.event('focus');assert.equal(b.places.read(key),null);assert.equal(b.get('sync-v1').places,undefined);
 assert.equal(r.revision,0);assert.equal(r.data,null);
});

test('the 100 most recent positions sync without evicting private recordings from a full browser',async()=>{
 const r=cloud(),a=browser(r),b=browser(r);
 await a.open();await b.open();
 for(let i=1;i<=105;i++)a.storage.set('vm-position:reading:/guided/'+i,
  JSON.stringify({time:1,duration:300,updated:i,title:'PRIVATE',href:'/guided/'+i}));
 await a.positions();
 assert.equal(Object.keys(r.data.resume.items).length,100);
 assert.equal(r.data.resume.items['reading:/guided/5'],undefined);
 assert.equal(r.data.resume.items['reading:/guided/105'].updated,105);
 for(let i=0;i<200;i++)b.places.save('local:john/3:'+i+':123',1,100,'PRIVATE',{href:'/bible/john/3'});
 await b.positions();
 assert.equal([...b.storage.keys()].filter(k=>k.startsWith('vm-position:')).length,200);
 assert.equal(b.places.read('local:john/3:0:123').time,1);
 assert.match(b.node('status').textContent,/200 places/);
 assert.doesNotMatch(JSON.stringify(b.requests),/local:|PRIVATE/);
});

test('two opt-in devices sync diploma and OT records without sending papers, names or unfinished answers',async()=>{
 const r=cloud(),codec=studentRecords();
 const sample=(n,score,stamp)=>({
  'four-years':{version:1,marks:{['w'+n]:true,u1:true},results:{1:{form:1234567,best:11,last:11,date:stamp,count:1}},work:{u1:'PRIVATE'},drafts:{'2-3':[0,2,3]},term:1},
  independent:{version:1,read:{['case-'+n]:true},results:{'dept-1':{form:1200001,best:score,last:score,date:stamp,count:1}},drafts:{'case-2':{form:1200001,answers:[1,2,3]}},papers:{1:'PRIVATE'+n},awarded:{}},
  student:{...codec.blank(),old:{[n]:stamp},history:[{id:'dept-1',form:1200001,date:stamp,score,total:10,missed:['dept-1']}]}
 });
 const a=browser(r,sample(1,9,1001)),b=browser(r,sample(2,7,1002)),c=browser(r);
 const toggle=async(x,on=true)=>{
  const t=x.elements['sync-diplomas'];assert.equal(t.disabled,false);
  t.checked=on;await t.onchange();await x.flush();
 };
 await a.open();assert.ok(!r.data?.diplomas);
 await toggle(a);assert.equal(r.data.diplomas.weeks.w1,true);
 await b.open();assert.equal(b.get('four-years').marks.w1,undefined);
 await toggle(b);await a.click('now');
 for(const x of [a,b]){
  assert.deepEqual(x.get('four-years').marks,{u1:true,w1:true,w2:true});
  assert.equal(x.get('four-years').work.u1,'PRIVATE');
  assert.deepEqual(x.get('independent').drafts['case-2'].answers,[1,2,3]);
  assert.equal(x.get('independent').results['dept-1'].best,9);
  assert.equal(x.get('independent').results['dept-1'].last,7);
  assert.equal(x.get('independent').results['dept-1'].count,2);
  assert.deepEqual(x.get('student').old,{1:1001,2:1002});
  assert.equal(x.get('student').history.length,2);
  assert.doesNotMatch(JSON.stringify(x.requests),/PRIVATE|answers|drafts|papers/);
 }
 assert.equal(b.get('independent').papers[1],'PRIVATE2');
 assert.ok(codec.allowed(r.data.diplomas));
 await c.open();assert.equal(c.get('student'),null);
 await toggle(a,false);b.put('student',{...b.get('student'),reading:{14:1200}});
 await b.click('now');await a.click('now');assert.equal(a.get('student').reading[14],undefined);
 a.controllers.offline=true;await toggle(a);a.controllers.offline=false;await a.event('online');assert.equal(a.get('student').reading[14],1200);
 r.userId='someone-else';await a.event('online');assert.ok(!a.get('sync-v1').diplomas);
});
test('the sync codec accepts only published course identifiers, numeric marks and bounded dates',()=>{
 const f=studentRecords();
 assert.equal(runInNewContext(student+';studentRecords.toString()',{window:{}}),studentRecords.toString());
 const data=f.project(null,null,null);
 assert.ok(f.allowed(data));
 for(const patch of [{awarded:{4:1}},{weeks:{w145:true}},{read:{'dept-3':true}},{student:{...f.blank(),old:{930:1}}},{student:{...f.blank(),reading:{100:'PRIVATE'}}},{results:{'dept-1':{best:11,last:9,form:0,count:1,date:1}}},{papers:{}}]){
  assert.ok(!f.allowed({...data,...patch}));
 }
});
