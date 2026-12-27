import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const books=read('public/scripture/index.json'),tracks=read('public/research/audio/readings.json'),passes=read('school/places.json');
const canon=books.map(x=>read('public/scripture/'+x.id+'.json'));
const guided=read('school/guided.json');
const psalter=read('school/psalter.json');
assert.equal(Object.keys(psalter.headings).length,116);
for(const [n,s] of Object.entries(psalter.headings)){
 assert(/^[1-9]\d{0,2}$/.test(n)&&+n<=150&&typeof s==='string'&&s.trim(), 'Psalm '+n);
}
assert.equal(new Set(psalter.letters).size,22);
assert.deepEqual(psalter.books.map(([a,z])=>[a,z]),[[1,41],[42,72],[73,89],[90,106],[107,150]]);
const voices=Object.fromEntries(['job','ecclesiastes','song-of-solomon','lamentations'].map(id=>[id,read('school/'+id+'-voices.json')]));
for(const [id,chapters] of Object.entries(voices)){
 const book=canon[books.findIndex(b=>b.id===id)];
 assert.equal(chapters.length,book.length,id);
 chapters.forEach((spans,i)=>{
  let prev=0;
  for(const [last,speaker,note,ref] of spans){
   assert(Number.isInteger(last)&&last>prev&&speaker&&note,id+' '+(i+1));
   const [,c,v,z=v]=ref.match(/^([1-9]\d*):([1-9]\d*)(?:-([1-9]\d*))?$/)||[];
   assert(+z>=+v&&book[c-1]?.[z-1],ref);
   prev=last
  }
  assert.equal(prev,book[i].length,id+' '+(i+1))
 })
}
const stanzas=read('school/psalm119.json');
// These are the actual initial letters of the Masoretic text, in verse order.
// The fifth poem has 22 verses but no alphabetical sequence.
const lamInitials=Array.from({length:5},(_,i)=>{
 const c=i+1;
 const data=read('public/research/morphology/chapters/lamentations/'+c+'.json');
 const first=canon[books.findIndex(b=>b.id==='lamentations')][i].map((_,j)=>data['Lam.'+c+'.'+(j+1)].tokens[0].text[0]).join('');
 const size=c===3?3:1;
 const order=c===1?'אבגדהוזחטיכלמנסעפצקרשת':'אבגדהוזחטיכלמנספעצקרשת';
 if(c<5)assert.equal(first,[...order].map(s=>s.repeat(size)).join(''),'Lamentations '+c);
 else assert(first.length===22&&new Set(first).size<22);
 return first;
});
const hebrew119=read('public/research/morphology/chapters/psalms/119.json');
const psalms=canon[books.findIndex(b=>b.id==='psalms')];
assert.equal(stanzas.map(s=>s[0]).join(''),'אבגדהוזחטיכלמנסעפצקרשת');
for(const [i,[letter,name,heading,question,ref]] of stanzas.entries()){
 assert(name&&heading&&question);
 const [,c,v,z=v]=ref.match(/^([1-9]\d*):([1-9]\d*)(?:-([1-9]\d*))?$/)||[];
 assert(+z>=+v&&psalms[c-1]?.[z-1],ref);
 for(let j=1;j<=8;j++){
  const key='Ps.119.'+(i*8+j);
  assert.equal(hebrew119[key].tokens[0].text[0],letter,key)
 }
}
// Proverbs pairings are selective. A gap has no note of its own.
const proverbPairs={};
const sayings=canon[books.findIndex(b=>b.id==='proverbs')];
for(const [ch,start,end,title,question,ref] of read('school/proverb-pairs.json')){
 const rows=proverbPairs[ch]??=[];
 assert(sayings[ch-1]?.[end-1]&&start<=end&&start>(rows.at(-1)?.[0]||0)&&title&&question);
 const [,c,a,z=a]=ref.match(/^([1-9]\d*):([1-9]\d*)(?:-([1-9]\d*))?$/)||[];
 assert(+z>=+a&&sayings[c-1]?.[z-1],ref);
 rows.push([end,title,question,ref,start])
}
const hebrew31=read('public/research/morphology/chapters/proverbs/31.json');
for(let n=10;n<=31;n++)assert.equal(hebrew31['Prov.31.'+n].tokens[0].text[0],stanzas[n-10][0]);
const seen=new Set();
for(const unit of guided){
 assert(unit.title&&unit.lead&&unit.lessons.length);
 for(const l of unit.lessons){
  const [id,c,vs]=l.ref.split('/'),[a,z=a]=vs.split('-').map(Number);
  assert(a>=1&&a<=z&&z-a<9&&canon[books.findIndex(b=>b.id===id)]?.[c-1]?.[z-1],l.ref);
  assert(l.intro&&l.title&&l.takeaway&&l.steps.length===3,l.title);
  for(const q of l.steps){
   assert(q.ask&&q.hint&&!seen.has(q.ask),l.ref);
   seen.add(q.ask);
   assert(q.options.length===3&&new Set(q.options.map(([a])=>a)).size===3,q.ask);
   for(const [a,why] of q.options)assert(a&&why,q.ask);
  }
 }
}
const courses=read('school/bible.json').concat(read('school/theology.json'));
assert.equal(canon.flat().length,1189);
assert.equal(canon.flat(2).length,31102);
assert.equal(courses.length,12);
assert.equal(new Set(passes).size,36);
let n=0;
for(const c of courses){
 assert.equal(c.lessons.length,3);
 for(const l of c.lessons){
  const m=/^(.+) (\d+):(\d+)(?:[-–](\d+))?$/.exec(l.ref);
  assert(m,l.ref);
  const b=books.findIndex(x=>x.name===(m[1]==='Psalm'?'Psalms':m[1]));
  assert(b>=0,m[1]);
  const chapter=canon[b][Number(m[2])-1],start=Number(m[3]),end=Number(m[4]||m[3]);
  assert(start>=1&&chapter&&end<=chapter.length&&end>=start,l.ref);
  l.passage=chapter.slice(start-1,end);
  l.verse=n===0?36:start;
  l.quote=chapter[l.verse-1];
  assert(l.text.length>=3&&l.prompt&&l.question&&l.why&&l.answers.length===3&&[0,1,2].includes(l.correct),l.title);
  for(const s of l.sources||[])assert(s.title&&new URL(s.url).protocol==='https:',l.title);
  n++;
 }
}
const {curriculum}=await import('./canon.mjs');
const themes=["reading","prayer","history","faith"].flatMap(n=>read("school/themes-"+n+".json"));
const red=read('school/red.json'),films=read('school/films.json'),shelves=read('school/shelves.json');
const archive=read('public/research/library/catalogue.json');
for(const [, ,list] of shelves)for(const row of list){
 const b=archive.find(b=>b.id==='pg-'+row[0]);
 const [family,given]=b.author.split(';')[0].split(', ');
 row.push([given?.split(' (')[0],family].filter(Boolean).join(' '));
}
const {indexMargins}=await import('./margins.mjs');
indexMargins(books,canon,shelves);
const {companions}=await import('./companions.mjs');
const closeReadings=companions(books,canon);
// Follow OSHB language codes through the supplied verse map. Do not infer
// Aramaic from the book name, the alphabet, or an English gloss.
const aramaic={},marked=new Map();
for(const {id} of books.slice(0,39)){
 const records=read('public/research/morphology/books/'+id+'.json');
 for(const [ref,row] of Object.entries(records)){
  let flags=0;
  for(const token of row.tokens)for(const a of token.analyses){
   if(a.morph?.startsWith('A'))flags|=1;
   if(a.morph?.startsWith('H'))flags|=2;
  }
  marked.set(ref,flags)
 }
}
for(const [key,list] of Object.entries(read('public/research/morphology/verse-map.json'))){
 const flags=list.reduce((n,[,ref])=>n|(marked.get(ref)||0),0);
 if(!(flags&1))continue;
 const [,book,ch,verse]=key.split('.');
 const index=books[+book-1].id+'/'+Number(ch);
 (aramaic[index]??={})[Number(verse)]=flags===3?'mixed':'arc'
}
const more=curriculum(books,canon);
const checks=fs.readFileSync('school/daily-checks.txt','utf8').trim().split(/\r?\n/);
const plain=text=>' '+text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ';
const prompts=new Set();
let sequence=0;
for(const [b,guide] of more.guides.entries()){
 for(const [i,study] of guide.studies.entries()){
  const row=checks[sequence++].split('|'),[id,c,v,ask,answer,...rest]=row;
  const where=guide.id+' '+(i+1);
  assert.equal(row.length,7,where);
  assert(row.every(t=>t.trim()===t&&t.length),where);
  assert.equal(id,guide.id,where);
  assert.equal(+c,i+1,where);
  const verse=canon[b][i][+v-1];
  assert(verse&&plain(verse).includes(plain(answer)),where+' · check verse '+v+' for '+answer);
  assert.equal(new Set([answer,...rest].map(plain)).size,3,where);
  assert(!prompts.has(plain(ask)),where+' · duplicate question');
  prompts.add(plain(ask));
  study.check=[+v,ask,answer,...rest]
 }
}
assert.equal(checks.length,sequence);
console.log('Checked '+sequence+' guided readings and their answers against the KJV.');
assert.equal(more.guides.flatMap(g=>g.studies).filter(study=>study.note).length,1189);
assert.equal(new Set(themes.map(t=>t.slug)).size,themes.length);
for(const t of themes){
 assert(/^[a-z-]+$/.test(t.slug));
 assert.equal(t.lessons.length,4);
 for(const l of t.lessons){
  assert(l.title&&l.prompt&&l.text.length>=350,l.title);
  assert.equal(l.refs.length,2);
  for(const ref of l.refs){
   const [id,c,range]=ref.split('/'),[a,z=a]=range.split('-').map(Number);
   assert(a>=1&&z>=a&&canon[books.findIndex(b=>b.id===id)]?.[c-1]?.[z-1],ref);
  }
 }
}
// Returning readers should receive the matching styles and tools on every release.
// Stable files retain their URL, including on the standalone desk.
const assets={};
for(const file of ['school.css','room.js','journal.js','notebook.js','margins.js','sermons.js','guided.js','study.js','record.js']){
 const version=createHash('sha256').update(fs.readFileSync('public/'+file)).digest('hex').slice(0,16);
 assets[file]='/'+file+'?v='+version;
}
const dir='.sites-runtime/school/';
fs.mkdirSync(dir,{recursive:true});
for(const f of ['path','guided','study','record','crawl','discovery','sermons','media','reading','topics','stream','close','margins','progress'])fs.copyFileSync('school/'+f+'.mjs',dir+f+'.mjs');
fs.copyFileSync('school/pages.mjs',dir+'pages.mjs');
fs.writeFileSync(dir+'data.mjs','export const {assets,aramaic,psalter,lamInitials,voices,stanzas,proverbPairs,guided,courses,books,passes,tracks,red,films,shelves,themes,closeReadings,guides,tutorials,milestones}='+JSON.stringify({assets,aramaic,psalter,lamInitials,voices,stanzas,proverbPairs,guided,courses,books,passes,tracks,red,films,shelves,themes,closeReadings,...more})+';\n');
const {metadata}=await import('../'+dir+'discovery.mjs');
const {header,footer}=await import('../'+dir+'pages.mjs');
const {buildDesk}=await import('../school/desk.mjs');
for(const standalone of [true,false]){
 const result=buildDesk(fs.readFileSync('school/desk-source.mjs','utf8'),header('Study Desk'),footer,standalone,books,red,assets['school.css'],metadata('/desk-tools'));
 fs.writeFileSync(standalone?'.sites-runtime/standalone.mjs':dir+'desk.mjs',result);
}
console.log('Prepared '+more.guides.length+' book courses, '+more.guides.flatMap(g=>g.studies).length+' chapter studies, '+n+' seminars, '+tracks.length+' audio records and the Scripture Desk.');

