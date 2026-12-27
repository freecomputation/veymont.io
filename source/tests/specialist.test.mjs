import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {archiveRestriction} from '../lib/institution/rights-policy.mjs';
const read=p=>JSON.parse(readFileSync('public/research/'+p,'utf8'));
const books=JSON.parse(readFileSync('public/scripture/index.json','utf8'));
const ids=new Set(books.flatMap((b,i)=>JSON.parse(readFileSync('public/scripture/'+b.id+'.json','utf8')).flatMap((c,n)=>c.map((_,v)=>`KJV.${String(i+1).padStart(2,'0')}.${String(n+1).padStart(3,'0')}.${String(v+1).padStart(3,'0')}`))));

test('all imported entity and atlas passage links resolve to canonical verses',()=>{
 const places=read('atlas/places.json'),entities=read('entities/catalogue.json');assert.equal(places.length,1192);assert.equal(new Set(entities.map(e=>e.id)).size,3540);
 for(const p of places){assert.ok(p.source.startsWith('https://www.openbible.info/geo/ancient/'));for(const v of p.references)assert.ok(ids.has(v.id),v.id);for(const i of p.identifications)for(const o of i.options){assert.ok(Number.isFinite(o.latitude)&&Math.abs(o.latitude)<=90);assert.ok(Number.isFinite(o.longitude)&&Math.abs(o.longitude)<=180);}}
 for(const name of readdirSync('public/research/entities').filter(x=>/^[a-f0-9]{2}\.json$/.test(x))){for(const [id,e] of Object.entries(read('entities/'+name))){assert.equal(createHash('sha256').update(id).digest('hex').slice(0,2),name.slice(0,2));for(const v of e.references)assert.ok(ids.has(v.id),v.id);for(const related of e.relationships)assert.ok(entities.some(x=>x.id===related.id),related.id);}}
 for(const j of read('atlas/journeys.json'))for(const stop of j.stops)assert.ok(places.find(p=>p.id===stop.place)?.references.some(v=>v.reference===stop.reference),j.id+': '+stop.reference);
});

test('source morphology preserves changed verse boundaries and records the unmapped verse',()=>{
 const map=read('morphology/verse-map.json'),manifest=read('morphology/manifest.json');assert.equal(manifest.books,66);assert.equal(Object.keys(map).length,31101);assert.deepEqual(read('morphology/unmapped.json').map(x=>x.id),['KJV.16.007.068']);
 assert.ok(map['KJV.23.064.001'].some(x=>x[1]==='Isa.63.19'));assert.ok(map['KJV.23.063.019'].some(x=>x[1]==='Isa.63.19'));
 assert.ok(map['KJV.19.013.005'].some(x=>x[1]==='Ps.13.6'));assert.ok(map['KJV.19.013.006'].some(x=>x[1]==='Ps.13.6'));
 const genesis=read('morphology/books/genesis.json')['Gen.1.1'],john=read('morphology/books/john.json')['John.3.16'];assert.ok(genesis.tokens.some(t=>t.lemmas.includes('H430')));assert.ok(john.tokens.some(t=>t.lemmas.includes('G25')));assert.ok(john.rawSource.includes('25'));
 for(const id of Object.keys(map))assert.ok(ids.has(id));
});

test('library paragraphs and detected citation anchors exist in preserved complete works',()=>{
 const catalogue=read('library/catalogue.json');assert.equal(catalogue.length,216);let count=0;
 for(const r of catalogue){const book=read('library/'+r.id+'.json');assert.equal(book.paragraphs.length,r.paragraphs);assert.equal(new Set(book.paragraphs.map(p=>p.id)).size,r.paragraphs);assert.equal(r.rights,'Public domain in the USA.');assert.ok(r.textSha256.match(/^[a-f0-9]{64}$/));assert.deepEqual(r.territories,['US']);count+=r.paragraphs;}
 assert.equal(count,302500);
 const sample=read('library/citations-43.json')['KJV.43.003.016'];assert.ok(sample.length>0);for(const c of sample){assert.ok(read('library/'+c.id+'.json').paragraphs.some(p=>p.id===c.paragraph));assert.ok(c.url.endsWith('#'+c.paragraph));}
});

test('audio chapter labels cover all books and source scan locators are real imported pages',()=>{
 const readings=read('audio/readings.json'),coverage=new Set();assert.equal(readings.length,127);
 for(const r of readings){assert.ok(r.audioUrl.startsWith('https://archive.org/download/bible_kjv_complete_2001_librivox/'));for(let c=r.firstChapter;c<=r.lastChapter;c++)coverage.add(r.book+':'+c);}
 assert.equal(coverage.size,1189);
 const scans=read('facsimiles/catalogue.json');assert.deepEqual(scans.map(x=>x.pageCount),[1537,689,704]);
 for(const r of scans){const d=read('facsimiles/'+r.id+'.json');assert.equal(d.pages.length,r.pageCount);assert.equal(d.pages.at(-1).leaf,r.pageCount-1);}
 const words=read('dictionary/historical-index.json');assert.equal(words.length,1662);const source=read('facsimiles/bible-wordbook-1884.json');for(const w of words)assert.ok(source.pages[w.leaf].text.slice(w.start).startsWith(w.term));
});

test('territory boundaries cannot be bypassed with encoded paths or a missing country',()=>{
 for(const country of ['GB','CA','XX',''])for(const path of ['/research/library/pg-1.json','/research/facsimiles/kjv-1611.json','/research%2flibrary%2fpg-1.json','/research/%6cibrary/pg-1.json','/research/atlas/../library/pg-1.json'])assert.ok(archiveRestriction(path,country),country+' '+path);
 assert.equal(archiveRestriction('/research/library/pg-1.json','US'),null);
 assert.equal(archiveRestriction('/research/library/catalogue.json','GB'),null);
 assert.equal(archiveRestriction('/research/library/citations-43.json','GB'),null);
 assert.ok(archiveRestriction('/api/v1/search','GB'));assert.ok(archiveRestriction('/scripture/john/3/16','GB'));assert.ok(archiveRestriction('/research','GB',true));
 assert.equal(archiveRestriction('/research','GB',false),null);assert.equal(archiveRestriction('/study','GB'),null);
});

test('the archive opens the public school as whole pages and preserves account access',()=>{
 const nav = readFileSync('components/school/navigation.tsx','utf8');
 for(const path of ['/courses','/bible','/library','/notebook','/desk-tools','/sign-in','/my-account','/study?archive=1']) {
  assert.ok(nav.includes('"'+path+'"'),path);
 }
 assert.doesNotMatch(nav,/next\/link|\/support|<Arrow/);
 const catalogue = readFileSync('components/institution/library-pages.tsx','utf8');
 assert.match(catalogue,/name="catalogue" value="1"/);
 assert.ok(catalogue.includes('/library?catalogue=1&'));
});
