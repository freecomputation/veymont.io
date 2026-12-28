// Local, self-directed work. The marking endpoint receives choices only.
(function(){
 'use strict';
 const key='veymont-four-years',base='/curriculum',by=id=>document.getElementById(id);
 const page=by('four-year'),start=by('fm-start');
 const all=(sel,root=document)=>Array.from(root.querySelectorAll(sel));
 const empty=()=>({version:1,marks:{},work:{},results:{},drafts:{},term:0});
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const entries=(o,check)=>obj(o)&&Object.entries(o).every(([k,v])=>check(k,v));
 const bounded=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 const validForm=n=>bounded(n,5)||bounded(n,1999999)&&n>1000000;
 const workId=k=>/^[upy][1-9]\d?$/.test(k)&&+k.slice(1)<={u:36,p:12,y:4}[k[0]];
 const enough=(k,v)=>typeof v==='string'&&(v.match(/\S+/g)||[]).length>=(k[0]==='u'?20:50);
 const length=y=>+y===5?24:12;
 function valid(o){
  return obj(o)&&o.version===1&&Object.keys(o).length===6&&bounded(o.term,12)&&
   entries(o.work,(k,v)=>workId(k)&&typeof v==='string'&&v.length<=(k[0]==='u'?12000:60000)&&!v.includes('\0'))&&
   entries(o.marks,(k,v)=>v===true&&(/^w[1-9]\d{0,2}$/.test(k)&&+k.slice(1)<=144||workId(k)&&enough(k,o.work[k])))&&
   entries(o.results,(k,r)=>/^[1-5]$/.test(k)&&obj(r)&&Object.keys(r).length===5&&bounded(r.count,1000000)&&r.count>0&&
    bounded(r.best,length(k))&&bounded(r.last,r.best)&&validForm(r.form)&&Number.isSafeInteger(r.date)&&r.date>0&&r.date<8640000000000000)&&
   entries(o.drafts,(k,v)=>/^[1-5]-(?:[0-5]|1\d{6})$/.test(k)&&validForm(+k.slice(2))&&Array.isArray(v)&&v.length===length(k[0])&&v.every(a=>typeof a==='number'&&bounded(a+1,4)));
 }
 window.validFourYears=valid;
 // An exam is recorded in two places. Remove only this program's attempts
 // from the local transcript, retaining the calendar and other courses.
 window.veymontClearProgram=(program,expected)=>{
  if(program!==key&&program!=='veymont-independent')throw Error('Unknown program');
  const historyKey='veymont-student',previous=localStorage.getItem(historyKey);
  let updated=previous;
  if(previous!==null){
   const student=JSON.parse(previous);
   if(!window.VeymontStudent?.valid(student))throw Error('Check student record');
   const keep=student.history.filter(h=>h.id.startsWith('year-')!==(program===key));
   if(keep.length!==student.history.length)updated=JSON.stringify({...student,history:keep});
  }
  if(localStorage.getItem(program)!==expected||localStorage.getItem(historyKey)!==previous)throw Error('Record changed');
  if(updated!==previous)localStorage.setItem(historyKey,updated);
  try{localStorage.removeItem(program)}
  catch(error){
   if(updated!==previous&&localStorage.getItem(historyKey)===updated)localStorage.setItem(historyKey,previous);
   throw error;
  }
 };
 window.combineFourYears=(file,local)=>{
  const result={...local,work:{...file.work,...local.work},marks:{...file.marks,...local.marks},
   drafts:{...file.drafts,...local.drafts},results:{...file.results,...local.results}};
  for(const [k,text] of Object.entries(local.work)){
   if(text!==file.work[k]&&!local.marks[k])delete result.marks[k];
  }
  for(const [k,r] of Object.entries(file.results)){
   const previous=local.results[k];
   if(previous)result.results[k]={...(r.date>previous.date?r:previous),count:Math.max(r.count,previous.count),best:Math.max(r.best,previous.best)};
  }
  return result;
 };
 // Both examination clients use the same ranked, section-specific
 // recommendations. Only subject IDs go into the academic history.
 window.veymontReviewPlan=(box,result)=>{
  const groups=new Map();
  for(const [i,q] of result.review.entries()){
   if(q.ok)continue;
   const href=q.practice||q.unit;
   if(!groups.has(href))groups.set(href,{title:q.title||q.ref?.text||'Review this lesson',href,items:[]});
   groups.get(href).items.push(i+1);
  }
  if(!groups.size)return;
  const intro=document.createElement('h3'),list=document.createElement('ol');
  intro.textContent=result.passed?'For further study':'Before your next attempt';
  for(const g of [...groups.values()].sort((a,b)=>b.items.length-a.items.length)){
   const li=document.createElement('li'),a=document.createElement('a');
   a.textContent=g.title;a.href=g.href;a.target='_blank';a.rel='noopener';
   li.append(a,' · '+(g.items.length===1?'Question ':'Questions ')+g.items.join(', '));list.append(li);
  }
  const note=document.createElement('p');
  note.textContent='Start with the first reading. Compare your choice with the explanation for each listed question. Review opens in a new tab.';
  const record=document.createElement('a');record.href='/my-study/portal#review';record.textContent='My review subjects';
  box.append(intro,note,list,record);
 };
 if(!page&&!start)return;
 const notice=by('fm-status'),form=by('fm-exam');
 let raw,state=empty(),locked=false;
 function warn(message){if(notice)notice.textContent=message}
 function load(){
  try{
   raw=localStorage.getItem(key);
   const data=raw===null?empty():JSON.parse(raw);
   if(!valid(data))throw Error();
   state=data;
  }catch{
   locked=true;
   warn('Local records are unavailable. Keep a separate copy of your work. Reading and examination feedback remain open.');
  }
 }
 load();
 function save(){
  if(locked)return false;
  try{
   if(localStorage.getItem(key)!==raw){
    locked=true;warn('The record changed in another tab. Copy your writing and reload to continue.');return false;
   }
   if(!valid(state))throw Error();
   const json=JSON.stringify(state);
   localStorage.setItem(key,json);raw=json;warn('');return true;
  }catch{warn('Changes have not been saved. Download a copy of your writing and check browser storage.');return false}
 }
 const range=n=>Array.from({length:n},(_,i)=>i);
 const weeks=t=>range(12).filter(i=>state.marks['w'+((t-1)*12+i+1)]).length;
 const units=t=>range(3).filter(i=>state.marks['u'+((t-1)*3+i+1)]).length;
 const done=t=>weeks(t)===12;
 const passed=y=>(state.results[y]?.best||0)*10>=length(y)*9;
 const standing=y=>range(3).every(i=>done((y-1)*3+i+1))&&passed(y);
 const target=y=>base+(+y===5?'/final':'/'+y+'/exam');
 function examUrl(y){
  const open=Object.keys(state.drafts).find(id=>+id[0]===y);
  return target(y)+(open?'?form='+open.slice(2):'');
 }
 function nextTerm(t){
  const y=Math.ceil(t/3),term=(t-1)%3+1,url=base+'/'+y+'/'+term,lead='Year '+y+' · Term '+term+' · ';
  for(let i=0;i<3;i++){
   const u=(t-1)*3+i+1;
   for(let j=1;j<=4;j++){
    const w=(u-1)*4+j;
    if(!state.marks['w'+w])return [url+'#week-'+w,lead+'Week '+(i*4+j)];
   }

  }

 }
 function next(){
  const t=state.term;
  if(t&&!done(t))return nextTerm(t);
  for(let y=1;y<=4;y++){
   for(let i=1;i<=3;i++){
    const pending=nextTerm((y-1)*3+i);
    if(pending)return pending;
   }

   if(!passed(y))return [examUrl(y),'Year '+y+' examination'];
  }
  return passed(5)?[base+'/level/1','Review diploma progress']:[examUrl(5),'Comprehensive examination'];
 }
 function refresh(){
  for(const el of all('[data-mark]'))el.hidden=!state.marks[el.dataset.mark];
  for(const el of all('[data-exam-link]'))el.href=examUrl(+el.dataset.examLink);
  for(const el of all('[data-term]')){
   const t=+el.dataset.term;
   el.textContent=done(t)?'· Complete':'· '+weeks(t)+'/12 weeks · '+units(t)+' optional exercises reviewed';
  }
  for(const el of all('[data-standing]')){
   const y=+el.dataset.standing,n=range(3).filter(i=>done((y-1)*3+i+1)).length;
   el.textContent=standing(y)?'· Complete':'· '+n+' of 3 terms complete';
  }
  for(const el of all('[data-score]')){
   const y=+el.dataset.score,r=state.results[y];
   if(r)el.textContent='· '+(passed(y)?'Passed':'Review needed')+' · Best '+r.best+'/'+length(y)+' · Latest '+r.last+'/'+length(y)+' · Attempts '+r.count+' · '+new Date(r.date).toLocaleDateString();
  }
  const count=range(4).filter(i=>standing(i+1)).length;
  if(by('fm-standing'))by('fm-standing').textContent=count===4&&passed(5)?'Four-year course of study complete.':count+' of 4 years complete. '+(count===4?'The comprehensive examination remains.':'');
  window.veymontFourNext=()=>!raw||locked?[base+'/1/1','Begin your studies']:next();
  if(start&&(!raw||locked)){
   start.href=base+'/1/1';start.textContent='Begin Year 1';
   const line=document.querySelector('[data-four-next]');
   if(line)line.textContent='Twelve terms of Bible reading and open-book examinations.';
  }
  if(start&&raw&&!locked){
   const [url,text]=next();start.href=url;start.textContent=text;
   const line=document.querySelector('[data-four-next]');
   if(line)line.textContent=count+' of 4 years complete. Continue your studies.';
  }
 }
 function reveal(){
  const dest=by(location.hash.slice(1));
  if(dest?.tagName==='DETAILS'){dest.open=true;dest.scrollIntoView({block:'start'})}
 }
 window.addEventListener('hashchange',reveal);
 function external(){
  if(!page){locked=false;load();refresh();return}
  try{
   if(localStorage.getItem(key)===raw)return;
   if(!all('textarea',page).length&&!form){location.reload();return}
  }catch{/* storage may be disabled */}
  locked=true;warn('Your four-year record changed in another tab. Copy any edits, then reload before recording more work.');
 }
 // A sync only replaces marks and scores. Keep inputs and radio choices
 // live, and refuse to overwrite unsaved work or another tab’s draft.
 window.addEventListener('veymont:student-sync',()=>{
  if(locked)return;
  try{
   const updated=localStorage.getItem(key);
   if(updated===raw)return;
   const after=updated===null?empty():JSON.parse(updated);
   if(!valid(after)||['drafts','work'].some(k=>JSON.stringify(after[k])!==JSON.stringify(state[k]))){
    external();return;
   }
   state=after;raw=updated;refresh();
   for(const box of all('[data-read]'))box.checked=!!state.marks[box.dataset.read];
  }catch{warn('Check the updated record before saving more work.')}
 });
 window.addEventListener('storage',e=>{if(!e.key||e.key===key)external()});
 window.addEventListener('pageshow',e=>{if(e.persisted)external()});
 refresh();
 if(!page)return;
 reveal();
 for(const box of all('[data-read]')){
  const id=box.dataset.read;
  box.checked=!!state.marks[id];
  box.onchange=()=>{
   state.term=Math.ceil(+id.slice(1)/12);
   if(box.checked)state.marks[id]=true;else delete state.marks[id];
   if(save()){refresh();window.dispatchEvent?.(new Event('veymont-four-updated'));window.dispatchEvent?.(new Event('veymont:student-update'))}else{box.checked=!box.checked;if(box.checked)state.marks[id]=true;else delete state.marks[id]}
  };
 }
 for(const panel of all('[data-work]')){
  const id=panel.dataset.work,n=+id.slice(1),draft=panel.querySelector('textarea'),checks=all('input',panel);
  const button=panel.querySelector('[data-finish]'),status=panel.querySelector('[role=status]');
  draft.value=state.work[id]||'';
  for(const box of checks)box.checked=!!state.marks[id];
  function show(){button.textContent=state.marks[id]?'Reopen for revision':'Record my review';refresh()}
  function edit(){
   if(id[0]!=='y')state.term=id[0]==='u'?Math.ceil(n/3):n;
   state.work[id]=draft.value;
   if(state.marks[id]){
    delete state.marks[id];
    checks.forEach(b=>{b.checked=false});show();
   }
   status.textContent=save()?'Draft saved in this browser.':'Draft not saved. Keep a separate copy.';
  }
  draft.oninput=edit;
  checks.forEach(b=>{b.onchange=()=>{if(state.marks[id])edit()}});
  button.onclick=()=>{
   if(state.marks[id]){edit();return}
   if(!enough(id,draft.value)){status.textContent='Enter at least '+panel.dataset.min+' words, then review your work.';draft.focus();return}
   const unchecked=checks.find(box=>!box.checked);
   if(unchecked){status.textContent='Review all three criteria first.';unchecked.focus();return}
   state.work[id]=draft.value;state.marks[id]=true;
   if(!save()){delete state.marks[id];status.textContent='Review not saved. Download your work before leaving.';return}
   status.textContent='Self-review recorded.';show();
  };
  panel.querySelector('[data-copy]').onclick=()=>{
   if(!draft.value.trim()){status.textContent='Write something to download first.';return}
   const file=new Blob([draft.value],{type:'text/plain;charset=utf-8'}),a=document.createElement('a');
   a.href=URL.createObjectURL(file);a.download='Veymont-'+id+'.txt';document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  };
  show();
 }
 if(by('fm-print'))by('fm-print').onclick=()=>window.print();
 if(by('fm-clear'))by('fm-clear').onclick=()=>{
  if(!window.confirm('Clear four-year work, drafts, scores and annual exam history from this browser? Synced marks can return when diploma sync is on. Save a notebook backup first.'))return;
  try{
   if(locked||localStorage.getItem(key)!==raw){warn('Reload and check your record before clearing.');return}
   window.veymontClearProgram(key,raw);location.reload();
  }catch{warn('Unable to clear this browser’s record. Check the student portal and browser storage before trying again.')}
 };
 if(!form)return;
 const y=+form.dataset.year,f=+form.dataset.form,k=y+'-'+f;
 const fields=all('fieldset',form),submit=form.querySelector('button'),result=by('fm-result');
 const previousDraft=Object.keys(state.drafts).find(id=>id.startsWith(y+'-'));
 if(previousDraft&&previousDraft!==k&&!location.search){
  location.replace(examUrl(y)+'#fm-exam');return;
 }
 function retry(){
  if(submit.disabled&&!submit.hidden)return;
  if(Object.keys(state.drafts).some(id=>id.startsWith(y+'-'))&&!window.confirm('Discard any unfinished answers to this exam and return to question one? Your scores are safe.'))return;
  for(const id in state.drafts)if(id.startsWith(y+'-'))delete state.drafts[id];
  if(!save())return;
  const next=1000001+Math.floor(Math.random()*999999);
  location.assign(target(y)+'?form='+(next===f?(next===1999999?1000001:next+1):next)+'#fm-exam');
 }
 by('fm-restart').onclick=retry;
 const answers=state.drafts[k]||fields.map(()=>-1);
 function count(){by('fm-count').textContent=answers.filter(a=>a>=0).length+' of '+fields.length+' answered'}
 fields.forEach((field,n)=>{
  for(const input of all('input',field)){
   input.checked=answers[n]===+input.value;
   input.onchange=()=>{
    answers[n]=+input.value;state.drafts[k]=answers;count();save();
   };
  }
 });
 count();
 function text(tag,label,url){
  const el=document.createElement(tag);el.textContent=label;if(url)el.href=url;return el;
 }
 form.onsubmit=async e=>{
  e.preventDefault();
  if(submit.disabled||answers.includes(-1))return;
  submit.disabled=true;submit.textContent='Marking…';
  fields.forEach(field=>{field.disabled=true});
  try{
   const response=await fetch('/school/examination',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({year:y,form:f,answers}),credentials:'same-origin'});
   if(!response.ok)throw Error();
   const r=await response.json();
   if(!Array.isArray(r.review)||r.total!==fields.length||r.review.length!==fields.length||
    !bounded(r.score,r.total)||r.passed!==(r.score*10>=r.total*9))throw Error();
   let first;
   r.review.forEach((q,i)=>{
    const out=fields[i].querySelector('.fm-feedback');
    out.hidden=false;out.replaceChildren(text('strong',q.ok?'Correct.':'Review this answer. '+q.answer),
     text('p',q.why),text('a',q.ref.text,q.ref.url),' · ',text('a','Revisit this unit',q.unit));
    if(q.practice)out.append(' · ',text('a',q.title,q.practice));
    fields[i].id='item-'+(i+1);
    if(!q.ok){out.classList.add('fm-missed');if(!first)first=fields[i].id}
   });
   const previous=state.results[y];
   const best=Math.max(previous?.best||0,r.score);
   state.results[y]={count:(previous?.count||0)+1,last:r.score,best,date:Date.now(),form:f};
   delete state.drafts[k];
   const saved=save();
   if(saved){
    window.dispatchEvent?.(new Event('veymont-four-updated'));
    if(!window.veymontRecordExam?.({id:'year-'+y,form:f,date:state.results[y].date,score:r.score,total:r.total,
     missed:[...new Set(r.review.filter(q=>!q.ok).map(q=>q.study))]}))window.dispatchEvent?.(new Event('veymont:student-update'));
   }
   submit.hidden=true;result.hidden=false;
   result.replaceChildren(text('h2',r.score+' of '+r.total+' · '+(r.passed?'Passed':'Review needed')),
    text('p',saved?'Best score '+best+' of '+r.total+'. Your result was recorded in this browser.':'Your score could not be saved. Print or copy it now.'));
   const retake=text('button','Retake from the beginning');retake.onclick=retry;
   result.append(text('a',first?'Review first missed question':'Review answers','#'+(first||'item-1')),' · ',
    retake,' · ',text('a','View record',base+'/record'));
   if(first)window.veymontReviewPlan?.(result,r);
   refresh();result.append(' · ',text('a','Diplomas',base+'/awards'));result.focus();
  }catch{
   submit.disabled=false;submit.textContent='Try marking again';fields.forEach(field=>{field.disabled=false});
   result.hidden=false;result.textContent='Marking is unavailable. Your choices are still here. Reconnect and try again.';result.focus();
  }
 };
})();
