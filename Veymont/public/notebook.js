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
 // Reading shelves store references, never imported HTML or arbitrary URLs.
 window.validShelves=function(rows){
  if(!Array.isArray(rows)||rows.length>5000)return false;
  var seen=new Set();
  return rows.every(function(row){
   if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).length!==4||
      typeof row.id!=='string'||!/^(pg-[1-9]\d{0,6}(-p-\d{5,6})?|ext-[1-9]\d{0,6})$/.test(row.id)||
      typeof row.shelf!=='string'||row.shelf.length>80||!row.shelf||row.shelf.trim()!==row.shelf||
      typeof row.quote!=='string'||row.quote.length>1000||typeof row.locator!=='string'||row.locator.length>160)return false;
   var label=row.id+'/'+row.shelf;
   if(seen.has(label))return false;
   seen.add(label);return true
  })
 };
 (function(){
 const fields=['title','author','passage','body','notes'];
 const caps=[200,200,200,150000,30000];
 function valid(rows){
  const ids=new Set();
  return Array.isArray(rows)&&rows.length<=100&&rows.every(r=>{
   if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==7||
    typeof r.id!=='string'||!/^[a-z0-9-]{8,64}$/.test(r.id)||ids.has(r.id)||
    !Number.isSafeInteger(r.updated)||r.updated<1)return false;
   ids.add(r.id);
   return fields.every((k,i)=>typeof r[k]==='string'&&r[k].length<=caps[i]&&
    !r[k].includes('\0')&&(i>=3||!/[\n\r]/.test(r[k])));
  });
 }
 if(!window.validWriting)window.validWriting=valid;
 })();
 window.validInstitute=function(v){
  return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===3&&
   typeof v.title==='string'&&v.title.length<=180&&!/[\r\n\0]/.test(v.title)&&
   typeof v.body==='string'&&v.body.length<=80000&&!v.body.includes('\0')&&
   !!v.notes&&typeof v.notes==='object'&&!Array.isArray(v.notes)&&Object.keys(v.notes).length<=250&&
   Object.entries(v.notes).every(([id,n])=>/^[a-z0-9-]{1,100}$/.test(id)&&typeof n==='string'&&n.length<=8000&&!n.includes('\0'))
 };
 var deskKeys=['archive-bookmarks','course-record','dark','entries','folios','last','memory-history','path-pace','projects','read','size'];
 var keys=deskKeys.concat(['place','chapter','journal','study-location','collections','shelves','writing','close-location','guided','record','daily','academics','academic-plan','curriculum','four-years','independent','student','review','institute']);
 for(var i=1;i<=total;i++)keys.push('response-'+i);
 function deskData(){
  var data={};
  try{
   keys.forEach(function(k){
    var raw=localStorage.getItem('veymont-'+k);
    if(raw!==null)data[k]=JSON.parse(raw)
   });
   return data
  }catch(e){return null}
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
   if(key==='academics')return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,n])=>
    /^(?:(?:[1-9]|1[01])-(?:[1-9]|1[0-8])|s[1-6]-(?:[1-7]|1[78])|l[1-3]-(?:[1-9]|1[0-2]|17)|t(?:[1-9]\d?|1\d\d|2[0-5]\d|260)-(?:[1-5]|17)|b(?:[1-9]|1\d|2[0-7])-[12]|d(?:[1-9]|1[0-4])-1)$/.test(k)&&Number.isInteger(n)&&n>=1&&n<=(k.endsWith('-17')?(k.startsWith('t')?5:8):1));
   if(key==='student')return window.VeymontStudent?.valid(v)===true;
   if(key==='review')return window.VeymontReview?.valid(v)===true;
   if(key==='independent')return window.validIndependent?.(v)===true;
   if(key==='four-years')return window.validFourYears?.(v)===true;
   if(key==='curriculum')return !!v&&typeof v==='object'&&Object.keys(v).length===4&&['scripture','ministry','history'].includes(v.path)&&
    [1,2,3,4].includes(v.years)&&['any','weekdays'].includes(v.days)&&typeof v.start==='string'&&/^\d{4}-\d\d-\d\d$/.test(v.start)&&v.start>='1900-01-01'&&v.start<='9995-12-31'&&Number.isFinite(Date.parse(v.start))&&new Date(v.start).toISOString().slice(0,10)===v.start;
   if(key==='academic-plan')return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,a])=>
    /^(?:[1-9]|1[01])$/.test(k)&&Array.isArray(a)&&a.length===2&&typeof a[0]==='string'&&/^\d{4}-\d\d-\d\d$/.test(a[0])&&Number.isFinite(Date.parse(a[0]))&&[1,2,4].includes(a[1]));
   if(key==='daily')return window.dailyBible&&window.dailyBible.valid(v);
   if(key==='record')return window.validStudyRecord&&window.validStudyRecord(v);
   if(key==='guided')return v&&typeof v==='object'&&Object.keys(v).length===2&&Number.isInteger(v.last)&&v.last>0&&v.last<=9999&&v.lessons&&typeof v.lessons==='object'&&!Array.isArray(v.lessons)&&Object.keys(v.lessons).every(function(k){return /^[1-9]\d{0,3}$/.test(k)&&[1,2,3].indexOf(v.lessons[k])!==-1});
   if(key==='institute')return window.validInstitute(v);
   if(key==='writing')return window.validWriting(v);
   if(key==='shelves')return window.validShelves(v);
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
 // Files stay in memory. Only the two completion tokens go to the school.
 var generation=0,restoring=false;
 function snapshot(cb){
  function capture(studies){
   var data=deskData();
   if(data&&place()&&!data.place)data.place={done:done,pass:place()};
   if(!data||Object.keys(data).length&&!valid(data,keys)||
      window.studyArchive&&(!studies||!window.studyArchive.valid(studies)))return cb(null);
   cb({school:'Veymont',version:studies?3:2,data:data,studies:studies})
  }
  if(window.studyArchive)window.studyArchive.exportAll(capture);else capture(null)
 }
 function hasWork(file){
  return Object.keys(file.data).length>0||!!(file.studies&&(file.studies.place.done||Object.keys(file.studies.notes).length))
 }
 function download(file,safety,onRequest){
  var status=by('restore-status'),url,a;
  function requested(){
   status.textContent='Download requested. Keep the notebook file somewhere private.';
   if(onRequest)onRequest()
  }
  if(!file){status.textContent='The complete notebook could not be read. Keep this browser’s data and try again.';return false}
  if(!hasWork(file)){status.textContent='Your notebook is empty. Write a note before downloading a copy.';return false}
  try{
   var blob=new Blob([JSON.stringify(file,null,2)],{type:'application/json'});
   var name='Veymont-Notebook-'+(safety?'before-restore-':'')+new Date().toISOString().slice(0,10)+'.json';
   if(window.offerLocalFile){
    status.textContent='';
    window.offerLocalFile(by(safety?'restore-copy':'backup'),blob,name,safety?'recovery copy (JSON)':'private notebook (JSON)',requested);
    return true
   }
   url=URL.createObjectURL(blob);
   a=document.createElement('a');a.href=url;a.download=name;
   document.body.appendChild(a);a.click();
   requested();
   return true
  }catch(e){status.textContent='The download could not start. Check your browser’s download settings.';return false}
  finally{if(a)a.remove();if(url)setTimeout(function(){URL.revokeObjectURL(url)},30000)}
 }
 function backup(){
  var current=window.offerLocalFile&&window.offerLocalFile.begin();
  snapshot(function(file){if(!current||current())download(file,false)})
 }
 function same(a,b){return JSON.stringify(a)===JSON.stringify(b)}
 function mergeData(here,file){
  var result=Object.assign({},file,here);
  // A repeated exchange is idempotent. Keep the local date, pace, first
  // attempts and active seconds wherever both copies have the same key.
  ['entries','read','projects','course-record','memory-history','archive-bookmarks'].forEach(function(k){
   if(here[k]&&file[k])result[k]=Object.assign({},file[k],here[k])
  });
  if(file.institute&&here.institute){
   result.institute={...here.institute,notes:{...file.institute.notes,...here.institute.notes}};
   if(!here.institute.title&&!here.institute.body){
    result.institute.title=file.institute.title;
    result.institute.body=file.institute.body;
   }
  }
  if(file.student&&here.student)result.student=window.VeymontStudent.join(here.student,file.student);
  if(file.review&&here.review)result.review=window.VeymontReview.merge(here.review,file.review);
  if(file.independent&&here.independent)result.independent=window.combineIndependent(file.independent,here.independent);
  if(file['four-years']&&here['four-years'])result['four-years']=window.combineFourYears(file['four-years'],here['four-years']);
  if(file.academics&&here.academics){
   result.academics={...here.academics};
   for(const [k,n] of Object.entries(file.academics))result.academics[k]=Math.max(n,result.academics[k]||0)
  }
  if(file['academic-plan']&&here['academic-plan'])result['academic-plan']={...file['academic-plan'],...here['academic-plan']};
  if(file.daily&&here.daily)result.daily={pace:here.daily.pace,done:Object.assign({},file.daily.done,here.daily.done)};
  if(file.guided&&here.guided){
   var lessons=Object.assign({},here.guided.lessons);
   Object.keys(file.guided.lessons).forEach(function(k){lessons[k]=Math.max(lessons[k]||0,file.guided.lessons[k])});
   result.guided={last:here.guided.last,lessons:lessons}
  }
  if(here.record&&file.record)result.record={
   days:Object.assign({},file.record.days,here.record.days),lessons:Object.assign({},file.record.lessons,here.record.lessons),
   recent:here.record.recent,paused:here.record.paused
  };
  if(here.writing&&file.writing){
   var docs=here.writing.slice();
   file.writing.forEach(function(doc){
    var id=doc.id,n=0;
    while(docs.some(function(d){return d.id===id})){
     if(docs.some(function(d){return d.id===id&&['title','author','passage','body','notes'].every(function(k){return doc[k]===d[k]})}))return;
     id=doc.id.slice(0,50)+'-copy-'+(++n)
    }
    docs.push(Object.assign({},doc,{id:id}))
   });
   result.writing=docs
  }
  ['collections','shelves','folios'].forEach(function(key){
   if(!file[key]||!here[key])return;
   function label(item){return key==='shelves'?item.id+'/'+item.shelf:item.title.toLowerCase()}
   var seen=new Set(here[key].map(label));
   result[key]=here[key].concat(file[key].filter(function(item){
    var id=label(item);if(seen.has(id))return false;seen.add(id);return true
   }))
  });
  return result
 }
 function displayCounts(here,file){
  var body=by('restore-counts');
  body.textContent='';
  function row(title,get){
   var a=get(here),b=get(file);
   if(!a&&!b)return;
   var tr=document.createElement('tr');
   [title,a,b].forEach(function(value,i){
    var cell=document.createElement(i?'td':'th');
    if(!i)cell.scope='row';cell.textContent=String(value);tr.appendChild(cell)
   });
   body.appendChild(tr)
  }
  function count(list){return Object.keys(list||{}).length}
  function notes(f){return f.studies?f.studies.notes:{}}
  function sermons(f){return Object.keys(notes(f)).filter(function(k){return k.indexOf('sermon-')===0}).length}
  row('Daily chapters',function(f){return count(f.data.daily&&f.data.daily.done)});
  row('Subject lessons, exams and papers',function(f){return count(f.data.academics)});
  row('Study calendar, chapter marks and exam history',function(f){return f.data.student?1:0});
  row('Optional review subjects and practice dates',function(f){return count(f.data.review&&f.data.review.subjects)});
  row('Independent diploma results and private papers',function(f){return f.data.independent?1:0});
  row('Four-year course record and writing',function(f){return f.data['four-years']?1:0});
  row('Living School schedule',function(f){return f.data.curriculum?1:0});
  row('Subject schedules',function(f){return count(f.data['academic-plan'])});
  row('Short lessons completed',function(f){return Object.values(f.data.guided&&f.data.guided.lessons||{}).filter(function(n){return n===3}).length});
  row('Chapter and paper marks',function(f){return f.studies?f.studies.place.done:0});
  row('Seminar marks',function(f){return f.data.place?f.data.place.done:0});
  row('Studies and papers',function(f){return count(notes(f))-sermons(f)});
  row('Sermons',sermons);
  row('Saved verses',function(f){return count(f.data.entries)});
  row('Seminar responses',function(f){return Object.keys(f.data).filter(function(k){return k.indexOf('response-')===0&&f.data[k]}).length});
  row('Commonplace entries',function(f){return f.data.journal?1:0});
  row('Historical research drafts',function(f){return f.data.institute?1:0});
  row('Writing desk documents',function(f){return count(f.data.writing)});
  row('Collections and shelf items',function(f){return count(f.data.collections)+count(f.data.shelves)});
  row('Days with recorded time',function(f){return count(f.data.record&&f.data.record.days)});
  row('Practice records',function(f){return count(f.data.record&&f.data.record.lessons)});
  var current=notes(here),incoming=notes(file);
  var changed=Object.keys(incoming).filter(function(k){return current[k]&&!same(current[k],incoming[k])}).length;
  var absent=Object.keys(current).filter(function(k){return !incoming[k]}).length;
  by('restore-conflicts').textContent=file.studies?
   'Studies and sermons with different versions · '+changed+'. Only in this browser · '+absent+'. Use “Compare a file” below to review individual drafts.':
   'This older file has no course manuscripts. Studies and sermons in this browser will stay in place.'
 }
 function closePreview(message){
  generation++;restoring=false;
  by('file').disabled=false;by('restore-preview').hidden=true;
  ['counts','source','effect','conflicts','reminder'].forEach(function(id){by('restore-'+id).textContent=''})
  by('restore-apply').onclick=by('restore-copy').onclick=by('restore-mode').onchange=by('restore-cancel').onclick=null;
  by('restore-status').textContent=message||''
 }
 function restore(file){
  if(restoring)return;
  closePreview();
  var serial=generation;
  function fail(){if(serial===generation)closePreview('This file could not be restored. Choose a Veymont notebook backup.')}
  if(!file||file.size>160000000){fail();return}
  var reader=new FileReader();reader.onerror=fail;
  reader.onload=function(){
   if(serial!==generation)return;
   var obj;try{obj=JSON.parse(reader.result)}catch(e){fail();return}
   if(!obj){fail();return}
   var modern=obj.school==='Veymont'&&obj.version===3;
   if(modern&&(!window.studyArchive||!window.studyArchive.valid(obj.studies))){fail();return}
   var full=modern||obj.school==='Veymont'&&obj.version===2;
   var data=full?obj.data:obj.version===1&&obj.entries&&obj.read?{entries:obj.entries,read:obj.read}:obj.school==='Veymont Desk'?obj.data:null;
   var studiesOnly=modern&&data&&typeof data==='object'&&!Array.isArray(data)&&Object.keys(data).length===0&&
    (obj.studies.place.done>0||Object.keys(obj.studies.notes).length>0);
   if(!valid(data,full?keys:deskKeys)&&!studiesOnly){fail();return}
   snapshot(function(prior){
    if(serial!==generation)return;
    if(!prior){closePreview('This browser’s full notebook could not be read. No changes were made.');return}
    var incoming={data:data,studies:modern?obj.studies:null},hasCurrent=hasWork(prior),copied=false;
    var panel=by('restore-preview'),mode=by('restore-mode'),copy=by('restore-copy'),apply=by('restore-apply'),cancel=by('restore-cancel'),reminder=by('restore-reminder');
    var priorPass=place(),priorCount=priorPass?(prior.data.place||{}).done:0;
    if((prior.data.place&&prior.data.place.pass||'')!==priorPass){closePreview('Reload the page to check your current place first.');return}
    displayCounts(prior,incoming);
    by('restore-source').textContent=(modern?'Notebook · version 3':full?'Earlier notebook · version 2':'Scripture Desk')+' · '+(file.name||'Selected file');
    mode.value=hasCurrent?'combine':'replace';
    mode.disabled=cancel.disabled=false;
    function explain(){
     var add=mode.value==='combine';
     by('restore-effect').textContent=add?
      'Add missing pages and combine completed lessons. Keep your current writing, reading dates and practice counts when the two copies overlap.':
      modern?'Replace this browser’s notebook, including its writing and progress. Anything missing from the file will be removed.':
      'Replace only the categories present in this older file. Your other records will stay in place.';
     if(prior.data.record&&prior.data.record.paused)by('restore-effect').textContent+=' Recording will stay paused.';
     copy.hidden=!hasCurrent||copied;
     apply.textContent=add?'Add missing work':'Restore from backup';
     apply.disabled=hasCurrent&&!copied;
     reminder.textContent=apply.disabled?'Download your current notebook first so you can undo this change.':
      copied?'Check that the recovery copy has finished downloading before continuing.':'Review the file before continuing.'
    }
    mode.onchange=explain;explain();
    copy.onclick=function(){
     if(!download(prior,true,function(){
      if(serial!==generation)return;
      copied=true;explain();apply.focus()
     }))reminder.textContent='The recovery copy could not be downloaded. No changes were made.'
    };
    cancel.onclick=function(){closePreview('Restore cancelled. Your notebook is unchanged.');by('file').focus()};
    panel.hidden=false;by('restore-title').focus();
    apply.onclick=function(){
     if(serial!==generation||restoring||apply.disabled||hasCurrent&&!copied)return;
     var combine=mode.value==='combine';
     var next=combine?mergeData(prior.data,data):Object.assign({},data);
     if(prior.data.record&&prior.data.record.paused){
      next.record=Object.assign({days:{},lessons:{},recent:''},next.record||(!modern&&prior.data.record)||{},{paused:true})
     }
     if(Object.keys(next).length&&!valid(next,keys)){closePreview('These records cannot be combined. Your notebook is unchanged.');return}
     if(!confirm(combine?'Add missing work while keeping your current writing?':modern?'Replace this notebook with the selected backup?':'Replace the records included in this older file?'))return;
     restoring=true;by('file').disabled=apply.disabled=mode.disabled=cancel.disabled=true;
     reminder.textContent='Checking your current notebook…';
     var fields=modern?keys:Object.keys(data);
     var changed=[],stale=false;
     function rollback(){
      var ok=true;
      changed.reverse().forEach(function(k){
       try{
        var name='veymont-'+k;
        if(localStorage.getItem(name)!==JSON.stringify(next[k])&&!(next[k]===undefined&&localStorage.getItem(name)===null)){ok=false;return}
        if(prior.data[k]===undefined)localStorage.removeItem(name);
        else localStorage.setItem(name,JSON.stringify(prior.data[k]))
       }catch(e){ok=false}
      });
      function finish(verified){
       if(!ok||!verified){closePreview('Check your downloaded copy. Some previous records could not be restored.');return}
       closePreview(stale?'Your notebook changed. Choose the file again to compare the latest copy.':
        'Restore stopped. Check your file, connection and browser storage, then compare again.')
      }
      if(full&&place()!==priorPass)post('restore',{pass:priorPass,done:priorCount},function(r){finish(r.done===priorCount&&place()===priorPass)});
      else finish(true)
     }
     function commit(){
      try{
       if(!same(deskData(),prior.data)){stale=true;return false}
       fields.forEach(function(k){
        if(same(next[k],prior.data[k]))return;
        if(next[k]===undefined)localStorage.removeItem('veymont-'+k);
        else localStorage.setItem('veymont-'+k,JSON.stringify(next[k]));
        changed.push(k)
       });
       return true
      }catch(e){return false}
     }
     function complete(ok){
      if(!ok){rollback();return}
      try{sessionStorage.setItem('veymont-restored',combine?'combined':'restored')}catch(e){}
      location.reload()
     }
     function store(){
      if(!modern){complete(commit());return}
      var studies={place:incoming.studies.place,notes:combine?Object.assign({},incoming.studies.notes,prior.studies.notes):incoming.studies.notes};
      window.studyArchive.restore(studies,prior.studies,combine,commit,complete)
     }
     if(place()!==priorPass||!same(deskData(),prior.data)){
      closePreview('Your notebook changed. Choose the file again to compare the latest copy.');return
     }
     if(!full||!modern&&!data.place){store();return}
     var request={pass:data.place?data.place.pass:'',done:data.place?data.place.done:0};
     if(combine)request.combine=true;
     post('restore',request,function(r){
      var result=combine?r:request;
      if(!Number.isInteger(r.done)||r.done!==result.done||place()!==result.pass){rollback();return}
      if(result.done)next.place={done:result.done,pass:result.pass};
      store()
     })
    }
   })
  };
  reader.readAsText(file)
 }
 if(by('journal')){
  note(by('journal'),'journal');
  try{
   var notice=sessionStorage.getItem('veymont-restored');
   if(notice){
    by('restore-status').textContent=notice==='combined'?'Missing work added. Your existing writing is unchanged.':'Notebook restored. Review your work below.';
    sessionStorage.removeItem('veymont-restored')
   }
  }catch(e){}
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
