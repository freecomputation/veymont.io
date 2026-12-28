// The order here follows the published curriculum. The independent award
// checker remains the authority on eligibility. A page visit earns no marks.
function diplomaSchedule(course,record,codec){
 const {weeks,read,results,student}=record;
 const tasks=[],chapters=[],titles=new Map(course.studies);
 const names=new Map(course.books.map(([id,name])=>[id,id==='psalms'?'Psalm':name]));
 for(const [id,,counts] of course.books)counts.forEach((count,i)=>{
  const n=chapters.length+1;
  chapters.push({id:'r'+n,n,book:id,c:i+1,label:names.get(id)+' '+(i+1),href:'/guided/plan/'+n,
   minutes:Math.ceil(count/8)+2,kind:'KJV reading and question',done:!!student.reading[n]});
 });
 function exam(id,label,level,w){
  const length=codec.total(id),r=results[id],year=id.startsWith('year-')?+id.slice(5):0;
  tasks.push({id,level,w,label:label||titles.get(id),minutes:length*2,length,result:r,
   href:year?'/curriculum/'+(year===5?'final':year+'/exam'):'/curriculum/check/'+id,
   done:!!r&&r.best*10>=9*length,kind:'Open-book examination'});
 }
 function studied(prefix,n,level){
  for(let i=1;i<=n;i++){
   const id=prefix+'-'+i;
   tasks.push({id:'s-'+id,label:titles.get(id),level,href:'/curriculum/study/'+id,kind:prefix==='case'?'Ministry case':level===2?'Seminar':'Research study',done:!!read[id],minutes:30});
   exam(id,null,level);
  }
 }
 for(let w=1;w<=144;w++){
  const t=Math.ceil(w/12),year=Math.ceil(t/3),term=1+(t-1)%3;
  const unit=course.terms[t-1][Math.floor(((w-1)%12)/4)];
  const end=Math.floor(1189*w/144),done=!!weeks['w'+w];
  for(let i=Math.floor(1189*(w-1)/144);i<end;i++){
   const item=chapters[i];
   tasks.push({...item,level:1,done:item.done||done,w});
  }
  tasks.push({id:'w'+w,level:1,w,label:unit[0],unit,kind:'Weekly study and confirmation',done,
   href:'/curriculum/'+year+'/'+term+'#week-'+w,minutes:15});
  if(w%12===0)exam('dept-'+t,null,1,w);
  if(w%36===0)exam('year-'+year,'Year '+year,1,w);
 }
 studied('case',6,1);
 exam('year-5','Comprehensive examination',1);
 studied('seminar',6,2);
 exam('final-2','Level II final',2);
 studied('research',3,3);
 exam('final-3','Level III final',3);
 return tasks;
}

function diplomaDay(tasks,budget,prior){
 const map=new Map(tasks.map(t=>[t.id,t])),chosen=[];
 if(Array.isArray(prior)&&prior.length&&prior.length<=32&&prior.every(id=>map.has(id))&&new Set(prior).size===prior.length){
  for(const id of prior)chosen.push(map.get(id));
 }else{
  let time=0;
  for(const t of tasks){
   if(t.done)continue;
   if(chosen.length&&(time+t.minutes>budget||t.length||chosen[0].w!==t.w))break;
   chosen.push(t);time+=t.minutes;
   if(!t.n||time>=budget)break;
  }
 }
 const pending=chosen.filter(t=>!t.done);
 return {chosen,ids:chosen.map(t=>t.id),next:tasks.find(t=>!t.done&&!chosen.includes(t)),pending,complete:pending.length===0};
}

function diplomaCalendar(tasks,plan,now,first){
 const rows=[],todo=tasks.filter(t=>!t.done),cursor=new Date(Math.max(new Date(plan.start+'T12:00:00').getTime(),new Date(now.getFullYear(),now.getMonth(),now.getDate(),12).getTime()));
 const dated=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const seen=new Set(),sessions=[];
 while(rows.length<7){
  if((cursor.getDay()||7)<=plan.days){
   const today=dated(cursor)===dated(now);
   if(!sessions.length){
    const list=today&&first?.length?first:diplomaDay(todo.filter(t=>!seen.has(t.id)),plan.minutes).chosen;
    if(!list.length)break;
    list.forEach(t=>seen.add(t.id));
    if(list.length===1&&!list[0].done&&list[0].minutes>plan.minutes){
     const t=list[0],count=Math.ceil(t.minutes/plan.minutes);
     for(let i=0;i<count;i++)sessions.push([{...t,minutes:Math.min(plan.minutes,t.minutes-i*plan.minutes),part:' · Session '+(i+1)+' of '+count}]);
    }else sessions.push(list);
   }
   rows.push({date:dated(cursor),list:sessions.shift()});
  }
  cursor.setDate(cursor.getDate()+1);
 }
 return rows;
}

