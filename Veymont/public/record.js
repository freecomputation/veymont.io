// Private practice and active-time counters. No request, URL log, answer text,
// keystroke content or idle time is part of this record.
(function(){
 'use strict';
 const get=id=>document.getElementById(id),page=get('record-page'),key='veymont-record';
 const calendar=day=>{
  if(typeof day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(day))return false;
  const d=new Date(day+'T12:00:00');
  return !Number.isNaN(d.getTime())&&day===dateKey(d);
 };
 const free=()=>({paused:false,days:{},lessons:{},recent:''});
 const count=x=>Number.isSafeInteger(x)&&x>=0&&x<=100000000;
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function valid(s){
  return Boolean(object(s)&&Object.keys(s).length===4&&typeof s.paused==='boolean'&&
   typeof s.recent==='string'&&/^[01]{0,20}$/.test(s.recent)&&
   object(s.days)&&Object.entries(s.days).every(([day,seconds])=>calendar(day)&&count(seconds))&&
   object(s.lessons)&&Object.entries(s.lessons).every(([n,values])=>/^[1-9]\d{0,3}$/.test(n)&&
    Array.isArray(values)&&values.length===4&&values.every(count)&&values[0]>=values[1]));
 }
 window.validStudyRecord=valid;
 function failure(){
  if(page){
   get('rec-alert').textContent='The study record cannot be saved in this browser. Your lessons are still open.';
   get('rec-toggle').hidden=true;
  }
 }
 function read(){
  try{
   const raw=localStorage.getItem(key);
   if(raw===null)return free();
   const s=JSON.parse(raw);if(valid(s))return s;
  }catch{/* Storage can be unavailable. */}
  failure();return null;
 }
 function write(s){
  try{localStorage.setItem(key,JSON.stringify(s));return true}catch{failure();return false}
 }
 const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 // Film and Bible recording times are optional, separate from notebook exports
 // and never imply that a chapter or lesson is complete.
 function mediaPlaces(kind,players){
  const audio=kind==='audio',placesKey='veymont-'+kind+'-places';
  const remember=get(kind+'-remember'),panel=get(audio?'audio-controls':'film-places');
  const unavailable=(audio?'Listening':'Film')+' times can’t be saved in this browser. You can still use the player.';
  const entries=players.map((player,i)=>{
   const key=audio?'listen-'+i:'film';
   return {player,id:audio?player.dataset.reading:player.dataset.film,
    last:0,limit:()=>player.duration||Number(player.dataset.duration)||112,
    resume:get(key+'-resume'),status:get(key+'-status'),controls:get(key+'-places')};
  });
  function places(){
   const value=localStorage.getItem(placesKey);
   if(value===null)return null;
   const times=JSON.parse(value);
   if(!object(times))throw new Error('Invalid saved times');
   return times;
  }
  function failed(){
   remember.disabled=!remember.checked;
   for(const e of entries){e.resume.hidden=true;e.status.textContent=unavailable}
  }
  function show(){
   panel.hidden=false;
   try{
    const times=places(),state=read();
    remember.checked=Boolean(times);
    if(!state)return failed();
    remember.disabled=state.paused&&!times;
    for(const {player,id,limit,status,resume} of entries){
     status.textContent=state.paused?'Saving is paused in your study record.':'';
     const t=times?.[id];
     resume.hidden=state.paused||!player.paused||player.currentTime>0||!Number.isInteger(t)||t<1||t>=limit();
     if(audio&&player.dataset.program&&!resume.hidden){
      const cues=JSON.parse(player.dataset.program).verses;
      resume.hidden=player.dataset.reading!==id||!cues.some(([a,b,i])=>i===0&&t>=a&&t<b);
     }
     if(!resume.hidden)resume.textContent='Resume at '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
    }
   }catch{failed()}
  }
  remember.onchange=()=>{
   const enable=remember.checked;
   try{
    if(!enable)localStorage.removeItem(placesKey);
    else if(read()?.paused===false&&places()===null)localStorage.setItem(placesKey,'{}');
    for(const entry of entries)entry.last=0;
    show();
   }catch{remember.checked=!enable;failed()}
  };
  for(const entry of entries){
   const {player,id,limit,status,resume,controls}=entry;
   function seek(t,play){
    if(!Number.isFinite(t))return;
    try{
     player.currentTime=Math.max(0,Math.min(t,limit()-1));
     resume.hidden=true;
     if(play){
      player.focus();
      player.play()?.catch(()=>{status.textContent='Choose Play to continue from this point.'});
     }
    }catch{status.textContent='Use the player to choose your place.'}
   }
   resume.onclick=()=>{
    show();
    if(resume.hidden)return;
    try{
     const t=places()?.[id];
     if(Number.isInteger(t)&&t>=1&&t<limit()){
      if(audio&&player.dataset.program)player.dispatchEvent(new CustomEvent('readingresume',{detail:t}));
      else seek(t,true)
     }
    }catch{failed()}
   };
   if(audio){
    controls.hidden=false;
    const near=controls.querySelector('[data-near]');
    if(near)near.onclick=()=>seek(Number(near.dataset.near),true);
    for(const step of controls.querySelectorAll('[data-adjust]')){
     step.onclick=()=>seek(player.currentTime+Number(step.dataset.adjust),false);
    }
    if(!player.dataset.program)player.addEventListener('error',()=>{status.textContent='This recording could not be played. Try the Internet Archive link below.'});
   }
   function save(finish=false){
    const t=Math.floor(player.currentTime);
    if(!remember.checked||(!finish&&(player.ended||!Number.isFinite(t)||t<1||t>=limit()||t===entry.last)))return;
    try{
     // Recheck preferences even when another tab’s storage event is still queued.
     const times=places();
     if(!times||read()?.paused!==false)return;
     const current=audio?player.dataset.reading:id;
     if(finish)delete times[current];
     else times[current]=t;
     localStorage.setItem(placesKey,JSON.stringify(times));
     entry.last=finish?0:t;
    }catch{failed()}
   }
   player.addEventListener('play',()=>{
    resume.hidden=true;
    for(const e of entries)if(e!==entry&&!e.player.paused)e.player.pause();
   });
   player.addEventListener('timeupdate',()=>{if(Math.abs(player.currentTime-entry.last)>=5)save()});
   player.addEventListener('pause',()=>save());
   player.addEventListener('ended',()=>{resume.hidden=true;save(true)});
   document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
   window.addEventListener('pagehide',()=>save());
  }
  window.addEventListener('pageshow',show);
  window.addEventListener('storage',e=>{if(e.key===null||e.key===key||e.key===placesKey)show()});
  show();
 }
 const film=get('film-player');
 // Standalone readers without the shared position service retain the older controls.
 if(!window.VeymontResume&&film?.dataset?.film)mediaPlaces('film',[film]);
 if(!window.VeymontResume&&get('listen-0-player')?.dataset?.reading)mediaPlaces('audio',[get('listen-0-player'),get('listen-1-player')].filter(Boolean));
 // Date each chapter once. A change of pace groups the same completed chapters.
 const planKey='veymont-daily',size=1189;
 const newPlan=()=>({pace:365,done:{}});
 function validPlan(s){
  return Boolean(object(s)&&Object.keys(s).length===2&&[365,730,1189].includes(s.pace)&&object(s.done)&&
   Object.entries(s.done).every(([n,day])=>{
    return /^[1-9]\d{0,3}$/.test(n)&&+n<=size&&calendar(day);
   }));
 }
 function planRead(){
  try{
   const raw=localStorage.getItem(planKey);
   if(raw===null)return newPlan();
   const data=JSON.parse(raw);
   if(validPlan(data))return data;
  }catch{/* Keep any unreadable data intact. */}
  return null;
 }
 function planSave(s){
  if(!validPlan(s))return false;
  try{localStorage.setItem(planKey,JSON.stringify(s));return true}catch{return false}
 }
 function group(s,day){
  const a=Math.floor((day-1)*size/s.pace)+1,z=Math.floor(day*size/s.pace);
  let next=0,finished='';
  for(let n=a;n<=z;n++){
   if(!next&&!s.done[n])next=n;
   if(s.done[n]>finished)finished=s.done[n];
  }
  return {day,a,z,next,finished:next?'':finished};
 }
 function overview(s,today=dateKey(new Date())){
  let next=null,last=null,count=0;
  for(let day=1;day<=s.pace;day++){
   const g=group(s,day);
   if(g.next){if(!next)next=g}
   else{count++;if(g.finished===today)last=g}
  }
  const complete=count===s.pace;
  return {next,last,count,complete,today,active:last||next||group(s,s.pace)};
 }
 window.dailyBible={read:planRead,save:planSave,valid:validPlan,blank:newPlan,dateKey,group,overview,
  day:(s,n)=>Math.ceil(n*s.pace/size),key:planKey};
 const sum=items=>items.reduce((a,b)=>a+b,0);
 function time(sec){
  const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60);
  return h?h+'h '+m+'m':m?m+'m '+sec%60+'s':sec+'s';
 }
 const pct=(n,total)=>total?(n&&n<total&&(100*n/total<1||100*n/total>99)?Number((100*n/total).toFixed(1)):Math.round(100*n/total))+'%':'—';
 // Build the passage list from public labels and local counters. Visiting the
 // record never changes the saved answers, dates, or position in a lesson.
 function reviewByPassage(s){
  const panel=get('rec-passages');
  if(!panel?.dataset?.short)return;
  const daily=[''],short=['',...JSON.parse(panel.dataset.short)];
  for(const [book,chapters] of JSON.parse(get('daily-record').dataset.books)){
   for(let c=1;c<=chapters;c++)daily.push((book==='Psalms'?'Psalm':book)+' '+c);
  }
  const rows=[];
  for(const [id,[asked,right,retries,help]] of Object.entries(s.lessons)){
   const n=Number(id),isDaily=n>5000;
   const label=isDaily?daily[n-5000]:short[n];
   if(!label||!(asked||help||retries))continue;
   rows.push({label,asked,right,retries,help,
    activity:isDaily?'Daily reading':'Short lesson',
    url:isDaily?'/guided/plan/'+(n-5000)+'#check':'/guided/'+n,
    revisit:asked>right||help>0,score:(right+1)/(asked+help+1)});
  }
  panel.hidden=!rows.length;
  rows.sort((a,b)=>a.score-b.score||a.label.localeCompare(b.label));
  const results=get('passage-results'),search=get('passage-query'),all=get('passage-all'),more=get('passage-more');
  function show(limit){
   const term=search.value.trim().toLowerCase().replace(/^psalms\b/,'psalm').replace(/-/g,'–');
   const matches=rows.filter(r=>{
    if(!all.checked&&!r.revisit)return false;
    const label=r.label.toLowerCase();
    if(/^.+ \d+$/.test(term))return label.split(':')[0]===term;
    return label.includes(term)||r.activity.toLowerCase().includes(term);
   });
   const shown=matches.slice(0,limit);
   const status=get('passage-count');
   status.textContent=matches.length?'Showing '+shown.length+' of '+matches.length+(matches.length===1?' passage.':' passages.'):
    term?'No matching passages. Try a book name.':'No passages need review. You can still see all your practice.';
   results.textContent='';
   for(const row of shown){
    const line=document.createElement('li'),link=document.createElement('a'),detail=document.createElement('p');
    link.href=row.url;link.textContent=row.label+' · '+row.activity;
    const stats=[row.asked?row.right+' of '+row.asked+' right first time ('+pct(row.right,row.asked)+')':'No first answer recorded'];
    if(row.retries)stats.push(row.retries+(row.retries===1?' retry':' retries'));
    if(row.help)stats.push(row.help+(row.help===1?' walkthrough':' walkthroughs'));
    detail.textContent=stats.join(' · ');detail.className='small';line.append(link,detail);results.appendChild(line);
   }
   more.hidden=shown.length>=matches.length;
   more.onclick=()=>{
    const first=shown.length;
    show(limit+6);
    results.children[first]?.querySelector('a')?.focus();
   };
  }
  search.oninput=all.onchange=()=>show(6);
  if(!rows.some(r=>r.revisit))all.checked=true;
  show(6);
 }
 // Reconstruct a calendar from completed chapters and measured time only.
 // Older dates can have readings but no recorded seconds, even when paused.
 let pickedDay='';
 function studyCalendar(s){
  const panel=get('rec-calendar');
  if(!panel)return;
  const plan=planRead();
  if(!plan){panel.hidden=true;return}
  const current=dateKey(new Date()),now=current.slice(0,7);
  const labels=[''];
  for(const [name,count] of JSON.parse(get('daily-record').dataset.books)){
   for(let n=1;n<=count;n++)labels.push((name==='Psalms'?'Psalm':name)+' '+n);
  }
  const byDate=new Map();
  for(const [index,day] of Object.entries(plan.done)){
   if(!byDate.has(day))byDate.set(day,[]);
   byDate.get(day).push(+index);
  }
  const stamps=[...new Set([...byDate.keys(),...Object.keys(s.days).filter(d=>s.days[d])])].sort();
  const months=[...new Set([now,...stamps.map(d=>d.slice(0,7))])].sort();
  const picker=get('month-picker'),grid=get('month-days'),detail=get('month-selection');
  const back=get('month-prev'),ahead=get('month-next');
  const dayDate=d=>new Date(d+'T12:00:00');
  const dateName=d=>dayDate(d).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  const countText=(n,noun)=>n+' '+noun+(n===1?'':'s');
  const monthly=months.includes(picker.value)?picker.value:now;
  picker.textContent='';
  for(const m of months){
   const choice=document.createElement('option');choice.value=m;
   choice.textContent=dayDate(m+'-01').toLocaleDateString('en-US',{month:'long',year:'numeric'});
   picker.appendChild(choice);
  }
  function draw(m){
   picker.value=m;
   const i=months.indexOf(m);
   back.disabled=i===0;ahead.disabled=i===months.length-1;
   const recorded=stamps.filter(d=>d.slice(0,7)===m);
   const readings=sum(recorded.map(d=>byDate.get(d)?.length||0));
   const seconds=sum(recorded.map(d=>s.days[d]||0));
   const tally=[countText(recorded.length,'study day'),countText(readings,'chapter')];
   if(seconds)tally.push(time(seconds)+' active');
   get('month-total').textContent=recorded.length?tally.join(' · '):'No activity recorded this month.';
   grid.textContent='';
   const btns=new Map();
   function choose(stamp){
    pickedDay=stamp;
    for(const [day,btn] of btns)btn.setAttribute('aria-pressed',String(day===stamp));
    detail.textContent='';
    if(!stamp)return;
    const heading=document.createElement('strong');
    heading.textContent=dateName(stamp);detail.appendChild(heading);
    const duration=document.createElement('p');
    duration.textContent=s.days[stamp]?time(s.days[stamp])+' of active study':'No active time recorded.';
    detail.appendChild(duration);
    for(const n of byDate.get(stamp)||[]){
     const a=document.createElement('a');
     a.href='/guided/plan/'+n;a.textContent=labels[n];
     detail.appendChild(a);
    }
   }
   const first=dayDate(m+'-01');
   for(let j=0;j<first.getDay();j++)grid.appendChild(document.createElement('span'));
   for(let d=first;dateKey(d).slice(0,7)===m;d.setDate(d.getDate()+1)){
    const day=dateKey(d),indices=byDate.get(day),active=s.days[day],used=Boolean(indices||active);
    const cell=document.createElement(used?'button':'span');
    cell.textContent=String(d.getDate());
    if(day===current)cell.setAttribute('aria-current','date');
    if(used){
     cell.type='button';btns.set(day,cell);
     const title=[dateName(day)];
     if(indices){cell.className='has-reading';title.push(countText(indices.length,'chapter'))}
     if(active)title.push(time(active)+' active');
     cell.setAttribute('aria-label',title.join(', '));
     cell.onclick=()=>choose(day);
    }else cell.setAttribute('aria-hidden','true');
    grid.appendChild(cell);
   }
   choose(btns.has(pickedDay)?pickedDay:recorded[recorded.length-1]||'');
  }
  back.onclick=()=>draw(months[months.indexOf(picker.value)-1]);
  ahead.onclick=()=>draw(months[months.indexOf(picker.value)+1]);
  picker.onchange=()=>draw(picker.value);
  draw(monthly);panel.hidden=false;
 }
 function report(s){
  if(!page)return;
  let guided={},readable=true;
  try{
   const raw=localStorage.getItem('veymont-guided');
   if(raw!==null){
    const lessons=JSON.parse(raw)?.lessons;
    if(object(lessons)&&Object.values(lessons).every(v=>[1,2,3].includes(v)))guided=lessons;
    else readable=false;
   }
  }catch{readable=false}
  const partial=Object.keys(guided).filter(k=>+k>=1&&+k<=Number(page.dataset?.lessons)&&String(+k)===k&&guided[k]<3).length;
  // Course completion survives an unavailable practice history.
  if(!s){
   const total=Number(page.dataset?.lessons)||0;
   let done=0;
   for(let i=1;i<=total;i++)if(guided[i]===3)done++;
   window.dailyBible.transcript={guided:readable?done:null,total,partial};
   return;
  }
  const put=(id,v)=>{get('rec-'+id).textContent=String(v)};
  const bar=(id,n)=>{
   const p=get('bar-'+id);p.value=n;
   put(id,n+' of '+p.max+' · '+pct(n,p.max));
  };
  const button=get('rec-toggle');button.hidden=false;
  button.textContent=s.paused?'Resume time and practice recording':'Pause time and practice recording';
  put('alert',s.paused?'Time and practice recording is paused.':'');
  bar('seminars',Number(document.body.dataset.done)||0);
  let n=0,done=0,asked=0,right=0,retries=0,help=0;
  for(const row of page.querySelectorAll('[data-unit]')){
   let complete=0,total=0,correct=0;
   for(let k=0;k<Number(row.dataset.unit);k++){
    n++;if(guided[n]===3)complete++;
    const [a,b,r,h]=s.lessons[n]||[0,0,0,0];
    total+=a;correct+=b;retries+=r;help+=h;
   }
   const cells=row.querySelectorAll('td');cells[0].textContent=complete+' / '+row.dataset.unit;
   cells[1].textContent=total?correct+' / '+total+' · '+pct(correct,total):'—';
   done+=complete;asked+=total;right+=correct;
  }
  // Daily readings use their own stable ID space alongside short lessons.
  let dayAsked=0,dayRight=0;
  for(const [id,[a,b,r,h]] of Object.entries(s.lessons)){
   if(+id<=5000||+id>6189)continue;
   dayAsked+=a;dayRight+=b;retries+=r;help+=h;
  }
  asked+=dayAsked;right+=dayRight;
  // The transcript shares the dashboard's counts, never the underlying answers.
  window.dailyBible.transcript={guided:readable?done:null,total:n,partial,asked,right,retries,help};
  put('daily-score',dayAsked?dayRight+' / '+dayAsked+' · '+pct(dayRight,dayAsked):'—');
  bar('guided',done);put('asked',asked);put('right',right);put('retries',retries);put('help',help);put('accuracy',pct(right,asked));
  // Offer one voluntary review. Keep the location and all counts local.
  const review=get('rec-practise'),again=get('rec-practise-link');
  const missed=Object.entries(s.lessons).filter(([id,[a,b,,h]])=>(+id<=n||+id>5000&&+id<=6189)&&(a>b||h));
  missed.sort(([,a],[,b])=>((a[1]+1)/(a[0]+a[3]+1))-((b[1]+1)/(b[0]+b[3]+1)));
  review.hidden=!missed.length;
  if(missed.length){
   const id=missed[0][0];
   again.href=+id>5000?'/guided/plan/'+(+id-5000)+'#check':'/guided/'+id;
   again.textContent=+id>5000?'Daily study, reading '+(+id-5000):'Guided Study, lesson '+id;
  }
  studyCalendar(s);
  reviewByPassage(s);
  const recent=s.recent;
  if(recent.length===20){
   const prior=sum([...recent.slice(0,10)].map(Number))*10,latest=sum([...recent.slice(10)].map(Number))*10;
   const diff=latest-prior;
   put('trend','Your last ten first answers were '+latest+'% correct, compared with '+prior+'% for the ten before. '+(diff===0?'Your percentage stayed the same.':(diff>0?'Up ':'Down ')+Math.abs(diff)+' percentage points.'));
  }else if(recent.length)put('trend','You have '+recent.length+' of the 20 first answers needed to compare two sets of ten.');
  else put('trend','Try a question in Guided Study to start comparing your results.');
  const days=Object.values(s.days);
  put('total',time(sum(days)));put('days',days.filter(Boolean).length);
  const today=new Date(),dates=Array.from({length:14},(_,i)=>new Date(today.getFullYear(),today.getMonth(),today.getDate()-13+i));
  const times=dates.map(d=>s.days[dateKey(d)]||0),prior=sum(times.slice(0,7)),week=sum(times.slice(7));
  put('week',time(week));
  put('change',prior?'Previous seven days · '+time(prior)+'. '+(week===prior?'No change.':time(Math.abs(week-prior))+(week>prior?' more.':' less.')):'Your previous seven days have no recorded time yet.');
  const chart=get('rec-weekdays');chart.textContent='';
  for(let i=7;i<14;i++){
   const day=dates[i].toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
   const line=document.createElement('div'),meter=document.createElement('progress');
   meter.max=Math.max(...times.slice(7),1);meter.value=times[i];meter.setAttribute('aria-label',day+' active time');
   meter.setAttribute('aria-valuetext',time(times[i]));line.append(day,meter,time(times[i]));chart.appendChild(line);
  }
 }
 if(page){
  const update=()=>report(read());
  get('rec-toggle').onclick=()=>{const s=read();if(!s)return;s.paused=!s.paused;if(write(s))report(s)};
  window.addEventListener('storage',update);window.addEventListener('pageshow',update);update();
 }
 const tracking=/^\/(new-testament|bible|courses|close-reading|guided|seminars|lesson|notebook|sermons|topics|questions|library|watch)(\/|$)/.test(location.pathname);
 if(!tracking)return;
 document.addEventListener('guided-attempt',event=>{
  const {n,correct,first,assisted}=event.detail;
  if(!Number.isInteger(n)||n<1||n>9999)return;
  const s=read();if(!s||s.paused)return;
  const tally=s.lessons[n]||[0,0,0,0];
  if(assisted)tally[3]++;
  else if(!first)tally[2]++;
  else{tally[0]++;if(correct)tally[1]++;s.recent=(s.recent+(correct?'1':'0')).slice(-20)}
  s.lessons[n]=tally;write(s);
 });
 // Credit only focused, recent activity. A suspended page cannot accrue
 // an entire sleep interval. Split the last interval at local midnight.
 let live=!document.hidden&&document.hasFocus(),last=Date.now(),active=last,carry=0;
 function flush(){
  const now=Date.now(),end=Math.min(now,active+90000),gap=end-last;
  last=now;
  // Comparing a backup is administration. Keep a stable snapshot through reload.
  if(get('restore-preview')?.hidden===false){carry=0;return}
  if(!live||gap<=0||gap>30000)return;
  const s=read();if(!s||s.paused){carry=0;return}
  const elapsed=gap+carry,seconds=Math.floor(elapsed/1000);
  carry=elapsed%1000;if(!seconds)return;
  const day=new Date(end),midnight=new Date(day.getFullYear(),day.getMonth(),day.getDate()).getTime();
  const before=Math.max(0,seconds-Math.floor((end-midnight)/1000));
  const add=(d,value)=>{if(value){const id=dateKey(d);s.days[id]=(s.days[id]||0)+value}};
  add(new Date(midnight-1),before);add(day,seconds-before);write(s);
 }
 function start(){if(!live&&!document.hidden&&document.hasFocus()){live=true;active=last=Date.now()}}
 function stop(){flush();live=false}
 function wake(){
  if(!live)start();
  if(live){if(Date.now()-active>90000)flush();active=Date.now()}
 }
 for(const name of ['keydown','pointerdown','touchstart','scroll','wheel'])window.addEventListener(name,wake,{passive:true});
 window.addEventListener('focus',start);window.addEventListener('blur',stop);
 window.addEventListener('pagehide',stop);window.addEventListener('pageshow',start);
 document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
 window.addEventListener('storage',e=>{
  if(e.key===null||e.key===key){
   // A pause, a reset or a restored notebook starts a fresh interval.
   last=Date.now();carry=0;
  }
 });
 setInterval(()=>{if(document.hidden||!document.hasFocus())stop();else{start();flush()}},10000);
})();
