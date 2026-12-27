/* Legacy browsers require a catch binding, including for recoverable storage failures. */
/* eslint @typescript-eslint/no-unused-vars: ["error", {"caughtErrors": "none"}] */
(function(){
 'use strict';
 function by(id){return document.getElementById(id)}
 var storage=by('storage'), total=+document.body.getAttribute('data-count'), done=+document.body.getAttribute('data-done');
 function warning(s){storage.hidden=false;storage.textContent=s}
 var unavailable='Storage is unavailable. Copy your writing somewhere safe before leaving this page.';
 function read(name,fallback){
  try{var raw=localStorage.getItem('veymont-'+name);if(raw!==null)return JSON.parse(raw)}
  catch(e){warning(unavailable)}
  return fallback
 }
 function write(name,value){
  try{localStorage.setItem('veymont-'+name,JSON.stringify(value));return true}
  catch(e){warning(unavailable);return false}
 }
 function post(url,data,callback){
  var r=new XMLHttpRequest();
  r.open('POST','/school/'+url,true);
  r.setRequestHeader('Content-Type','application/json');
  r.timeout=15000;
  r.onload=function(){var obj;try{obj=JSON.parse(r.responseText)}catch(e){}callback(obj||{})};
  r.onerror=r.ontimeout=function(){callback({})};r.send(JSON.stringify(data))
 }
 function place(){var m=document.cookie.match(/(?:^|;\s*)vm_place=([a-f0-9]{32}|x[a-f0-9]{9})(?:;|$)/);return m?m[1]:''}
 function savePlace(n,pass){return write('place',{done:n,pass:pass})}
 var old=read('place',null),openedPass=place();
 // Refresh a restored browser history page after the student has advanced.
 window.addEventListener('pageshow',function(e){
  if(e.persisted&&(openedPass!==place()||read('place',{done:0}).done!==done))location.reload()
 });
 if(old&&old.done>done&&old.pass!==place()){
  post('restore',{pass:old.pass,done:old.done},function(result){
   if(result.done===old.done&&place()===old.pass)location.reload();
   else warning('Allow cookies for Veymont to reopen your saved place. Your writing is still in this browser.')
  })
 }else if(done&&place())savePlace(done,place());
 function note(box,key){
  box.value=read(key,'');
  var baseline=box.value;
  var copy=document.createElement('p');copy.className='print-note';copy.textContent=box.value;box.parentNode.insertBefore(copy,box.nextSibling);
  function save(){
   copy.textContent=box.value;
   var words=box.value.match(/\S+/g);
   if(read(key,'')!==baseline){
    by('saved').textContent='A newer copy exists. Copy your writing before reloading. This version has not been saved.';return
   }
   if(write(key,box.value)){
    baseline=box.value;
    by('saved').textContent='Saved in this browser. Word count '+(words?words.length:0)+'.'
   }else by('saved').textContent=unavailable
  }
  box.oninput=save;box.onchange=save;
  window.addEventListener('storage',function(ev){if(ev.key==='veymont-'+key&&ev.newValue!==JSON.stringify(box.value))warning('This note changed in another tab. Copy your text before reloading.')})
 }
 if(by('chapter'))write('chapter',{url:location.pathname,name:by('chapter').textContent});
 if(by('lastchapter')){
  var c=read('chapter',null);
  if(c&&/^\/bible\/[a-z0-9-]+\/[0-9]+$/.test(c.url)){var v=Number(c.verse),z=Number(c.last),range=Number.isInteger(v)&&v>0&&v<=176?String(v)+(Number.isInteger(z)&&z>v&&z<=176?'-'+z:''):'';
   by('lastchapter').href=c.url+(range?'#v'+range:'');by('lastchapter').textContent='Return to '+c.name+(range?':'+range.replace('-','–'):'');by('lastchapter').hidden=false}
 }
 if(by('lesson')){
  var n=+by('lesson').getAttribute('data-id'),box=by('reflection'),form=by('check'),feedback=by('feedback');
  note(box,'response-'+n);
  form.onsubmit=function(event){
   event.preventDefault();
   var minimum=n===total?300:5;
   if(box.value.trim().split(/\s+/).length<minimum){
    by('saved').textContent=n===total?'Write at least 300 words for your finished commentary.':'Write at least five words from your observations before checking your reading.';
    box.focus();return
   }
   var choice=form.querySelector('input:checked');if(!choice)return;
   var button=form.querySelector('button');button.disabled=true;feedback.textContent='Checking your reading…';
   post('check',{lesson:n,choice:+choice.value},function(r){
    button.disabled=false;
    if(r.ok===false){feedback.textContent='Take another look at the passage and try again. Pay close attention to who is speaking and what the question asks.';return}
    if(!r.ok){feedback.textContent=r.error||'The check could not reach the school. Check your connection and try again.';return}
    savePlace(r.done,r.pass);
    feedback.textContent=r.why;form.hidden=true;by('finish').hidden=false;
    if(place()!==r.pass)warning('Your reading is correct. Enable first-party cookies to keep your progress.');
    by('finish').querySelector('a').focus()
   })
  }
 }
 var deskKeys=['archive-bookmarks','course-record','dark','entries','folios','last','memory-history','path-pace','projects','read','size'];
 var keys=deskKeys.concat(['place','chapter','journal','study-location','collections','close-location','guided','record','daily']);
 for(var i=1;i<=total;i++)keys.push('response-'+i);
 function deskData(){
  var data={};for(var j=0;j<keys.length;j++){var x=read(keys[j],null);if(x!==null)data[keys[j]]=x}return data
 }
 function backup(){
  if(window.studyArchive)window.studyArchive.exportAll(function(studies){
   if(!studies){by('restore-status').textContent='The study notes could not be opened. No file was saved.';return}
   download(studies)
  });else download(null)
 }
 function download(studies){
  var data=deskData();if(place()&&!data.place)data.place={done:done,pass:place()};if(!Object.keys(data).length&&(!studies||!studies.place.done&&!Object.keys(studies.notes).length)){by('restore-status').textContent='Your notebook is empty. Write a note before downloading a copy.';return}
  var url=URL.createObjectURL(new Blob([JSON.stringify({school:'Veymont',version:studies?3:2,data:data,studies:studies},null,2)],{type:'application/json'}));
  var a=document.createElement('a');a.href=url;a.download='Veymont-Notebook-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},30000)
 }
 function valid(data,allowed){
  if(!data||typeof data!=='object'||Array.isArray(data))return false;
  var props=Object.keys(data);if(!props.length)return false;
  return props.every(function(key){
   if(allowed.indexOf(key)===-1)return false;
   var v=data[key];
   // A prefix of finished lessons uses its old token, never a sparse mask.
   if(key==='place')return v&&typeof v.pass==='string'&&/^(?:[a-f0-9]{32}|x[a-f0-9]{9})$/.test(v.pass)&&!/^xf*[137]?0*$/.test(v.pass)&&typeof v.done==='number'&&v.done%1===0&&v.done>0&&v.done<=total;
   if(key==='journal'||key.indexOf('response-')===0)return typeof v==='string'&&v.length<=(key==='journal'?120000:20000);
   if(key==='size'||key==='path-pace')return typeof v==='number';
   if(key==='dark')return typeof v==='boolean';
   if(key==='daily')return window.dailyBible&&window.dailyBible.valid(v);
   if(key==='record')return window.validStudyRecord&&window.validStudyRecord(v);
   if(key==='guided')return v&&typeof v==='object'&&Object.keys(v).length===2&&Number.isInteger(v.last)&&v.last>0&&v.last<=9999&&v.lessons&&typeof v.lessons==='object'&&!Array.isArray(v.lessons)&&Object.keys(v.lessons).every(function(k){return /^[1-9]\d{0,3}$/.test(k)&&[1,2,3].indexOf(v.lessons[k])!==-1});
   if(key==='collections')return window.studyArchive&&window.studyArchive.validCollections(v);
   if(key==='close-location')return typeof v==='string'&&/^\/close-reading\/[a-z0-9-]+\/[1-9]\d{0,2}(?:\/[1-4])?$/.test(v);
   if(key==='study-location')return v&&typeof v.name==='string'&&v.name.length<=120&&typeof v.url==='string'&&/^\/courses\/[a-z0-9-]+\/(?:[1-9]\d{0,2}|paper)$/.test(v.url);
   if(key==='chapter')return v&&typeof v.name==='string'&&typeof v.url==='string';
   if(key==='last')return Array.isArray(v)&&v.length===2&&typeof v[0]==='number'&&typeof v[1]==='number';
   if(key==='memory-history')return v&&typeof v==='object'&&Object.keys(v).every(function(k){return /^[A-Za-z0-9 ]+ [0-9]+:[0-9]+$/.test(k)&&v[k]&&typeof v[k].attempts==='number'});
   if(key==='folios')return Array.isArray(v)&&v.every(function(row){return row&&typeof row.title==='string'&&Array.isArray(row.references)&&row.references.every(function(t){return typeof t==='string'})});
   if(!v||typeof v!=='object'||Array.isArray(v))return false;
   return Object.keys(v).every(function(k){
    if(!/^\d+(:\d+){0,2}$/.test(k))return false;
    if(key==='read')return v[k]===true;
    if(key==='archive-bookmarks')return typeof v[k]==='number';
    return v[k]&&typeof v[k]==='object'&&(!v[k].note||typeof v[k].note==='string')
   })
  })
 }
 function restore(file){
  var status=by('restore-status');
  function fail(){status.textContent='This file could not be restored. Choose a Veymont notebook backup.'}
  if(!file||file.size>160000000){fail();return}
  var reader=new FileReader();reader.onerror=fail;
  reader.onload=function(){
   var obj;try{obj=JSON.parse(reader.result)}catch(e){fail();return}
   if(!obj){fail();return}
   var modern=obj.school==='Veymont'&&obj.version===3;
   if(modern&&(!window.studyArchive||!window.studyArchive.valid(obj.studies))){fail();return}
   var full=modern||obj.school==='Veymont'&&obj.version===2;
   var data=full?obj.data:obj.version===1&&obj.entries&&obj.read?{entries:obj.entries,read:obj.read}:obj.school==='Veymont Desk'?obj.data:null;
   var fields=full?keys:deskKeys;
   var studiesOnly=modern&&data&&typeof data==='object'&&!Array.isArray(data)&&Object.keys(data).length===0&&
    (obj.studies.place.done>0||Object.keys(obj.studies.notes).length>0);
   if(!valid(data,fields)&&!studiesOnly){fail();return}
   if(!confirm(full?'Replace this browser’s notebook and study records with the selected copy? Download your current notebook first if you need it.':'Import Scripture Desk records? Existing records in the imported categories will be replaced. Course notes will stay in place.'))return;
   var prior=deskData(),priorPass=place();
   var priorCount=prior.place&&prior.place.pass===priorPass?prior.place.done:priorPass?done:0;
   function apply(newData){
    fields.forEach(function(key){
     if(Object.prototype.hasOwnProperty.call(newData,key))localStorage.setItem('veymont-'+key,JSON.stringify(newData[key]));
     else if(full||Object.prototype.hasOwnProperty.call(data,key))localStorage.removeItem('veymont-'+key)
    })
   }
   function commit(){
    try{
     apply(data);
     if(modern)window.studyArchive.restore(obj.studies,function(success){
      if(success)location.reload();
      else{
       try{apply(prior)}catch(e){warning('Could not restore the previous notes. Keep your downloaded copy.')}
       post('restore',{pass:priorPass,done:priorCount},fail)
      }
     });else location.reload()
    }
    catch(e){
     try{apply(prior)}catch(ignore){}
     if(full)post('restore',{pass:priorPass,done:priorCount},function(){});
     status.textContent='Could not store this notebook. Check your available browser storage.'
    }
   }
   if(full)post('restore',{pass:data.place?data.place.pass:'',done:data.place?data.place.done:0},function(r){
    if(r.done===(data.place?data.place.done:0)&&place()===(data.place?data.place.pass:''))commit();else fail()
   });else commit()
  };
  reader.readAsText(file)
 }
 if(by('journal')){
  note(by('journal'),'journal');
  by('backup').onclick=backup;
  by('file').onchange=function(){restore(this.files[0]);this.value=''};
  var list=by('entries'),any=false;
  for(var j=1;j<=total;j++){
   var value=read('response-'+j,'');if(!value)continue;
   if(!any)list.textContent='';any=true;
   var section=document.createElement('section'),link=document.createElement('a'),p=document.createElement('p');
   link.textContent='Course '+Math.ceil(j/3)+' · Lesson '+((j-1)%3+1);
   link.href='/lesson/'+j;
   p.textContent=value;section.appendChild(link);section.appendChild(p);list.appendChild(section)
  }
 }
})();
