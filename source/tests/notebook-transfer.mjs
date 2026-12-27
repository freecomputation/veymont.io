import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {passes,milestones} from '../.sites-runtime/school/data.mjs';
import {unpack} from '../school/progress.mjs';
import {school} from '../.sites-runtime/school/pages.mjs';

// Exercise the download and restore handlers against a fresh storage area.
const code=readFileSync('public/notebook.js','utf8');
const journal=readFileSync('public/journal.js','utf8');
const origin='https://veymont.io';
const initial={
 'veymont-daily':{pace:730,done:{1:'2026-12-25',2:'2026-12-26',1189:'2026-12-26'}},
 'veymont-guided':{last:4,lessons:{1:3,4:2}},
 'veymont-record':{days:{'2026-12-26':120},lessons:{1:[3,2,1,0]},recent:'101',paused:false},
 'veymont-response-1':'The innkeeper receives two pence. The Samaritan will return.',
 'veymont-journal':'A question to revisit. Ω',
 'veymont-place':{done:1,pass:passes[0]},
 'veymont-entries':{'42:1:1':{note:'Opening words',text:'In the beginning',bookmark:true}},
 'veymont-read':{'42:1':true},
 'veymont-folios':[{title:'Field notes',references:['John 1:1']}],
 'veymont-memory-history':{'John 1:1':{attempts:1,best:95}},
 'veymont-course-record':{'1':{note:'First seminar'}},'veymont-size':21,
 'veymont-projects':{'0':{done:true,note:'Observation'}},'veymont-dark':false,
 'veymont-archive-bookmarks':{'131':6500},'veymont-last':[42,1]
};
function simulate(state,modern=false){
 let saved,pending,reloaded=false;
 const el=()=>({appendChild(){},remove(){},click(){},parentNode:{insertBefore(){}}});
 const nodes={journal:el(),entries:el(),file:el(),backup:el(),saved:el(),storage:el(),'restore-status':el()};
 if(modern)for(const id of ['long-work','book-pages','find-notes','questions-only'])nodes[id]={...el(),value:''};
 const cookies={vm_place:state['veymont-place']?.pass||'',vm_books:state['veymont-books']?.pass||''};
 const attributes={'data-count':passes.length,'data-done':unpack(cookies.vm_place,passes).done,'data-progress':unpack(cookies.vm_books,milestones).done};
 const document={
  body:{...el(),getAttribute:n=>String(attributes[n])},
  get cookie(){return 'vm_place='+cookies.vm_place+'; vm_books='+cookies.vm_books},
  getElementById:n=>nodes[n],createElement:el,querySelector:()=>null
 };
 class FileReader{readAsText(f){this.result=f;this.onload()}}
 class XMLHttpRequest{
  open(method,path){this.path=path}
  setRequestHeader(){}
  send(body){
   assert.deepEqual(Object.keys(JSON.parse(body)).sort(),['done','pass']);
   pending=school(new Request(origin+this.path,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Cookie:document.cookie},body})).then(async res=>{
    const cookie=res.headers.get('Set-Cookie');
    if(cookie){const [key,v]=cookie.split(';')[0].split('=');cookies[key]=v}
    this.responseText=await res.text();this.onload()
   })
  }
 }
 const localStorage={getItem:k=>k in state?JSON.stringify(state[k]):null,setItem:(k,v)=>state[k]=JSON.parse(v),removeItem:k=>delete state[k]};
 const context={document,window:{addEventListener(){}},localStorage,Blob,FileReader,XMLHttpRequest,location:{reload(){reloaded=true}},URL:{createObjectURL:blob=>{saved=blob}},confirm:()=>true,setTimeout(){}};
 runInNewContext(readFileSync('public/record.js','utf8'),{...context,location:{pathname:'/'}});
 if(modern)runInNewContext(journal,context);
 runInNewContext(code,context);
 return {
  cookies,
  async download(){nodes.backup.onclick();return saved.text()},
  async restore(file){
   nodes.file.files=[file];nodes.file.onchange();
   // The seminar callback starts a second request for a v3 book record.
   while(pending){const current=pending;pending=null;await current}
   return reloaded
  }
 }
}
const file=await simulate(initial).download(),fresh={};
assert.equal(await simulate(fresh).restore(file),true);
assert.deepEqual(fresh,initial);
const before=structuredClone(fresh);
assert.equal(await simulate(fresh).restore('not JSON'),false);
assert.equal(await simulate(fresh).restore(file.replace(passes[0],'1'.repeat(32))),false);
assert.equal(await simulate(fresh).restore(file.replace('"101"','"a1"')),false);
assert.equal(await simulate(fresh).restore(file.replace('"last": 4','"last": -4')),false);
assert.deepEqual(before,fresh);
assert.equal(await simulate(fresh).restore(JSON.stringify({school:'Veymont Desk',data:{entries:{'1:1:1':{note:'transfer'}}}})),true);
assert.equal(fresh['veymont-entries']['1:1:1'].note,'transfer');
assert.equal(fresh['veymont-journal'],initial['veymont-journal']);
console.log('Notebook export, fresh-browser import, malformed and invalid files, and older desk transfer passed.');


