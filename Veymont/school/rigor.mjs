// Version 1 of the extended bank reserves form numbers 1000001–1999999.
// Retain the order of its sources. Older interrupted papers are still marked
// by their original selection rules, including old independent IDs up to 999999.
import {books, guided, guides, testament} from '../.local/data.mjs';
import {papers} from './examinations.mjs';
import {applications} from './rigor-questions.mjs';

export const extended = form => Number.isInteger(form) && form>=1000001 && form<=1999999;
export function paperNumber(value, legacyMax){
 const n=Number(value);
 if(value && /^\d{1,7}$/.test(value) && (n<=legacyMax || extended(n)))return n;
 return 1000001 + Math.floor(Math.random()*999999);
}

// The client sends a paper number and choices. A repeatable shuffle lets
// rendering and marking agree without putting a key into the page or a URL.
function lottery(form){
 let state=form;
 function draw(n){
  state=(Math.imul(1664525,state)+1013904223)>>>0;
  return Math.floor(state/4294967296*n);
 }
 function shuffle(source){
  const copy=source.slice();
  for(let i=copy.length-1;i>0;i--){
   const j=draw(i+1);
   [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
 }
 function finish(items){
  return shuffle(items).map(q=>{
   const right=q.choices[q.answer];
   const choices=shuffle(q.choices);
   return {...q,choices,answer:choices.indexOf(right)};
  });
 }
 return {draw,shuffle,finish};
}

// Keep the daily and guided questions in one editable place. In exams each
// includes the assigned passage, since students approach it out of sequence.
let catalogue;
export function readingBank(){
 if(catalogue)return catalogue;
 const daily=[],short=[],old=new Set(books.slice(0,39).map(b=>b.id));
 const names=new Map(books.map(b=>[b.id,b.id==='psalms'?'Psalm':b.name]));
 for(const {id,studies} of guides){
  studies.forEach((study,i)=>{
   const [v,prompt,...choices]=study.check;
   const label=names.get(id)+' '+(i+1);
   daily.push({prompt,choices,answer:0,why:'Check '+label+':'+v+'. '+(testament.reasons[id+'/'+(i+1)]||'Chapter context · '+study.note),
    source:{text:label,url:'/bible/'+id+'/'+(i+1)},read:[id,i+1,String(v)],
    practice:'/guided/plan/'+(daily.length+1)+'#check',title:label+' · Chapter review'});
  });
 }
 let n=0;
 for(const u of guided)for(const l of u.lessons){
  n++;
  const [id,c,span]=l.ref.split('/');
  const text=names.get(id)+' '+c+':'+span.replace('-','–');
  for(const step of l.steps)short.push({
   prompt:step.ask,choices:step.options.map(([answer])=>answer),answer:0,
   why:step.options[0][1],reasons:step.options.map(([answer,reason])=>[answer,reason]),
   source:{text,url:'/bible/'+id+'/'+c+'#v'+span.split('-')[0]},
   read:[id,+c,span],practice:'/guided/'+n,title:l.title+' · Guided review'
  });
 }
 const division=(pool,ot)=>pool.filter(q=>old.has(q.read[0])===ot);
 catalogue={daily,short,'dept-2':[division(daily,true),division(short,true)],
  'dept-3':[division(daily,false),division(short,false)]};
 return catalogue;
}
function section(s,n){
 return {s,study:s.id,title:s.lessons[n].title,unit:'/curriculum/study/'+s.id+'#section-'+n};
}
function problem(s,n,row){
 const [prompt,correct,a,b,c,why]=row;
 return {...section(s,n),prompt,choices:[correct,a,b,c],answer:0,why};
}
function analysisPool(s){
 return s.questions.map((q,i)=>problem(s,Math.floor(i/(s.level===1?5:8)),q));
}
function newProblems(s){
 return applications[s.id].map((row,n)=>problem(s,n,row));
}

// Each study contributes a fixed quota, even in the combined finals. Two
// textual observations supplement, rather than displace, the analytical core
// of the Old and New Testament checks.
export function studyItems(spec,form){
 const {shuffle,draw,finish}=lottery(form),items=[];
 for(const s of spec.source){
  const extras=[];
  if(s.id==='dept-2'||s.id==='dept-3'){
   for(const pool of readingBank()[s.id]){
    const q=pool[draw(pool.length)];
    extras.push({s,study:s.id,unit:q.practice,...q});
   }
  }
  const n=spec.take-extras.length;
  const fresh=shuffle(newProblems(s)).slice(0,n>=10?2:1);
  items.push(...extras,...fresh,...shuffle(analysisPool(s)).slice(0,n-fresh.length));
 }
 return finish(items);
}

// Annual papers sample the actual reading sequence for that term alongside
// three distinct units. A final covers all twelve departments in equal measure.
export function annualItems(year,form,studies,years){
 const {shuffle,draw,finish}=lottery(form),items=[];
 const daily=readingBank().daily;
 for(let t=0;t<12;t++){
  const y=Math.floor(t/3)+1,j=t%3;
  if(year!==5&&year!==y)continue;
  const s=studies[t],units=years[y-1].terms[j].units;
  const path='/curriculum/'+y+'/'+(j+1);
  const order=shuffle([0,1,2]);
  const unit=order[0];
  const q=papers[y-1][j][unit*2+draw(2)];
  items.push({...q,prompt:q.ask,study:s.id,unit:path+'#unit-'+(t*3+unit+1),title:units[unit].title});
  const addAnalysis=(u,source)=>{
   const p=problem(s,u,source);
   items.push({...p,read:units[u].read[0],unit:path+'#unit-'+(t*3+u+1),practice:p.unit});
  };
  const u=order[1];
  if(year!==5 || draw(2))addAnalysis(u,applications[s.id][u]);
  else addAnalysis(u,s.questions[u*5+draw(5)]);
  if(year===5)continue;
  addAnalysis(order[2],s.questions[order[2]*5+draw(5)]);
  const a=Math.floor(daily.length*t/12),b=Math.floor(daily.length*(t+1)/12);
  const chapter=a+draw(b-a),week=Math.ceil((chapter+1)*144/daily.length);
  items.push({...daily[chapter],study:s.id,unit:path+'#week-'+week});
 }
 return finish(items);
}
export function feedback(q,choice){
 const reason=q.reasons?.find(([answer])=>answer===q.choices[choice])?.[1];
 return {ok:q.answer===choice,answer:q.choices[q.answer],why:reason&&choice!==q.answer?reason+' '+q.why:q.why,
  study:q.study,title:q.title,unit:q.unit,practice:q.practice,source:q.source};
}
