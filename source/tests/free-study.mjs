// Run with node --test tests/free-study.mjs after scripts/prepare-school.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { school } from '../.sites-runtime/school/pages.mjs';
import { citationText } from '../.sites-runtime/school/margins.mjs';
import { books, closeReadings, milestones, aramaic } from '../.sites-runtime/school/data.mjs';

const unlinked = html => html.replace(/<a class="citation" href="\/bible\/[^"]+">([^<]+)<\/a>/g, '$1');
const origin = 'https://school.test';
const cache = new Map();
function asset(path) {
  assert.match(path, /^\/(scripture|margins|companions)\/[a-z0-9-]+\.json$/);
  const root = path.startsWith('/margins/') || path.startsWith('/companions/') ? '.sites-runtime' : 'public';
  if (!cache.has(path)) cache.set(path, JSON.parse(readFileSync(new URL('../' + root + path, import.meta.url))));
  return cache.get(path);
}
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const plain = html => html.replace(/<b class="christ">|<\/b>/g, '');

async function get(path, { cookie, country = 'US', status = 200 } = {}) {
  const request = new Request(origin + path, { headers: cookie ? { Cookie: cookie } : {} });
  request.cf = { country };
  const response = await school(request, country === 'GB' ? p => p.startsWith('/companions/') ? asset(p) : assert.fail('GB fetched ' + p) : asset);
  assert.equal(response?.status, status, path);
  assert.match(response.headers.get('cache-control'), /no-store/, path);
  assert.equal(response.headers.get('set-cookie'), null, path);
  return response.text();
}

