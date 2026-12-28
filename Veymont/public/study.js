// This page only reads the existing place markers. It never opens a notebook entry.
(function(){
 'use strict';
 const by=id=>document.getElementById(id);
 const page=by('my-study');
 if(!page)return;
 const canon=JSON.parse(page.dataset.canon),titles=JSON.parse(page.dataset.lessons);
 const parts=['Outline','First reading','Second reading','Third reading','Exercise'];
 const keys=['chapter','close-location','study-location','guided'];
 let unavailable=false;
 function read(key){
  let raw;
  try{raw=localStorage.getItem('veymont-'+key)}catch{unavailable=true;return null}
  try{return raw&&JSON.parse(raw)}catch{return null}
 }
 function place(path,type){
  if(typeof path!=='string')return;
  const m=/^\/(bible|courses|close-reading)\/([a-z0-9-]+)\/(paper|[1-9]\d{0,2})(?:\/([1-4]))?$/.exec(path);
  if(!m||m[1]!==type||m[4]&&type!=='close-reading')return;
  const book=canon.find(b=>b[0]===m[2]);
  if(!book)return;
  if(m[3]==='paper')return type==='courses'?{label:book[1]+' · Final paper'}:null;
  const c=Number(m[3]),size=book[2][c-1];
  if(!size||type==='close-reading'&&c>book[3])return;
  return {label:(book[0]==='psalms'?'Psalm':book[1])+' '+c,size,part:parts[m[4]||0],slug:book[0]+'-'+c};
 }
 function lesson(s){
  if(!s||!Number.isInteger(s.last)||s.last<1||s.last>titles.length||!s.lessons||typeof s.lessons!=='object'||Array.isArray(s.lessons))return;
  if(!Object.keys(s.lessons).every(k=>/^[1-9]\d*$/.test(k)&&+k<=titles.length&&[0,1,2,3].includes(s.lessons[k])))return;
  const first=titles.findIndex((_,i)=>s.lessons[i+1]!==3)+1;
  if(!first)return ['Every lesson complete','/guided','Review'];
  const next=s.last<titles.length&&s.lessons[s.last+1]!==3?s.last+1:first;
  const n=s.lessons[s.last]===3?next:s.last;
  return [titles[n-1]+' · Question '+((s.lessons[n]||0)+1)+' of 3','/guided/'+n,'Continue'];
 }
 const original={};
 ['guided','course','close'].forEach(id=>{
  original[id]=[by('ms-'+id+'-info').textContent,by('ms-'+id).getAttribute('href'),'Begin'];
 });
 const lead=by('ms-intro').textContent,notice=by('ms-local').firstChild.nodeValue;
 function refresh(){
  unavailable=false;
  const [bible,close,course,practice]=keys.map(read);
  const reading=place(bible&&bible.url,'bible'),detailed=place(close,'close-reading'),
        book=place(course&&course.url,'courses'),guided=lesson(practice);
  const current={
   guided,
   course:book&&[book.label,course.url,'Continue'],
   close:detailed&&[detailed.label+' · '+detailed.part,close,'Continue']
  };
  for(const id of Object.keys(original)){
   const [line,url,action]=current[id]||original[id],link=by('ms-'+id);
   by('ms-'+id+'-info').textContent=line;
   link.href=url;link.textContent=action;
   link.setAttribute('aria-label',action+' '+link.previousElementSibling.firstElementChild.textContent+' · '+line);
  }
  const saved=reading||detailed||book||guided;
  by('ms-welcome').textContent=saved?'Welcome back':'Welcome to Veymont';
  const bibleLink=by('ms-bible'),sermon=by('ms-prepare');
  sermon.hidden=!reading;
  if(reading){
   const a=bible.verse,z=bible.last;
   const verse=Number.isInteger(a)&&a>0&&a<=reading.size?a:0;
   const range=verse?String(verse)+(Number.isInteger(z)&&z>verse&&z<=reading.size?'-'+z:''):'';
   const ref=reading.label+(range?':'+range.replace('-','–'):'');
   by('ms-intro').textContent='Your Bible is open at '+ref+'.';
   bibleLink.href=bible.url+(range?'#v'+range:'');bibleLink.textContent='Return to '+ref;
   sermon.href='/sermons#text-'+reading.slug+(range?'-v'+range:'');sermon.textContent='Prepare a sermon on '+ref;
  }else{
   by('ms-intro').textContent=unavailable?'Choose a passage or a short lesson to begin.':saved?'Your studies are ready whenever you are.':lead;
   bibleLink.href='/bible';bibleLink.textContent='Open the Bible';
  }
  by('ms-local').firstChild.nodeValue=unavailable?'This browser can’t show saved places. ':notice;
 }
 refresh();
 window.addEventListener('pageshow',refresh);
 window.addEventListener('storage',e=>{if(!e.key||keys.some(k=>'veymont-'+k===e.key))refresh()});
 const pairs=by('ms-pairs').children,picker=by('ms-picker');
 let cursor=0;
 function turn(direction){
  pairs[cursor].hidden=true;
  cursor=(cursor+direction+pairs.length)%pairs.length;
  pairs[cursor].hidden=false;
  by('ms-position').textContent=(cursor+1)+' of '+pairs.length;
 }
 picker.firstElementChild.onclick=()=>turn(-1);
 picker.lastElementChild.onclick=()=>turn(1);
 turn(0);picker.hidden=false;
})();

