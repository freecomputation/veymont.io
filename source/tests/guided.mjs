import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {school} from '../.sites-runtime/school/pages.mjs';
import {guided, milestones} from '../.sites-runtime/school/data.mjs';
import {words} from '../.sites-runtime/school/reading.mjs';
const source=p=>JSON.parse(readFileSync('public'+p,'utf8'));
const lessons=guided.flatMap(unit=>unit.lessons);
const page=async(path,country='US',cookie='')=>{
 const r=new Request('https://veymont.io'+path,{headers:{cookie}});
 r.cf={country};
 return school(r,source);
};
test('reading paths remain independent, with a direct link to each guided lesson',async()=>{
 const shelf=await (await page('/guided')).text();
 assert.ok(lessons.length>=65);
 for(const [i,l] of lessons.entries()){
  assert.ok(shelf.includes('data-lesson="'+(i+1)+'"'),l.title);
  const res=await page('/guided/'+(i+1));
  assert.equal(res.status,200);
  assert.equal(res.headers.get('set-cookie'),null);
  const html=await res.text();
  const [id,ch,verses]=l.ref.split('/'),[a,z=a]=verses.split('-').map(Number);
  const lines=source('/scripture/'+id+'.json')[ch-1];
  for(let v=a;v<=z;v++)assert.ok(html.includes('<sup>'+v+'</sup>'+words(id,ch,v,lines[v-1])),l.ref);
  assert.ok(html.includes('id="margin"'));
  assert.ok(!html.includes('data-writing='));
  assert.ok(!html.includes('<textarea id="reflection"'));
  assert.equal([...html.matchAll(/data-reason="/g)].length,9);
  assert.equal([...html.matchAll(/Give me a hint/g)].length,3);
  assert.ok(html.includes('href="/courses/'+id+'/'+ch+'"'));
  if(i<lessons.length-1)assert.ok(html.includes('href="/guided/'+(i+2)+'"'));
  const panels=[...html.matchAll(/class="guided-question" data-answer="(\d)"[^>]*>([\s\S]*?)<\/section>/g)];
  assert.equal(panels.length,3);
  assert.deepEqual(panels.map(m=>m[1]).sort(),['0','1','2']);
  for(const [k,[,idx,block]] of panels.entries()){
   const c=[...block.matchAll(/data-reason="([^"]*)"><span aria-hidden="true">[ABC]<\/span>([^<]+)<\/button>/g)];
   assert.equal(c.length,3);
   const plain=t=>t.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
   const actual=c.map(([,why,label])=>[plain(label),plain(why)]);
   assert.deepEqual(actual[idx],l.steps[k].options[0]);
   assert.deepEqual(actual.sort(),[...l.steps[k].options].sort());
  }
 }
 for(const path of ['/guided/0','/guided/01','/guided/'+(lessons.length+1),'/guided/1/1'])assert.equal(await page(path),null);
});
test('guided lessons respect the Bible text access policy', async()=>{
 for(let n=1;n<=lessons.length;n++){
  const res=await page('/guided/'+n,'GB'),html=await res.text();
  assert.match(html,/in your own Bible/);
  assert.doesNotMatch(html,/id="scripture"|id="margin"|<sup>/);
  assert.ok(html.includes('class="guided-question"'));
 }
});
test('the study and record are private, with accurate chapter and paper counts',async()=>{
 const r=await page('/my-stats','US','vm_books='+milestones[50]);
 assert.equal(r.status,200);
 assert.match(r.headers.get('x-robots-tag'),/noindex/);
 const html=await r.text();
 assert.match(html,/50 of 1189 · 4.2%/);assert.match(html,/1 of 66 · 1.5%/);
 assert.match(await (await page('/my-stats','US','vm_books='+milestones[0])).text(),/1 of 1189 · 0.1%/);
 const my=await page('/my-study');
 assert.match(my.headers.get('x-robots-tag'),/noindex/);
 const study=await my.text();
 for(const p of ['/guided','/my-stats','/sermons','/bible','/notebook','/close-reading'])assert.ok(study.includes('href="'+p+'"'));
 assert.equal((study.match(/class="citation"/g)||[]).length,14);
 assert.doesNotMatch(await (await page('/my-study','GB')).text(),/id="citation"/);
});
