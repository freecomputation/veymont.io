/* Legacy browsers require a catch binding, including for recoverable storage failures. */
/* eslint @typescript-eslint/no-unused-vars: ["error", {"caughtErrors": "none"}] */
(function(){
'use strict';
var get=function(id){return document.getElementById(id)},d=+document.body.getAttribute('data-progress'),
    work=document.querySelector('[data-writing]'),notebook=get('long-work'),saved=get('study-status'),db=null;
var field=get('study-text'),later=get('open-question'),ev=get('evidence'),record=get('record-study');
function warn(s){var p=get('storage');p.hidden=false;p.textContent=s}
function token(){var m=document.cookie.match(/(?:^|;\s*)vm_books=([a-f0-9]{32}|x[a-f0-9]{313}[0-7])(?:;|$)/);return m?m[1]:''}
function remember(n,pass){
 try{
  if(n)localStorage.setItem('veymont-books',JSON.stringify({done:n,pass:pass}));
  else localStorage.removeItem('veymont-books');
  return true
 }catch(e){warn('Keep a downloaded copy. This browser cannot store your place.');return false}
}
function post(name,data,cb){
 var x=new XMLHttpRequest();
 x.open('POST','/school/'+name,true);x.setRequestHeader('Content-Type','application/json');x.timeout=15000;
 x.onerror=x.ontimeout=function(){cb({})};
 x.onload=function(){var r;try{r=JSON.parse(x.responseText)}catch(e){}cb(r||{})};
 x.send(JSON.stringify(data))
}
var place,openedPass=token();
try{place=JSON.parse(localStorage.getItem('veymont-books'))}catch(e){}
if(place&&place.done>d&&place.pass!==token()){
 post('resume',{pass:place.pass,done:place.done},function(r){
  if(r.done===place.done&&token()===place.pass)location.reload();
  else warn('Enable first-party cookies to resume your saved chapter.')
 })
}else if(d&&token())remember(d,token());
window.addEventListener('pageshow',function(e){if(e.persisted){try{if(openedPass!==token()||(JSON.parse(localStorage.getItem('veymont-books'))||{done:0}).done!==d)location.reload()}catch(err){}}});
var outline=get('topic-outline'),contents=get('contents');
var sermonDesk=get('sermon-desk');
if(!work&&!notebook&&!outline&&!contents&&!sermonDesk)return;
var opened=false,mergeFailed=false,queued=[];
function ready(fn){if(opened)fn();else queued.push(fn)}
function start(database){if(opened)return;db=database;opened=true;queued.forEach(function(f){f()});queued=[]}
// A browser can make IndexedDB available again after a spell in fallback mode.
// Keep the fallback copy until the entire merge commits. Newer edits win per note.
function migrate(database){
 var raw,notes,t;
 try{raw=localStorage.getItem('veymont-studies')}catch(e){}
 if(!raw){start(database);return}
 function failed(){
  mergeFailed=true;
  warn('Some earlier studies could not be combined. Keep your browser data and retry before downloading or restoring a copy.');
  start(database)
 }
 try{
  notes=JSON.parse(raw);
  if(!valid(notes)){failed();return}
  t=database.transaction('notes','readwrite');
  var store=t.objectStore('notes');
  t.onabort=failed;
  t.oncomplete=function(){
   try{
    var remaining=localStorage.getItem('veymont-studies');
    if(remaining===raw)localStorage.removeItem('veymont-studies');
    else if(remaining){failed();return}
   }catch(e){failed();return}
   start(database)
  };
  Object.keys(notes).forEach(function(k){
   var q=store.get(k);
   q.onsuccess=function(){if(!q.result||q.result.date<notes[k].date)store.put(notes[k],k)}
  })
 }catch(e){if(t)try{t.abort()}catch(ignore){}failed()}
}
try{
 var request=window.indexedDB.open('ScriptureStudies',1);
 request.onupgradeneeded=function(){request.result.createObjectStore('notes')};
 request.onsuccess=function(){if(opened)request.result.close();else migrate(request.result)};
 request.onerror=request.onblocked=function(){start(null)}
}catch(e){start(null)}
function all(callback){
 ready(function(){
  var list={};
  try{
   if(!db){list=JSON.parse(localStorage.getItem('veymont-studies')||'{}');callback(list);return}
   var t=db.transaction('notes'),q=t.objectStore('notes').openCursor();
   q.onsuccess=function(){var c=q.result;if(c){list[c.key]=c.value;c.continue()}};
   t.oncomplete=function(){callback(list)};t.onabort=function(){callback(null)}
  }catch(e){callback(null)}
 })
}
// A full restore must also detect insertions and deletions since preview.
// Check before clearing the store, within the transaction doing the write.
function replaceNotes(expected,notes,commit,cb){
 var tx;
 function equal(a,b){return JSON.stringify(a)===JSON.stringify(b)}
 try{
  var keys=Object.keys(expected);
  if(!db){
   var now=JSON.parse(localStorage.getItem('veymont-studies')||'{}');
   if(keys.length!==Object.keys(now).length||keys.some(function(k){return !equal(now[k],expected[k])})||!commit())return cb(false);
   localStorage.setItem('veymont-studies',JSON.stringify(notes));
   return cb(true)
  }
  tx=db.transaction('notes','readwrite');
  var store=tx.objectStore('notes'),remaining=keys.length+1;
  tx.oncomplete=function(){cb(true)};
  tx.onabort=function(){cb(false)};
  function check(ok){
   if(!ok){tx.abort();return}
   if(--remaining)return;
   try{
    if(!commit()){tx.abort();return}
    store.clear();
    Object.keys(notes).forEach(function(k){store.put(notes[k],k)})
   }catch(e){tx.abort()}
  }
  var count=store.count();
  count.onsuccess=function(){check(count.result===keys.length)};
  keys.forEach(function(k){
   var read=store.get(k);
   read.onsuccess=function(){check(equal(read.result,expected[k]))}
  })
 }catch(e){if(tx)try{tx.abort();return}catch(ignore){}cb(false)}
}
function validEarlier(note){
 return note&&typeof note==='object'&&!Array.isArray(note)&&
  Object.keys(note).every(k=>['body','later','date'].includes(k))&&
  typeof note.body==='string'&&note.body.length<=80000&&typeof note.later==='string'&&note.later.length<=2500&&
  Number.isSafeInteger(note.date)&&note.date>=0&&note.date<8640000000000000;
}
function valid(notes){
 return notes&&typeof notes==='object'&&!Array.isArray(notes)&&Object.keys(notes).every(function(k){
  var n=notes[k],m=k.match(/^close-([a-z0-9-]+)-([1-9]\d{0,2})-([1-4])$/);
  if(!n||typeof n.title!=='string'||n.title.length>=300||typeof n.body!=='string'||n.body.length>80000||typeof n.later!=='string'||n.later.length>2500||typeof n.href!=='string'||typeof n.date!=='number'||typeof n.verse!=='string'||n.verse.length>3)return false;
  if('earlier' in n&&(!/^tutorial-[a-z-]+$/.test(k)||n.href!=='/questions/'+k.slice(9)||!validEarlier(n.earlier)))return false;
  if(/^sermon-[a-z0-9]{8,36}$/.test(k)){
   var a=n.sermon;
   function str(x,len){return typeof x==='string'&&x.length<=len}
   return n.href==='/sermons#'+k&&a&&str(a.title,160)&&str(a.passage,200)&&str(a.claim,1800)&&str(a.appeal,15000)&&
    Array.isArray(a.points)&&a.points.length<=60&&a.points.every(function(p){
     return p&&str(p.heading,300)&&str(p.ref,250)&&str(p.notes,80000)&&str(p.ask,2400)
    });
  }
  if(k.indexOf('nt-')===0){
   var nt=n.href.match(/^\/new-testament\/([a-z0-9-]+)(?:\/(paper|[1-9]\d?)(?:\/([1-5]))?)?$/);
   if(!nt||k!=='nt-'+nt.slice(1).filter(Boolean).join('-'))return false;
   if(nt[1]==='doctrine')return +nt[2]<=14&&!nt[3];
   return (document.body.getAttribute('data-volumes')||'').split(' ').slice(39).some(function(v){
    var b=v.split('=');
    return b[0]===nt[1]&&((!nt[2]||nt[2]==='paper')?!nt[3]:!!nt[3]&&+nt[2]<=+b[1])
   })
  }
  var sem=k.match(/^seminary-(exposition|doctrine|care|stewardship|teaching|capstone)-([1-6]|paper|practice)$/);
  if(sem)return n.href==='/seminary/'+sem[1]+'/'+sem[2];
  if(m){
   var list=(document.body.getAttribute('data-volumes')||'').split(' ');
   return n.href==='/close-reading/'+m[1]+'/'+m[2]+'/'+m[3]&&list.some(function(v){
    var parts=v.split('=');return parts[0]===m[1]&&+m[2]<=+parts[1]
   })
  }
  return (/^study-[1-9]\d{0,3}$/.test(k)&&+k.slice(6)<=1255||/^topic-[a-z-]+-(?:[1-9]|1[0-6]|paper)$/.test(k)||/^tutorial-[a-z-]+$/.test(k))&&/^\/(courses|questions|topics)\/[a-z0-9-]+(\/(\d+|paper))?$/.test(n.href)
 })
}
function resume(pass,n,cb){
 post('resume',{pass:pass,done:n},function(r){cb(r.done===n&&token()===pass&&remember(n,pass))})
}
function validCollections(v){
 if(!Array.isArray(v))return false;
 var titles=new Set();
 return v.every(function(row){
  if(!row||typeof row.title!=='string'||row.title.trim()!==row.title||!row.title||row.title.length>160||
     titles.has(row.title.toLowerCase())||typeof row.author!=='string'||row.author.length>120||
     !Array.isArray(row.keys)||!row.keys.length||new Set(row.keys).size!==row.keys.length)return false;
  titles.add(row.title.toLowerCase());
  return row.keys.every(function(k){return typeof k==='string'&&/^(study|topic|tutorial|close|seminary|nt)-[a-z0-9-]{1,120}$/.test(k)})
 })
}
window.studyArchive={
 validCollections:validCollections,
 exportAll:function(cb){
  all(function(notes){
   var current=token(),recent=place;
   try{recent=JSON.parse(localStorage.getItem('veymont-books'))||recent}catch(e){}
   var progress=recent&&recent.pass===current?recent:current?{pass:current,done:d}:recent||{pass:'',done:0};
   cb(notes&&!mergeFailed?{notes:notes,place:progress}:null)
  })
 },
 valid:function(x){
  if(!x||!valid(x.notes)||!x.place)return false;
  var n=x.place.done,pass=x.place.pass;
  if(typeof n!=='number'||n%1!==0||n<0||n>1255||typeof pass!=='string')return false;
  // A contiguous prefix is always issued as a legacy token. Reject alternate
  // spellings before the server could silently replace the current cookie.
  return n===0?pass==='':/^(?:[a-f0-9]{32}|x[a-f0-9]{313}[0-7])$/.test(pass)&&!/^xf*[137]?0*$/.test(pass)
 },
 restore:function(x,expected,combine,commit,cb){
  ready(function(){
   if(mergeFailed||!expected||token()!==expected.place.pass){cb(false);return}
   var old=token(),prior=expected.place,requested={pass:x.place.pass,done:x.place.done};
   if(combine)requested.combine=true;
   function rollback(){
    if(token()===old){remember(prior.done,old);cb(false);return}
    resume(old,prior.done,function(ok){
     if(!ok)warn('Could not restore the previous progress. Keep your downloaded notebook.');
     cb(false)
    })
   }
   post('resume',requested,function(r){
    var result=combine?r:x.place;
    if(!Number.isInteger(r.done)||r.done!==result.done||token()!==result.pass){rollback();return}
    replaceNotes(expected.notes,x.notes,function(){
     return commit()&&remember(result.done,result.pass)
    },function(written){if(written)cb(true);else rollback()})
   })
  })
 }
};
// Compare inside the same read/write transaction. Restored work and edits
// from another tab must survive an older open editor.
// Apply only the writing the reader compared. Check the original revisions
// inside the same transaction as the writes, including missing keys.
function exchangeWrites(prior,incoming,cb){
 const keys=Object.keys(incoming);
 if(!keys.length||mergeFailed||!valid(prior)||!valid(incoming))return cb('failed');
 function unchanged(key,current){
  return JSON.stringify(current)===JSON.stringify(prior[key]);
 }
 ready(function(){
  if(mergeFailed)return cb('failed');
  let tx,reason='failed';
  try{
   if(!db){
    const allNotes=JSON.parse(localStorage.getItem('veymont-studies')||'{}');
    if(!valid(allNotes))return cb('failed');
    if(keys.some(k=>!unchanged(k,allNotes[k])))return cb('stale');
    for(const k of keys)allNotes[k]=incoming[k];
    localStorage.setItem('veymont-studies',JSON.stringify(allNotes));
    return cb('saved');
   }
   tx=db.transaction('notes','readwrite');
   const store=tx.objectStore('notes');
   tx.onabort=()=>cb(reason);
   tx.oncomplete=()=>cb('saved');
   let checked=0;
   for(const k of keys){
    const read=store.get(k);
    read.onsuccess=()=>{
     if(!unchanged(k,read.result)){
      reason='stale';tx.abort();return;
     }
     if(++checked===keys.length)for(const name of keys)store.put(incoming[name],name);
    };
   }
  }catch(e){
   if(tx&&tx.onabort){try{tx.abort();return}catch(ignore){}}
   cb('failed');
  }
 });
}
function writeRevision(k,n,stale,cb){
 ready(function(){
  try{
   if(!db){
    var notes=JSON.parse(localStorage.getItem('veymont-studies')||'{}');
    if(stale(notes[k])){cb('conflict');return}
    notes[k]=n;localStorage.setItem('veymont-studies',JSON.stringify(notes));cb('saved');return
   }
   var tx=db.transaction('notes','readwrite'),store=tx.objectStore('notes'),check=store.get(k),status='conflict';
   tx.onabort=function(){cb('failed')};
   tx.oncomplete=function(){cb(status)};
   check.onsuccess=function(){if(!stale(check.result)){store.put(n,k);status='saved'}};
  }catch(e){cb('failed')}
 })
}
if(sermonDesk){
 window.preachingNotes={
  read:all,
  save:function(k,n,expected,cb){
   var entry={};entry[k]=n;
   if(mergeFailed||!valid(entry)||k.indexOf('sermon-')!==0){cb('failed');return}
   function stale(old){return (old?old.date:0)!==expected}
   writeRevision(k,n,stale,cb)
  }
 };
 return
}
function el(tag,s){var node=document.createElement(tag);node.textContent=s;return node}
function show(container,notes,match,extra){
 container.textContent='';var count=0;
 Object.keys(notes).sort(function(a,b){return notes[b].date-notes[a].date}).forEach(function(k){
  var item=notes[k];if(!match(item,k)||(!item.body&&!item.later&&!item.earlier))return;
  var section=el('section',''),a=el('a',item.title);a.href=item.href;section.appendChild(a);
  if(item.earlier)section.appendChild(el('small',' · Earlier judgment saved'));
  if(item.verse)section.appendChild(el('small',' Verse '+item.verse));
  var short=item.body.slice(0,340)+(item.body.length>340?'…':'');
  var p=el('p',short);section.appendChild(p);
  if(item.body.length>340){
   var more=el('button','Read full note'),full=false;
   more.type='button';more.className='text-button';more.setAttribute('aria-expanded','false');
   more.onclick=function(){
    full=!full;p.textContent=full?item.body:short;
    more.textContent=full?'Show less':'Read full note';more.setAttribute('aria-expanded',String(full))
   };
   section.appendChild(more)
  }
  if(item.later){var open=el('p',item.later);open.className='question';section.appendChild(open)}
  if(extra)extra(section,item,k);
  container.appendChild(section);count++
 });
 if(!count)container.appendChild(el('p','No matching notes yet.'))
}
if(contents&&get('return-reading')){
 var volume=contents.getAttribute('data-volume'),max=+contents.getAttribute('data-count');
 var startKey='close-'+volume+'-',back=get('return-reading'),initialText=back.textContent,initialUrl=back.href;
 function listReadings(){
  ready(function(){
   var answered={},recent=null;
   function add(k,v){
    if(k.indexOf(startKey)!==0||!v||!(v.body.trim()||v.later.trim()))return;
    var parts=k.slice(startKey.length).split('-'),ch=+parts[0],part=+parts[1];
    if(!(ch>=1&&ch<=max&&part>=1&&part<=4))return;
    answered[ch]=(answered[ch]||0)+1;
    if(!recent||v.date>recent.date)recent={ch:ch,part:part,date:v.date}
   }
   function showList(){
    for(var c=1;c<=max;c++){
     var count=answered[c]||0,spot=get('entry-'+c);
     spot.textContent=count?count+' of 4':'Open';
     spot.title=count?count+' of 4 responses saved':'Open chapter'
    }
    if(!recent){back.href=initialUrl;back.textContent=initialText}
    if(recent){
     var name=contents.getAttribute('data-name');
     back.href='/close-reading/'+volume+'/'+recent.ch+'/'+recent.part;
     back.textContent='Last note · '+name+' '+recent.ch+' · '+(recent.part===4?'Exercise':'Reading '+recent.part)
    }
   }
   if(!db||!window.IDBKeyRange){
    all(function(notes){if(notes)Object.keys(notes).forEach(function(k){add(k,notes[k])});showList()});return
   }
   var query=window.IDBKeyRange.bound(startKey,startKey+'\uffff');
   var t=db.transaction('notes'),req=t.objectStore('notes').openCursor(query);
   req.onsuccess=function(){var item=req.result;if(item){add(item.key,item.value);item.continue()}};
   t.oncomplete=showList
  })
 }
 listReadings();
 window.addEventListener('pageshow',function(event){if(event.persisted)listReadings()});
 return
}
if(outline){
 function openTeaching(){
  if(location.hash!=='#discussion'&&location.hash!=='#teaching')return;
  var target=get(location.hash.slice(1));
  if(target&&target.tagName==='DETAILS'){
   target.open=true;target.scrollIntoView({block:'start'})
  }
 }
 window.addEventListener('hashchange',openTeaching);openTeaching();
 var slug=outline.getAttribute('data-topic'),jump=get('topic-next'),chapter=outline.getAttribute('data-close');
 var academic=outline.getAttribute('data-size')==='16',size=academic?16:4;
 var recordKey=(chapter?'close-':'topic-')+slug+'-';
 function refreshOutline(){
  ready(function(){
   var count=0,answer=[],i;
   function showStatus(n,entry){
    answer[n]=!!(entry&&(entry.body.trim()||entry.later.trim()));
    get('topic-mark-'+n).textContent=answer[n]?'Notes saved':'';
    if(++count!==size||academic)return;
    var j=1;while(answer[j])j++;
    if(chapter){
     jump.href=chapter+'/'+Math.min(4,j);
     jump.textContent=j===5?'Revisit your exercise':j===4?'Chapter exercise':j===1?'Begin the first reading':'Continue with reading '+j;
     return
    }
    jump.href=j===5?'/notebook':'/topics/'+slug+'/'+j;
    jump.textContent=j===5?'Review my work':j===1?'Begin the course':'Continue with lesson '+j;
   }
   if(!db){
    all(function(notes){for(var n=1;n<=size;n++)showStatus(n,notes&&notes[recordKey+n])});
    return
   }
   var store=db.transaction('notes').objectStore('notes');
   for(i=1;i<=size;i++)(function(n){
    var item=store.get(recordKey+n);
    item.onsuccess=function(){showStatus(n,item.result)}
   })(i);
  })
 }
 refreshOutline();
 window.addEventListener('pageshow',function(event){if(event.persisted)refreshOutline()});
 return
}
// The selected file crosses devices in the reader's own folder. Only the
// chosen writing is copied. Never import cookies or marks through this panel.
function exchange(onCommit){
 const panel=get('exchange');
 if(!panel)return;
 const field=id=>get('exchange-'+id);
 const find=field('find'),kind=field('kind'),list=field('rows'),input=field('in');
 const apply=field('apply'),safety=field('safety'),info=field('info'),preview=field('preview');
 let writes={},local={},rows=[],newFile=false,selected=new Set(),recovery='',limit=20,ticket=0,busy=false;
 function report(text){
  info.textContent=text;
 }
 function paragraph(n){
  const lines=[n.title,n.verse?'Verse '+n.verse:'',n.body,n.later?'For later · '+n.later:''];
  if(n.sermon){
   const s=n.sermon;
   lines.push(s.title,s.passage,s.claim);
   for(const p of s.points)lines.push(p.heading,p.ref,p.notes,p.ask);
   lines.push(s.appeal);
  }
  if(n.earlier)lines.push('Earlier judgment · '+new Date(n.earlier.date).toLocaleString(),n.earlier.body,n.earlier.later?'Earlier question · '+n.earlier.later:'');
  return lines.filter(Boolean).join('\n\n');
 }
 // Export only the fields this interface displays. Unexpected fields on
 // legacy data require the full backup, never a partial reinterpretation.
 function supported(notes){
  function fields(o,names){return Object.keys(o).every(k=>names.includes(k))}
  return valid(notes)&&Object.entries(notes).every(([k,n])=>
   Number.isSafeInteger(n.date)&&n.date>=0&&n.date<8640000000000000-1&&
   fields(n,['title','href','body','verse','later','date','sermon','earlier'])&&
   (k.startsWith('sermon-')?
    fields(n.sermon,['title','passage','claim','appeal','points'])&&
    n.sermon.points.every(p=>fields(p,['heading','ref','notes','ask'])):
    !Object.prototype.hasOwnProperty.call(n,'sermon')));
 }
 function same(a,b){
  const normal=n=>JSON.stringify(n,(k,v)=>k==='date'?undefined:
   v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  return a&&normal(a)===normal(b);
 }
 function reset(){
  ticket++;selected.clear();writes={};local={};rows=[];recovery='';preview.hidden=true;
  list.textContent='';find.value='';kind.value='';limit=20;report('');
 }
 function clear(){if(!busy){reset();field('export').focus()}}
 function fail(){
  reset();report('No writing changed. Choose a Veymont writing file or a full version 3 notebook with saved studies.');
 }
 function chosenOld(){return [...selected].filter(k=>local[k]&&!newFile).sort()}
 function matches(){
  const q=find.value.trim().toLowerCase();
  return rows.filter(k=>(!kind.value||k.startsWith(kind.value+'-'))&&
   (!q||paragraph(writes[k]).toLowerCase().includes(q)||(local[k]&&paragraph(local[k]).toLowerCase().includes(q))));
 }
 function count(){
  const replace=chosenOld(),pending=replace.length>0&&recovery!==JSON.stringify(replace);
  safety.hidden=!pending;
  apply.disabled=busy||pending||!selected.size;
  apply.textContent=newFile?'Download selected writing':replace.length?'Apply selected changes':'Add selected writing';
  field('total').textContent=selected.size+' selected out of '+rows.length+
   (replace.length?' · '+replace.length+' to replace. '+(pending?'Save the originals first.':'Keep the originals until you have checked the changes.'):'');
 }
 function details(section,label,n){
  const d=el('details',''),summary=el('summary',label+' · '+new Date(n.date).toLocaleString());
  d.appendChild(summary);d.appendChild(el('small',n.href));d.appendChild(el('p',paragraph(n)));
  section.appendChild(d);
 }
 function draw(){
  const visible=matches();
  list.textContent='';
  field('more').hidden=visible.length<=limit;
  field('select').textContent=newFile?'Select all matches':'Select new matches';
  field('select').disabled=!visible.some(k=>newFile||!local[k]);
  if(!visible.length)list.appendChild(el('p','No matches. Try another phrase or kind of writing.'));
  for(const k of visible.slice(0,limit)){
   const n=writes[k],conflict=!newFile&&local[k],section=el('div','');
   const cb=el('input',''),label=el('label','');
   cb.type='checkbox';cb.checked=selected.has(k);
   cb.onchange=()=>{if(cb.checked)selected.add(k);else selected.delete(k);count()};
   label.appendChild(cb);
   label.appendChild(document.createTextNode(' '+(newFile?'Include':conflict?'Replace my copy of':'Add')+' “'+(n.title||'Untitled')+'”'));
   if(n.earlier)label.appendChild(document.createTextNode(' · Includes earlier judgment'));
   section.appendChild(label);
   if(conflict)details(section,'In this browser',local[k]);
   details(section,newFile?'What will be included':'From the file',n);
   list.appendChild(section);
  }
  count();
 }
 function open(data,job){
  if(job!==ticket)return;
  all(current=>{
   if(job!==ticket)return;
   if(!current||mergeFailed||!supported(current)){
    report('The current studies could not be compared safely. Keep the full notebook backup.');return;
   }
   newFile=!data;
   local=current;writes=data||current;
   rows=Object.keys(writes).filter(k=>newFile||!same(current[k],writes[k]));
   if(!rows.length){
    report(newFile?'Save a study or sermon first.':Object.keys(writes).length?'All writing in this file already matches this browser.':'This file contains no studies or sermons.');return;
   }
   rows.sort((a,b)=>Number(Boolean(local[b]))-Number(Boolean(local[a]))||writes[b].date-writes[a].date);
   field('title').textContent=newFile?'Choose what goes in the file':'Compare before saving';
   field('help').textContent=newFile?
    'Open any item to check its contents. The file includes every selected item, even if you change the filter.':
    'Matching versions are omitted. Changed pages appear first. Read both versions before choosing a replacement. Unchecked pages and all completion marks stay as they are.';
   report('');preview.hidden=false;draw();field('title').focus();
  });
 }
 function saveFile(keys,notes,prefix,requested){
  const selectedNotes={};
  for(const k of keys)selectedNotes[k]=notes[k];
  const file={school:'Veymont writing',version:1,notes:selectedNotes};
  let address;
  try{
   const blob=new Blob([JSON.stringify(file,null,2)],{type:'application/json'});
   if(blob.size>160000000){report('This selection is too large. Choose fewer pages.');return}
   const name='Veymont-'+prefix+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
   if(window.offerLocalFile){
    const backup=prefix==='originals';
    report('');
    window.offerLocalFile(backup?safety:apply,blob,name,backup?'originals (JSON)':'selected writing (JSON)',requested);
    return;
   }
   address=URL.createObjectURL(blob);
   const a=el('a','');a.href=address;
   a.download=name;
   document.body.appendChild(a);a.click();a.remove();requested();
  }catch(e){report('The download could not start. Your notebook is unchanged.')}
  finally{if(address)setTimeout(()=>URL.revokeObjectURL(address),30000)}
 }
 function begin(){
  const file=input.files[0];input.value='';
  if(!file||busy)return;
  reset();
  if(file.size>160000000)return fail();
  const job=ticket,reader=new FileReader();
  reader.onerror=reader.onabort=()=>{if(job===ticket)fail()};
  reader.onload=()=>{
   if(job!==ticket)return;
   try{
    const obj=JSON.parse(reader.result);
    const notes=obj.school==='Veymont writing'&&obj.version===1?obj.notes:
     obj.school==='Veymont'&&obj.version===3?obj.studies.notes:null;
    if(!supported(notes))return fail();
    open(notes,job);
   }catch(e){fail()}
  };
  try{reader.readAsText(file)}catch(e){fail()}
 }
 field('export').onclick=()=>{if(!busy){reset();open(null,ticket)}};
 input.onchange=begin;
 find.oninput=kind.onchange=()=>{limit=20;draw()};
 field('more').onclick=()=>{limit+=20;draw()};
 field('select').onclick=()=>{for(const k of matches())if(newFile||!local[k])selected.add(k);draw()};
 field('none').onclick=()=>{selected.clear();draw()};
 field('cancel').onclick=clear;
 safety.onclick=()=>{
  const old=chosenOld();
  if(old.length)saveFile(old,local,'originals',()=>{recovery=JSON.stringify(old);count()});
 };
 apply.onclick=()=>{
  if(busy||!selected.size)return;
  if(newFile){
   saveFile(selected,writes,'writing',()=>{
    reset();report('Download requested. Open the file with Compare a file on the other device.');info.focus();
   });
   return;
  }
  const old=chosenOld();
  if(old.length&&(JSON.stringify(old)!==recovery||!confirm('Check that you have saved the originals. Replace '+old.length+(old.length===1?' changed page':' changed pages')+' and add the selected new writing?')))return;
  const expected={},next={};
  for(const k of selected){
   if(local[k])expected[k]=local[k];
   const n=writes[k];
   next[k]={...n,date:local[k]?Math.max(local[k].date+1,Date.now()):n.date};
  }
  busy=true;apply.disabled=true;preview.inert=true;input.disabled=true;
  exchangeWrites(expected,next,result=>{
   busy=false;preview.inert=false;input.disabled=false;
   reset();
   if(result==='saved'){
    onCommit(next);
    report('Writing saved. Review it under Course notes. To sync back, choose the writing to take to your other device.');
   }else if(result==='stale')report('A selected page changed after the preview. Nothing imported. Compare the file again.');
   else report('The writing could not be saved. Check available storage and try again. No changes were applied.');
   info.focus();
  });
 };
 panel.hidden=false;
 function follow(){if(location.hash==='#exchange'){panel.open=true;panel.scrollIntoView({block:'start'})}}
 window.addEventListener('hashchange',follow);follow();
}
if(notebook){
 var refreshSelection;
 // Save only the ordered keys and byline. Pass only chosen writings to the
 // renderer and export a script-free document, never the private notebook DOM.
 function collectionTools(notes,search){
  var setup=get('collection'),indices=setup.getAttribute('data-order').split(' '),keys=[],matches=[],editing=false,
      chooser=get('collection-list'),paper=get('collection-book'),preview=get('collection-preview'),
      title=get('collection-title'),author=get('collection-author');
  var shelf=get('collection-saved'),message=get('collection-status'),shelfKey='veymont-collections',
      records=[],snapshot=null,original='';
  function current(){
   return {title:title.value.trim(),author:author.value.trim(),keys:keys.slice()}
  }
  function listSaved(){
   shelf.textContent='';
   records.forEach(function(item){shelf.appendChild(el('option',item.title))});
   get('collection-shelf').hidden=!records.length
  }
  function loadSaved(){
   try{
    snapshot=localStorage.getItem(shelfKey);
    var items=snapshot===null?[]:JSON.parse(snapshot);
    if(!validCollections(items))throw Error();
    records=items;listSaved()
   }catch(e){
    get('collection-keep').disabled=true;
    message.textContent='Your saved collections could not be opened. You can still print or save an offline reading copy.'
   }
  }
  function save(items){
   try{
    if(snapshot!==localStorage.getItem(shelfKey)){
     message.textContent='Your collections have changed in another tab. Save an offline copy of this selection before reloading.';return false
    }
    if(!validCollections(items))throw Error();
    var raw=JSON.stringify(items);
    localStorage.setItem(shelfKey,raw);
    snapshot=raw;records=items;listSaved();return true
   }catch(e){
    message.textContent='Could not save this change. Check browser storage or save an offline reading copy.';return false
   }
  }
  get('collection-keep').onclick=function(){
   var entry=current();
   if(!entry.title){message.textContent='Give your collection a title to save it.';title.focus();return}
   if(!entry.keys.length)return;
   var next=records.filter(function(item){return item.title.toLowerCase()!==entry.title.toLowerCase()});
   if(next.length!==records.length&&!confirm('Replace the saved selection for “'+entry.title+'”? Your original studies will stay in place.'))return;
   if(save([entry].concat(next))){
    original=JSON.stringify(entry);
    message.textContent='Saved “'+entry.title+'” in this browser.'
   }
  };
  get('collection-open').onclick=function(){
   var item=records[shelf.selectedIndex];
   if(!item)return;
   if(original!==JSON.stringify(current())&&!confirm('Set aside unsaved changes and open “'+item.title+'”?'))return;
   keys=item.keys.filter(function(k){return notes[k]&&!notes[k].sermon&&notes[k].body.trim()});
   title.value=item.title;author.value=item.author;
   draw();search();original=JSON.stringify(current());
   var missing=item.keys.length-keys.length;
   message.textContent='Opened “'+item.title+'”.'+(missing?' Some studies are empty or unavailable in this browser.':'');
   title.focus()
  };
  get('collection-remove').onclick=function(){
   var i=shelf.selectedIndex,item=records[i];
   if(!item||!confirm('Remove “'+item.title+'” from saved collections? All your written studies will stay in My Notebook.'))return;
   if(save(records.filter(function(row,j){return i!==j})))message.textContent='Removed “'+item.title+'”. Your written studies are unchanged.'
  };
  original=JSON.stringify(current());loadSaved();
  function button(label,fn){
   var b=el('button',label);b.type='button';b.onclick=fn;b.className='text-button';return b
  }
  function reference(n){
   var m=n.href.match(/^\/(?:courses|close-reading|new-testament)\/([a-z0-9-]+)\/(\d+|paper)(?:\/(\d+))?$/);
   if(!m)return [100,0,0];
   return [indices.indexOf(m[1]),m[2]==='paper'?1000:+m[2],Number(m[3])||5]
  }
  function draw(){
   chooser.textContent='';
   get('collection-actions').hidden=!keys.length;
   get('collection-count').textContent=keys.length?keys.length+(keys.length===1?' study selected':' studies selected'):'Choose a written study below or select the matching studies.';
   keys.forEach(function(k,i){
    var line=el('div',''),name=el('span',(i+1)+'. '+notes[k].title);
    line.appendChild(name);
    function move(to){
     keys.splice(i,1);keys.splice(to,0,k);draw();
     chooser.children[to].querySelector('button').focus()
    }
    if(i)line.appendChild(button('Move up',function(){move(i-1)}));
    if(i+1<keys.length)line.appendChild(button('Move down',function(){move(i+1)}));
    line.appendChild(button('Remove',function(){keys.splice(i,1);draw();search()}));
    chooser.appendChild(line)
   })
  }
  function publish(){
   var heading=title.value.trim()||'Collected studies',cover=el('header',''),contents=el('ol','');
   paper.textContent='';
   cover.appendChild(el('small','Veymont   ·   Personal studies'));
   cover.appendChild(el('h2',heading));
   if(author.value.trim())cover.appendChild(el('p',author.value.trim()));
   paper.appendChild(cover);
   if(keys.length>1){paper.appendChild(el('h3','Contents'));paper.appendChild(contents)}
   keys.forEach(function(k,i){
    var n=notes[k],row=el('li',''),a=el('a',n.title),part=el('section',''),source=el('a','Return to this study');
    part.id='reading-'+(i+1);a.href='#'+part.id;row.appendChild(a);contents.appendChild(row);
    var category=k.indexOf('nt-')===0?'New Testament studies':k.indexOf('seminary-')===0?'Pastoral Seminary':k.indexOf('close-')===0?'Close reading':k.indexOf('study-')===0?'Book course':k.indexOf('topic-')===0?'Topical study':'Question of faith';
    part.appendChild(el('small',String(i+1).padStart(2,'0')+'   ·   '+category));
    part.appendChild(el('h3',n.title));
    if(n.verse&&/^\d{1,3}$/.test(n.verse))part.appendChild(el('em','Verse '+n.verse));
    part.appendChild(el('p',n.body.trim()));
    if(/^\/(?:courses|close-reading|topics|questions|new-testament)\/[a-z0-9/-]+$/.test(n.href)){
     source.href=location.origin+n.href;part.appendChild(source)
    }
    paper.appendChild(part)
   });
   document.body.classList.add('reading-collection');
   preview.hidden=false;paper.focus();preview.scrollIntoView()
  }
  get('collection-read').onclick=publish;
  get('collection-edit').onclick=function(){
   document.body.classList.remove('reading-collection');preview.hidden=true;
   get('collection-read').focus()
  };
  get('collection-save').onclick=function(){
   var doc=document.implementation.createHTMLDocument(title.value.trim()||'Collected studies');
   doc.documentElement.lang='en';
   var charset=doc.createElement('meta');charset.setAttribute('charset','utf-8');doc.head.prepend(charset);
   var viewport=doc.createElement('meta');viewport.name='viewport';viewport.content='width=device-width,initial-scale=1';doc.head.appendChild(viewport);
   var css=doc.createElement('style');
   css.textContent='body{font:1.22rem/1.75 Georgia,serif;color:#382518;background:#faf3df;margin:auto;padding:6%;max-width:37em;overflow-wrap:anywhere}header{text-align:center;padding:3em 0;border-block:double #b18b52}h2{font-size:2.5em;line-height:1.14}h3{font-size:1.6em;line-height:1.3}small{letter-spacing:.12em;text-transform:uppercase;color:#743921}section{border-top:1px solid #ab9065;margin-top:2em;padding-top:2em;break-before:page}a{color:#7c3121}p{white-space:pre-wrap}section p:first-letter{font-size:2em;line-height:1}section>a{font-size:.84em}@media print{body{background:white}section>a{display:none}}';
   doc.head.appendChild(css);doc.body.appendChild(doc.importNode(paper,true));
   var a=el('a',''),blob=new Blob(['<!doctype html>\n',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'});
   if(window.offerLocalFile)return window.offerLocalFile(this,blob,'Veymont-studies.html','collected studies (HTML)');
   a.href=URL.createObjectURL(blob);a.download='Veymont-studies.html';
   document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},30000)
  };
  get('collection-print').onclick=function(){window.print()};
  get('collection-canon').onclick=function(){
   keys.sort(function(a,b){
    var x=reference(notes[a]),y=reference(notes[b]);
    return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]||notes[a].date-notes[b].date
   });draw()
  };
  get('collection-match').onclick=function(){
   matches.forEach(function(k){if(keys.indexOf(k)<0)keys.push(k)});draw();search()
  };
  get('collection-reset').onclick=function(){keys=[];draw();search()};
  refreshSelection=function(){
   keys=keys.filter(function(k){return notes[k]&&!notes[k].sermon&&notes[k].body.trim()});
   draw()
  };
  setup.hidden=false;setup.ontoggle=function(){editing=setup.open;search()};draw();
  function follow(){
   if(location.hash==='#collection'){setup.open=true;setup.scrollIntoView({block:'start'})}
  }
  window.addEventListener('hashchange',follow);follow();
  return function(){
   matches=[];
   return function(row,n,k){
    if(!editing||n.sermon||!n.body.trim())return;
    matches.push(k);
    var label=el('label',''),cb=el('input','');cb.type='checkbox';cb.checked=keys.indexOf(k)>=0;
    label.className='choose-study';label.appendChild(cb);label.appendChild(document.createTextNode(' Include in collection'));
    cb.setAttribute('aria-label','Include '+n.title);
    cb.onchange=function(){if(cb.checked)keys.push(k);else keys.splice(keys.indexOf(k),1);draw()};
    row.appendChild(label)
   }
  }
 }
 all(function(notes){
  if(!notes){warn('Could not open the saved studies. Please do not clear site data.');return}
  var q=get('find-notes'),only=get('questions-only'),kind=get('study-kind');if(kind)kind.onchange=search;
  var extra=get('collection')?collectionTools(notes,search):null;
  function search(){
   var query=q.value.toLowerCase().trim();
   show(get('book-pages'),notes,function(n,k){
    if(kind&&k.indexOf(kind.value)!==0||only.checked&&!n.later.trim())return false;
    var words=n.title+' '+n.body+' '+n.later;
    if(n.sermon&&query)words+=' '+n.sermon.appeal+' '+n.sermon.points.map(function(p){return p.ref+' '+p.notes+' '+p.ask}).join(' ');
    return words.toLowerCase().indexOf(query)>=0
   },extra&&extra())
  }
  q.oninput=only.onchange=search;search();
  exchange(function(updated){
   // Re-read unselected pages too. They may have changed in another tab
   // during the comparison. Collection tools share this notes object.
   all(function(current){
    if(valid(current)){
     Object.keys(notes).forEach(function(k){delete notes[k]});
     Object.assign(notes,current)
    }else{
     Object.assign(notes,updated);
     warn('Your changes were saved. Reload to refresh the other course notes.')
    }
    if(refreshSelection)refreshSelection();
    search();
    if(document.dispatchEvent)document.dispatchEvent(new Event('veymont-writing-imported'))
   });
  })
 });
 return
}
var review=document.querySelector('[data-review]');
if(review&&get('answer-1')){
 var group=review.getAttribute('data-review'),offset=Number(review.getAttribute('data-offset'))||0;
 function reviewAnswer(i,entry){
  var section=get('answer-'+i);
  section.textContent='';
  if(entry&&entry.body)section.appendChild(el('p',entry.body));
  if(entry&&entry.later)section.appendChild(el('p','Open question · '+entry.later));
  if(!section.firstChild)section.appendChild(el('p','No notes saved for this reading yet.'))
 }
 ready(function(){
  var prefix=group;
  if(!db){all(function(list){for(var i=1;i<=3;i++)reviewAnswer(i,list&&list[prefix+(i+offset)])});return}
  var table=db.transaction('notes').objectStore('notes');
  [1,2,3].forEach(function(i){
   var reading=table.get(prefix+(i+offset));
   reading.onsuccess=function(){reviewAnswer(i,reading.result)}
  })
 })
}
var key=work.getAttribute('data-writing'),name=work.getAttribute('data-title'),min=+work.getAttribute('data-words'),
 step=get('progression'),number=step?+step.getAttribute('data-sequence'):0,preview=get('verse-preview');
if(get('show-reading'))get('show-reading').hidden=false;
if(get('show-reading'))get('show-reading').onclick=function(){
 var article=get('chapter-text');article.hidden=!article.hidden;this.setAttribute('aria-expanded',String(!article.hidden));
 if(!this.title)this.title=this.textContent;
 this.textContent=article.hidden?this.title:'Close the reading'
};
if(get('show-pairs')){
 var toggle=get('show-pairs');toggle.hidden=false;
 toggle.onclick=function(){
  var visible=this.getAttribute('aria-expanded')!=='true',pairs=document.querySelectorAll('.paired');
  for(var i=0;i<pairs.length;i++)pairs[i].hidden=!visible;
  this.setAttribute('aria-expanded',String(visible));
  this.textContent=visible?'Close the readings':'Read the verses together'
 }
}
if(get('look-back'))get('look-back').onclick=function(){
 var output=get('remember'),id=this.getAttribute('data-note');
 output.hidden=!output.hidden;this.setAttribute('aria-expanded',String(!output.hidden));
 if(output.hidden)return;
 function reveal(item){get('remember-text').textContent=item&&item.body||'There is no saved answer on this device.'}
 ready(function(){
  if(!db){all(function(notes){reveal(notes&&notes[id])});return}
  var request=db.transaction('notes').objectStore('notes').get(id);
  request.onsuccess=function(){reveal(request.result)};
  request.onerror=function(){get('remember-text').textContent='Could not open this study.'}
 })
};
if(get('prior'))get('prior').onclick=function(){
 var first=+step.getAttribute('data-first'),region=get('prior-panel'),bookKey='close-'+step.getAttribute('data-book')+'-';
 region.hidden=!region.hidden;this.setAttribute('aria-expanded',String(!region.hidden));
 if(region.hidden)return;
 var select=get('prior-chapter'),phrase=get('prior-search'),open=get('prior-open');
 all(function(notes){
  if(!notes){warn('Could not open your notes. Please try again.');return}
  var book={};
  Object.keys(notes).forEach(function(k){
   var id=+k.slice(6);
   if((k.indexOf('study-')===0&&id>=first&&id<number)||k.indexOf(bookKey)===0)book[k]=notes[k]
  });
  function update(){
   var term=phrase.value.trim().toLowerCase();
   show(get('prior-notes'),book,function(n,k){
    var chapterNumber=k.indexOf(bookKey)===0?+k.slice(bookKey.length).split('-')[0]:+k.slice(6)-first+1;
    return (!select.value||+select.value===chapterNumber)&&(!open.checked||n.later.trim())&&(n.title+' '+n.body+' '+n.later).toLowerCase().indexOf(term)>=0
   })
  }
  select.onchange=open.onchange=phrase.oninput=update;update()
 })
};
// Read only after the writer opens this panel. A source is always a copy
// of a single response, journal, sermon claim or point. Never use saved HTML,
// bookmark text, an open question, or the rest of a manuscript as a fallback.
function paperSources(panel){
 var library=get('paper-library'),query=get('paper-query'),kind=get('paper-kind'),list=get('paper-results'),
     previous=get('paper-prev'),next=get('paper-next'),count=get('paper-count'),review=get('paper-review'),
     label=get('paper-attribution'),clip=get('paper-excerpt'),fit=get('paper-fit'),insert=get('paper-insert'),
     sources=[],chosen=null,generation=0,offset=0,busy=false,partial=false,books,chapters={};
 function collect(notes){
  var rows=[],offsetKey=0;
  partial=false;
  if(!books){
   books=JSON.parse(panel.getAttribute('data-books'));
   books.forEach(function(b){
    b[2].forEach(function(size,i){
     chapters['study-'+(++offsetKey)]={href:'/courses/'+b[0]+'/'+(i+1),size:size}
    });
    offsetKey++
   })
  }
  function add(id,type,title,body,date,limit){
   if(typeof body!=='string'||body.length>limit||!body.trim())return;
   rows.push({id:id,type:type,title:title.replace(/\s+/g,' ').trim(),body:body,date:date||0})
  }
  Object.keys(notes).forEach(function(k){
   if(k===key||!/^(?:study|close|topic|tutorial|sermon|seminary|nt)-/.test(k))return;
   var n=notes[k],check={},chapter=chapters[k];check[k]=n;
   if(!valid(check)){partial=true;return}
   if(n.sermon){
    if(!/^sermon-/.test(k))return;
    var s=n.sermon,title='Sermon · '+(s.title.trim()||s.passage.trim()||'Untitled');
    add(k+'-claim','sermon',title+' · Main thought',s.claim,n.date,1800);
    s.points.forEach(function(p,i){
     var line=title+' · Point '+(i+1)+(p.heading?' · '+p.heading:'')+(p.ref?' · '+p.ref:'');
     add(k+'-'+i,'sermon',line,p.notes,n.date,80000)
    })
   }else if(chapter&&chapter.href===n.href){
    var verse=/^[1-9]\d{0,2}$/.test(n.verse)&&+n.verse<=chapter.size?':'+n.verse:'';
    add(k,'chapter','Chapter study · '+n.title+verse,n.body,n.date,80000)
   }else if(k.indexOf('close-')===0){
    add(k,'close','Close reading · '+n.title,n.body,n.date,80000)
   }else if(/^(?:topic|tutorial|seminary|nt)-/.test(k)&&/^\/(?:topics|questions|seminary|new-testament)\//.test(n.href)){
    add(k,'note','Notebook note · '+n.title,n.body,n.date,80000)
   }
  });
  function local(id){
   try{return JSON.parse(localStorage.getItem('veymont-'+id))}
   catch(e){partial=true;return null}
  }
  var verses=local('entries');
  if(verses&&typeof verses==='object'&&!Array.isArray(verses))Object.keys(verses).forEach(function(k){
   var m=/^(0|[1-9]\d?):([1-9]\d{0,2}):([1-9]\d{0,2})$/.exec(k),b=m&&books[+m[1]],item=verses[k];
   if(!b||!item||!(b[2][+m[2]-1]>=+m[3]))return;
   var ref=(b[0]==='psalms'?'Psalm':b[1])+' '+m[2]+':'+m[3];
   add('verse-'+k,'note','Verse note · '+ref,item.note,typeof item.updated==='string'?Date.parse(item.updated):0,50000)
  });
  add('journal','journal','Journal · Commonplace book',local('journal'),0,120000);
  var total=+document.body.getAttribute('data-count');
  for(var i=1;i<=total;i++)add('lesson-'+i,'note','Seminar lesson '+i,local('response-'+i),0,20000);
  return rows
 }
 function text(s){return s.toLowerCase().replace(/[–—]/g,'-').replace(/\bpsalms\b/g,'psalm')}
 function results(at,focus){
  offset=at;
  var term=text(query.value.trim()),matches=sources.filter(function(r){
   return (!kind.value||kind.value===r.type)&&(!term||text(r.title).indexOf(term)>=0||text(r.body).indexOf(term)>=0)
  });
  var end=Math.min(matches.length,offset+4);
  count.textContent=(matches.length?(offset+1)+'–'+end+' of '+matches.length:
   sources.length?'No matches. Try another phrase or kind of writing.':'No writing to copy yet. Save a note or answer in this browser first.')+
   (partial?' Some local writing could not be opened.':'');
  previous.hidden=offset===0;next.hidden=end===matches.length;list.textContent='';
  matches.slice(offset,end).forEach(function(r){
   var item=el('article',''),open=el('button',r.title),start=term?Math.max(0,text(r.body).indexOf(term)-36):0;
   open.type='button';open.className='text-button';open.setAttribute('aria-label','Review '+r.title);
   open.onclick=function(){choose(r)};
   var sample=el('p',(start?'…':'')+r.body.slice(start,start+145)+(r.body.length>start+145?'…':''));
   sample.className='small';item.appendChild(open);item.appendChild(sample);list.appendChild(item)
  });
  if(focus&&list.firstChild)list.firstChild.firstChild.focus()
 }
 function load(){
  var ticket=++generation;
  list.textContent='';sources=[];previous.hidden=next.hidden=true;
  count.textContent='Opening saved writing…';
  all(function(notes){
   if(ticket!==generation||!panel.open)return;
   if(!notes||typeof notes!=='object'||Array.isArray(notes)||mergeFailed){
    count.textContent='Could not open this notebook. Keep a copy of your work before reloading.';return
   }
   sources=collect(notes).sort(function(a,b){return b.date-a.date});
   results(0)
  })
 }
 function choose(row){
  chosen=row;library.hidden=true;review.hidden=false;
  label.textContent='[From my notebook · '+row.title+']';
  clip.value=row.body;clip.focus();clip.setSelectionRange(0,0);clip.scrollTop=0;
  checkFit()
 }
 function reset(){
  chosen=null;review.hidden=true;library.hidden=false;
  clip.value=label.textContent=fit.textContent='';list.textContent='';sources=[]
 }
 function edited(){return chosen&&clip.value!==chosen.body.replace(/\r\n?/g,'\n')}
 function insertion(){
  // Insert after a selection. Never replace selected writing.
  var value=field.value,at=field.selectionEnd;
  if(typeof at!=='number'||at<0||at>value.length)at=value.length;
  if(/[\ud800-\udbff]/.test(value.charAt(at-1))&&/[\udc00-\udfff]/.test(value.charAt(at)))at++;
  var before=value.slice(0,at),after=value.slice(at);
  var left=!before||/\n\n$/.test(before)?'':/\n$/.test(before)?'\n':'\n\n';
  var right=!after||/^\n\n/.test(after)?'':/^\n/.test(after)?'\n':'\n\n';
  var copy=left+label.textContent+'\n'+clip.value+right;
  return {at:at,copy:copy,room:80000-value.length-copy.length}
 }
 function checkFit(){
  if(!chosen)return;
  var room=insertion().room,empty=!clip.value.trim();
  insert.disabled=busy||empty||room<0;
  var unit=Math.abs(room)===1?' character':' characters';
  fit.textContent=empty?'Write or select an excerpt first.':room<0?'Shorten the excerpt or paper by '+(-room)+unit+'.':
   (field.selectionStart!==field.selectionEnd?'The excerpt will follow your selection. ':'')+room+unit+' left after insertion.'
 }
 function apply(){
  if(!chosen||!panel.open||busy)return;
  checkFit();if(insert.disabled)return;
  if(unsaved||writing||field.disabled||record.disabled){
   fit.textContent='Wait for the paper to save. If saving failed, copy your work before reloading.';return
  }
  var ticket=++generation,original=field.value,copy=clip.value,item=chosen,part=insertion();
  busy=true;insert.disabled=true;fit.textContent='Checking the saved copies…';
  all(function(notes){
   if(ticket!==generation||!panel.open)return;
   busy=false;checkFit();
   if(!notes||typeof notes!=='object'||Array.isArray(notes)||mergeFailed){
    fit.textContent='The saved copies could not be checked. Your paper is unchanged.';return
   }
   if(unsaved||writing||record.disabled||field.value!==original||clip.value!==copy||insertion().at!==part.at){
    fit.textContent='Your writing or cursor changed. Check the insertion point and try again.';return
   }
   if(changed(notes[key])){
    fit.textContent='A newer paper exists. Copy your work before reloading. Nothing was inserted.';return
   }
   if(!collect(notes).some(function(row){
    return row.id===item.id&&row.title===item.title&&row.body===item.body&&row.date===item.date
   })){
    fit.textContent='This source changed or is unavailable. Choose it again to review the saved version.';return
   }
   if(field.setRangeText)field.setRangeText(part.copy,part.at,part.at,'end');
   else field.value=original.slice(0,part.at)+part.copy+original.slice(part.at);
   reset();panel.open=false;
   field.focus();field.setSelectionRange(part.at+part.copy.length,part.at+part.copy.length);
   // Use the ordinary save queue, including its transactional revision check.
   save()
  })
 }
 query.oninput=kind.onchange=function(){results(0)};
 previous.onclick=function(){results(Math.max(0,offset-4),true)};
 next.onclick=function(){results(offset+4,true)};
 clip.oninput=checkFit;
 get('paper-keep').onclick=function(){
  if(clip.selectionStart===clip.selectionEnd){fit.textContent='Select the part of the excerpt you want to keep.';clip.focus();return}
  clip.value=clip.value.slice(clip.selectionStart,clip.selectionEnd);clip.focus();checkFit()
 };
 get('paper-back').onclick=function(){
  if(edited()&&!window.confirm('Discard your edits to this excerpt? Your original writing will stay in place.'))return;
  busy=false;reset();load();query.focus()
 };
 insert.onclick=apply;
 field.onselect=field.onblur=checkFit;
 panel.ontoggle=function(){
  if(!panel.open){
   generation++;busy=false;
   if(!edited()){reset();query.value=kind.value=''}
  }else if(chosen)checkFit();
  else load()
 };
 window.addEventListener('beforeunload',function(e){if(edited()){e.preventDefault();e.returnValue=''}});
 panel.hidden=false
}
function selected(){
 if(!ev)return;
 var v=get('v'+ev.value);
 preview.textContent=v?v.querySelector('span').textContent:''
}
var paper=get('paper-sources');
// A copied source label does not itself satisfy the assignment.
function prose(){return paper?field.value.replace(/^\[From my notebook · .*\]$/gm,''):field.value}
function wordCount(){
 if(get('term-submit'))return prose().split(/\s+/).filter(w=>/\p{L}/u.test(w)).length;
 return (prose().match(/\S+/g)||[]).length
}
function printCopy(){print.textContent=paper?field.value:field.value+'\n'+later.value}
var print=el('p','');print.className='print-note';work.appendChild(print);
// An earlier judgment is part of this one notebook entry. Nothing is
// captured by default. It never becomes a second note, mark or sermon.
var earlier=null,comparison=get('judgment-tools');
function judgments(){
 var copy=get('judgment-copy'),question=get('judgment-question'),stamp=get('judgment-date');
 var panel=get('old-judgment'),keep=get('keep-judgment'),swap=get('swap-judgment'),forget=get('forget-judgment');
 var message=get('judgment-status'),busy=false;
 function draw(){
  keep.hidden=!!earlier;
  panel.hidden=!earlier;
  stamp.textContent=earlier?'Earlier copy · '+new Date(earlier.date).toLocaleString():'';
  copy.textContent=earlier?earlier.body:'';
  question.textContent=earlier&&earlier.later?'Question · '+earlier.later:'';
 }
 function update(action){
  if(busy)return;
  if(action==='keep'&&!field.value.trim()&&!later.value.trim()){
   message.textContent='Write your judgment or a question first.';
   field.focus();return
  }
  if(action==='forget'&&!window.confirm('Remove the earlier copy from this study? Your current writing will stay.'))return;
  var prior=earlier,now={body:field.value,later:later.value,date:Date.now()};
  busy=field.readOnly=later.readOnly=keep.disabled=swap.disabled=forget.disabled=true;
  earlier=action==='forget'?null:now;
  if(action==='swap'){field.value=prior.body;later.value=prior.later}
  message.textContent='Saving…';
  save(function(ok){
   busy=field.readOnly=later.readOnly=keep.disabled=swap.disabled=forget.disabled=false;
   if(!ok){
    earlier=prior;field.value=now.body;later.value=now.later;printCopy();
    message.textContent='The change could not be saved. Both versions are unchanged here. Check the notebook message above.';
    return
   }
   draw();
   panel.open=action==='swap';
   message.textContent=action==='keep'?'Earlier copy saved. Revise your writing above.':
    action==='swap'?'Versions swapped. You can swap them again.':'Earlier copy removed. Your current writing is unchanged.';
   if(action==='forget')keep.focus();else field.focus();
  })
 }
 keep.onclick=function(){update('keep')};
 swap.onclick=function(){update('swap')};
 forget.onclick=function(){update('forget')};
 comparison.hidden=false;draw();
}

var baseline=null,pending=[],writing=false,unsaved=false;
function changed(current){
 if(!current||!baseline)return Boolean(current)!==Boolean(baseline);
 if(JSON.stringify(current.earlier)!==JSON.stringify(baseline.earlier))return true;
 return ['date','body','later','verse','title','href'].some(function(prop){return current[prop]!==baseline[prop]})
}
function drain(){
 if(writing||!pending.length)return;
 var job=pending.shift();
 writing=true;
 writeRevision(key,job.entry,changed,function(status){
  writing=false;
  var ok=status==='saved';
  if(ok){
   baseline=job.entry;
   unsaved=Boolean(pending.length);
   if(!unsaved)saved.textContent='Saved on this device · '+wordCount()+' words'
  }else{
   unsaved=true;
   saved.textContent=status==='conflict'?
    'A newer copy of this study exists. Your text is still here. Copy it before reloading to see the saved version.':
    'Storage is full or unavailable. Copy your writing before leaving.'
  }
  if(job.then)job.then(ok);
  if(!ok){pending.splice(0).forEach(function(j){if(j.then)j.then(false)});return}
  drain()
 })
}
function save(then){
 selected();printCopy();
 var entry={title:name,href:location.pathname.replace(/\/$/,''),body:field.value,later:later.value,verse:ev?ev.value:'',date:Date.now()};
 if(comparison&&earlier)entry.earlier=earlier;
 saved.textContent='Saving…';unsaved=true;
 // Coalesce typing while a write is in flight. Keep explicit submit actions.
 if(!then&&pending.length&&!pending[pending.length-1].then)pending.pop();
 pending.push({entry:entry,then:then});drain()
}
window.addEventListener('beforeunload',function(e){
 if(unsaved){e.preventDefault();e.returnValue=''}
});
function initialize(data){
 baseline=data||null;
 if(data){field.value=data.body;later.value=data.later;if(ev)ev.value=data.verse;selected();printCopy()}
 if(comparison&&/^tutorial-[a-z-]+$/.test(key)){
  if(data&&data.earlier&&!validEarlier(data.earlier)){
   saved.textContent='The earlier copy is unreadable. Keep a backup before making further changes.';return
  }
  earlier=data&&data.earlier||null;
  judgments()
 }
 if(get('term-submit'))window.saveAcademicWriting=save;
 field.disabled=later.disabled=false;if(record)record.disabled=false;
 saved.textContent=data?'Saved on this device · '+wordCount()+' words':'Your writing saves in this browser as you type.';
 field.oninput=later.oninput=function(){save()};
 if(ev)ev.oninput=field.oninput;
 if(paper)paperSources(paper);
 var use=get('s-use');
 if(use)use.onclick=function(e){
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!field.value.trim())return;
  e.preventDefault();
  save(function(ok){if(ok)location.href=use.href})
 }
}
ready(function(){
 if(!db){all(function(notes){if(notes)initialize(notes[key]);else{initialize();saved.textContent='Storage is unavailable. Copy your writing before leaving.'}});return}
 var q=db.transaction('notes').objectStore('notes').get(key);
 q.onsuccess=function(){initialize(q.result)};
 q.onerror=function(){saved.textContent='Could not open this note. Reload the page.'}
});
if(record)record.onclick=function(){
 var msg=get('course-message'),verse=ev?Number(ev.value):0;
 if(ev&&(!/^[1-9]\d*$/.test(ev.value)||verse>+ev.getAttribute('data-max'))){msg.textContent='Choose a verse in this chapter for your evidence.';ev.focus();return}
 if(wordCount()<min){msg.textContent='Please write at least '+min+' words to mark this study complete.';field.focus();return}
 if(!ev){
  var lengths=step.getAttribute('data-lengths').split(','),citations={};
  prose().replace(/\b(\d{1,3}):(\d{1,3})\b/g,function(_,c,v){if(+v>0&&+v<=+lengths[+c-1])citations[Number(c)+':'+Number(v)]=true;return _});
  if(Object.keys(citations).length<2){msg.textContent='Include two distinct chapter and verse references from this book.';return}
 }
 record.disabled=true;msg.textContent='Saving your work…';
 save(function(ok){
  if(!ok){record.disabled=false;msg.textContent='Make a copy of your work and check browser storage.';return}
  post('advance',{number:number,verse:verse},function(r){
   record.disabled=false;
   if(!r.pass){msg.textContent=r.error||'Your writing is saved. Reconnect to finish this study.';return}
   if(token()!==r.pass){msg.textContent='Allow first-party cookies to record your place.';return}
   remember(r.done,r.pass);if(window.rememberStudy)window.rememberStudy(true);msg.textContent='';record.hidden=true;get('proceed').hidden=false;
   get('proceed').focus()
  })
 })
}
})();
