// Optional, browser-local practice. No examination or award record is written
// here. This small codec is also used by the private notebook importer.
function reviewRecords(){
 const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 const exact=(v,keys)=>object(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const number=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
 const stamp=n=>number(n,8640000000000000);
 const topic=id=>typeof id==='string'&&/^(?:dept-(?:[1-9]|1[0-2])|(?:case|seminar)-[1-6]|research-[1-3])$/.test(id);
 const day=86400000,intervals=[1,7,30,30];
 const blank=()=>({version:1,enabled:false,changed:0,subjects:{}});
 function valid(s){
  return exact(s,['version','enabled','changed','subjects'])&&s.version===1&&typeof s.enabled==='boolean'&&stamp(s.changed)&&
   object(s.subjects)&&Object.keys(s.subjects).length<=27&&Object.entries(s.subjects).every(([id,r])=>topic(id)&&
    exact(r,['seen','stage','due','last','score','total','runs','paper'])&&stamp(r.seen)&&stamp(r.last)&&stamp(r.due)&&
    number(r.stage,3)&&number(r.total,4)&&number(r.score,r.total)&&number(r.runs,1000000)&&
    typeof r.paper==='string'&&r.paper.length<=100&&(!r.paper||/^(?:dept-(?:[1-9]|1[0-2])|(?:case|seminar)-[1-6]|research-[1-3])(?:,(?:dept-(?:[1-9]|1[0-2])|(?:case|seminar)-[1-6]|research-[1-3])){0,3}:\d{1,6}$/.test(r.paper)));
 }
 function row(seen,now,missed){
  return {seen,stage:0,due:now+(missed?0:day),last:0,score:0,total:0,runs:0,paper:''};
 }
 function subjectsFor(id){
  if(topic(id))return [id];
  if(/^year-[1-4]$/.test(id))return Array.from({length:3},(_,i)=>'dept-'+((+id.at(-1)-1)*3+i+1));
  if(id==='year-5')return Array.from({length:12},(_,i)=>'dept-'+(i+1));
  if(id==='final-2')return Array.from({length:6},(_,i)=>'seminar-'+(i+1));
  if(id==='final-3')return Array.from({length:3},(_,i)=>'research-'+(i+1));
  return [];
 }
 function facts(record){
  const latest=new Map(),out={};
  for(const h of record.student.history){
   const prior=latest.get(h.id);
   if(!prior||prior.date<h.date)latest.set(h.id,h);
  }
  for(const id of Object.keys(record.read))if(topic(id))out[id]={seen:0,missed:false};
  for(const [id,result] of Object.entries(record.results)){
   const h=latest.get(id),missed=h?.date===result.date?h.missed:result.last*10<9*(id.startsWith('year-')?(id==='year-5'?24:12):id.startsWith('final-')?30:/^(dept|case)-/.test(id)?10:20)?subjectsFor(id):[];
   for(const subject of new Set([...subjectsFor(id),...missed])){
    const prior=out[subject],wrong=missed.includes(subject);
    if(!prior||prior.seen<result.date)out[subject]={seen:result.date,missed:wrong};
    else if(prior.seen===result.date&&wrong)prior.missed=true;
   }
  }
  return out;
 }
 function seed(s,record,now){
  if(!valid(s)||!stamp(now))throw Error('Check review record');
  const next={...s,subjects:{...s.subjects}};
  if(!s.enabled)return next;
  for(const [id,f] of Object.entries(facts(record))){
   const old=next.subjects[id];
   if(!old)next.subjects[id]=row(f.seen,now,f.missed);
   else if(f.seen>old.seen){
    next.subjects[id]={...old,seen:f.seen,...(f.missed?{stage:0,due:Math.min(old.due,now)}:{})};
   }
  }
  return next;
 }
 function due(s,now){
  if(!valid(s))throw Error('Check review record');
  return Object.entries(s.subjects).filter(([,r])=>r.due<=now)
   .sort(([a,x],[b,y])=>x.stage-y.stage||x.due-y.due||a.localeCompare(b)).map(([id])=>id);
 }
 function finish(s,groups,paper,now){
  if(!valid(s)||!stamp(now)||!object(groups)||!Object.keys(groups).length||Object.keys(groups).length>4)throw Error('Check practice');
  const next={...s,changed:now,subjects:{...s.subjects}};let changed=false;
  if(!s.enabled)return s;
  for(const [id,g] of Object.entries(groups)){
   if(!topic(id)||!exact(g,['score','total'])||!number(g.total,4)||!g.total||!number(g.score,g.total))throw Error('Check practice answers');
   const old=s.subjects[id]||row(0,now,true);
   if(old.paper===paper)continue;
   changed=true;
   const correct=g.score===g.total,ready=old.due<=now;
   const stage=correct?(ready?Math.min(old.stage+1,3):old.stage):0;
   const when=correct?(ready?now+intervals[old.stage]*day:old.due):now+day;
   next.subjects[id]={...old,stage,due:when,last:now,score:g.score,total:g.total,runs:Math.min(1000000,old.runs+1),paper};
  }
  if(!valid(next))throw Error('Check practice record');
  return changed?next:s;
 }
 function merge(here,file){
  if(!valid(here)||!valid(file))throw Error('Check review backup');
  const subjects={...file.subjects};
  for(const [id,r] of Object.entries(here.subjects)){
   const f=subjects[id];
   subjects[id]=!f||r.last>f.last?r:r.last<f.last?f:{...r,seen:Math.max(r.seen,f.seen),stage:Math.min(r.stage,f.stage),due:Math.min(r.due,f.due),runs:Math.max(r.runs,f.runs)};
  }
  return {...here,changed:Math.max(here.changed,file.changed),subjects};
 }
 return {blank,valid,topic,seed,due,finish,merge,subjectsFor};
}

(function(){
 'use strict';
 const model=reviewRecords(),key='veymont-review',scopeKey='veymont-review-scope';
 window.VeymontReview=model;
 function mount(){
  const by=id=>document.getElementById(id),panel=by('review-plan'),form=by('review-practice');
  if(!panel&&!form)return;
  if((panel||form).dataset.mounted)return;
  (panel||form).dataset.mounted='true';
  const codec=window.VeymontStudent;
  const read=k=>{const raw=localStorage.getItem(k);return raw===null?null:JSON.parse(raw)};
  const login=()=>{try{return localStorage.getItem('veymont.account-change')||'guest'}catch{return null}};
  const startLogin=login();
  const element=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el};
  const link=(href,text)=>{const a=element('a',text);a.href=href;return a};
  const friendly=n=>new Date(n).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  const status=text=>{const node=by(panel?'review-summary':'review-status');if(node)node.textContent=text};
  const practiceURL=(ids,round=Math.floor(Math.random()*999999))=>'/my-study/portal?review='+ids.join(',')+'&round='+round;
  let submitted=false,blocked=false;
  function readState(){
   const raw=localStorage.getItem(key),s=raw===null?model.blank():JSON.parse(raw);
   if(!model.valid(s))throw Error('Your saved review record needs attention. Download a notebook backup before clearing it.');
   const scope=localStorage.getItem(scopeKey),locked=raw!==null&&scope!==login();
   const record=read('veymont-record');
   if(record&&(!window.validStudyRecord||!window.validStudyRecord(record)))throw Error('Your study recording settings could not be read. Practice is still available without saving.');
   return {s,raw,locked,paused:record?.paused===true};
  }
  function write(s,previous){
   if(startLogin!==login()||previous.locked)throw Error('The account used in this browser changed. Return to the portal before saving a new review.');
   if(localStorage.getItem(key)!==previous.raw)throw Error('Your review changed in another tab. Reload to use the newest schedule.');
   if(!model.valid(s))throw Error('Review could not be saved.');
   localStorage.setItem(key,JSON.stringify(s));
   localStorage.setItem(scopeKey,startLogin);
  }
  function record(){
   if(!codec)throw Error('The student record could not load. You can still choose a subject to practise.');
   const four=read('veymont-four-years'),independent=read('veymont-independent');
   if(four&&!window.validFourYears?.(four)||independent&&!window.validIndependent?.(independent))throw Error('Your examination record could not be read. You can still choose a practice subject.');
   return codec.project(four,independent,codec.load());
  }
  function schedule(){
   const state=readState();
   if(state.s.enabled&&!state.locked&&!state.paused){
    const next=model.seed(state.s,record(),Date.now());
    if(JSON.stringify(next)!==state.raw){write(next,state);return readState()}
   }
   return state;
  }
  function paint(){
   if(!panel||blocked)return;
   const choices=new Map(JSON.parse(panel.dataset.reviewSubjects)),go=by('review-go'),list=by('review-due'),toggle=by('review-enable');
   go.replaceChildren();list.replaceChildren();
   const today=by('review-today');if(today){today.replaceChildren();today.hidden=true}
   try{
    const {s,locked,paused}=schedule(),now=Date.now();
    toggle.checked=s.enabled&&!locked;
    toggle.disabled=startLogin!==login();
    if(locked){
     status('This review belongs to an earlier browser session or an imported notebook. Turn on the schedule to use it here, or clear it to start fresh.');
     return;
    }
    const due=model.due(s,now),all=Object.keys(s.subjects),mature=Object.values(s.subjects).filter(r=>r.stage===3).length;
    status(paused?'Saving is paused in My Study. You can practise now without changing your schedule.':!s.enabled?'Review saving is off. Choose a subject below to practise, or turn on a schedule for the results already on this browser.':!all.length?'Your schedule is ready. Study a case or take an examination to receive suggestions, or choose a subject below.':due.length?due.length+' '+(due.length===1?'subject is':'subjects are')+' ready for review. Four questions make one sitting.': 'No review is due yet. Your next subject returns '+friendly(Math.min(...Object.values(s.subjects).map(r=>r.due)))+'.');
    if(s.enabled&&all.length){
     if(today&&due.length){today.hidden=false;today.append('Optional · ',link('#review','Four questions from earlier learning are ready to review.'))}
     const start=link(practiceURL((due.length?due:all).slice(0,4)),due.length?'Begin today’s review':'Practise ahead');start.className='primary';go.append(start);
     const summary=element('span',mature+' of '+all.length+' subjects have reached monthly practice');summary.className='small';go.append(summary);
     const ordered=[...all].sort((a,b)=>s.subjects[a].due-s.subjects[b].due||a.localeCompare(b));
     for(const id of ordered.slice(0,8)){
      const r=s.subjects[id],li=element('li');
      li.append(link(practiceURL([id]),choices.get(id)||id),element('span',(r.due<=now?'Ready today':'Next '+friendly(r.due))+(r.runs?' · Last '+r.score+'/'+r.total:'')));
      list.append(li);
     }
     if(all.length>8)list.append(element('li',(all.length-8)+' more subjects remain in your schedule. The next eight appear as earlier reviews are completed.'));
    }
   }catch(e){status(e.message||'Review saving is unavailable. You can still choose a subject and practise.')}
  }
  if(panel){
   by('review-enable').onchange=e=>{
    try{
     const before=readState();
     if(startLogin!==login())throw Error('The account used here changed. Reload before choosing review settings.');
     if(before.locked&&e.target.checked&&!confirm('Use this browser’s saved review schedule and examination results for the current reader? Choose Cancel, then Clear review schedule if these belong to someone else.')){e.target.checked=false;return}
     if(before.locked)localStorage.setItem(scopeKey,startLogin);
     const current=readState();write({...current.s,enabled:e.target.checked,changed:Date.now()},current);paint();
    }catch(error){status(error.message);e.target.checked=false}
   };
   by('review-practise').onclick=()=>{
    const topic=by('review-subject').value;
    if(model.topic(topic))location.assign(practiceURL([topic]));
   };
   by('review-clear').onclick=()=>{
    try{
     const previous=localStorage.getItem(key);
     if(!confirm('Clear the review schedule and practice results on this browser? Examination marks and diplomas are unchanged.'))return;
     if(startLogin!==login()||localStorage.getItem(key)!==previous)throw Error('This browser changed. Reload before clearing the schedule.');
     localStorage.removeItem(key);localStorage.removeItem(scopeKey);paint();
     status('Review schedule cleared. Your coursework and diplomas remain in their own records.');
    }catch(e){status(e.message||'The review schedule could not be cleared.')}
   };
   paint();
  }
  if(form){
   const paper=JSON.parse(form.dataset.paper),fields=[...form.querySelectorAll('fieldset')];
   by('review-mark').disabled=false;
   let initialScope;
   try{
    initialScope=localStorage.getItem(scopeKey);
    const {s,paused,locked}=readState();
    status(locked?'Your earlier review schedule is paused for this browser session. Answers can be checked here; no result will be saved.':paused?'Recording is paused. This practice will not be saved.':s.enabled?'Your completed practice will update this browser’s review schedule.':'Review saving is off. You can check every answer without recording a result.');
   }catch(e){status(e.message)}
   form.onsubmit=e=>{
    e.preventDefault();if(submitted||blocked)return;
    const values=fields.map(field=>field.querySelector('input:checked'));
    const missing=values.findIndex(v=>!v);
    if(missing>=0){status('Choose an answer to all four questions before checking.');fields[missing].querySelector('input').focus();return}
    const selected=values.map(v=>Number(v.value));
    if(selected.some((n,i)=>!Number.isInteger(n)||n<0||n>=paper.items[i].choices.length))return;
    submitted=true;
    const groups={},result=by('review-result');let score=0;
    paper.items.forEach((q,i)=>{
     const ok=selected[i]===q.answer,box=by('review-feedback-'+i);
     score+=Number(ok);
     const group=groups[q.study]||{score:0,total:0};group.score+=Number(ok);group.total++;groups[q.study]=group;
     box.hidden=false;box.replaceChildren(element('strong',ok?'Correct.':'Read this again.'),element('p','Answer: '+q.choices[q.answer]),element('p',q.feedback[selected[i]]));
     const a=link(q.unit,'Return to the study notes');a.target='_blank';a.rel='noopener';box.append(a);
     for(const radio of fields[i].querySelectorAll('input'))radio.disabled=true;
    });
    by('review-mark').disabled=true;result.hidden=false;
    result.replaceChildren(element('h2',score+' of 4 answered correctly'),element('p',score===4?'You followed the evidence through this set. A later review will give you another opportunity to use it.':'Take time with the explanations above and reopen the passages before your next practice.'));
    let saved=false;
    try{
     const before=readState();
     if(initialScope!==localStorage.getItem(scopeKey)||before.locked||startLogin!==login())throw Error('The browser session changed. The answers were checked, but this practice was not added to a schedule.');
     if(before.s.enabled&&!before.paused){
      const next=model.finish(before.s,groups,paper.topics.join(',')+':'+paper.round,Date.now());
      write(next,before);saved=true;
      const list=element('ul');
      for(const id of paper.topics){const r=next.subjects[id];list.append(element('li',paper.items.find(q=>q.study===id).title+' · Next review '+friendly(r.due)))}
      result.append(list);
     }
     status(saved?'Practice saved on this browser. Examination marks are unchanged.':'Answers checked without saving a practice record.');
    }catch(error){status(error.message||'Answers were checked, but the practice could not be saved.')}
    const actions=element('div');actions.className='actions';
    const back=link('/my-study/portal#review','Return to my portal');back.className='primary';
    actions.append(back,link(practiceURL(paper.topics,(paper.round+1)%999999),'Try another four questions'));result.append(actions);result.focus();
   };
  }
  function changed(event){
   if(startLogin!==login()){
    blocked=true;
    if(form){form.reset();for(const input of form.querySelectorAll('input,button'))input.disabled=true;for(const node of form.querySelectorAll('.review-feedback')){node.hidden=true;node.replaceChildren()}by('review-result').hidden=true}
    if(panel){by('review-due').replaceChildren();by('review-go').replaceChildren();by('review-enable').disabled=true}
    status('The account used here changed. Reload before starting another review.');return;
   }
   if(!event?.key||[key,'veymont-student','veymont-record','veymont-four-years','veymont-independent'].includes(event.key))paint();
  }
  for(const event of ['storage','pageshow','focus','veymont:student-update','veymont:student-sync'])window.addEventListener(event,changed);
 }
 if(document.readyState==='complete')mount();else window.addEventListener('DOMContentLoaded',mount,{once:true});
})();
