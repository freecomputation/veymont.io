import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {school} from '../.sites-runtime/school/pages.mjs';
import {closeReadings,stanzas} from '../.sites-runtime/school/data.mjs';

const cache=new Map();
function data(path){
 if(!cache.has(path)){
  const source=path.startsWith('/scripture/')?'public':'.sites-runtime';
  cache.set(path,JSON.parse(readFileSync(source+path,'utf8')));
 }
 return cache.get(path);
}
async function page(path,country='US',status=200){
 const request=new Request('https://veymont.io'+path);
 request.cf={country};
 const response=await school(request,p=>{
  if(country==='GB')assert.ok(p.startsWith('/companions/'),p);
  return data(p);
 });
 assert.equal(response?.status,status,path);
 return response.text();
}
const root='/close-reading/psalms';
test('all 150 psalms have a teaching case, a synthesis and complete sequential readings',async()=>{
 const bible=data('/scripture/psalms.json'),seen=new Set();
 assert.equal(closeReadings.psalms.rows.length,150);
 assert.equal(bible.flat().length,2461);
 let count=0,repeats=0;
 for(const [i,verses] of bible.entries()){
  const c=i+1,{sessions,synthesis,pastoral}=data('/companions/psalms-'+c+'.json');
  for(const prompt of [synthesis,pastoral.question,pastoral.example,pastoral.revision,...sessions.map(s=>s.prompt)]){
   assert.ok(prompt&&!seen.has(prompt),c+' '+prompt);
   seen.add(prompt);
  }
  assert.ok(verses[pastoral.verse-1]);
  const coverage=[];
  assert.equal(sessions.length,3);
  for(const s of sessions){
   count++;
   const [a,z=a]=s.range.split('-').map(Number);
   assert.ok(s.paired&&s.further&&s.paired!==s.further);
   assert.equal(s.paragraphs.length,3);
   if(s.reread){repeats++;assert.equal(c,117);continue}
   for(let n=a;n<=z;n++)coverage.push(n);
  }
  assert.deepEqual(coverage,verses.map((v,j)=>j+1),'Psalm '+c);
 }
 assert.equal(count,450);
 assert.match(await page(root),/href="\/guided#unit-8"/);
 assert.match(await page('/guided'),/id="unit-8"/);
 assert.match(await page('/guided/38'),/href="\/close-reading\/psalms\/119"/);
 assert.equal(repeats,1);
 assert.ok((await page('/close-reading/job/42/4')).includes('href="'+root+'/1"'));
 assert.match(await page(root+'/150/4'),/href="\/courses\/psalms\/paper"/);
 assert.match(await page('/courses/psalms/paper'),/Two audiences for a song of Zion/);
});
test('each verse of Psalm 117 offers its own study and the complete rereading in Romans',async()=>{
 const row=data('/companions/psalms-117.json');
 assert.deepEqual(row.sessions.map(s=>s.range),['1','2','1-2']);
 assert.equal(row.sessions[2].paired,'romans/15/5-12');
 assert.match(await page(root+'/117/3'),/Read both verses together/);
 for(const v of [1,2]){
  const html=await page('/margin/psalms/117/'+v);
  assert.deepEqual([...html.matchAll(/href="\/close-reading\/psalms\/117\/(\d)"/g)].map(m=>+m[1]),[v,3]);
 }
 await page('/margin/psalms/117/3','US',404);
 await page('/margin/psalms/117/1','GB',451);
});
test('Psalm 119 links its 22 Hebrew stanzas to available verses in each view',async()=>{
 const views=[['/bible/psalms/119',0,22],['/guided/plan/597',0,22],[root+'/119/1',0,7],[root+'/119/2',7,14],[root+'/119/3',14,22]];
 assert.equal(stanzas.length,22);
 const sermon=JSON.parse(await page('/sermons/text/psalms/119'));
 assert.equal(sermon.chapter.length,176);
 assert.equal(sermon.voices,undefined);
 assert.equal(JSON.parse(await page('/sermons/text/psalms/118')).stanzas,undefined);
 await page('/sermons/text/psalms/119','GB',451);
 for(const [path,a,z] of views){
  const html=await page(path);
  const nav=html.match(/<nav aria-label="Stanzas in this reading">([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav,path);
  const links=[...nav.matchAll(/href="#v(\d+)(?:-(\d+))?"><b lang="he" dir="rtl">([^<]+)<\/b>/g)];
  assert.equal(links.length,z-a,path);
  for(const [i,[,start,end,letter]] of links.entries()){
   const j=i+a;
   assert.equal(+start,j*8+1);
   assert.equal(letter,stanzas[j][0]);
   if(path.startsWith('/bible/'))assert.equal(+end,(j+1)*8);
   else assert.equal(end,undefined);
   for(let v=+start;v<=+start+7;v++)assert.ok(html.includes('id="v'+v+'"'));
  }
  const rows=JSON.parse(html.match(/data-voices="([^"]+)"/)[1].replaceAll('&quot;','"').replaceAll('&amp;','&'));
  assert.deepEqual(rows,sermon.stanzas);
  for(const [j,[letter,name,title,q,ref]] of stanzas.entries()){
   assert.deepEqual(rows[j],[(j+1)*8,name+' · '+(j*8+1)+'–'+(j+1)*8+' · '+title,q,ref,letter]);
  }
  assert.doesNotMatch(await page(path,'GB'),/id="alphabet"|id="scripture"|data-voices/);
 }
 assert.match(await page('/bible/psalms/119'),/<h1 id="chapter">Psalm 119<\/h1>/);
 assert.doesNotMatch(await page('/bible/psalms/120'),/id="alphabet"|data-voices/);
 assert.match(await page('/bible/job/42'),/data-voices/);
});

test('Each group discussion is optional and separate from the four saved responses',async()=>{
 for(const id of ['psalms','proverbs','ecclesiastes','song-of-solomon','isaiah'])for(let c=1;c<=closeReadings[id].rows.length;c++){
  const row=data('/companions/'+id+'-'+c+'.json'),d=row.discussion;
  assert.equal(d.chapter,c);
  const html=await page('/close-reading/'+id+'/'+c);
  assert.ok(html.includes('id="discussion"'));
  assert.equal((html.match(/<summary>Leader’s notes/g)||[]).length,3);
  assert.equal((html.match(/id="topic-mark-/g)||[]).length,4);
  assert.ok(html.includes('href="/bible/'+id+'/'+c+'#v'+d.case[0]+'"'));
  for(const session of d.sessions){
    for(const key of [session.paired,session.further]){
     const [id,ch,v]=key.split('/');
     assert.ok(html.includes('href="/bible/'+id+'/'+ch+'#v'+v.split('-')[0]+'"'),key);
    }
  }
 }
});
