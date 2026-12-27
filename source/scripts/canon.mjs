import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const file=name=>read('school/'+name+'.json');
const quoteRef=/^(.+) (\d+):(\d+)(?:[-–](\d+))?$/;
export function curriculum(books,canon){
 const guides=['law','prophets','letters'].flatMap(file);
 const tutorials=file('tutorials'),milestones=file('milestones');
 const notes={};
 for(const name of readdirSync('school').filter(x=>/^ends-.*\.json$/.test(x)))Object.assign(notes,read('school/'+name));
 for(const name of readdirSync('school').filter(x=>/^notes-.*\.json$/.test(x))){
  const id=name.slice(6,-5),b=books.find(x=>x.id===id);
  assert(b,id);const part=read('school/'+name);
  assert.equal(Object.keys(part).length,b.chapters,id);
  notes[id]={...notes[id],...part}
 }
 for(const [id,chapters] of Object.entries(notes)){
  const b=books.find(x=>x.id===id);
  assert(b,id);
  for(const [number,body] of Object.entries(chapters)){
   assert(/^[1-9]\d*$/.test(number)&&+number<=b.chapters,id);
   assert(body.trim().length>155,id+' '+number)
  }
 }
 const questions=new Map();
 for(const file of ['law','poetry','prophets','nt']){
  for(const line of readFileSync('school/'+file+'-questions.txt','utf8').trim().split(/\r?\n/)){
   if(!line.trim())continue;
   const [id,...items]=line.split('|').map(s=>s.trim());
   assert(!questions.has(id),id);questions.set(id,items)
  }
 }
 const addresses=canon.flatMap((book,i)=>book.flatMap((ch,j)=>ch.map((v,k)=>[i,j+1,k+1])));
 function paired(ref){
  const m=quoteRef.exec(ref);assert(m,ref);
  const name=m[1]==='Psalm'?'Psalms':m[1];
  const b=books.findIndex(x=>x.name===name);
  const vs=canon[b]?.[+m[2]-1],start=+m[3],end=+(m[4]||m[3]);
  assert(vs&&start>=1&&end>=start&&end<=vs.length,ref);
  return {ref,url:'/bible/'+books[b].id+'/'+m[2]+'#v'+start}
 }
 let cursor=0;
 assert.equal(guides.length,66);assert.equal(questions.size,66);
 for(const [i,g] of guides.entries()){
  const b=books[i];assert.equal(b.id,g.id);
  assert(notes[b.id]?.[1]&&notes[b.id]?.[b.chapters],b.id+' needs its opening and closing notes');
  const qs=questions.get(b.id);
  assert.equal(qs?.length,b.chapters,b.id);assert(qs.every(t=>t.length>20),b.id);
  assert.equal(g.units[0][0],1,g.id);assert(g.intro.length>250&&g.project.length>160);
  g.units.forEach(([start,title,prose],u)=>assert(start>(g.units[u-1]?.[0]||0)&&start<=b.chapters&&title&&prose.length>35,g.id));
  assert.equal(g.links.length,2);g.links=g.links.map(([ref,note])=>({...paired(ref),note}));
  g.offset=cursor;g.name=b.name;g.number=i+1;g.chapters=b.chapters;
  const pairs=read('public/research/crossrefs/'+b.id+'.json');
  g.studies=qs.map((question,j)=>{
   const v=canon[i][j],options=[];
   for(let k=0;k<v.length;k++){
    for(const [from,to,score] of (pairs[(j+1)+':'+(k+1)]||[]).slice(0,8)){
     const [t,c,num]=addresses[from];
     const [lastBook,lastChapter,last]=addresses[to];
     if((t===i&&c===j+1)||lastBook!==t||lastChapter!==c||to<from||to-from>9)continue;
     options.push({verse:k+1,t,c,num,last,score});
    }
   }
   options.sort((a,b)=>b.score-a.score);
   const first=options[0],second=first&&options.find(x=>x.verse!==first.verse&&x.t!==first.t);
   const refs=[first,second].filter(Boolean).map(x=>[x.verse,x.t,x.c,x.num,x.last]);
   const parallel=refs.map(([,t,c,k,last])=>canon[t][c-1].slice(k-1,last));
   return {question,refs,parallel,length:v.length,note:notes[b.id]?.[j+1]}
  });
  cursor+=b.chapters+1
 }
 assert.equal(cursor,1255);assert.equal(milestones.length,cursor);assert.equal(new Set(milestones).size,cursor);
 for(const t of tutorials)t.readings=t.refs.map(paired);
 return {guides,tutorials,milestones}
}