async function post(action, data, cookie = '', status = 200) {
  const request = new Request(origin + '/school/' + action, {
    method: 'POST', headers: { Origin: origin, Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const response = await school(request, asset);
  const result = await response.json();
  assert.equal(response.status, status, JSON.stringify(result));
  const header = response.headers.get('set-cookie');
  if (status !== 200) {
    assert.ok(result.error);
    assert.equal(header, null);
    return;
  }
  const pass = action === 'resume' ? data.pass : result.pass;
  assert.equal(header.split(';')[0], 'vm_books=' + pass);
  assert.match(header, /; Secure/);
  return { done: result.done, pass, cookie: header.split(';')[0] };
}

test('A later chapter may be the first study. Restore preserves the gap until it is filled', async () => {
  const chapter = '/courses/genesis/3';
  assert.match(await get(chapter), /data-writing="study-3"/);
  await post('advance', { number: 3, verse: 25 }, '', 400);
  const third = await post('advance', { number: 3, verse: 24 });
  assert.equal(third.done, 1);
  assert.match(third.pass, /^x4[0-9a-f]{313}$/);
  const backup = { pass: third.pass, done: third.done };
  await post('resume', { ...backup, done: 3 }, '', 400);
  await post('resume', { ...backup, pass: third.pass.slice(0, -1) + '8' }, '', 400);
  const restored = await post('resume', backup);
  assert.deepEqual(restored, third);
  assert.match(await get(chapter, restored), /id="record-study"\s+hidden/);
  assert.doesNotMatch(await get('/courses/genesis/1', restored), /id="record-study"\s+hidden/);
  const outline = await get('/courses/genesis', restored);
  assert.match(outline, /aria-label="Genesis 3, complete"/);
  assert.match(outline, /1 of 50 studies complete/);
  assert.match(await get('/notebook', restored), /href="\/courses\/genesis\/1">Genesis 1/);
  assert.deepEqual(await post('advance', { number: 3, verse: 1 }, restored.cookie), restored);
  const first = await post('advance', { number: 1, verse: 1 }, restored.cookie);
  assert.equal(first.done, 2);
  assert.match(await get('/notebook', first), /href="\/courses\/genesis\/2">Genesis 2/);
  const filled = await post('advance', { number: 2, verse: 1 }, first.cookie);
  assert.equal(filled.done, 3);
  assert.equal(filled.pass, milestones[2]);
  assert.match(await get('/notebook', filled), /href="\/courses\/genesis\/4">Genesis 4/);
});

test('The final paper can be first and counts separately from the chapters', async () => {
  const route = '/courses/revelation/paper';
  const paper = await get(route);
  assert.match(paper, /data-writing="study-1255"/);
  assert.match(paper, /data-words="300"/);
  assert.doesNotMatch(paper, /id="record-study"\s+hidden/);
  const saved = await post('advance', { number: milestones.length, verse: 0 });
  assert.equal(saved.done, 1);
  assert.match(saved.pass, /^x0{313}4$/);
  const restored = await post('resume', { pass: saved.pass, done: 1 });
  assert.match(await get(route, restored), /id="record-study"\s+hidden/);
  assert.match(await get('/courses/revelation', restored), /0 of 22 studies complete\. Final paper complete/);
  assert.match(await get('/notebook', restored), /0 of 66 books complete/);
  let progress = restored;
  for (let n = milestones.length - 1; n >= milestones.length - 22; n--) {
    progress = await post('advance', { number: n, verse: 1 }, progress.cookie);
  }
  assert.equal(progress.done, 23);
  const notebook = await get('/notebook', progress);
  assert.match(notebook, /1 of 66 books complete/);
  assert.match(notebook, /href="\/courses\/genesis\/1">Genesis 1/);
});

function excerpt(key,primary=false) {
  const [id, chapter, verses] = key.split('/');
  const [start, end = start] = verses.split('-').map(Number);
  const lines = asset('/scripture/' + id + '.json')[chapter - 1];
  assert.ok(lines[start - 1] && lines[end - 1] && end >= start, key);
  return lines.slice(start - 1, end).map((line, i) => '<p'+(primary?' id="v'+(i+start)+'"':'')+'><sup>' + (i + start) + '</sup>' + escape(line) + '</p>').join('');
}

test('Every close reading opens from the course and reader with complete excerpts and prompts', async () => {
 const shelf=await get('/close-reading');
 assert.ok((await get('/courses')).includes('href="/close-reading"'));
 assert.ok(closeReadings.genesis&&closeReadings.exodus);
 assert.match(await get('/close-reading/genesis/50/4'),/href="\/close-reading\/exodus\/1">Begin Exodus 1/);
 assert.match(await get('/close-reading/exodus/40/4'),/href="\/courses\/exodus\/paper">Exodus final paper/);
 for(const bad of ['genesis/0','genesis/51','exodus/41/1','exodus/3/5','genesis/1/0','unknown/1']){
  const response=await school(new Request(origin+'/close-reading/'+bad),p=>assert.fail('Unexpected request '+p));
  assert.equal(response,null);
 }
 for (const [id,volume] of Object.entries(closeReadings)){
  const root = '/close-reading/'+id;
  const index = await get(root);
  const size=books.find(b=>b.id===id).chapters;
  assert.equal(volume.rows.length,size);
  assert.ok(shelf.includes('href="'+root+'"'));
  assert.ok((await get('/courses/'+id)).includes('href="'+root+'"'));
  for (let c = 1; c <= size; c++) {
    const chapter = root + '/' + c;
    const row = asset('/companions/'+id+'-'+c+'.json');
    assert.equal(volume.rows[c-1].title,row.title);
    for(const page of ['/courses/','/bible/'])assert.ok((await get(page+id+'/'+c)).includes('href="'+chapter+'"'));
    assert.equal(row.chapter, c);
    assert.ok(index.includes('href="' + chapter + '"'));
    const outline = await get(chapter);
    for (let part = 1; part <= 4; part++) {
      const path = chapter + '/' + part;
      assert.ok(outline.includes('href="' + path + '"'), path);
      const html = unlinked(plain(await get(path)));
      assert.ok(html.includes('data-writing="close-'+id+'-' + c + '-' + part + '"'), path);
      assert.match(html, /data-progress="0"/);
      assert.doesNotMatch(html, /id="record-study"/);
      const refs=(part===4?row:row.sessions[part-1]).references;
      for(const [url,ref] of refs)assert.ok(html.includes('href="'+url+'">'+ref+'</a>'),path+' '+ref);
      if (part === 4) {
        assert.ok(html.includes(escape(row.synthesis)), path);
        for (const session of row.sessions) assert.ok(html.includes(escape(session.prompt)), path);
        assert.ok(html.includes('href="/courses/'+id+'/' + c + '"'), path);
      } else {
        assert.match(html,/id="scripture"/);
        assert.match(html,/src="\/margins\.js\?v=[a-f0-9]{16}"/);
        assert.ok(html.includes('data-chapter="'+c+'"')&&html.includes('data-id="'+id+'"'));
        const session = row.sessions[part - 1];
        for (const text of [...session.paragraphs, session.prompt]) assert.ok(html.includes(escape(text)), path);
        assert.ok(html.includes(excerpt(id+'/' + c + '/' + session.range,true)), path);
        assert.ok(html.includes(excerpt(session.paired)), path);
        if(session.context){
          const {title,paragraphs,source,url}=session.context;
          for(const value of [title,...paragraphs,source,url])assert.ok(html.includes(escape(value)),path);
          assert.ok(new URL(url).protocol==='https:');
        }
        const gb = await get(path, { country: 'GB' });
        assert.match(gb, /in your own Bible/);
        assert.doesNotMatch(gb, /<sup>\d+<\/sup>|id="margin"|id="scripture"/);
        assert.ok(unlinked(gb).includes(escape(session.prompt)), path);
      }
    }
  }
 }
});

test('Study citations keep the full reference and restrict previews to permitted pages',async()=>{
 const original='Psalm 23, 2 Kings 5:14 and John 3:15–17 <text> & "notes"';
 const links=citationText(original);
 assert.equal(unlinked(links),escape(original));
 assert.match(links,/href="\/bible\/psalms\/23"/);
 assert.match(links,/href="\/bible\/2-kings\/5#v14"/);
 assert.match(links,/href="\/bible\/john\/3#v15">John 3:15–17</);
 for(const ref of ['John 22','Genesis 5–7','Luke 1:2-1','John 3:37','John 3:36–4:2','Psalm 23:1–8','3 John 2:1','verse 14','chapter 1'])assert.equal(citationText(ref),ref);
 for(const path of ['/courses/1-kings/paper','/courses/psalms/23','/close-reading/ruth/1/2','/close-reading/ruth/2/4']){
  assert.match(await get(path),/<dialog id="citation"/);
  assert.doesNotMatch(await get(path,{country:'GB'}),/id="citation"/);
 }
 assert.match(await get('/courses/1-kings/paper'),/class="citation" href="\/bible\/1-kings\/5#v13">1 Kings 5:13–14/);
 assert.doesNotMatch(await get('/notebook'),/id="citation"/);
});

test('Linked verse ranges open in place after the browser expands the relative address',async()=>{
 const source=readFileSync(new URL('../public/room.js',import.meta.url),'utf8');
 const script=source.slice(source.indexOf("// Keep a reader's place"));
 const nodes={},links=[];
 const element=()=>({children:[],appendChild(node){this.children.push(node)}});
 const document={
  documentElement:{classList:{add(){},remove(){}}},
  createElement:element,createTextNode:text=>({text}),
  getElementById(id){return nodes[id]??=element()},
  querySelectorAll:()=>links
 };
 document.getElementById('citation').showModal=function(){this.open=true};
 const address=new URL('/bible/john/3#v15-17',origin);
 const link=Object.assign(address,{textContent:'John 3:15–17',setAttribute(){},addEventListener(type,cb){this[type]=cb}});
 links.push(link);
 const paths=[];
 const fetch=async path=>{
  paths.push(path);
  const data=JSON.parse(await get(path));
  return {ok:true,json:()=>data}
 };
 runInNewContext(script,{document,location:{origin},window:{fetch},fetch});
 link.click({metaKey:true,preventDefault:()=>assert.fail('Modified click intercepted')});
 assert.deepEqual(paths,[]);
 let prevented=false;
 link.click({preventDefault:()=>{prevented=true}});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(prevented,true);
 assert.deepEqual(paths,['/sermons/text/john/3']);
 assert.equal(nodes['citation-reader'].href,address.href);
 assert.equal(nodes['citation-sermon'].href,'/sermons#text-john-3-v15-17');
 assert.equal(nodes['citation-lines'].children.length,3);
 assert.equal(nodes['citation-lines'].children[1].children[0].textContent,'16 ');
 assert.ok(nodes['citation-lines'].children[1].children.some(n=>n.className==='christ'));
});

test('John 3:16 links the reader to the indexed comparisons and library paragraphs', async () => {
  const reader = await get('/bible/john/3');
  assert.match(reader, /id="margin"[^>]+data-chapter="3"[^>]+data-id="john"/);
  const fragment = plain(await get('/margin/john/3/16'));
  const [related, sources] = asset('/margins/john.json')[2][15];
  assert.ok(related.length && sources.length);
  assert.ok(fragment.includes('data-volume-id="pg-30449" data-paragraph="p-00062"'));
  const metadata=await get('/margin/john/3/16',{country:'CA'});
  assert.ok(metadata.includes('/library/pg-30449'));
  assert.doesNotMatch(metadata,/Read this paragraph|data-volume-id/);
  assert.match(fragment, /href="\/bible\/romans\/5#v8"/);
  for (const [i, ch, first, last] of related) {
    const id = books[i].id;
    assert.ok(fragment.includes('href="/bible/' + id + '/' + ch + '#v' + first + '"'));
    for (const line of asset('/scripture/' + id + '.json')[ch - 1].slice(first - 1, Math.min(last, first + 2))) {
      assert.ok(fragment.includes(escape(line)));
    }
  }
  for (const [volume, paragraph] of sources) {
    assert.ok(fragment.includes('href="/library/pg-' + volume + '?paragraph=' + paragraph + '#' + paragraph + '"'));
  }
  assert.match(fragment, /href="\/scripture\/john\/3\/16"/);
  assert.match(fragment, /href="\/cross-references\?q=John%203%3A16"/);
});

test('Invalid references fail and GB visitors receive no margin or Bible excerpts', async () => {
  for (const ref of ['unknown/3/16', 'john/22/1', 'john/3/37', 'john/0/1', 'john/3/0', 'john/3/016', 'john/3', 'john/3/16/a']) {
    const body = await get('/margin/' + ref, { status: 404 });
    assert.doesNotMatch(body, /href=|<sup>/, ref);
  }
  const gb = { country: 'GB' };
  const body = await get('/margin/john/3/16', { ...gb, status: 451 });
  assert.doesNotMatch(body, /href=|<sup>/);
  const reader = await get('/bible/john/3', gb);
  assert.match(reader, /use your own Bible/);
  assert.doesNotMatch(reader, /id="margin"|id="scripture"/);
  const chapter = await get('/courses/john/3', gb);
  assert.match(chapter, /Use your own King James Bible/);
  assert.doesNotMatch(chapter, /id="v16"|class="paired"/);
});

assert.ok(closeReadings.leviticus&&closeReadings.numbers);
for(const id of Object.keys(closeReadings).slice(2)){
 test(id+' covers every verse and gives every chapter a distinct pastoral self-check', async () => {
 const passages = asset('/scripture/'+id+'.json');
 const previous=books[books.findIndex(b=>b.id===id)-1];
 const known={leviticus:859,numbers:1288,deuteronomy:959,joshua:658,judges:618,ruth:85,lamentations:154,jeremiah:1364,isaiah:1292};
 if(known[id])assert.equal(passages.flat().length,known[id]);
 assert.equal(closeReadings[id].rows.length,passages.length);
 assert.ok((await get('/close-reading/'+previous.id+'/'+previous.chapters+'/4')).includes('href="/close-reading/'+id+'/1"'));
 for(const [i,lines] of passages.entries()){
  const c=i+1;
  const {sessions,pastoral}=asset('/companions/'+id+'-'+c+'.json');
  assert.ok(lines[pastoral.verse-1]);
  const end=await get('/close-reading/'+id+'/'+c+'/4');
  for(const part of [pastoral.question,pastoral.example,pastoral.revision])
   assert.ok(unlinked(end).includes(escape(part)));
  assert.ok(end.includes('href="/bible/'+id+'/'+c+'#v'+pastoral.verse+'"'));
  for(const session of sessions)assert.ok(session.paragraphs.length===3&&session.references.length);
 }
 });
}

test('Sermon preparation is freely available from the reader, written studies and notebook',async()=>{
 for(const path of ['/','/notebook','/bible/leviticus/16','/courses/leviticus/16','/close-reading/leviticus/16/4','/questions/security']){
  assert.ok((await get(path)).includes('href="/sermons'),path);
 }
 assert.match(await get('/close-reading/leviticus/16/4'),/href="\/sermons#from-close-leviticus-16-4"/);
 assert.match(await get('/bible/leviticus/16'),/href="\/sermons#text-leviticus-16"/);
 for(const country of ['US','GB']){
  const html=await get('/sermons',{country});
  assert.ok(html.includes('id="sermon-desk"')&&/src="\/sermons\.js\?v=[a-f0-9]{16}"/.test(html));
  assert.match(html,/Pulpit copy/);assert.match(html,/Handout/);
 }
});

test('Aramaic follows the mapped verses, including two mixed-language passages',async()=>{
 const selected=Object.values(aramaic).flatMap(c=>Object.values(c));
 assert.equal(selected.length,269);
 assert.equal(selected.filter(x=>x==='mixed').length,2);
 assert.equal(aramaic['genesis/31'][47],'mixed');
 assert.equal(aramaic['daniel/2'][4],'mixed');
 assert.equal(aramaic['jeremiah/10'][11],'arc');
 for(const [ch,start,stop] of [[4,8,24],[5,1,17],[6,1,18],[7,12,26]]){
  const expected=Object.fromEntries(Array.from({length:stop-start+1},(_,i)=>[i+start,'arc']));
  assert.deepEqual(aramaic['ezra/'+ch],expected);
  for(const prefix of ['bible','courses','close-reading']){
   const path='/'+prefix+'/ezra/'+ch+(prefix==='close-reading'?'/2':'');
   assert.ok((await get(path)).includes('data-language-map="'+escape(JSON.stringify(expected))+'"'),path);
   assert.doesNotMatch(await get(path,{country:'GB'}),/data-language-map/);
  }
 }
 for(const path of ['/bible/ezra/8','/bible/john/3'])assert.doesNotMatch(await get(path),/data-language-map/);
});

test('The reader, course and close readings share a study tray with local chapter notes',async()=>{
 for (const path of ['/bible/numbers/21','/courses/numbers/21','/close-reading/numbers/21/1']){
  const page=await get(path);
  assert.match(page,/<dialog hidden id="margin"/);
  assert.match(page,/id="tray-verse"/);assert.match(page,/id="tray-language"/);assert.match(page,/id="verse-places"/);
  assert.match(page,/data-pane="language"[^>]+>Hebrew/);
  assert.match(page,/id="verse-sermon"/);
 }
 const john=await get('/bible/john/3');
 assert.match(john,/data-pane="language"[^>]+>Greek/);
 assert.ok(john.includes(encodeURIComponent('John 3; Romans 5:8; Ezekiel 36:25-27')));
 const tray=await get('/margin/numbers/21/9');
 assert.ok(tray.includes('/close-reading/numbers/21/1'));
 assert.ok(tray.includes('Numbers 21:1–9'));
 assert.ok(tray.includes('/desk-tools#research/Numbers%2021%3A9'));
 assert.doesNotMatch(await get('/margin/numbers/21/9',{country:'GB',status:451}),/close-reading/);
});

test('Personal study collections are optional and available from the notebook',async()=>{
 const page=await get('/notebook');
 assert.ok(page.includes('href="#collection"'));
 for(const name of ['collection','collection-canon','collection-author','collection-title','collection-save','collection-book','collection-keep','collection-open','collection-remove','collection-saved'])
  assert.ok(page.includes('id="'+name+'"'));
 assert.match(page,/data-order="genesis exodus leviticus numbers deuteronomy joshua judges/);
 assert.match(await get('/help'),/notebook#collection/);
});

test('Reading preferences are optional and do not hide chapter links in the source',async()=>{
 const reading=await get('/bible/ruth/1');
 for(const id of ['page-style','quiet-view','night-view','wide-view','simple-view','reset-view','done-view','red-type']){
  assert.ok(reading.includes('id="'+id+'"'),id);
 }
 assert.match(reading,/id="style-options" hidden/);
 assert.match(reading,/href="\/bible\/ruth\/2">Next chapter/);
 assert.match(reading,/href="\/close-reading\/ruth\/1"/);
});

test('Each published close-reading book includes a passage-based model for the final paper', async()=>{
 for(const [id,volume] of Object.entries(closeReadings)){
  const {ch,a,z,title,sample,review,rewrite}=volume.model;
  const html=await get('/courses/'+id+'/paper');
  for(const text of [title,sample,review,rewrite])assert.ok(unlinked(html).includes(escape(text)),id);
  assert.ok(html.includes('href="/bible/'+id+'/'+ch+'#v'+a+'"'));
  assert.ok(asset('/scripture/'+id+'.json')[ch-1][z-1]);
 }
});

test('Each word help points to an example of that word or phrase in the local KJV',()=>{
 const source=readFileSync(new URL('../public/margins.js',import.meta.url),'utf8');
 const terms=new Set();
 const lines=source.split('var glossary={')[1].split('};')[0].trim().split('\n');
 for(const line of lines){
  const match=line.trim().match(/^'([^']+)':\['[^']+','([^']+)','([a-z0-9-]+)\/(\d+)#v(\d+)'\],?$/);
  assert.ok(match,line);
  const [,term,label,id,c,v]=match;
  assert.ok(!terms.has(term),term);terms.add(term);
  const name=id==='psalms'?'Psalm':books.find(book=>book.id===id).name;
  assert.equal(label,name+' '+c+':'+v);
  const text=asset('/scripture/'+id+'.json')[c-1][v-1];
  assert.ok((' '+text.toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ').includes(' '+term+' '),label+' · '+term)
 }
 assert.ok(terms.size>=428);
});

test('Historical word lookup preserves separate entries and restricts inline scan access',async()=>{
 const read=name=>JSON.parse(readFileSync(new URL('../public/research/'+name+'.json',import.meta.url),'utf8'));
 const index=read('dictionary/historical-index'),volume=read('facsimiles/bible-wordbook-1884');
 const ids=new Set();
 for(const [i,row] of index.entries()){
  assert.match(row.id,/^ww-\d{4}-\d{4}$/);
  assert.ok(!ids.has(row.id));ids.add(row.id);
  const next=index[i+1],leaf=volume.pages[row.leaf].text;
  if(next)assert.ok(next.leaf>row.leaf||next.leaf===row.leaf&&next.start>row.start);
  const text=leaf.slice(row.start,next?.leaf===row.leaf?next.start:leaf.length);
  assert.ok(text.startsWith(row.term),row.id)
 }
 assert.equal(index.filter(row=>row.term==='Let').length,2);
 for(const route of ['/bible/1-samuel/17','/courses/1-samuel/17','/close-reading/1-samuel/17/2']){
  assert.match(await get(route),/id="term-wordbook" data-excerpts/);
  for(const country of ['CA','XX','GB'])assert.doesNotMatch(await get(route,{country}),/data-excerpts/);
 }
});

test('Long cross-references open in the tray without leaving the original passage',async()=>{
 for(const [id,c,v] of [['2-kings',2,2],['john',1,5],['1-kings',1,11]]){
  const fragment=await get('/margin/'+id+'/'+c+'/'+v);
  assert.match(fragment,/<details class="passage-rest"><summary>Read .*? here<\/summary>/);
  const [readings]=asset('/margins/'+id+'.json')[c-1][v-1];
  for(const [index,ch,start,end] of readings){
   const book=books[index],lines=asset('/scripture/'+book.id+'.json')[ch-1];
   for(let n=start;n<=end;n++)assert.ok(plain(fragment).includes('<sup>'+n+'</sup> '+escape(lines[n-1])));
  }
 }
 const john=await get('/margin/john/1/5');
 assert.match(john,/<b class="christ">/);
 assert.doesNotMatch(await get('/margin/2-kings/2/2',{country:'GB',status:451}),/<details|<sup>/)
});

test('Sermon lookup returns the chapter and its exact red letters without accepting manuscript text',async()=>{
 assert.match(await get('/sermons'),/id="s-check"/);
 assert.doesNotMatch(await get('/sermons',{country:'GB'}),/id="s-check"/);
 for(const book of books){
  const path='/sermons/text/'+book.id+'/'+book.chapters;
  const {chapter}=JSON.parse(await get(path));
  assert.deepEqual(chapter.map(r=>r[0]),asset('/scripture/'+book.id+'.json').at(-1));
 }
 const verse=JSON.parse(await get('/sermons/text/john/3')).chapter[15];
 assert.match(verse[0],/^For God so loved the world/);
 assert.deepEqual(verse[1],[[0,verse[0].length]]);
 for(const key of ['john/0','john/22','1-kings/3/10','unknown/1','john/01','psalms/151']){
  const bad=await get('/sermons/text/'+key,{status:404});assert.doesNotMatch(bad,/chapter":\[/)
 }
 const withheld=await get('/sermons/text/john/3',{country:'GB',status:451});
 assert.doesNotMatch(withheld,/For God so loved/);
});

test('Preaching text retains the chosen range, single verse or chapter for each of the 66 book names',()=>{
 const script=readFileSync(new URL('../public/sermons.js',import.meta.url),'utf8');
 const canon=JSON.stringify(books.map(b=>[b.id,b.name,b.chapters]));
 const element=()=>({addEventListener(){},appendChild(){},setAttribute(){},value:'',add(){},getAttribute:()=>canon});
 function launch(hash){
  const nodes={},get=id=>nodes[id]??=element();
  const document={getElementById:get,body:{getAttribute:()=>0},createElement:element};
  const window={addEventListener(){},preachingNotes:{read:f=>f({})}};
  runInNewContext(script,{window,document,location:{hash},Option:function(){},localStorage:{getItem:()=>null}});
  return get('s-passage').value
 }
 for(const {id,name} of books){
  for(const [suffix,ref] of [['-1-v1-2',' 1:1–2'],['-1-v2',' 1:2'],['-1',' 1']]){
   assert.equal(launch('#text-'+id+suffix),(id==='psalms'?'Psalm':name)+ref)
  }
 }
 assert.equal(launch('#text-1-chronicles-9-v26-28'),'1 Chronicles 9:26–28');
 assert.equal(launch('#text-1-chronicles-9-v28-26'),'');
});

test('The close reading selector offers all released books, every chapter and all four sections',async()=>{
 const shelf=await get('/close-reading');
 assert.match(shelf,/id="last-close"/);assert.match(shelf,/id="course-part"/);
 for(const [id,vol] of Object.entries(closeReadings))assert.ok(shelf.includes('value="'+id+'" data-count="'+vol.rows.length+'"'));
 assert.match(shelf,/<option value="4">Chapter exercise<\/option>/);
});

test('the reader and the sermon desk agree on selected proverbs, without extending them to adjacent verses',async()=>{
 const source=JSON.parse(readFileSync('school/proverb-pairs.json','utf8'));
 const bible=asset('/scripture/proverbs.json');
 assert.equal(source.length,36);
 const questions=new Set();
 for(const [i,verses] of bible.entries()){
  const ch=i+1;
  const sermon=JSON.parse(await get('/sermons/text/proverbs/'+ch));
  const html=await get('/bible/proverbs/'+ch);
  const encoded=html.match(/data-voices="([^"]+)"/)?.[1];
  const reader=encoded?JSON.parse(encoded.replaceAll('&quot;','"').replaceAll('&amp;','&')):undefined;
  assert.deepEqual(reader,sermon.pairs);
  assert.equal(sermon.voices,undefined);
  for(let v=1;v<=verses.length;v++){
   const expected=source.filter(([c,a,z])=>ch===c&&a<=v&&v<=z);
   assert.ok(expected.length<=1);
   const actual=(reader||[]).filter(([z,,,,a])=>a<=v&&v<=z);
   assert.deepEqual(actual,expected.map(([,a,z,t,q,r])=>[z,t,q,r,a]));
  }
  for(const [,title,question,ref] of reader||[]){
   assert.ok(title&&question&&!questions.has(question));questions.add(question);
   const [c,r]=ref.split(':'),[a,z=a]=r.split('-').map(Number);
   assert.ok(bible[c-1]?.[a-1]&&bible[c-1]?.[z-1]&&a<=z);
  }
  assert.doesNotMatch(await get('/bible/proverbs/'+ch,{country:'GB'}),/data-voices/);
 }
 assert.equal(questions.size,source.length);
 await get('/sermons/text/proverbs/26',{country:'GB',status:451});
 assert.match(await get('/close-reading/proverbs'),/href="\/guided#unit-9"/);
 assert.match(await get('/guided/45'),/href="\/close-reading\/proverbs\/26"/);
 assert.match(await get('/close-reading/psalms/150/4'),/href="\/close-reading\/proverbs\/1"/);
});

test('The five books of Psalms, two verses of Psalm 117 and 22 stanzas of Psalm 119 remain navigable', async()=>{
 const base='/close-reading/psalms';
 const shelf=await get(base),psalter=JSON.parse(readFileSync('school/psalter.json','utf8'));
 assert.equal(Object.keys(psalter.headings).length,116);
 assert.deepEqual(psalter.books.map(s=>s.slice(0,2)),[[1,41],[42,72],[73,89],[90,106],[107,150]]);
 for(const [a,z,n] of psalter.books){
   assert.ok(shelf.includes('id="group-'+a+'"')&&shelf.includes('Book '+n+' ·'));
   assert.ok(shelf.includes('href="'+base+'/'+z+'"'));
 }
 let total=0;
 for(let ch=1;ch<=150;ch++){
   const title=psalter.headings[ch], sermon=JSON.parse(await get('/sermons/text/psalms/'+ch));
   assert.equal(sermon.heading,title);
   total+=sermon.chapter.length;
   for(const path of ['/bible/psalms/'+ch,'/courses/psalms/'+ch,base+'/'+ch,base+'/'+ch+'/1']){
     const html=await get(path);
     assert.equal(html.includes('class="psalm-heading"'),!!title,path);
     if(title)assert.ok(html.includes(escape(title)),path);
   }
 }
 assert.equal(total,2461);
 for(const path of ['/bible/psalms/44',base+'/44',base+'/44/1'])assert.doesNotMatch(await get(path,{country:'GB'}),/class="psalm-heading"/);
 assert.deepEqual(asset('/companions/psalms-117.json').sessions.map(s=>s.range),['1','2','1-2']);
 assert.match(await get(base+'/117'),/both together/);
 const reader=await get('/bible/psalms/119');
 assert.equal((reader.match(/class="psalm-letter"/g)||[]).length,22);
 const links=[];
 for(let part=1;part<=3;part++){
   const text=await get(base+'/119/'+part);
   const nav=text.split('aria-label="Stanzas in this reading">')[1].split('</nav>')[0];
   for(const [,id] of nav.matchAll(/href="#(v\d+)"/g)){
     assert.ok(text.includes('id="'+id+'"')&&reader.includes('id="'+id+'"'));
     links.push(id);
   }
 }
 assert.deepEqual(links,Array.from({length:22},(_,i)=>'v'+(8*i+1)));
});

test('group sheets and leader guides use published materials, preserve every chapter and omit personal work',async()=>{
 let count=0;
 const read=async(path,country='US',method='GET')=>{
  const r=new Request(origin+path,{method,headers:{cookie:'vm_books='+milestones[1]}});
  r.cf={country};
  const res=await school(r,p=>{
   if(country==='GB')assert.ok(p.startsWith('/companions/'),p);
   return asset(p);
  });
  assert.match(res.headers.get('x-robots-tag'),/noindex/);
  assert.equal(res.headers.get('set-cookie'),null);
  assert.match(res.headers.get('cache-control'),/private, no-store/);
  if(res.status===200)assert.match(res.headers.get('content-disposition'),/^attachment; filename="Veymont-.+\.html"$/);
  return res;
 };
 for(const [id,volume] of Object.entries(closeReadings)){
  for(const {chapter:c} of volume.rows){
   const root='/teaching/'+id+'/'+c+'/',row=asset('/companions/'+id+'-'+c+'.json');
   const study=row.discussion||row;
   const group=await (await read(root+'group')).text(),lead=await (await read(root+'leader')).text();
   for(const html of [group,lead]){
    assert.ok(html.includes(escape(study.title)),root);
    assert.ok(html.includes(escape(study.synthesis)));
    assert.doesNotMatch(html,/<script|localStorage|vm_books|<textarea|data-writing=|src="https?:/);
    assert.match(html,/Read offline/);
    for(const verse of asset('/scripture/'+id+'.json')[c-1])assert.ok(plain(html).includes(escape(verse)),root);
   }
   for(const s of study.sessions){
    assert.ok(group.includes(escape(s.prompt))&&lead.includes(escape(s.prompt)),root);
    for(const p of s.paragraphs)assert.ok(lead.includes(escape(p))&&!group.includes(escape(p)),root);
   }
   const answer=study.case?.[2]||study.pastoral?.example;
   if(answer)assert.ok(lead.includes(escape(answer))&&!group.includes(escape(answer)),root);
   count++;
  }
 }
 assert.ok(count>=745);
 const base='/teaching/isaiah/5/';
 for(const role of ['group','leader']){
  const response=await read(base+role,'GB');
  const html=await response.text();
  assert.match(html,/own King James Bible/);assert.doesNotMatch(html,/<sup>|<script|Read offline/);
  assert.equal((await read(base+role,'US','HEAD')).body,null);
 }
 for(const bad of ['genesis/01/group','psalms/151/group','isaiah/66/leader2','other/1/group','isaiah/0/group']){
  assert.equal((await read('/teaching/'+bad)).status,404);
 }
 const links=await get('/close-reading/isaiah/5');
 assert.ok(links.includes(base+'group')&&links.includes(base+'leader'));
 assert.match(await get('/margin/ecclesiastes/1/2'),/What happens to a breath/);
 assert.match(await get('/margin/song-of-solomon/5/7'),/For discussion/);
 assert.match(await get('/margin/song-of-solomon/5/7'),/song-of-solomon\/5#teaching/);
});

test('the order of Jeremiah’s reigns links to the right years and readings',async()=>{
 const index=await get('/close-reading/jeremiah');
 const guide=index.split('Which king is on the throne?</summary>')[1].split('</details>')[0];
 assert.ok(guide.indexOf('51#v59')<guide.indexOf('32#v1'));
 assert.ok(guide.indexOf('36#v1')<guide.indexOf('24#v1'));
 const links=[...guide.matchAll(/href="\/bible\/([a-z0-9-]+)\/(\d+)#v(\d+)-(\d+)"/g)];
 assert.equal(links.length,12);
 for(const [,book,c,a,z] of links){
   const html=await get('/bible/'+book+'/'+c);
   assert.ok(+z>=+a&&html.includes('id="v'+a+'"')&&html.includes('id="v'+z+'"'));
 }
});

test('Lamentations shows only the Hebrew initials in the visible verses, with a distinct final poem',async()=>{
 let total=0;
 for(let c=1;c<=5;c++){
  const path='/bible/lamentations/'+c;
  const main=await get(path);
  const data=JSON.parse(readFileSync('public/research/morphology/chapters/lamentations/'+c+'.json','utf8'));
  const annotations=JSON.parse(await get('/sermons/text/lamentations/'+c));
  const n=annotations.chapter.length;
  assert.equal(annotations.voices.at(-1)[0],n);
  total+=n;
  const jump=(html)=>[...html.matchAll(/<a href="#v(\d+)(?:-(\d+))?" aria-label="[^"]+"><b lang="he" dir="rtl">([^<]+)<\/b>/g)];
  const letters=jump(main);
  assert.equal(letters.length,22);
  for(const [,a,z=a,l] of letters){
   for(let j=+a;j<=+z;j++)assert.equal(data['Lam.'+c+'.'+j].tokens[0].text[0],l);
  }
  assert.equal(new Set(letters.map(x=>x[3])).size===22,c!==5);
  if(c<5)assert.equal(letters[15][3],c===1?'ע':'פ');
  for(let i=1;i<=3;i++){
   const html=await get('/close-reading/lamentations/'+c+'/'+i);
   const group=jump(html);
   assert.ok(group.length>0);
   for(const [,a,,l] of group){
    assert.ok(html.includes('id="v'+a+'"'));
    assert.equal(l,data['Lam.'+c+'.'+a].tokens[0].text[0]);
   }
  }
  assert.doesNotMatch(await get(path,{country:'GB'}),/Initials in this reading|data-voices/);
 }
 assert.equal(total,154);
});
