// A reading is dated on the device that finishes it. Never send the record
// to the reading route, even when reviewing another day in the schedule.
(function(){
 'use strict';
 const get=id=>document.getElementById(id),plan=window.dailyBible;
 const home=get('daily-home'),card=get('daily-card'),article=get('daily-reading'),record=get('daily-record');
 if(!plan||!(home||card||article||record))return;
 const root='/guided/plan',base=root+'/',notice=get('daily-warning')||get('daily-totals');
 let memory=plan.blank(),failed=false;
 function warn(){
  failed=true;
  if(notice)notice.textContent='This browser can’t save the daily plan. You can still read and answer. Bookmark your place before leaving.';
 }
 function read(){
  if(!failed){
   const s=plan.read();
   if(s)memory=s;else warn();
  }
  return memory;
 }
 function save(s){
  memory=s;
  if(!failed&&!plan.save(s))warn();
 }
 const dates=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
 const scale=s=>Object.keys(s.done).length;
 const percent=s=>Number((scale(s)*100/1189).toFixed(1))+'%';
 const names=[''];
 if(!home)for(const [name,total] of JSON.parse((card||article||record).dataset.books)){
  for(let i=1;i<=total;i++)names.push((name==='Psalms'?'Psalm':name)+' '+i);
 }
 function range(a,z){
  if(a===z)return names[a];
  const start=names[a].replace(/ \d+$/,''),end=names[z].replace(/ \d+$/,'');
  return names[a]+(start===end?'–'+names[z].slice(end.length+1):' – '+names[z]);
 }
 function label(g){return range(g.a,g.z)}
 function target(a,text,path){a.textContent=text;a.href=path}
 function el(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
 function saved(s,n){return Boolean(s.done[n])}
 let view=0;
 function list(s,overview,requested){
  const box=get('daily-list');box.textContent='';
  const pos=Math.min(s.pace,Math.max(1,requested||overview.active.day));
  view=pos-((pos-1)%7);
  const date=new Date(overview.today+'T12:00:00');
  if(overview.last)date.setDate(date.getDate()+1);
  for(let day=1;day<view;day++)if(plan.group(s,day).next)date.setDate(date.getDate()+1);
  for(let day=view;day<view+7&&day<=s.pace;day++){
   const g=plan.group(s,day),row=el('a','');
   row.href=base+(g.next||g.a);row.id='scheduled-'+day;
   if(day===overview.active.day)row.setAttribute('aria-current','step');
   let done=0;
   for(let n=g.a;n<=g.z;n++)if(saved(s,n))done++;
   const due=plan.dateKey(date)===overview.today?'Today':date.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
   const status=g.finished?'Complete · '+dates(g.finished):due+(done?' · '+done+' of '+(g.z-g.a+1):'');
   if(g.next)date.setDate(date.getDate()+1);
   row.append(el('small','Day '+day),el('span',label(g)),el('small',status));
   box.appendChild(row);
  }
  const number=get('daily-number');
  number.max=s.pace;number.value=pos;
  get('daily-before').disabled=view===1;get('daily-after').disabled=view+7>s.pace;
  const offline=get('offline-week');
  if(offline)target(offline,'Download '+(view===s.pace?'day '+view:'days '+view+'–'+Math.min(view+6,s.pace))+' for offline study','/guided/week/'+s.pace+'/'+view);
  get('daily-week').hidden=false;
 }
 function ledger(s,overview){
  const panel=get('transcript');
  if(!panel)return;
  panel.hidden=failed;
  if(failed)return;
  const rows=get('transcript-rows'),select=get('certificate-book'),old=select.value;
  rows.textContent='';select.textContent='';
  const certificates=new Map();
  function add(title,stamps){
   stamps.sort();
   const span=stamps[0]===stamps.at(-1)?dates(stamps[0]):dates(stamps[0])+' – '+dates(stamps.at(-1));
   certificates.set(title,stamps.length.toLocaleString('en-US')+(stamps.length===1?' chapter':' chapters')+' · '+span);
   select.appendChild(el('option',title));
  }
  if(overview.complete)add('Through the Bible · 66 books',Object.values(s.done));
  let offset=0,written=0,papers=0;
  for(const [id,name,size,studies,paper] of JSON.parse(panel.dataset.ledger)){
   const stamps=Array.from({length:size},(_,i)=>s.done[offset+i+1]).filter(Boolean);
   offset+=size;written+=studies;if(paper)papers++;
   if(stamps.length===size)add(name,stamps);
   if(!studies&&!paper&&!stamps.length)continue;
   const tr=el('tr',''),book=el('th',''),link=el('a',name);
   book.scope='row';link.href='/courses/'+id;book.appendChild(link);
   tr.append(book,el('td',stamps.length+' / '+size),el('td',studies+' / '+size),el('td',paper?'Done':'—'));
   rows.appendChild(tr);
  }
  const any=Boolean(rows.children.length);
  get('transcript-total').textContent=any?
   'As of '+dates(overview.today)+' · '+scale(s)+' daily readings · '+written+' chapter studies · '+papers+' final papers':
   'Your completed readings and studies will appear here.';
  get('print-transcript').disabled=!any;
  get('certificate-tools').hidden=!certificates.size;
  if(certificates.has(old))select.value=old;
  const clear=()=>{
   document.body.classList.remove('print-ledger','print-award');
   get('certificate-copy').hidden=true;
   get('certificate-name').textContent='';
  };
  window.onafterprint=clear;
  get('print-transcript').onclick=()=>{
   clear();document.body.classList.add('print-ledger');window.print();
  };
  get('print-certificate').onclick=()=>{
   const name=select.value;
   if(!certificates.has(name))return;
   clear();get('certificate-name').textContent=get('certificate-student').value.trim();
   get('certificate-title').textContent=name;get('certificate-dates').textContent=certificates.get(name);
   get('certificate-copy').hidden=false;
   document.body.classList.add('print-award');window.print();
  };
 }

 function history(s,overview){
  get('bar-readings').value=scale(s);
  get('rec-readings').textContent=scale(s).toLocaleString('en-US')+' of 1,189 · '+percent(s);
  get('daily-completed').textContent=scale(s)+' / 1,189';
  const rows=get('daily-history');rows.textContent='';
  const days=new Map();
  for(const [i,stamp] of Object.entries(s.done)){
   if(!days.has(stamp))days.set(stamp,[]);
   days.get(stamp).push(+i);
  }
  if(!failed)get('daily-totals').textContent=(overview.complete?'All 66 books complete. ':overview.last?'Today’s work is complete. ':'')+overview.count+' of '+s.pace+' scheduled days complete · '+days.size+' calendar '+(days.size===1?'day':'days')+' with readings.';
  if(!days.size)rows.textContent='Your first finished chapter will appear here.';
  for(const stamp of [...days.keys()].sort().reverse()){
   const row=el('p',''),indices=days.get(stamp);
   row.dataset.match=[stamp,dates(stamp),...indices.map(i=>names[i])].join('|').toLowerCase();
   row.appendChild(el('strong',dates(stamp)+' '));
   for(let i=0;i<indices.length;i++){
    const a=indices[i];
    while(indices[i+1]===indices[i]+1)i++;
    const aTag=el('a',range(a,indices[i]));aTag.href=base+a;
    if(a!==indices[0])row.append(', ');
    row.appendChild(aTag);
   }
   rows.appendChild(row);
  }
  const search=get('rec-search');
  if(search){
   const filter=()=>{
    const term=search.value.trim().toLowerCase().replace(/^psalms\b/,'psalm');
    let shown=0;
    for(const row of rows.children){
     const items=row.dataset.match.split('|');
     row.hidden=!items.some(item=>/ \d+$/.test(term)?item===term:item.includes(term));
     if(!row.hidden)shown++;
    }
    get('rec-hits').textContent=term?(shown===1?'One matching date':shown+' matching dates'):'';
   };
   search.oninput=filter;filter();
  }
  ledger(s,overview);
 }
 let today='';
 function refresh(){
  const s=read(),o=plan.overview(s),g=o.active;
  today=o.today;
  if(home){
   target(home,o.complete?'Bible plan complete':o.last?'Today complete':'Today’s reading',o.last||o.complete?root:base+g.next);
   return;
  }
  if(record){history(s,o);return}
  if(card){
   get('daily-date').textContent=dates(o.today)+' · Day '+g.day+' of '+s.pace;
   get('daily-range').textContent=o.complete?'Genesis to Revelation complete':o.last?'Today’s work is complete':label(g);
   get('daily-copy').textContent=o.complete?'You’ve studied all 1,189 chapters. Every reading is open for review.':(get('daily-plan')?'Read each chapter, then answer one question. ':'Follow the whole Bible, one day at a time. ')+(scale(s)?percent(s)+' complete.':'No writing required.');
   if(o.last&&o.next){
    const copy=get('daily-copy'),next=el('a',names[o.next.next]);
    next.href=base+o.next.next;
    copy.textContent=label(g)+' · Your next reading is ';
    copy.append(next,'.');
   }
   const go=get('daily-go');
   if(o.last||o.complete)target(go,'Review '+names[g.a],base+g.a);
   else target(go,(scale(s)?'Continue with ':'Begin ')+names[g.next],base+g.next);
   if(get('daily-plan')){
    get('daily-pace').value=s.pace;
    get('daily-pace').parentElement.hidden=false;
    get('daily-meter').value=scale(s);
    get('daily-percent').textContent=scale(s).toLocaleString('en-US')+' of 1,189 chapters · '+percent(s);
    list(s,o,view);
    for(const item of document.querySelectorAll('.daily-chapters [data-chapter]')){
     const done=saved(s,item.dataset.chapter);
     item.classList.toggle('complete',done);
     item.setAttribute('aria-label',names[item.dataset.chapter]+(done?', complete':''));
    }
   }
   return;
  }
  const n=+article.dataset.n,day=plan.day(s,n),group=plan.group(s,day);
  get('daily-place').textContent='Day '+day+' of '+s.pace+' · Reading '+(n-group.a+1)+' of '+(group.z-group.a+1)+(s.done[n]?' · Completed '+dates(s.done[n]):'');
  const result=get('daily-result'),line=get('daily-next-line'),go=get('daily-continue'),extra=get('daily-extra');
  if(failed){
   result.textContent='Reading finished';
   line.textContent='Your browser could not record this chapter. Bookmark the next reading to continue later.';
   if(n<1189)target(go,'Read '+names[n+1],base+(n+1));
   else{line.textContent='You’ve reached the end of Revelation. This visit could not be saved.';target(go,'Back to the plan',root)}
   target(extra,'All readings',root+'#schedule');return;
  }
  if(o.complete){
   result.textContent='You’ve finished the whole Bible';
   line.textContent='All 66 books and 1,189 chapters. Revisit any passage whenever you like.';
   target(go,'See my study record','/my-stats');target(extra,'My schedule',root);return;
  }
  if(group.next){
   result.textContent=names[n]+' complete';
   line.textContent='Day '+day+' continues with '+names[group.next]+'.';
   target(go,'Read '+names[group.next],base+group.next);target(extra,'My schedule',root);
  }else{
   result.textContent=group.finished===o.today?'Today’s work is complete':'Day '+day+' complete';
   line.textContent=label(group)+' · '+(failed?'Completed here.':'Completed '+dates(group.finished)+'.')+' Your next reading is '+names[o.next.next]+'.';
   target(go,'Return to My Study','/my-study');target(extra,'Read ahead',base+o.next.next);
  }
 }
 if(get('daily-plan')){
  get('daily-pace').onchange=e=>{
   const s=read();s.pace=+e.target.value;view=0;save(s);refresh();
  };
  function go(day){
   const s=read(),o=plan.overview(s);list(s,o,day);
   const link=get('scheduled-'+(day||o.active.day));
   if(link){link.focus({preventScroll:true});link.scrollIntoView({block:'nearest'})}
  }
  get('daily-before').onclick=()=>go(view-7);
  get('daily-after').onclick=()=>go(view+7);
  get('daily-now').onclick=()=>go(0);
  get('daily-jump').onsubmit=e=>{e.preventDefault();go(+get('daily-number').value)};
 }
 if(article){
  const n=+article.dataset.n,box=get('check'),right=+box.dataset.answer,feedback=get('daily-feedback');
  const choices=box.querySelector('.guided-options'),buttons=[...choices.querySelectorAll('button')];
  const help=get('daily-help'),answer=get('daily-answer');
  let tried=false;
  function choose(ix,assisted){
   if(!answer.hidden)return;
   const correct=ix===right;
   document.dispatchEvent(new CustomEvent('guided-attempt',{detail:{n:5000+n,correct,first:!tried,assisted}}));
   tried=true;
   buttons.forEach((button,j)=>{
    button.setAttribute('aria-pressed',String(j===ix));
    button.classList.toggle('guided-yes',correct&&j===ix);
    button.classList.toggle('guided-retry',!correct&&j===ix);
    if(correct)button.disabled=true;
   });
   if(!correct){feedback.textContent='Have another look. Open the hint for the verse, then try again.';return}
   const s=read();
   if(!s.done[n]){s.done[n]=plan.dateKey(new Date());save(s)}
   refresh();help.hidden=true;answer.hidden=false;
   feedback.classList.add('guided-explained');
   feedback.textContent=(assisted?'Let’s read it together. ':'That’s right. ')+get('daily-result').textContent+'.';
   feedback.tabIndex=-1;feedback.focus({preventScroll:true});
   feedback.scrollIntoView({block:'start'});
  }
  buttons.forEach((b,j)=>{b.onclick=()=>choose(j,false)});
  help.onclick=()=>choose(right,true);choices.hidden=false;help.hidden=false;
 }
 refresh();
 function checkDate(){
  if(!document.hidden&&today!==plan.dateKey(new Date())){view=0;refresh()}
 }
 document.addEventListener('visibilitychange',checkDate);
 window.addEventListener('focus',checkDate);
 window.setInterval(checkDate,60000);
 window.addEventListener('pageshow',refresh);
 window.addEventListener('storage',e=>{if(e.key===null||e.key===plan.key)refresh()});
})();

// A practice record contains the last lesson and the number of questions
// understood in each. Attempts and choices stay on the page.
(function(){
 'use strict';
 const get=id=>document.getElementById(id);
 const shelf=get('guided-shelf'),lesson=get('guided-lesson'),storeKey='veymont-guided';
 if(!shelf&&!lesson)return;
 const size=Number((shelf||lesson).dataset.size);
 const notice=get('guided-storage');
 let memory={last:1,lessons:{}},unavailable=false;
 function warn(){
  unavailable=true;
  notice.textContent='You can keep studying, but this browser could not save your place. Bookmark this page to return.';
 }
 function load(){
  if(unavailable)return memory;
  try{
   const raw=localStorage.getItem(storeKey);
   if(raw===null)return {last:1,lessons:{}};
   const rec=JSON.parse(raw);
   if(!rec||!Number.isInteger(rec.last)||rec.last<1||!rec.lessons||typeof rec.lessons!=='object'||Array.isArray(rec.lessons))throw new Error();
   return rec;
  }catch{warn();return memory}
 }
 const count=(state,id)=>[1,2,3].includes(state.lessons[id])?state.lessons[id]:0;
 function statistics(state){
  let done=0,first=0;
  for(let i=1;i<=size;i++){
   if(count(state,i)===3)done++;else if(!first)first=i;
  }
  return {done,first};
 }
 if(shelf){
  function update(){
   const state=load(),{done,first}=statistics(state),last=state.last;
   let target=first;
   if(last<=size){
    if(count(state,last)<3)target=last;
    else if(last<size&&count(state,last+1)<3)target=last+1;
   }
   const link=get('guided-resume');
   get('guided-count').textContent=done+' of '+size+' lessons complete';
   get('guided-meter').value=done;
   link.textContent=!target?'Review the first lesson':target===1&&!done&&!count(state,1)?'Begin the first lesson':'Continue with lesson '+target;
   link.href='/guided/'+(target||1);
   shelf.querySelectorAll('.guided-unit').forEach(unit=>{
    let completed=0;
    const links=unit.querySelectorAll('[data-lesson]');
    links.forEach(a=>{
     const progress=count(state,+a.dataset.lesson);
     if(progress===3)completed++;
     a.querySelector('.state').textContent=progress===3?'Complete':progress?'Resume':'Open';
     a.classList.toggle('guided-done',progress===3);
    });
    unit.querySelector('[data-unit-progress]').textContent=completed?' · '+completed+' of '+links.length:'';
   });
  }
  update();window.addEventListener('pageshow',update);
  window.addEventListener('storage',e=>{if(e.key===storeKey||e.key===null)update()});
  return;
 }
 const n=+lesson.dataset.number,work=get('guided-work'),finish=get('guided-finish');
 const panels=[...work.querySelectorAll('.guided-question')];
 function save(progress){
  const state=load();state.last=n;
  if(progress)state.lessons[n]=Math.max(progress,count(state,n));
  memory=state;
  try{if(!unavailable)localStorage.setItem(storeKey,JSON.stringify(state))}catch{warn()}
  return state;
 }
 function show(i,focus){
  const end=i===panels.length;
  panels.forEach((el,j)=>{el.hidden=i!==j});
  finish.hidden=!end;
  if(end){
   const state=load(),{done}=statistics(state);
   const complete=done===size;
   get('guided-summary').textContent=unavailable?'':complete?'You’ve finished all '+size+' lessons. Revisit any passage whenever you like.':done+' of '+size+' lessons complete. This is a good place to pause.';
   const skip=lesson.querySelector('.guided-exits a:last-child');
   if(n<size)skip.hidden=true;
  }
  if(focus){
   const heading=(end?finish:panels[i]).querySelector('h2');
   heading.focus({preventScroll:true});
   if(window.matchMedia('(max-width: 800px)').matches||heading.getBoundingClientRect().top<0)work.scrollIntoView({block:'start'});
  }
 }
 panels.forEach((panel,i)=>{
  const options=[...panel.querySelectorAll('.guided-options button')],answer=+panel.dataset.answer;
  const feedback=panel.querySelector('.guided-feedback'),reveal=panel.querySelector('.guided-reveal'),next=panel.querySelector('.guided-next');
  function choose(index,assisted){
   const right=index===answer;
   document.dispatchEvent(new CustomEvent('guided-attempt',{detail:{n,correct:right,first:!panel.dataset.tried,assisted}}));
   panel.dataset.tried='true';
   options.forEach((button,j)=>{
    button.setAttribute('aria-pressed',String(index===j));
    button.classList.toggle('guided-yes',right&&index===j);
    button.classList.toggle('guided-retry',!right&&index===j);
    if(right)button.disabled=true;
   });
   const lead=assisted?'Answer '+'ABC'[answer]+'. ':right?'That’s right. ':'Look again. ';
   feedback.textContent=lead+options[index].dataset.reason+(right?'':' Try another answer.');
   feedback.classList.toggle('guided-explained',right);
   if(right){
    save(i+1);reveal.hidden=true;next.hidden=false;
    if(!unavailable)notice.textContent='Saved in this browser.';
    next.focus({preventScroll:true});
   }
   const bottom=(right?next:feedback).getBoundingClientRect().bottom;
   if(bottom>window.innerHeight-16) (right?next:feedback).scrollIntoView({block:'nearest'});
  }
  options.forEach((button,j)=>{button.onclick=()=>choose(j,false)});
  reveal.onclick=()=>choose(answer,true);
  next.onclick=()=>show(i+1,true);
 });
 get('guided-again').onclick=()=>{
  panels.forEach(panel=>{
   delete panel.dataset.tried;
   panel.querySelector('details').open=false;
   panel.querySelector('.guided-feedback').textContent='';
   panel.querySelector('.guided-reveal').hidden=false;
   panel.querySelector('.guided-next').hidden=true;
   panel.querySelectorAll('.guided-options button').forEach(b=>{
    b.disabled=false;b.setAttribute('aria-pressed','false');b.classList.remove('guided-yes','guided-retry');
   });
  });
  if(n<size)lesson.querySelector('.guided-exits a:last-child').hidden=false;
  if(!unavailable)notice.textContent='Review as often as you like. Your completion is saved.';
  show(0,true);
 };
 const state=save(0);
 work.hidden=false;
 show(count(state,n),false);
})();
