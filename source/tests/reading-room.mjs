import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {books,red,guides,themes,shelves,films} from '../.sites-runtime/school/data.mjs';
import {school} from '../.sites-runtime/school/pages.mjs';
import {words} from '../.sites-runtime/school/reading.mjs';
const json=path=>JSON.parse(readFileSync('public'+path,'utf8'));
async function read(path,country='US'){
 const req=new Request('https://veymont.io'+path);req.cf={country};
 const res=await school(req,json);
 assert.equal(res?.status,200,path);
 if(path.startsWith("/watch/"))assert(res.headers.get("content-security-policy").includes("frame-src https://www.sermonaudio.com/embed/;"));
 const html=await res.text();
 assert.doesNotMatch(html,/buymeacoffee|donation|[→←▶▸›»]|undefined|\\[nrt] /i,path);
 return html;
}
assert.equal(guides.flatMap(b=>b.studies).filter(s=>s.note).length,1189);
let verses=0,marks=0;
for(const {id} of books){
 const data=json('/scripture/'+id+'.json');
 for(const [key,ranges] of Object.entries(red[id]||{})){
  const [c,v]=key.split(':'),s=data[c-1][v-1];
  let last=0;
  for(const [i,j] of ranges){
   assert(i>=last&&i<j&&j<=s.length,id+' '+key);last=j;marks++;
  }
 }
 for(const [c,list] of data.entries())for(const [v,s] of list.entries()){
  const visible=words(id,c+1,v+1,s).replaceAll('<b class="christ">','').replaceAll('</b>','').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&amp;','&');
  assert.equal(visible,s);verses++;
 }
}
assert.equal(verses,31102);assert.equal(marks,2040);
assert.match(await read('/bible/matthew/3'),/said unto him, <b class="christ">Suffer it .*?righteousness.<\/b> Then he suffered him./);
assert.match(await read('/bible/john/3'),/id="v16"><sup>16<\/sup><b class="christ">For God so loved/);
assert.equal(themes.length,12);
const index=await read('/topics');
for(const t of themes){
 const path='/topics/'+t.slug;
 assert(index.includes('href="'+path+'"'));
 const outline=await read(path);
 for(const [i,lesson] of t.lessons.entries()){
  const href=path+'/'+(i+1);
  assert(outline.includes('href="'+href+'"'));
  const html=await read(href);
  assert(html.includes('data-writing="topic-'+t.slug+'-'+(i+1)+'"'));
  assert.equal(html.split('class="topic-note"').length,3);
  assert.doesNotMatch(await read(href,'GB'),/<sup>/);
  for(const key of lesson.refs){
   const [id,c,r]=key.split('/'),[a,b=a]=r.split('-').map(Number);
   const data=json('/scripture/'+id+'.json')[c-1];
   for(let n=a;n<=b;n++)assert(html.includes(words(id,c,n,data[n-1])),href+' '+key);
  }
 }
}
const library=await read('/library'),catalogue=json('/research/library/catalogue.json');
assert.equal(catalogue.length,216);
const volumes=shelves.flatMap(s=>s[2]);
assert.equal(new Set(volumes.map(b=>b[0])).size,72);
for(const [n] of volumes){
 const record=catalogue.find(x=>x.id==='pg-'+n);
 assert(library.includes('href="'+record.url+'"'));
}
const programme=await read('/watch');
assert.doesNotMatch(programme,/<iframe|<audio|<video/);
const routes=[...programme.matchAll(/href="(\/watch\/[a-z/-]+)"/g)].map(m=>m[1]);
assert.equal(new Set(routes).size,16);
for(const r of routes){
 const html=await read(r),id=r.split('/').pop();
 if(films.some(f=>f.slug===id)){
  assert(html.includes('<video class="player" controls playsinline muted preload="none"'));
  assert(html.includes('id="transcript"'));
  for(const ext of ['mp4','jpg'])assert(existsSync('public/films/'+id+'.'+ext));
 }else{
  assert(html.includes('https://www.sermonaudio.com/embed/classic/player/'+(r.includes('/live/')?'l/':'v/')));
  assert(html.includes('allowfullscreen'));
 }
}
const music=await read('/music');
assert.match(music,/<audio preload="none"/);
assert.doesNotMatch(music,/autoplay/);
assert.equal(music.split('data-track=').length,4);
const desk=readFileSync('.sites-runtime/standalone.mjs','utf8');
assert.match(desk,/https:\/\/veymont.io\/scripture\//);assert.doesNotMatch(desk,/wsos|stopAmbient/);
new Function(JSON.parse(desk.split('\n')[0].slice(13,-1)).match(/<script>([\s\S]+?)<\/script>/)[1]);
console.log('All 31,102 KJV verses, 2,040 red letter spans, 48 elective lessons, 72 selected works, 16 watch pages, music and Study Desk passed.');
for(const url of ['.sites-runtime/school/desk.mjs','.sites-runtime/standalone.mjs']){
 const source=readFileSync(url,'utf8');
 assert.ok(source.includes('chapters=await Promise.all(parsed.map(p=>oneChapter(p.b,p.c)))'));
 assert.ok(source.includes('letterIndex[p.b]'));
 assert.ok(source.includes('parts.every(parsePassage)'));
}
for(const path of ['room','margins','notebook','journal','sermons'])new Function(readFileSync('public/'+path+'.js','utf8'));
