// Shared by the site and the browser. Only public course IDs, dates and
// numerical results cross this boundary. Drafts and student names never do.
function studentRecords(){
 const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 const exactly=(v,keys)=>object(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const table=(v,test)=>object(v)&&Object.entries(v).every(([id,x])=>test(id,x));
 const int=(n,z)=>Number.isSafeInteger(n)&&n>=0&&n<=z;
 const stamp=n=>int(n,8640000000000000)&&n>0;
 const study=id=>/^(?:(?:case|seminar)-[1-6]|research-[1-3])$/.test(id);
 const topic=id=>study(id)||/^dept-(?:[1-9]|1[0-2])$/.test(id);
 const annual=id=>/^year-[1-5]$/.test(id);
 function total(id){
  if(annual(id))return id==='year-5'?24:12;
  if(topic(id))return /^(case|dept)/.test(id)?10:20;
  return /^final-[23]$/.test(id)?30:0;
 }
 const form=(id,f)=>int(f,annual(id)?5:999999)||int(f,1999999)&&f>=1000001;
 const score=(id,r)=>total(id)>0&&exactly(r,['best','last','form','date','count'])&&
  int(r.best,total(id))&&int(r.last,r.best)&&form(id,r.form)&&stamp(r.date)&&int(r.count,1000000)&&r.count>0;
 const day=s=>typeof s==='string'&&/^[12]\d{3}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 function assignment(a){
  return exactly(a,['date','ids'])&&day(a.date)&&Array.isArray(a.ids)&&a.ids.length>0&&a.ids.length<=32&&
   new Set(a.ids).size===a.ids.length&&a.ids.every(id=>typeof id==='string'&&(
    /^r[1-9][0-9]{0,3}$/.test(id)&&+id.slice(1)<=1189||/^w[1-9][0-9]{0,2}$/.test(id)&&+id.slice(1)<=144||
    id.startsWith('s-')&&study(id.slice(2))||total(id)>0));
 }
 function validPlan(p){
  if(p===null)return true;
  const keys=['minutes','days','start','changed'];
  if(object(p)&&Object.hasOwn(p,'assignment')){
   if(!assignment(p.assignment)||p.assignment.date<p.start)return false;
   keys.push('assignment');
  }
  return exactly(p,keys)&&[15,30,45,60].includes(p.minutes)&&[5,6,7].includes(p.days)&&day(p.start)&&stamp(p.changed);
 }
 function currentPlan(a,b){
  if((a?.changed||0)!==(b?.changed||0))return (a?.changed||0)>(b?.changed||0)?a:b;
  const dateA=a?.assignment?.date||'',dateB=b?.assignment?.date||'';
  if(dateA!==dateB)return dateA>dateB?a:b;
  if(!dateA)return a;
  // Prefer the earliest sequence if both devices opened before synchronizing.
  return a.assignment.ids.join('/').localeCompare(b.assignment.ids.join('/'),'en',{numeric:true})<=0?a:b;
 }
 function valid(v){
  return exactly(v,['version','plan','reading','old','history'])&&v.version===1&&
   validPlan(v.plan)&&
   table(v.reading,(k,t)=>/^[1-9]\d{0,3}$/.test(k)&&+k<=1189&&stamp(t))&&
   table(v.old,(k,t)=>/^[1-9]\d{0,2}$/.test(k)&&+k<=929&&stamp(t))&&
   Array.isArray(v.history)&&v.history.length<=1000&&v.history.every(h=>exactly(h,['id','form','date','score','total','missed'])&&
   typeof h.id==='string'&&total(h.id)>0&&h.total===total(h.id)&&int(h.score,h.total)&&stamp(h.date)&&form(h.id,h.form)&&
   Array.isArray(h.missed)&&h.missed.length<=27&&new Set(h.missed).size===h.missed.length&&h.missed.every(k=>typeof k==='string'&&topic(k)));
 }
 const blank=()=>({version:1,plan:null,reading:{},old:{},history:[]});
 const earliest=(a,b)=>{
  const out={...a};
  for(const [k,t] of Object.entries(b))out[k]=Math.min(out[k]||t,t);
  return out;
 };
 function join(a,b){
  if(!valid(a)||!valid(b))throw Error('Check student record');
  const history=new Map();
  for(const h of [...a.history,...b.history])history.set([h.id,h.date,h.form,h.score].join('/'),h);
  return {version:1,plan:currentPlan(a.plan,b.plan),
   reading:earliest(a.reading,b.reading),old:earliest(a.old,b.old),
   history:[...history.values()].sort((x,y)=>y.date-x.date||x.id.localeCompare(y.id)||x.form-y.form||x.score-y.score).slice(0,1000)};
 }
 function allowed(v){
  return exactly(v,['student','weeks','read','results','awarded'])&&valid(v.student)&&
    table(v.weeks,(k,t)=>/^w[1-9]\d{0,2}$/.test(k)&&+k.slice(1)<=144&&t===true)&&
    table(v.read,(k,t)=>study(k)&&t===true)&&table(v.results,score)&&table(v.awarded,(k,t)=>/^[1-3]$/.test(k)&&stamp(t));
 }
 function project(four,independent,student){
  const weeks=Object.fromEntries(Object.entries(four?.marks||{}).filter(([k])=>k.startsWith('w')));
  const results={...independent?.results};
  for(const [id,r] of Object.entries(four?.results||{}))results['year-'+id]=r;
  const out={student:student??blank(),weeks,read:independent?.read||{},results,awarded:independent?.awarded||{}};
  if(!allowed(out))throw Error('Check diploma record');
  return out;
 }
 function merge(a,b){
  if(!allowed(a)||!allowed(b))throw Error('Check diploma data');
  const student=join(a.student,b.student),results={...a.results};
  for(const [id,r] of Object.entries(b.results)){
   const p=results[id];
   results[id]=p?{...(r.date>p.date?r:p),best:Math.max(p.best,r.best),count:Math.max(r.count,p.count)}:r;
  }
  const counts={};
  for(const h of student.history)counts[h.id]=(counts[h.id]||0)+1;
  for(const [id,r] of Object.entries(results))if(counts[id]>r.count)results[id]={...r,count:counts[id]};
  return {student,results,weeks:{...a.weeks,...b.weeks},read:{...a.read,...b.read},awarded:earliest(a.awarded,b.awarded)};
 }
 return {valid,blank,join,allowed,project,merge,total};
}

(function(){
 'use strict';
 const codec=studentRecords(),key='veymont-student';
 function load(){
  const raw=localStorage.getItem(key),record=raw===null?codec.blank():JSON.parse(raw);
  if(!codec.valid(record))throw Error('Check local record');
  return record;
 }
 function save(patch){
  const latest=load(),row=codec.join({...codec.blank(),...patch},latest);
  localStorage.setItem(key,JSON.stringify(row));
  window.dispatchEvent(new Event('veymont:student-update'));
  return row;
 }
 window.VeymontStudent={...codec,load,save};
 window.veymontRecordExam=({id,form,date,score,total,missed})=>{
  try{save({history:[{id,form,date,score,total,missed:[...new Set(missed)]}]});return true}
  catch{
   const alert=document.getElementById('storage');
   if(alert){alert.hidden=false;alert.textContent='The attempt could not be added to your history. Check storage and save a separate copy of the result.'}
   return false;
  }
 };
})();