// Build a day's list from verifiable marks. A saved list holds only task IDs.
// Never count an opened link as a completed lesson.
function daybookPlan({date,settings,prior,bible,school,academic,marks,practice,canon,titles,subjects,calendar}){
 const book=[],nt=[],tasks=new Map(),chosen=[];
 const add=t=>{tasks.set(t.id,t);return t};
 const days=['First reading','Second reading','Third reading','Right division','Examination'];
 let week=0;
 for(const [id,name,verses] of canon)for(const [i,len] of verses.entries()){
  const label=(id==='psalms'?'Psalm':name)+' '+(i+1),chapter=id+'/'+(i+1),n=book.length+1;
  book.push(add({id:'r'+n,label,kind:'Read and answer',href:'/guided/plan/'+n,minutes:Math.ceil(len/8)+2,done:!!bible.done[n]}));
  if(week||id==='matthew'){
   week++;
   days.forEach((day,index)=>{
    const key='t'+week+'-'+(index+1);
    nt.push(add({id:key,label:label+' · '+day,kind:'New Testament',href:'/new-testament/'+chapter+'/'+(index+1),minutes:[12,12,12,15,10][index],done:!!marks[key]}));
   });
  }
 }
 const guided=titles.map((label,i)=>add({id:'g'+(i+1),label,kind:'Guided Study',href:'/guided/'+(i+1),minutes:8,done:practice.lessons[i+1]===3}));
 const bySubject=new Map();
 for(const [id,slug,subject,lessons] of subjects){
  const progress=academic(id);
  if(!progress)throw Error('Academic marks unavailable');
  bySubject.set(id,[...lessons,'Examination','Research paper'].map((name,i)=>{
   const slot=i+1,step=slot===17?'exam':slot===18?'paper':slot;
   return add({id:'a'+id+'-'+slot,kind:subject,label:name,href:'/topics/'+slug+'/'+step,minutes:slot===18?45:slot===17?20:15,done:progress.has(slot)>=(slot===17?6:1)});
  }));
 }
 const sequence=settings.track==='nt'?nt:settings.track==='guided'?guided:book;
 const plan=school.overview(bible,date),day=plan.active;
 const remaining=sequence.filter(t=>!t.done);
 const upcoming=sequence===book?book.slice(day.a-1,day.z):remaining.slice(0,1);
 function include(t,required=false){
  if(!t||chosen.includes(t))return;
  const minutes=chosen.reduce((n,e)=>n+(e.done?0:e.minutes),0);
  if(required||minutes+t.minutes<=settings.minutes)chosen.push(t);
 }
 if(prior&&prior.date===date&&Array.isArray(prior.ids)&&prior.ids.length>0&&prior.ids.length<=8&&
    prior.ids.every(id=>tasks.has(id))&&new Set(prior.ids).size===prior.ids.length){
  prior.ids.forEach(id=>include(tasks.get(id),true));
 }else{
  for(const row of upcoming){
   if(row.done||chosen.every(t=>t.done))include(row,true);
   else if(chosen.filter(t=>!t.done).reduce((n,t)=>n+t.minutes,0)+row.minutes<=settings.minutes)include(row,true);
   else break;
  }
  if(settings.level>=2&&(!upcoming.length||chosen.length===upcoming.length)){
   const group=bySubject.get(settings.subject);
   let row;
   if(group)row=group.find(t=>!t.done);
   else if(calendar){
    const due=calendar.find(t=>!t.done&&t.date<=date);
    if(due)row=tasks.get('a'+due.id+'-'+due.slot);
   }else row=[...bySubject.values()].flat().find(t=>!t.done);
   include(row,chosen.length===0||chosen.every(t=>t.done));
  }
  if(settings.level===3){
   const extra=sequence===guided?nt:guided;
   include(extra.find(t=>!t.done));
   if(sequence!==book)include(remaining[1]);
  }
 }
 const next=remaining.find(t=>!chosen.includes(t));
 return {chosen,next,complete:chosen.every(t=>t.done),pending:chosen.filter(t=>!t.done),ids:chosen.map(t=>t.id)};
}

