// Exercise both production scripts in the same page. No browser or dependencies needed.
import {volumeSizes} from '../.sites-runtime/school/close.mjs';
import {unpack} from '../school/progress.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const readings=JSON.parse(read('school/milestones.json'));
const seminars=JSON.parse(read('school/places.json'));
const scripts=['public/journal.js','public/notebook.js'].map(read);
const place=(list,done)=>({done,pass:list[done-1]||''});
const first={title:'Genesis 1',href:'/courses/genesis/1',body:'Day and night. Ω',later:'Why these names?',date:12,verse:'5'};
const notes={
 'study-1':first,
 'study-51':{...first,title:'Genesis · Final paper',href:'/courses/genesis/paper',body:'Genesis 1:1 and 50:20',verse:''},
 'close-genesis-50-4':{...first,title:'Genesis 50 · Bring the readings together',href:'/close-reading/genesis/50/4',body:'A coffin in Egypt.',verse:''},
 'close-numbers-36-4':{...first,title:'Numbers 36',href:'/close-reading/numbers/36/4',body:'Five sisters.',verse:''},
 'close-leviticus-27-4':{...first,title:'Leviticus 27',href:'/close-reading/leviticus/27/4',body:'A tenth animal.',verse:''},
 'close-exodus-40-3':{...first,title:'Exodus 40',href:'/close-reading/exodus/40/3',body:'The cloud.',verse:''},
 'close-genesis-1-3':{...first,title:'Genesis 1 · Whose hands, whose feet?',href:'/close-reading/genesis/1/3',body:'Genesis 1:26',verse:''},
 'topic-assurance-1':{...first,title:'Assurance · Two hands',href:'/topics/assurance/1',body:'John 10:28',verse:''},
 'tutorial-security':{...first,title:'Can a believer fall away?',href:'/questions/security',verse:''}
};
// Exercise the final synthesis of every volume in real notebook backups.
for(const pair of volumeSizes.split(' ')){
 const [id,c]=pair.split('='),key='close-'+id+'-'+c+'-4';
 notes[key]??={...first,title:id+' '+c,href:'/close-reading/'+id+'/'+c+'/4',body:'A final reading.',verse:''}
}
const initial={
 'veymont-close-location':'/close-reading/2-kings/25/3',
 'veymont-collections':[{title:'A first volume',author:'Reader',keys:['close-genesis-50-4','study-1']}],
 'veymont-studies':notes,'veymont-books':place(readings,51),'veymont-place':place(seminars,3),
 'veymont-entries':{'42:3:16':{bookmark:true,note:'A promise.',text:'For God so loved',updated:'2026-12-26'}},
 'veymont-journal':'Revisit John 6.','veymont-response-2':'A second reading','veymont-read':{'1:1':true}
};
const previous={
 'veymont-studies':{'study-1':{...first,body:'Must not disappear'}},
 'veymont-books':place(readings,1),'veymont-place':place(seminars,1),
 'veymont-journal':'Previous journal','veymont-response-1':'Earlier answer'
};
function browser(data={},options={}){
 const state=structuredClone(data),cookies={vm_place:state['veymont-place']?.pass||'',vm_books:state['veymont-books']?.pass||''};
 const el=()=>({appendChild(){},parentNode:{insertBefore(){}},remove(){},value:'',click(){},textContent:''});
 const ids='journal entries file backup saved restore-status storage long-work book-pages find-notes questions-only';
 const nodes=Object.fromEntries(ids.split(' ').map(name=>[name,el()]));
 if(options.sermons)nodes['sermon-desk']=el();
 const attrs={'data-volumes':volumeSizes,'data-done':unpack(cookies.vm_place,seminars)?.done||0,'data-progress':unpack(cookies.vm_books,readings)?.done||0,'data-count':seminars.length};
 const document={
  get cookie(){return 'vm_place='+cookies.vm_place+'; vm_books='+cookies.vm_books},
  body:{...el(),getAttribute:k=>String(attrs[k])},
  getElementById:id=>nodes[id],createElement:el,querySelector:()=>null
 };
 let blob,restored=false,failed=false,importing=false;
 const localStorage={
  getItem(k){return k in state?JSON.stringify(state[k]):null},
  setItem(k,v){
   if(importing&&!failed&&k===options.fail){failed=true;throw new Error('quota exceeded')}
   state[k]=JSON.parse(v)
  },
  removeItem(k){delete state[k]}
 };
 class FileReader{readAsText(f){this.result=JSON.stringify(f);this.onload()}}
 const calls=[];
 class XMLHttpRequest{
  open(method,path){assert.equal(method,'POST');this.path=path}
  setRequestHeader(){}
  send(body){
   const {pass,done}=JSON.parse(body),books=this.path==='/school/resume',tokens=books?readings:seminars;
   calls.push({path:this.path,keys:Object.keys(JSON.parse(body)).sort()});
   const found=unpack(pass,tokens);
   if(found&&done===found.done){
    cookies[books?'vm_books':'vm_place']=found.pass;this.responseText=JSON.stringify({done})
   }else this.responseText='{}';
   this.onload()
  }
 }
 const visible=[];
 const window={addEventListener(name,fn){if(name==='pageshow')visible.push(fn)},indexedDB:options.indexedDB};
 const ctx={document,window,localStorage,XMLHttpRequest,FileReader,Blob,setTimeout(){},
  confirm:()=>!options.cancel,location:{reload(){restored=true}},URL:{createObjectURL:b=>{blob=b}}};
 // Most cases omit IndexedDB to exercise older browsers.
 for(const src of scripts)runInNewContext(src,ctx);
 return {
  state,cookies,calls,desk:window.preachingNotes,
  get reloaded(){return restored},
  revisit(){for(const fn of visible)fn({persisted:true});return restored},
  archive(){return new Promise(resolve=>window.studyArchive.exportAll(resolve))},
  async download(){blob=null;nodes.backup.onclick();await new Promise(resolve=>setImmediate(resolve));return blob?JSON.parse(await blob.text()):null},
  restore(file){importing=true;nodes.file.files=[file];nodes.file.onchange();return restored}
 }
}

