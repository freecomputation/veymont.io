// Only marks and a best total belong in the sync ledger. Dates are a local
// preference. Drafts and later questions use the existing private notebook.
(function(){
 'use strict';
 const get=id=>document.getElementById(id);
 const storage='veymont-academics',schedules='veymont-academic-plan';
 function read(key){
  const value=JSON.parse(localStorage.getItem(key)||'{}');
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('storage');
  if(key===storage&&!Object.entries(value).every(([k,n])=>
   /^(?:(?:[1-9]|1[01])-(?:[1-9]|1[0-8])|s[1-6]-(?:[1-7]|1[78])|l[1-3]-(?:[1-9]|1[0-2]|17)|t(?:[1-9]\d?|1\d\d|2[0-5]\d|260)-(?:[1-5]|17)|b(?:[1-9]|1\d|2[0-7])-[12]|d(?:[1-9]|1[0-4])-1)$/.test(k)&&Number.isInteger(n)&&n>=1&&n<=(k.endsWith('-17')?(k.startsWith('t')?5:8):1)))throw Error('invalid');
  return value;
 }
 function subject(id){
  try{
   const marks=read(storage),has=n=>marks[id+'-'+n]||0;
   if(/^s[1-6]$/.test(id)){
    const steps=['1','2','3','4','5','6','exam','paper','practice'],score=has(17),paper=has(18),practice=has(7);
    const finished=part=>part==='exam'?score>=6:part==='paper'?!!paper:part==='practice'?!!practice:!!has(+part);
    const next=steps.find(part=>!finished(part))||'';
    const count=steps.slice(0,6).filter(finished).length,total=steps.filter(finished).length;
    return {count,score,paper,practice,has,finished,total,next,complete:total===9};
   }
   const language=/^l[1-3]$/.test(id),lessons=language?12:16,score=has(17);
   let first=1,count=0;
   for(let i=1;i<=lessons;i++)if(has(i)){count++;if(first===i)first++}
   if(language){
    const next=first<=12?String(first):score<6?'exam':'';
    return {count,score,has,next,complete:!next};
   }
   const paper=has(18),complete=count===16&&score>=6&&!!paper;
   const next=first<=16?String(first):score<6?'exam':!paper?'paper':'';
   return {count,score,paper,has,complete,next};
  }catch{return null}
 }
 window.academicProgress=subject;
 if(get('daily-record'))return;
 const article=document.querySelector('[data-academic]'),id=article?.dataset.academic;
 const language=/^l[1-3]$/.test(id),step=language?article.dataset.languageStep:undefined;
 const outline=get('term-count'),resume=get('term-resume'),submit=get('term-submit');
 const status=get('term-status'),date=get('term-date'),pace=get('term-pace');
 const exam=get('term-exam'),grade=get('term-grade'),retry=get('term-retry');
 const missing='This browser cannot read your progress. Check site storage and keep a copy of your writing.';
 function warn(message){if(status)status.textContent=message}
 function mark(slot,n=1){
  try{
   const key=id+'-'+slot,all=read(storage);
   if(!all[key]||all[key]<n){
    all[key]=n;
    localStorage.setItem(storage,JSON.stringify(all));
   }
   refresh();
   return true;
  }catch{warn('Could not save this mark. Check available browser storage and try again.');return false}
 }
 function jump(a,slug,s,home){
  const target=s.next==='exam'?'examination':s.next==='paper'?'paper':'lesson '+s.next;
  a.href=s.complete?'/my-stats#transcript':'/topics/'+slug+'/'+s.next;
  a.textContent=s.complete?'View certificate':home?'Continue with '+target:s.next==='1'&&!s.count?'Begin the course':'Continue with '+target;
 }
 function schedule(info,first){
  const out=get('term-target');
  get('term-clear').hidden=!info;
  let end='';
  function week(n){
   const start=new Date(info[0]+'T12:00:00');
   start.setDate(start.getDate()+7*Math.floor((n-1)/info[1]));
   return start.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  }
  for(let n=1;n<=16;n++){
   get('due-'+n).textContent=info?'Week of '+week(n):'';
  }
  if(info){
   end=(first&&+first<=16?'Next lesson · week of '+week(+first)+' · ':'')+'Final work · week of '+week(17);
  }
  out.textContent=end;
 }
 function refresh(){
  if(get('pastoral-school')){
   let tally=0,complete=0,next;
   for(const a of document.querySelectorAll('[data-sem-resume]')){
    const s=subject(a.dataset.semResume);
    if(!s){get('sem-summary').textContent=missing;return}
    const base='/seminary/'+a.dataset.slug;
    tally+=s.total;if(s.complete)complete++;
    a.textContent=s.complete?'Complete · Review':s.total+' of 9 · Course outline';
    if(!s.complete&&!next)next=base+'/'+s.next;
   }
   get('sem-summary').textContent=complete+' of 6 courses · '+tally+' of 54 requirements complete';
   get('sem-progress').value=tally;
   const start=get('sem-continue');
   start.textContent=!next?'See my record':tally?'Resume my studies':'Begin the first case';
   start.href=next||'/my-stats#transcript';
   return;
  }
  if(get('sem-counter')){
   const s=subject(article.dataset.seminaryCourse);
   if(!s){get('sem-counter').textContent=missing;return}
   get('sem-counter').textContent=s.complete?'Course complete':s.total+' of 9 requirements complete';
   get('sem-meter').value=s.total;
   const next=get('sem-next');
   next.textContent=s.complete?'View my record':s.total?'Continue':'Begin case one';
   next.href='/my-stats#transcript';
   for(const row of document.querySelectorAll('[data-sem-step]')){
    const part=row.dataset.semStep;
    row.querySelector('.term-marks').textContent=part==='exam'&&s.score?s.score+'/8 · '+(s.score>=6?'Passed':'Retry'):s.finished(part)?'Complete':'';
    if(part===s.next)next.href=row.href;
   }
   return;
  }
  if(resume){
   const list=JSON.parse(resume.parentElement.dataset.academicList),rows=[];
   let plans={};
   try{plans=read(schedules)}catch{/* Reading and writing remain available. */}
   for(const [n,slug,name] of list){
    const s=subject(n);
    if(!s||(!s.count&&!s.paper&&!s.score&&!plans[n]))continue;
    const row=document.createElement('p'),title=document.createElement('a'),a=document.createElement('a');
    title.href='/topics/'+slug;title.textContent=name;
    jump(a,slug,s,true);
    row.append(title,' · '+s.count+'/16 ',document.createElement('br'),a);
    rows.push(row);
   }
   if(rows.length)resume.replaceChildren(...rows);
   else resume.textContent='Choose a subject and set a schedule or finish a lesson to resume here.';
   return;
  }
  if(!id){
   for(const a of document.querySelectorAll('[data-resume]')){
    const s=subject(a.dataset.resume);
    if(s&&(s.count||s.paper||s.score))a.textContent=s.complete?'Course complete · Review':s.count+' of 16 · Resume';
    else a.textContent='Course outline';
   }
   return;
  }
  const s=subject(id);
  if(!s){warn(missing);if(get('lang-count'))get('lang-count').textContent=missing;return}
  if(get('term-best'))get('term-best').textContent=s.score?'Best · '+s.score+'/8'+(s.score>=6?' · Passed':''):'';
  if(language){
   const passed=s.score>=6,total=s.count+Number(passed);
   if(get('lang-progress')){
    get('lang-count').textContent=s.count+' of 12 lessons'+(s.score?' · Exam '+s.score+'/8':'')+(s.complete?' · Course complete':'');
    get('lang-meter').value=total;
    const next=get('lang-next');
    next.href='/languages/'+article.dataset.language+'/'+(s.next||'exam');
    next.textContent=s.complete?'Review exam':s.next==='exam'?(s.score?'Retry exam':'Take the exam'):'Continue to lesson '+s.next;
   }
   for(let n=1;n<=12;n++){
    const label=get('lang-step-'+n);
    if(label)label.textContent=s.has(n)?'✓ Complete':'';
   }
   const score=get('lang-step-17');
   if(score)score.textContent=s.score?(passed?'✓ Passed · ':'Retry · ')+s.score+'/8':'';
   return;
  }
  if(submit&&submit.hidden&&!s.has(+submit.dataset.slot)){submit.hidden=false;warn('')}
  if(submit&&s.has(+submit.dataset.slot)){
   submit.hidden=true;
   warn(id[0]==='s'?'Recorded. You may keep revising your private copy.':+submit.dataset.slot===18?'Paper recorded. You may keep revising your private copy.':'Lesson complete. You can revise your writing at any time.');
  }
  if(!outline)return;
  outline.textContent=s.count+' of 16 lessons'+(s.complete?' · Course complete':'');
  get('term-meter').value=s.count;
  jump(get('topic-next'),article.dataset.slug,s,false);
  for(let n=1;n<=16;n++)get('done-'+n).textContent=s.has(n)?'Complete':'';
  get('term-paper').textContent=s.paper?'Complete':'';
  try{
   const saved=read(schedules)[id];
   if(saved&&!get('schedule').open){date.value=saved[0];pace.value=String(saved[1])}
   schedule(saved,s.next);
  }catch{warn('Check this browser’s date settings and site storage to use a schedule.')}
 }
 if(date){
  const today=new Date();
  date.value=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
  function update(clear){
   const note=get('plan-status');
   if(!clear&&(!date.value||!date.checkValidity())){note.textContent='Choose a valid first day.';date.focus();return}
   try{
    const plans=read(schedules);
    if(clear)delete plans[id];else plans[id]=[date.value,+pace.value];
    localStorage.setItem(schedules,JSON.stringify(plans));
    refresh();
    note.textContent=clear?'Dates removed. Your work is unchanged.':'Saved. Dates now appear beside your lessons.';
   }catch{note.textContent='Could not save these dates. Check site storage.'}
  }
  get('term-plan').onclick=()=>update(false);
  get('term-clear').onclick=()=>update(true);
  if(location.hash==='#schedule'){
   try{const saved=read(schedules)[id];if(saved){date.value=saved[0];pace.value=String(saved[1])}}catch{/* Use defaults. */}
   get('schedule').open=true;
  }
  window.addEventListener('hashchange',()=>{if(location.hash==='#schedule')get('schedule').open=true});
 }
 function citations(text,books){
  const refs=new Set();
  for(const [,name,chapters] of books){
   const label=name==='Psalms'?'Psalms?':name;
   const pattern=new RegExp('\\b('+label+')\\s+([1-9]\\d{0,2}):([1-9]\\d{0,2})\\b','gi');
   for(const m of text.matchAll(pattern)){
    if(name==='John'&&/\b[0-9]+\s+$/.test(text.slice(0,m.index)))continue;
    if(chapters[+m[2]-1]>=+m[3])refs.add(name+' '+m[2]+':'+m[3]);
   }
  }
  return refs.size;
 }
 if(submit)submit.onclick=()=>{
  const field=get('study-text'),slot=+submit.dataset.slot,limit=+submit.dataset.min||(slot===18?600:20),required=+submit.dataset.refs||(slot===18?2:0);
  if(field.disabled||!window.saveAcademicWriting){warn('Open your notebook before recording this work.');return}
  const text=field.value.replace(/^\[From my notebook · .*\]$/gm,'');
  const count=text.split(/\s+/).filter(w=>/\p{L}/u.test(w)).length;
  if(count<limit){warn('You have '+count+' words. Write at least '+limit+' to record this work.');field.focus();return}
  if(required){
   if(citations(text,JSON.parse(get('paper-sources').dataset.books))<required){
    warn('Include '+required+' different KJV references with the book name, chapter and verse each time.');field.focus();return;
   }
   const box=get('term-criteria').querySelector('input:not(:checked)');
   if(box){warn('Check your work against each point before recording it.');box.focus();return}
  }
  const draft=field.value;
  submit.disabled=true;
  window.saveAcademicWriting(ok=>{
   submit.disabled=false;
   if(!ok){warn('This draft did not save. Copy it before leaving and check your notebook.');return}
   if(field.value!==draft){warn('Your draft changed. Finish editing and try again.');return}
   mark(slot);
  });
 };
 if(get('sem-download')){
  function copy(){
   const body=get('study-text').value.trim(),question=get('open-question').value.trim();
   if(!body){warn('Write a response before exporting.');return ''}
   return document.querySelector('[data-writing]').dataset.title+'\n\n'+body+(question?'\n\nQuestion for review\n'+question:'')+'\n';
  }
  get('sem-download').onclick=()=>{
   const text=copy();if(!text)return;
   const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
   a.href=url;a.download=document.querySelector('[data-writing]').dataset.writing+'.txt';
   document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),60000);
  };
  get('sem-print').onclick=()=>{
   const text=copy();if(!text)return;
   const box=get('sem-copy');box.textContent=text;
   document.body.classList.add('sem-print');
   const restore=()=>{document.body.classList.remove('sem-print');box.textContent=''};
   window.addEventListener('afterprint',restore,{once:true});
   try{window.print()}catch{restore();warn('Printing is unavailable. Download a copy to print.')};
  };
 }
 if(exam){
  const sets=[...exam.querySelectorAll('fieldset')],result=get('term-result');
  grade.onclick=()=>{
   const selected=sets.map(f=>f.querySelector('input:checked'));
   const missing=selected.findIndex(v=>!v);
   if(missing!==-1){
    result.textContent='Choose an answer for question '+(missing+1)+'.';
    sets[missing].querySelector('input').focus();return;
   }
   let correct=0;
   sets.forEach((f,i)=>{
    const yes=selected[i].hasAttribute('data-key');
    if(yes)correct++;
    f.querySelector('p').hidden=false;
    for(const input of f.querySelectorAll('input')){
     input.disabled=true;
     const label=input.parentElement;
     const right=input.hasAttribute('data-key');
     label.classList.toggle('term-right',right);
     label.classList.toggle('term-wrong',!right&&input.checked);
     const reason=label.querySelector('.term-reason');
     reason.hidden=false;
     const prefix=document.createElement('strong');
     prefix.textContent=right?(yes?'Your answer is correct. ':'Correct answer. '):input.checked?'Your answer. ':'';
     reason.prepend(prefix);
    }
   });
   if(step!==undefined){
    const passed=correct===3&&sets.length===3;
    result.textContent=correct+' of 3 correct. '+(passed?'You met the lesson requirement.':'Review the explanations and try again.');
    if(passed&&(!/^(?:[1-9]|1[0-2])$/.test(step)||!mark(+step)))result.textContent+=' This mark could not be saved.';
   }else{
    result.textContent=correct+' of 8 correct. '+(correct>=6?'You met the exam requirement. ':'Review the explanations and try again. ')+
     (language||id[0]==='s'?'Read the explanation with each correct answer.':'Read the feedback under each answer.');
    if(correct&&!mark(17,correct)&&language)result.textContent+=' This mark could not be saved.';
   }
   grade.hidden=true;retry.hidden=false;result.focus();
   const review=document.createElement('button');
   review.type='button';review.className='text-button';review.id='term-review';
   review.textContent=correct===sets.length?'Read explanations':'Review first missed question';
   review.onclick=()=>{const target=sets[selected.findIndex(v=>!v.hasAttribute('data-key'))]||sets[0];target.tabIndex=-1;target.focus()};
   retry.before(review);
  };
  retry.onclick=()=>{
   for(const f of sets){
    f.querySelector('p').hidden=true;
    for(const input of f.querySelectorAll('input')){
     input.checked=false;input.disabled=false;
     input.parentElement.classList.remove('term-right','term-wrong');
     const reason=input.parentElement.querySelector('.term-reason');
     reason.hidden=true;reason.querySelector('strong')?.remove();
    }
   }
   get('term-review')?.remove();grade.hidden=false;retry.hidden=true;result.textContent='';
   sets[0].querySelector('input').focus();
  };
 }
 refresh();
 window.addEventListener('pageshow',refresh);
 window.addEventListener('storage',e=>{if(!e.key||e.key===storage||e.key===schedules)refresh()});
})();
