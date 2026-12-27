import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {school} from '../.sites-runtime/school/pages.mjs';
import {guides,voices,guided} from '../.sites-runtime/school/data.mjs';
import {guidedPage} from '../.sites-runtime/school/guided.mjs';
import {words} from '../.sites-runtime/school/reading.mjs';

const text=p=>readFileSync(p,'utf8');
const sources=new Map();
function asset(p){
 if(!sources.has(p))sources.set(p,JSON.parse(text('public'+p)));
 return sources.get(p);
}
const page=(path,country='US')=>{
 const r=new Request('https://veymont.io'+path);r.cf={country};
 return school(r,asset);
};
const store=new Map(),window={};
runInNewContext(text('public/record.js'),{window,location:{pathname:'/'},document:{getElementById:()=>null},
 localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
const p=window.dailyBible;
test('all three daily schedules cover the canon exactly and keep chapter dates when switching pace',()=>{
 for(const pace of [365,730,1189]){
  const s=p.blank();s.pace=pace;
  let n=1;
  for(let day=1;day<=pace;day++){
   const {a,z,next}=p.group(s,day);
   assert.equal(a,n);assert.equal(next,n);
   assert.ok(z-a+1>=Math.floor(1189/pace)&&z-a+1<=Math.ceil(1189/pace));
   for(;n<=z;n++)assert.equal(p.day(s,n),day);
  }
  assert.equal(n,1190);
 }
 const day='2026-12-26',s=p.blank();s.done[2]=day;
 assert.equal(p.overview(s,day).active.next,1);
 s.done[1]=day;assert.equal(p.overview(s,day).active.next,3);
 s.done[3]=day;assert.ok(p.save(s));
 assert.equal(p.overview(p.read(),day).last.day,1);
 assert.equal(p.overview(p.read(),'2027-01-09').active.next,4);
 s.pace=1189;assert.equal(p.overview(s,day).count,3);
 s.pace=730;assert.ok(p.save(s));assert.equal(p.overview(p.read(),day).next.next,4);
 assert.equal(p.overview(p.read(),day).count,2);
 for(let i=4;i<=1189;i++)s.done[i]='2027-10-01';
 assert.ok(p.valid(s));assert.ok(p.overview(s,day).complete);assert.equal(p.overview(s,day).next,null);
});
test('daily imports reject invalid dates, indexes, field shapes and unknown paces',()=>{
 for(const patch of [{done:{0:'2026-12-26'}},{done:{1190:'2026-12-26'}},{done:{5:'2026-02-29'}},{pace:0},{pace:'365'},{done:[]},{extra:1}]){
  assert.ok(!p.valid({...p.blank(),...patch}));
 }
 assert.ok(p.valid({pace:365,done:{6:'2028-02-29'}}));
 store.set(p.key,'bad');assert.equal(p.read(),null);assert.equal(store.get(p.key),'bad');
});
test('every daily study renders its full chapter, an answer from its cited verse, the written study and exactly three choices',async()=>{
 let n=0,verses=0;const counts=[0,0,0];
 for(const g of guides){
  const book=asset('/scripture/'+g.id+'.json');
  for(const [i,s] of g.studies.entries()){
   const route='/guided/plan/'+(++n),{body}=await guidedPage(route,asset,false);
   const [v,ask,answer]=s.check,chapter=book[i];
   const right=Number(body.match(/id="check" class="guided-question" data-answer="(\d)"/)[1]);
   const options=[...body.matchAll(/<button type="button" aria-pressed="false"><span aria-hidden="true">[ABC]<\/span>([^<]+)<\/button>/g)].map(m=>m[1]);
   counts[right]++;assert.equal(options.length,3,route);assert.equal(options[right],answer,route);
   assert.ok(body.includes(ask)&&body.includes(s.note.replaceAll('&','&amp;').replaceAll('"','&quot;')),route);
   assert.ok(body.includes('href="#v'+v+'"')&&body.includes('id="margin"'),route);
   const rows=[...body.matchAll(/<p id="v(\d+)"><sup>\d+<\/sup>(.*?)<\/p>/g)];
   assert.equal(rows.length,s.length,route);
   for(const [j,m] of rows.entries()){
    assert.equal(+m[1],j+1);assert.equal(m[2],words(g.id,i+1,j+1,chapter[j]),route);verses++;
   }
  }
 }
 assert.equal(n,1189);assert.equal(verses,31102);assert.ok(counts.every(x=>x>360));
});
test('daily curriculum has public instructions, private study pages, regional text rules and distinct credited art',async()=>{
 const plan=await (await page('/guided/plan')).text();
 assert.equal((plan.match(/<a data-chapter=/g)||[]).length,1189);
 assert.ok(plan.includes('rel="canonical" href="https://veymont.io/guided/plan"'));
 const shelf=await (await page('/guided')).text();
 assert.match(shelf,/src="\/anna.jpg"/);assert.match(shelf,/rijksmuseum.nl/);
 assert.doesNotMatch(shelf,/galilee\.jpg|cole-eden\.jpg/);
 assert.doesNotMatch(plan,/anna\.jpg/);
 assert.equal(guided[6].lessons.length,5);
 assert.match(await (await page('/my-study')).text(),/class="frontis jerome"/);
 for(const path of ['/guided/plan/0','/guided/plan/01','/guided/plan/1190'])assert.equal(await page(path),null);
 for(const path of ['/guided/plan/1','/guided/plan/930','/guided/plan/1189']){
  const res=await page(path,'GB');assert.equal(res.status,200);
  assert.match(res.headers.get('x-robots-tag'),/noindex/);
  const body=await res.text();assert.doesNotMatch(body,/id="scripture"|id="margin"|<sup>/);assert.match(body,/in your own Bible/);
 }
});
test('Job speaker notes cover all 1070 verses and agree with the sermon text route',async()=>{
 let total=0;
 for(const [i,spans] of voices.job.entries()){
  const res=await page('/sermons/text/job/'+(i+1)),data=await res.json();
  assert.deepEqual(data.voices,spans);assert.equal(spans.at(-1)[0],data.chapter.length);
  total+=data.chapter.length;
  const html=await (await page('/bible/job/'+(i+1))).text();
  assert.ok(html.includes('id="verse-voice"')&&html.includes('data-voices='));
 }
 assert.equal(total,1070);
 assert.deepEqual(voices.job[21].find(x=>x[0]>=7).slice(1,2),['Eliphaz']);
 assert.equal(voices.job[21].find(x=>x[0]>=7)[3],'31:16-22');
 assert.match(voices.job[27][0][1],/uncertain/);
 assert.equal((await page('/sermons/text/job/1','GB')).status,451);
 assert.doesNotMatch(await (await page('/bible/esther/1')).text(),/id="verse-voice"/);
});

test('weekly downloads contain only the right chapters, unassisted questions and self-contained KJV text',async()=>{
 for(const [pace,start] of [[365,1],[365,365],[730,729],[1189,477],[1189,1184]]){
  const route='/guided/week/'+pace+'/'+start,res=await page(route);
  assert.equal(res.status,200);
  assert.match(res.headers.get('content-disposition'),/^attachment; filename="Veymont-/);
  assert.match(res.headers.get('x-robots-tag'),/noindex/);
  const html=await res.text();
  const first=Math.floor((start-1)*1189/pace)+1,last=Math.floor(Math.min(start+6,pace)*1189/pace);
  const ids=Array.from(html.matchAll(/plan\/(\d+)#check/g),m=>+m[1]);
  assert.deepEqual(ids,Array.from({length:last-first+1},(_,i)=>i+first));
  assert.equal((html.match(/Check your answer/g)||[]).length,ids.length);
  assert.doesNotMatch(html,/<script| src=|localStorage|data-progress|vm_books|<form/);
  const expected=guides.flatMap(g=>g.studies).slice(first-1,last).reduce((a,x)=>a+x.length,0);
  assert.equal((html.match(/<sup>/g)||[]).length,expected);
  const gb=await (await page(route,'GB')).text();
  assert.match(gb,/in your own King James Bible/);
  assert.doesNotMatch(gb,/<sup>|<p class="psalm-heading"/);
 }
 for(const path of ['/guided/week/365/0','/guided/week/366/1','/guided/week/365/2','/guided/week/365/372','/guided/week/730/01'])assert.equal(await page(path),null);
});

test('dates survive gaps, the end of February, a new pace and an unrelated reading',()=>{
 const s={pace:365,done:{1:'2028-02-27',2:'2028-02-29',3:'2028-02-29',1189:'2028-02-15'}};
 assert.equal(p.overview(s,'2028-02-28').last,null);
 assert.equal(p.overview(s,'2028-02-29').last.day,1);
 assert.equal(p.overview(s,'2028-03-01').next.next,4);
 for(const pace of [1189,730,365]){
  assert.ok(p.save({...s,pace}));
  const restored=p.read();
  assert.deepEqual({...restored.done},s.done);
  assert.equal(p.overview(restored,'2028-03-02').active.next,4);
 }
});

test('reading notes for entire books follow the same passages in sermon preparation and every lesson',async()=>{
 for(const [id,chapters] of Object.entries(voices)){
  const g=guides.find(g=>g.id===id);
  assert.equal(chapters.length,g.chapters);
  for(const [i,spans] of chapters.entries()){
   const chapter=i+1;
   const response=await page('/sermons/text/'+id+'/'+chapter);
   const contents=await response.json();
   assert.equal(contents.bookName,g.name);
   assert.deepEqual(contents.voices,spans);
   const html=await (await page('/bible/'+id+'/'+chapter)).text();
   const encoded=html.match(/data-voices="([^"]+)"/)[1];
   assert.deepEqual(JSON.parse(encoded.replaceAll('&quot;','"').replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>')),spans);
   assert.equal(spans.at(-1)[0],contents.chapter.length);
   assert.equal((await page('/sermons/text/'+id+'/'+chapter,'GB')).status,451);
  }
 }
 assert.equal(voices.ecclesiastes.flat().length,34);
 assert.equal(voices.ecclesiastes[4].at(-1)[3],'6:1-2');
 assert.match(await (await page('/guided/55')).text(),/href="\/close-reading\/ecclesiastes\/12"/);
});

test('the wisdom lessons keep their original places and a single Psalms introduction',async()=>{
 const plan=guided.flatMap(u=>u.lessons.map(l=>l.ref.split('/')[0]));
 assert.deepEqual(plan.slice(45,60),['psalms','ecclesiastes','song-of-solomon'].flatMap(id=>Array(5).fill(id)));
 assert.equal(voices['song-of-solomon'].flat().length,33);
 assert.equal(voices['song-of-solomon'][4].find(x=>x[0]>=7)[3],'3:3-4');
 assert.match(await (await page('/guided/60')).text(),/href="\/close-reading\/song-of-solomon\/8"/);
 const ps=await (await page('/close-reading/psalms')).text();
 assert.equal(ps.split('Choosing a psalm to read with someone').length,2);
 for(const [id,u] of [['ecclesiastes',11],['song-of-solomon',12]]){
  assert.ok((await (await page('/close-reading/'+id)).text()).includes('href="/guided#unit-'+u+'"'));
 }
});