(function(){
 'use strict';
 const get=id=>document.getElementById(id),panel=get('daybook');
 if(!panel||!window.dailyBible||!window.academicProgress)return;
 const school=window.dailyBible,page=get('my-study'),form=get('today-form');
 const canon=JSON.parse(page.dataset.canon),titles=JSON.parse(page.dataset.lessons),subjects=JSON.parse(panel.dataset.subjects);
 const defaults={track:'bible',minutes:45,level:2,subject:0};
 const valid=p=>p&&['bible','nt','guided','diploma','old'].includes(p.track)&&[15,30,45,60].includes(p.minutes)&&[1,2,3].includes(p.level)&&Number.isInteger(p.subject)&&p.subject>=0&&p.subject<=11;
 const key='veymont-daybook',notice=get('today-notice');
 function read(k,fallback){
  const raw=localStorage.getItem('veymont-'+k);
  return raw===null?fallback:JSON.parse(raw);
 }
 function element(tag,label){
  const e=document.createElement(tag);e.textContent=label;return e;
 }
 let displayed='',initialized=false;
 window.addEventListener("veymont:student-sync",()=>refresh());
 function refresh(replace){
  const date=school.dateKey(new Date());
  let settings=replace||defaults;
  try{
   const saved=replace?null:read('daybook',null);
   if(saved)settings=saved.settings;
   const schedule=window.VeymontPortal?.schedule();
   if(!replace&&schedule&&(schedule.changed>(saved?.revised||0)||settings.track==='diploma'))settings={...settings,track:'diploma',minutes:schedule.minutes};
   if(!valid(settings))throw Error('Settings unavailable');
   const bible=school.read(),marks=read('academics',{}),practice=read('guided',{lessons:{}});
   if(!bible||!practice?.lessons||typeof practice.lessons!=='object'||Array.isArray(practice.lessons))throw Error('Reading unavailable');
   const p=read('curriculum',null);
   let calendar=null;
   if(p&&!['old','diploma'].includes(settings.track)&&!settings.subject&&settings.level>1){
    if(!['scripture','ministry','history'].includes(p.path)||![1,2,3,4].includes(p.years)||!['any','weekdays'].includes(p.days)||
      typeof p.start!=='string'||!/^\d{4}-\d\d-\d\d$/.test(p.start)||p.start<'1900-01-01'||p.start>'9995-12-31'||new Date(p.start).toISOString().slice(0,10)!==p.start)throw Error('Calendar unavailable');
    calendar=schoolCalendar(p,subjects,window.academicProgress);
   }
   const diploma=settings.track==='diploma',old=settings.track==='old';
   let plan;
   if(diploma)plan=window.VeymontPortal.today(settings.minutes,!!replace);
   else if(old){
    const completed=window.VeymontStudent.load().old,rows=[];
    for(const [slug,name,verses] of canon.slice(0,39))verses.forEach((len,i)=>{
     const n=rows.length+1;
     rows.push({id:'ot'+n,n,kind:'Old Testament study',label:(slug==='psalms'?'Psalm':name)+' '+(i+1),minutes:Math.ceil(len/6)+12,href:'/old-testament/'+slug+'/'+(i+1),done:!!completed[n]});
    });
    plan=diplomaDay(rows,settings.minutes,saved?.date===date?saved.ids:null);
   }else plan=daybookPlan({date,settings,prior:saved,bible,school,academic:window.academicProgress,marks,practice,canon,titles,subjects,calendar});
   const value=JSON.stringify({settings,date,ids:plan.ids,revised:plan.plan?.changed||schedule?.changed||0});
   if(value!==JSON.stringify(saved))localStorage.setItem(key,value);
   const list=get('today-list'),go=get('today-go'),now=new Date();
   list.replaceChildren();
   get('today-date').textContent=now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
   const hour=now.getHours();
   get('ms-welcome').textContent=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
   get('today-heading').textContent=plan.complete?(plan.chosen.length?'Today’s study is complete':'Reading plan complete'):'Today’s study';
   const minutes=plan.pending.reduce((n,t)=>n+t.minutes,0);
   get('today-total').textContent=plan.chosen.length?(plan.chosen.length-plan.pending.length)+' of '+plan.chosen.length+' complete'+
     (minutes?' · About '+minutes+' min left'+(minutes>settings.minutes?' · Take a break and resume when you’re ready.':''):' · Recorded in My Study.'):'Choose another plan or revisit your transcript.';
   for(const t of plan.chosen){
    const row=document.createElement('li'),a=element('a',t.label);
    a.href=t.href;
    const text=document.createElement('div');
    text.append(element('small',t.kind),a);
    row.append(text,element('span',t.done?'Complete':t.minutes+' min'));
    row.classList.toggle('finished',t.done);
    list.append(row);
   }
   const next=plan.pending[0];
   go.href=next?.href||'/my-stats#transcript';
   go.textContent=next?(plan.pending.length===plan.chosen.length?'Begin today’s study':'Continue today’s study'):'View study record';
   get('today-next').textContent=plan.next?'Next reading · '+plan.next.label:'';
   if(diploma){
    const link=get('today-go').parentNode.querySelector('a[href^="/guided/plan#schedule"],a[data-portal]');
    if(link){link.dataset.portal='1';link.href='/my-study/portal';link.textContent='Calendar and transcript'}
    if(!plan.active)get('today-heading').textContent='Next study day · Study ahead';
    if(!next){go.href='/my-study/portal';go.textContent='Open student portal'}
   }else{
    const link=get('today-go').parentNode.querySelector('a[data-portal]');
    if(link){link.href='/guided/plan#schedule';link.textContent='Bible schedule';delete link.dataset.portal}
   }
   if(!initialized||replace||!get('today-settings').open)for(const k of Object.keys(defaults))form.elements[k].value=String(settings[k]);
   if(!initialized)get('ms-plans').open=false;
   displayed=date;initialized=true;
   if(replace){get('today-settings').open=false;go.focus()}
   notice.textContent=replace?'Study plan saved. Your previous marks are unchanged.':'';
   panel.hidden=false;
  }catch{
   panel.hidden=false;
   get('today-heading').textContent='Today’s study';
   get('today-list').replaceChildren();
   get('today-next').textContent='';
   get('today-total').textContent='Your saved plan is unavailable. You can still study using the links below.';
   get('today-go').href='/guided/plan';
   get('today-go').textContent='Open daily reading';
   get('ms-plans').open=true;
   notice.textContent='Check browser storage or use the default plan. Course marks and writing are kept separately.';
  }
 }
 form.onsubmit=e=>{
  e.preventDefault();
  const {track,minutes,level,subject}=form.elements;
  refresh({track:track.value,minutes:+minutes.value,level:+level.value,subject:+subject.value});
 };
 get('today-reset').onclick=()=>refresh(defaults);
 window.addEventListener('focus',()=>refresh());
 refresh();
 window.addEventListener('pageshow',()=>refresh());
 window.addEventListener('storage',e=>{
  if(!e.key||[key,'veymont-student','veymont-four-years','veymont-independent',school.key,'veymont-guided','veymont-academics','veymont-curriculum'].includes(e.key))refresh();
 });
 const rollover=()=>{if(!document.hidden&&school.dateKey(new Date())!==displayed)refresh()};
 document.addEventListener('visibilitychange',rollover);
 setInterval(rollover,60000);
})();