const file=await browser(initial).download();
assert.equal(file.version,3);
assert.deepEqual(file.studies.notes,notes);
assert.deepEqual(file.studies.place,initial['veymont-books']);
assert.equal(await browser().download(),null);
const fresh=browser(previous);
assert(fresh.restore(file));
assert.deepEqual(fresh.state,initial);
assert.deepEqual(fresh.calls,[{path:'/school/restore',keys:['done','pass']},{path:'/school/resume',keys:['done','pass']}]);
assert.deepEqual(fresh.cookies,{vm_place:seminars[2],vm_books:readings[50]});
const only=await browser({'veymont-studies':notes}).download();
const other=browser();
assert(other.restore(only));
assert.deepEqual(other.state['veymont-studies'],notes);
assert.equal(other.cookies.vm_books,'');
const malformed=[
 {...file,data:{...file.data,'close-location':'//outside.invalid/'}},
 {...file,data:{...file.data,'close-location':'/close-reading/genesis/12/5'}},
 ...[['sermon-12345678'],['__proto__'],['study-1','study-1'],['/courses/1'],[],[12]].map(keys=>({...file,data:{...file.data,collections:[{title:'Test',author:'',keys}]}})),
 {...file,data:{...file.data,collections:[...file.data.collections,...file.data.collections]}},
 {...file,data:{...file.data,collections:[{title:'',author:'',keys:['study-1']}]}},
 {...file,studies:{...file.studies,notes:{'close-numbers-37-1':{...first,href:'/close-reading/numbers/37/1'}}}},
 {...file,studies:{...file.studies,notes:{'close-leviticus-28-1':{...first,href:'/close-reading/leviticus/28/1'}}}},
 {...file,studies:{...file.studies,notes:{'close-genesis-51-1':{...first,href:'/close-reading/genesis/51/1'}}}},
 {...file,studies:{...file.studies,notes:{'close-exodus-40-3':{...first,href:'/close-reading/genesis/40/3'}}}},
 {...file,studies:{...file.studies,notes:{'close-exodus-41-1':{...first,href:'/close-reading/exodus/41/1'}}}},
 {...file,data:[]},
 {...only,studies:{notes:{},place:place(readings,0)}},
 {...file,studies:{...file.studies,notes:{'study-1':{...first,body:1}}}},
 {...file,studies:{...file.studies,notes:{'study-1':{...first,href:'https://example.org/'}}}},
 {...file,studies:{...file.studies,notes:{'study-1256':first}}},
 {...file,studies:{...file.studies,place:{done:3,pass:readings[0]}}},
 {...file,data:{...file.data,place:{done:4,pass:seminars[2]}}},
 {...file,studies:{...file.studies,place:{done:1,pass:'1'.repeat(32)}}}
];
for(const [f,opt] of [...malformed.map(f=>[f,{}]),[file,{cancel:true}],[file,{fail:'veymont-studies'}],[file,{fail:'veymont-journal'}]]){
 const b=browser(previous,opt);
 assert.equal(b.restore(f),false);
 assert.deepEqual(b.state,previous);
 assert.deepEqual(b.cookies,{vm_place:seminars[0],vm_books:readings[0]})
}
console.log('Notebook v3 fallback, notes-only export, transfer, validation, cancellation, quota and progress rollback passed.');

