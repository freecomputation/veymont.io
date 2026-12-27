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
 function report(s){
  if(!page||!s)return;
  const put=(id,v)=>{get('rec-'+id).textContent=String(v)};
  const bar=(id,n)=>{
   const p=get('bar-'+id);p.value=n;
   put(id,n+' of '+p.max+' · '+pct(n,p.max));
  };
  const button=get('rec-toggle');button.hidden=false;
  button.textContent=s.paused?'Resume time and practice recording':'Pause time and practice recording';
  put('alert',s.paused?'Time and practice recording is paused.':'');
  let guided={};
  try{guided=JSON.parse(localStorage.getItem('veymont-guided'))?.lessons||{}}catch{/* No local progress. */}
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
 const tracking=/^\/(bible|courses|close-reading|guided|seminars|lesson|notebook|sermons|topics|questions|library|watch)(\/|$)/.test(location.pathname);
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