// The real Worker must accept both independent progress records in either order.
function mark(table,which){
 const {done,pass}=which.reduce((s,n)=>s.with(n),unpack('',table));
 return {done,pass}
}
const mixed={
 ...initial,
 'veymont-place':mark(passes,[34,7,36]),
 'veymont-books':mark(milestones,[1255,51,1,2,3,4,5,6,1254]),
 'veymont-studies':{'study-1255':{title:'Final paper',href:'/courses/revelation/paper',date:1,body:'John 1:1',later:'',verse:''}},
 'veymont-study-location':{name:'Revelation · Final paper',url:'/courses/revelation/paper'}
};
const mixedDownload=await simulate(mixed,true).download();
const destination=structuredClone(initial);
const target=simulate(destination,true);
assert.equal(await target.restore(mixedDownload),true);
assert.deepEqual(destination,mixed);
assert.equal(target.cookies.vm_books,mixed['veymont-books'].pass);
assert.equal(target.cookies.vm_place,mixed['veymont-place'].pass);
assert.deepEqual(JSON.parse(await simulate(destination,true).download()),JSON.parse(mixedDownload));
const corrupt=JSON.parse(mixedDownload);
corrupt.studies.place.done++;
const unchanged=structuredClone(initial);
const rollback=simulate(unchanged,true);
assert.equal(await rollback.restore(JSON.stringify(corrupt)),false);
assert.deepEqual(unchanged,initial);
assert.equal(rollback.cookies.vm_place,passes[0]);
assert.equal(rollback.cookies.vm_books,'');
console.log('Notebook v3 out-of-order study and seminar transfer and rollback passed against the school Worker.');

// A missed day, a leap day, an out-of-order chapter and a pace change must
// survive a real export and restore along with the separate first attempts.
const dated=structuredClone(mixed);
dated['veymont-daily']={pace:1189,done:{1:'2028-02-27',2:'2028-02-29',3:'2028-03-01',1189:'2028-03-04'}};
dated['veymont-record']={days:{'2028-02-29':110,'2028-03-01':720},lessons:{5001:[1,1,0,0],5002:[1,0,1,0],5003:[0,0,0,1],6189:[1,1,0,0]},recent:'101',paused:true};
const datedFile=await simulate(dated,true).download(),otherDevice={};
assert.equal(await simulate(otherDevice,true).restore(datedFile),true);
assert.deepEqual(otherDevice,dated);
for(const [kind,key,day] of [['daily','done','2'],['record','days','2028-02-29']]){
 const broken=JSON.parse(datedFile);
 if(kind==='daily')broken.data[kind][key][day]='2027-02-29';
 else broken.data[kind][key]['2028-04-31']=45;
 assert.equal(await simulate(otherDevice,true).restore(JSON.stringify(broken)),false);
 assert.deepEqual(otherDevice,dated);
}