// A successful database open after fallback must preserve the newest revision
// for each key. Commit and abort both arrive after the individual reads.
function database(seed,abort){
 const db={
  transaction(_,mode){
   const tx={objectStore:()=>store},rows={...seed};
   const store={
    get(k){const q={result:rows[k]};queueMicrotask(()=>q.onsuccess());return q},
    clear(){for(const k in rows)delete rows[k]},
    put(note,k){rows[k]=note},
    openCursor(){
     const keys=Object.keys(rows),q={};
     function next(){
      const key=keys.shift();q.result=key?{key,value:rows[key],continue:next}:null;
      q.onsuccess()
     }
     queueMicrotask(next);
     return q
    }
   };
   queueMicrotask(()=>queueMicrotask(()=>{
    if(abort&&mode==='readwrite'){tx.onabort();return}
    if(mode==='readwrite'){for(const k in seed)delete seed[k];Object.assign(seed,rows)}
    tx.oncomplete()
   }));
   return tx
  }
 };
 return {open(){const q={result:db};queueMicrotask(()=>q.onsuccess());return q}}
}
const recent={...first,date:900,body:'Newest revision'};
const old={...first,date:1,body:'Obsolete revision'};
const seed={'study-1':recent,'study-51':old};
const recovery=browser(initial,{indexedDB:database(seed)});
const joined=await recovery.archive();
assert.deepEqual(structuredClone(joined.notes),{...notes,'study-1':recent});
assert.equal(recovery.state['veymont-studies'],undefined);
const retry=browser(initial,{indexedDB:database({},true)});
assert.equal(await retry.archive(),null);
assert.deepEqual(retry.state['veymont-studies'],notes);
console.log('Fallback migration, newest revision and preserved retry data passed.');

// The first skipped step, bits on both sides of a digit boundary and the last
// valid bit all need to survive a download and a move to a different browser.
function sparse(table,ids){
 const {done,pass}=ids.reduce((state,id)=>state.with(id),unpack('',table));
 assert.equal(done,ids.length);
 assert.equal(pass[0],'x');
 return {done,pass}
}
const gaps={
 ...initial,
 'veymont-books':sparse(readings,[4,5,51,1041,1255]),
 'veymont-place':sparse(seminars,[2,4,5,35,36]),
 'veymont-study-location':{name:'Revelation · Final paper',url:'/courses/revelation/paper'},
 'veymont-response-36':'What I learned in the last seminar.',
 'veymont-studies':{...notes,'study-1255':{...first,title:'Revelation · Final paper',href:'/courses/revelation/paper',verse:''}}
};
const sparseFile=await browser(gaps).download();
assert.deepEqual(sparseFile.studies.place,gaps['veymont-books']);
assert.deepEqual(sparseFile.data.place,gaps['veymont-place']);
const transferred=browser(previous);
assert.ok(transferred.restore(sparseFile));
assert.deepEqual(transferred.state,gaps);
assert.equal(transferred.cookies.vm_books,gaps['veymont-books'].pass);
assert.equal(transferred.cookies.vm_place,gaps['veymont-place'].pass);
assert.deepEqual(await browser(transferred.state).download(),sparseFile);
const isolated=await browser({'veymont-books':gaps['veymont-books']}).download();
assert.deepEqual(isolated.data,{});
assert.ok(browser(previous).restore(isolated));