(function(){
 'use strict';
 const by=id=>document.getElementById(id),box=by('portal-course'),codec=window.VeymontStudent;
 if(!box||!codec)return;
 const course=JSON.parse(box.dataset.program),now=()=>new Date();
 const textDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const iso=()=>textDate(now()),longDate=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
 const romans=['','I','II','III'];
 const read=k=>JSON.parse(localStorage.getItem('veymont-'+k)||'null');
 const storageWarning='Your saved record is unavailable. Check browser storage before making changes. You may still use the full curriculum.';
 const element=(tag,text,href)=>{
  const node=document.createElement(tag);if(text!=null)node.textContent=text;if(href)node.href=href;return node;
 };
 const anchor=(href,text)=>element('a',text,href);
 const short=t=>(t.length?t.label+' examination':t.n?t.label:t.kind+' · '+t.label)+(t.part||'');
 const level=t=>t?'Level '+romans[t.level]+(t.w?' · Year '+Math.ceil(t.w/36)+' · Term '+(Math.floor((t.w-1)/12)%3+1)+' · Week '+((t.w-1)%12+1):''):'All three levels';
 const grade=(n,total)=>n+'/'+total+' ('+(Math.round(1000*n/total)/10)+'%)';
 const min=tasks=>tasks.reduce((s,t)=>s+(t.done?0:t.minutes),0);
 function load(){
  const four=read('four-years'),independent=read('independent');
  if(four&&window.validFourYears&&!window.validFourYears(four)||independent&&window.validIndependent&&!window.validIndependent(independent))throw Error('storage');
  const r=codec.project(four,independent,codec.load());
  const daily=read('daily');
  for(const [n,date] of Object.entries(daily?.done||{})){
   if(/^[1-9]\d{0,3}$/.test(n)&&+n<=1189&&Number.isFinite(Date.parse(date)))r.student.reading[n]=Date.parse(date+'T12:00:00Z');
  }
  const tasks=diplomaSchedule(course,r,codec);
  return {tasks,r};
 }
 function daily(tasks,plan,replace=false){
  const key='veymont-portal-day',cache=read('portal-day');
  const active=iso()>=plan.start&&(now().getDay()||7)<=plan.days;
  const prior=replace?null:plan.assignment?.date===iso()?plan.assignment.ids:
   cache&&cache.date===iso()&&cache.changed===plan.changed?cache.ids:null;
  const day=diplomaDay(tasks,plan.minutes,active?prior:null);
  if(active){
   const json=JSON.stringify({date:iso(),changed:plan.changed,ids:day.ids});
   if(localStorage.getItem(key)!==json)localStorage.setItem(key,json);
   if(plan.changed&&day.ids.length&&plan.assignment?.date!==iso()){
    codec.save({plan:{...plan,assignment:{date:iso(),ids:day.ids}}});
   }
  }
  return {...day,active,budget:plan.minutes};
 }
 function choose(minutes,days,start){
  const plan={minutes,days,start,changed:Date.now()};
  codec.save({plan});
  localStorage.setItem('veymont-daybook',JSON.stringify({settings:{track:'diploma',minutes,level:2,subject:0},date:'',ids:[],revised:plan.changed}));
  localStorage.removeItem('veymont-portal-day');
  return plan;
 }
 window.VeymontPortal={
  today(minutes,replace){
   let {tasks,r}=load();
   const p=r.student.plan;
   const plan=replace||!p?choose(minutes,p?.days||7,p?.start||iso()):p;
   const day=daily(tasks,plan,replace);
   return {...day,plan};
  },
  schedule(){return codec.load().plan}
 };
 const form=by('portal-settings');
 if(!form)return;
 let edited=false,rows=[];
 const notify=s=>by('portal-status').textContent=s;
 function addRow(list,title,detail,href){
  const row=element('li');
  row.append(href?anchor(href,title):element('span',title),element('span',detail));
  list.append(row);return row;
 }
 function displayToday(tasks,day){
  const task=day.pending[0]||day.chosen[0],list=by('portal-list'),go=by('portal-go'),extra=by('portal-extra');
  by('portal-stage').textContent=level(task);
  by('portal-title').textContent=!task?'All requirements complete':!day.active?'Next study day':day.complete?'Today’s work is complete':'Today’s assignment';
  by('portal-intro').textContent=!task?'Review your record and print your diplomas.':!day.active?'Your schedule leaves today free. Study ahead if you wish.':day.complete?'Your marks are saved. Continue ahead whenever you like.':min(day.pending)>day.budget?'Allow about '+min(day.pending)+' minutes across '+Math.ceil(min(day.pending)/day.budget)+' sittings. Return here until you finish.':'About '+min(day.pending)+' minutes remaining.'+(task.n?' Finish each reading with its question. Confirm a week after studying its assigned passages.':'');
  list.replaceChildren();go.replaceChildren();extra.replaceChildren();
  for(const t of day.chosen)addRow(list,short(t),t.done?'Complete':t.minutes+' min',t.href);
  const primary=day.pending[0]||day.next;
  const start=primary?anchor(primary.href,day.complete?'Study ahead':primary.length?'Open examination':'Continue study'):anchor('/curriculum/awards','My diplomas');
  start.className='primary';go.append(start,anchor('/curriculum','All levels'));
  if(task?.w){
   const unit=tasks.find(t=>t.id==='w'+task.w),[name,path,label,refs]=unit.unit;
   const focus=element('p');
   focus.append(element('strong',name+' '));
   for(const [id,c,v] of refs)focus.append(' · ',anchor('/bible/'+id+'/'+c+'#v'+v,course.books.find(b=>b[0]===id)[1]+' '+c+':'+v.replace('-','–')));
   const lesson=element('p');lesson.append(anchor(path,label),' · ',anchor(unit.href,'Weekly assignment'));
   extra.append(focus,lesson);
   const reading=tasks.filter(t=>t.n&&t.w===task.w);
   const sermon=course.sermons.find(([, ,ref])=>reading.some(t=>ref.startsWith(t.book+'/'+t.c+'/')));
   if(sermon){const p=element('p');p.append('Optional sermon · ',anchor('/watch/sermon-'+sermon[0],sermon[1]));extra.append(p)}
  }else if(task?.length&&task.result&&!task.done){
   extra.append(anchor('#review','Review missed topics before trying again'));
  }
 }
 function transcript(tasks,r){
  by('portal-asof').textContent='Independent study record · '+now().toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'});
  const progress=by('portal-progress'),grades=by('portal-grades'),history=by('portal-history'),review=by('portal-review');
  progress.replaceChildren();grades.replaceChildren();review.replaceChildren();history.replaceChildren();
  const eligible=n=>window.veymontEligible?.(n)===true;
  for(const n of [1,2,3]){
   const group=tasks.filter(t=>t.level===n&&!t.n),count=group.filter(t=>t.done).length;
   const h=element('div'),bar=element('progress');
   bar.value=count;bar.max=group.length;bar.setAttribute('aria-label','Level '+romans[n]+' requirements');
   const date=r.awarded[n]?new Date(r.awarded[n]).toLocaleDateString():'';
   h.append(anchor('/curriculum/awards#level-'+n,'Level '+romans[n]),bar,element('span',count+' of '+group.length+' requirements · '+(eligible(n)?'Earned'+(date?' '+date:''):count===group.length?'Prior award required':'In progress')));progress.append(h);
   const section=element('details'),summary=element('summary','Level '+romans[n]+' · Examination results');
   const list=element('ol');list.className='portal-list';
   for(const t of group.filter(t=>t.length)){
    const a=t.result;
    addRow(list,t.label,a?(t.done?'Pass':'Review')+' · Best '+grade(a.best,t.length)+' · Latest '+a.last+'/'+t.length+' · '+a.count+(a.count===1?' attempt':' attempts')+' · '+new Date(a.date).toLocaleDateString():'Not taken',t.href);
   }
   section.append(summary,list);section.open=group.some(t=>t.result);grades.append(section);
  }
  const report=element('p','Weekly readings '+Object.keys(r.weeks).length+'/144 · Ministry cases '+Object.keys(r.read).filter(k=>k.startsWith('case-')).length+'/6 · Advanced seminars '+Object.keys(r.read).filter(k=>k.startsWith('seminar-')).length+'/6 · Research studies '+Object.keys(r.read).filter(k=>k.startsWith('research-')).length+'/3 · Old Testament chapter reviews '+Object.keys(r.student.old).length+'/929');
  progress.append(report);
  const map=new Map(tasks.map(t=>[t.id,t])),titles=new Map(course.studies);
  const latest=new Map();
  for(const h of r.student.history){
   const t=map.get(h.id);
   if(!latest.has(h.id))latest.set(h.id,h);
   addRow(history,t.label,new Date(h.date).toLocaleString()+' · '+grade(h.score,h.total)+' · '+(10*h.score>=9*h.total?'Pass':'Review'),t.href);
  }
  if(!history.children.length)history.append(element('li','Your next marked examination will appear here.'));
  const gaps=new Map();
  for(const t of tasks.filter(t=>t.result)){
   const last=latest.get(t.id);
   const missed=last?.date===t.result.date&&last.missed.length?last.missed:!t.done?[t.id]:[];
   for(const id of missed){
    const entry=gaps.get(id)||[];entry.push(t);gaps.set(id,entry);
   }
  }
  for(const [id,group] of [...gaps].sort((a,b)=>b[1].length-a[1].length)){
   const topic=element('article'),study=titles.get(id),t=map.get(id);
   const url=study?'/curriculum/study/'+id:id==='year-5'?'/curriculum':id.startsWith('year-')?'/curriculum/'+id.slice(5):'/curriculum/level/'+t.level;
   topic.append(element('h3',study||t.label),anchor(url,'Study the evidence'));
   for(const attempt of group){
    const p=element('p');p.append('Last score '+grade(attempt.result.last,attempt.length)+' · ',anchor(attempt.href,'Retake '+attempt.label));topic.append(p);
   }
   review.append(topic);
  }
  if(!gaps.size)review.append(element('p','No missed subjects are pending in your latest recorded results.'));
 }
 function refresh(){
  try{
   const {tasks,r}=load(),plan=r.student.plan||{minutes:45,days:7,start:iso(),changed:0};
   if(!edited)for(const k of ['minutes','days','start'])form.elements[k].value=String(plan[k]);
   const day=daily(tasks,plan);
   displayToday(tasks,day);transcript(tasks,r);
   rows=diplomaCalendar(tasks,plan,now(),day.active?day.chosen:null);
   const week=by('portal-week');week.replaceChildren();
   for(const {date,list} of rows){
    const row=element('li'),d=element('div');
    row.append(element('strong',longDate(date)),d,element('small',min(list)?min(list)+' min':'Done'));
    list.forEach((t,i)=>{if(i)d.append(' · ');d.append(anchor(t.href,short(t)))});week.append(row);
   }
   if(!rows.length)week.append(element('li','Your diploma requirements are complete.'));
   by('portal-ics').disabled=!rows.length;
  }catch{notify(storageWarning)}
 }
 form.oninput=()=>{edited=true};
 form.onsubmit=e=>{
  e.preventDefault();
  try{
   choose(+form.elements.minutes.value,+form.elements.days.value,form.elements.start.value);
   edited=false;refresh();by('portal-save').textContent='Schedule saved. My Study will open your daily diploma plan.';
  }catch{notify(storageWarning)}
 };
 function download(name,type,text){
  const url=URL.createObjectURL(new Blob([text],{type}));
  const a=anchor(url,'Save');a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 }
 by('portal-download').onclick=()=>{
  const report=by('portal-print').cloneNode(true);
  for(const a of report.querySelectorAll('a'))a.replaceWith(a.textContent);
  for(const d of report.querySelectorAll('details'))d.open=true;
  download('Veymont-transcript-'+iso()+'.html','text/html;charset=utf-8','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Veymont academic transcript</title><style>body{max-width:48rem;margin:3rem auto;padding:0 1rem;font:1.1rem/1.55 Georgia;color:#36291e}span,progress,summary{display:block}summary,h2{font-weight:bold;border-bottom:1px solid #987}li{padding:.4rem 0;break-inside:avoid}a{color:inherit}</style><body>'+report.outerHTML+'</body></html>');
 };
 let opened=[];
 window.addEventListener('beforeprint',()=>{opened=[...document.querySelectorAll('#portal-print details:not([open])')];for(const d of opened)d.open=true});
 window.addEventListener('afterprint',()=>{for(const d of opened)d.open=false});
 by('portal-paper').onclick=()=>window.print();
 by('portal-ics').onclick=()=>{
  const stamp=now().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Veymont//Study Plan//EN'];
  for(const {date,list} of rows){
   const title=list.map(short).join(', ').replace(/([\\,;])/g,'\\$1');
   const label='SUMMARY:Veymont · '+title;
   let line='';
   const folded=[];
   for(const c of label){if(new TextEncoder().encode(line+c).length>73){folded.push(line);line=' '}line+=c}
   lines.push('BEGIN:VEVENT','UID:study-'+date+'@veymont.io','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+date.replaceAll('-',''),...folded,line,'URL:https://veymont.io/my-study/portal','END:VEVENT');
  }
  download('Veymont-week.ics','text/calendar;charset=utf-8',lines.concat('END:VCALENDAR','').join('\r\n'));
 };
 for(const event of ['storage','pageshow','focus','veymont:student-sync','veymont:student-update'])window.addEventListener(event,refresh);
 let day=iso();
 window.setInterval(()=>{if(!document.hidden&&iso()!==day){day=iso();refresh()}},60000);
 refresh();
})();