// Replace the database atomically with no stale studies from an earlier copy.
const records={'study-8':first};
const indexed=browser({'veymont-books':place(readings,3)},{indexedDB:database(records)});
indexed.restore(sparseFile);
await new Promise(resolve=>setImmediate(resolve));
assert.ok(indexed.reloaded);
assert.deepEqual(structuredClone(records),gaps['veymont-studies']);
assert.deepEqual(await indexed.download(),sparseFile);
const refusing={'study-8':first};
const blocked=browser({'veymont-books':place(readings,3)},{indexedDB:database(refusing,true)});
blocked.restore(sparseFile);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(blocked.reloaded,false);
assert.deepEqual(refusing,{'study-8':first});
assert.equal(blocked.cookies.vm_books,readings[2]);
assert.equal(blocked.cookies.vm_place,'');

// A corrupt count, out-of-bounds bit or alternate encoding of an old token
// must leave both browser records untouched if the transfer is refused.
const badBooks=place=>({...sparseFile,studies:{...sparseFile.studies,place}});
const badSeminars=place=>({...sparseFile,data:{...sparseFile.data,place}});
for(const corrupted of [
 badBooks({...sparseFile.studies.place,done:4}),
 badSeminars({...sparseFile.data.place,done:4}),
 badBooks({done:1,pass:'x'+'0'.repeat(313)+'8'}),
 badBooks({done:2,pass:'x3'+'0'.repeat(313)}),
 badSeminars({done:2,pass:'x300000000'}),
 badSeminars({done:1,pass:'x00000000'}),
 {...sparseFile,data:{...sparseFile.data,'study-location':{name:'Wrong path',url:'//outside.invalid/'}}}
]){
 const target=browser(previous);
 assert.equal(target.restore(corrupted),false);
 assert.deepEqual(target.state,previous);
 assert.deepEqual(target.cookies,{vm_place:seminars[0],vm_books:readings[0]})
}
for(const name of ['veymont-books','veymont-studies','veymont-journal']){
 const target=browser(previous,{fail:name});
 assert.equal(target.restore(sparseFile),false,name);
 assert.deepEqual(target.state,previous);
 assert.deepEqual(target.cookies,{vm_place:seminars[0],vm_books:readings[0]})
}
for(const [key,table] of [['books',readings],['place',seminars]]){
 const b=browser(gaps);
 const changed=sparse(table,[3,4,5,6,9]);
 assert.equal(changed.done,b.state['veymont-'+key].done);
 b.state['veymont-'+key]=changed;
 b.cookies['vm_'+key]=changed.pass;
 assert.equal(b.revisit(),true,'Equal counts can describe different completed '+key)
}
console.log('Sparse notebook and progress-only transfer, IndexedDB replacement, rejected imports and history refresh passed.');

const sermonID='sermon-tuesdays1234';
const sermon={title:'At the door',href:'/sermons#'+sermonID,body:'Leviticus 1',later:'',date:812,verse:'',sermon:{
 title:'At the door',passage:'Leviticus 1',claim:'A voice calls out of the tent.',appeal:'Remember the man with the bird.',
 points:[{heading:'The threshold',ref:'Leviticus 1:1',notes:'Pulpit notes',ask:'Where was Moses?'}]
}};
for(const useIDB of [true,false]){
 const rows=structuredClone(notes);
 const fallback=useIDB?{}:{'veymont-studies':rows};
 const opt=useIDB?{indexedDB:database(rows)}:{};
 const writer=browser(fallback,{...opt,sermons:true});
 const save=(data,revision)=>new Promise(resolve=>writer.desk.save(sermonID,data,revision,resolve));
 assert.equal(await save(sermon,0),'saved');
 assert.equal(await save({...sermon,date:850},0),'conflict');
 assert.equal(await save({...sermon,href:'https://example.org/'},812),'failed');
 assert.equal(await save({...sermon,date:999},812),'saved');
 const draftFile=await browser(writer.state,opt).download();
 assert.equal(draftFile.studies.notes[sermonID].date,999);
 assert.deepEqual(draftFile.studies.notes[sermonID].sermon,sermon.sermon);
 assert.deepEqual(draftFile.studies.notes['study-1'],first);
 const target=browser();
 assert.ok(target.restore(draftFile));
 assert.deepEqual(target.state['veymont-studies'][sermonID].sermon,sermon.sermon);
 draftFile.studies.notes[sermonID].sermon.points[0].notes={};
 assert.equal(browser(previous).restore(draftFile),false);
}
console.log('Sermons survive notebook transfer, reject malformed records and protect against edits in another tab.');
