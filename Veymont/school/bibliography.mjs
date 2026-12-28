import {books,directory,pulpitIndex} from '../.local/data.mjs';
import {citationText} from './margins.mjs';
import {guestTeachingNotice,assertTeachingSourcesAllowed} from './teaching-policy.mjs';

const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const {data,guides,requests=[],legacy={}}=directory;
assertTeachingSourcesAllowed({books:data.books,requests,legacy});
const pending=new Map(requests.map(r=>['pg-'+r[0],r]));
export function requestEdition(path,request,store){
 const row=pending.get(path.split('/').at(-1));
 if(!row||path!=='/bibliography/request/pg-'+row[0])return new Response('Unknown edition',{status:404});
 if(!store)return new Response('Acquisitions are unavailable on this copy.',{status:503});
 return store.request(request,row)
}
const local=new Map(data.books.filter(([id])=>id.startsWith('pg-')).map(b=>[b[0],b]));

const passages=data.items.reduce((sum,[,items])=>sum+items.length,0);
const grouped=n=>n.toLocaleString('en-US');
function passage(key){
 const [id,c,range]=key.split('/'),book=books.find(r=>r.id===id);
 return `<a href="/bible/${id}/${c}#v${range}">${safe(book.name)} ${c}:${range.replace('-','–')}</a>`;
}
function guide(g){
 return `<article class="reading-guide" id="${g.slug}" tabindex="-1"><p class="eyebrow">${passage(g.ref)}</p>
 <h2>${safe(g.title)}</h2><p>${citationText(g.lead)}</p>
 <ol>${g.books.map(([id,p,annotation])=>{
  const [,title,author]=local.get(id);
  return `<li><h3><a href="/bibliography/read/${id}?paragraph=${p}#${p}">${safe(title)}</a></h3>
  <p class="small">${safe(author)} · ${p}</p>
  <p>${citationText(annotation)}</p></li>`;
 }).join('')}</ol>
 <p class="topic-review"><strong>For the pulpit</strong> &nbsp; ${citationText(g.exercise)}</p>
 <nav class="actions"><a href="/sermons#text-${g.ref.replaceAll('/','-').replace(/-(\d+)-(\d+)-(\d+)$/,'-$1-v$2-$3')}">Prepare a sermon</a>
 <a href="#reading-guides">Other guides</a><a href="#search">Search the library</a></nav></article>`;
}
export function bibliography(available=new Set()){
 // Inert JSON. User entries never enter the server response.
 const held=[...available].filter(id=>pending.has(id));
 const json=JSON.stringify({...data,requests,legacy,held}).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
 return `<p class="crumb"><a href="/library">Library</a></p>
 <p class="eyebrow">Books and preaching</p><h1>Find a reading</h1>
 <p class="lead">Browse records for ${grouped(local.size)} complete editions. Search ${grouped(passages)} individual sermons, stories, devotions and reference entries within the collection.</p>
 ${guestTeachingNotice()}
 <nav class="actions"><a href="/bibliography/sets">Books in series</a><a href="/bibliography/authors">Authors</a><a href="/bibliography/subjects">Subject shelves</a><a href="#saved" id="saved">My shelves</a><a href="/writing">Writing desk</a><a href="#reading-guides">Reading guides</a><a href="#editions">About the editions</a></nav>
 <p class="small">The collection has been screened for its treatment of the King James Bible. Sources with unresolved translation or textual-reliability concerns are withheld. <a href="/standards#kjv">Read the school’s editorial standard</a>.</p>
 <section id="search"><h2>Library search</h2>
 <p class="small">Search here in your browser. Save a reading with a short quotation and a page or paragraph. Choose a shelf to download its bibliography. Your shelves and private quotations travel with your <a href="/notebook">notebook backup</a>.</p>
 <p class="small">Full texts require a separately installed, verified local copy in the United States. Select an edition to see its source and terms.</p>
 ${requests.length?`<p class="small">Looking for another title? <a href="#requests" id="requests">Search ${grouped(requests.length-held.length)} books available to request</a>. If the source and rights checks pass, Veymont saves its own copy for readers here.</p>`:''}
 <noscript><p>Use the <a href="/bibliography/authors">author index</a> or the reading guides below. Enable JavaScript for the combined search and personal shelves.</p></noscript>
 <script type="application/json" id="book-data">${json}</script>
 <section id="book-finder" hidden aria-label="Library search and shelves">
  <form id="book-search" role="search" autocomplete="off">
    <div class="book-filters">
      <div class="book-query">
        <label for="book-query">Title, author or subject</label>
        <input id="book-query" type="search" maxlength="200" placeholder="Try prayer or Bunyan">
      </div>
      <div>
        <label for="book-category">Collection</label>
        <select id="book-category"><option value="">All collections</option></select>
      </div>
      <div>
        <label for="book-sort">Order by</label>
        <select id="book-sort"><option value="title">Title A–Z</option><option value="author">Author A–Z</option></select>
      </div>
      <div>
        <label for="book-shelf">Reading shelf</label>
        <select id="book-shelf"><option value="">Whole library</option></select>
      </div>
    </div>
    <div class="actions">
      <button type="submit" class="primary">Search</button>
      <button id="book-reset" type="button" class="text-button">Reset search</button>
    </div>
  </form>
  <p id="book-warning" class="small" role="alert" hidden></p>
  <div id="book-export" hidden>
    <p class="small" id="book-export-count"></p>
    <div class="actions">
      <button type="button" class="text-button" id="book-download">Download bibliography</button>
      <label for="book-quotes"><input id="book-quotes" type="checkbox" autocomplete="off"> Include private quotations</label>
    </div>
  </div>
  <form id="shelf-editor" hidden autocomplete="off" aria-labelledby="shelf-heading">
    <h3 id="shelf-heading"></h3>
    <p class="small" id="shelf-source"></p>
    <div class="book-fields">
      <div>
        <label for="shelf-name">Shelf name</label>
        <input id="shelf-name" type="text" list="shelf-names" maxlength="80" required>
        <datalist id="shelf-names"></datalist>
      </div>
      <div>
        <label for="shelf-locator">Page or location (optional)</label>
        <input id="shelf-locator" type="text" maxlength="160">
      </div>
    </div>
    <label for="shelf-quote">Private quotation (optional, up to 1,000 characters)</label>
    <textarea id="shelf-quote" rows="4" maxlength="1000"></textarea>
    <p class="small" role="alert" id="shelf-warning" hidden></p>
    <div class="actions">
      <button type="submit" class="primary" id="shelf-save">Save to shelf</button>
      <button type="button" class="text-button" id="shelf-cancel">Cancel</button>
    </div>
  </form>
  <p id="book-status" class="small" role="status"></p>
  <h3 id="book-count" tabindex="-1" aria-live="polite"></h3>
  <div id="book-results"></div>
  <nav class="actions" id="book-pages" aria-label="Library results" hidden>
    <button type="button" id="book-prev" class="text-button">Previous</button>
    <span id="book-page" class="small"></span>
    <button type="button" id="book-next" class="text-button">Next</button>
  </nav>
</section>
 </section>
 <section id="reading-guides"><p class="eyebrow">A pastor’s reading list</p><h2>Readings beside a passage</h2>
 <p>Start with the KJV passage. Each guide opens particular paragraphs from the current historical collection. Read the context and try the preaching exercise.</p>
 <ol>${guides.map(g=>`<li><a href="#${g.slug}">${safe(g.title)}</a></li>`).join('')}</ol>
 ${guides.map(guide).join('')}</section>
 <section id="editions"><h2>About the editions</h2>
 <p>The Veymont collection retains the source transcription and its licence. The numbered locations refer to paragraphs in that edition. The preaching index includes published sermons, revised addresses and written homilies. A heading can recur when a preacher treats different texts.</p>
 <p>Each edition identifies the Project Gutenberg transcription, its issue date and the source files checked by Veymont. Historical writers remain responsible for their own words. Veymont does not rewrite them to create apparent agreement. The school explains and upholds the KJV; it withholds identified conflicts and unresolved screening candidates.</p>
 <p><a href="/standards#rights">Rights and sources</a> &nbsp; · &nbsp; <a href="#search">Return to search</a></p></section>`;
}

const authors=new Map(),toc=new Map(data.items);
const lead=credit=>credit.split(';')[0].trim();
for(const b of local.values()){
 const key=lead(b[2]);
 if(!authors.has(key))authors.set(key,[]);
 authors.get(key).push(b)
}
const alpha=(a,b)=>a.localeCompare(b,'en',{sensitivity:'base',numeric:true});
const readAt=(id,p)=>'/bibliography/read/'+id+(p?'?paragraph='+p+'#'+p:'');
const record=id=>'/bibliography/edition/'+id;
const top=`<nav class="crumb"><a href="/library">Library</a> · <a href="/bibliography">Find a reading</a> · <a href="/bibliography/sets">Books in series</a> · <a href="/bibliography/authors">Authors</a> · <a href="/bibliography/subjects">Subjects</a> · <a href="/writing">Writing desk</a></nav>`;
const commentary='/bibliography/homiletic';
const commentaryLink=(id,n)=>commentary+'/'+id+'/'+n;
function homileticIndex(){
 return `<p class="eyebrow">Historical commentary</p><h1>The Preacher’s Complete Homiletical Commentary</h1>
 <p class="lead">Choose a book and chapter for preaching outlines and notes. Open the King James passage alongside your study.</p>
 <nav class="actions"><a href="#ot">Old Testament</a><a href="#nt">New Testament</a><a href="/bibliography/sets#preacher">Print volumes</a></nav>
 <p class="small">The 66-book digital edition from SermonIndex is arranged by passage. Headings and original-language terms may contain transcription errors. The commentary quotes historical translations. Isaiah 15, 18, 20 and 23 have no separate entries in this edition. See the <a href="/bibliography/read/pg-58062?paragraph=p-00231#p-00231">printed table of contents</a> for the arrangement of the material.</p>
 ${books.map(({id,name,chapters},i)=>`${i===0?'<h2 id="ot">Old Testament</h2>':i===39?'<h2 id="nt">New Testament</h2>':''}<details id="book-${id}" class="book-set"><summary><strong>${name}</strong> <small>${chapters} chapter${chapters===1?'':'s'}</small></summary>
 <nav class="chapters" aria-label="${name}">${Array.from({length:chapters},(_,j)=>`<a href="${commentaryLink(id,j+1)}">${j+1}</a>`).join('')}</nav></details>`).join('')}`
}
async function homileticPage(b,n,asset){
 const {id,name,chapters}=books[b],title=name+' '+n;
 const start=`<p class="eyebrow"><a href="${commentary}">The Preacher’s Complete Homiletical Commentary</a></p><h1>${title}</h1>`;
 if(!asset)return start+`<p><a href="https://veymont.io${commentaryLink(id,n)}">Read the commentary on Veymont</a></p>`;
 const rows=(await asset('/research/phc/'+id+'.json'))[n-1];
 const step=(book,c)=>book?`<a href="${commentaryLink(book.id,c)}">${book.name} ${c}</a>`:'';
 const moves=`<nav class="actions">${n>1?step(books[b],n-1):step(books[b-1],books[b-1]?.chapters)}<a href="${commentary}#book-${id}">Chapters</a><a href="/bible/${id}/${n}">Read ${title} in the KJV</a>${n<chapters?step(books[b],n+1):step(books[b+1],1)}</nav>`;
 const label=([a,z])=>a?title+':'+a+(z>a?'–'+z:''):'Introduction';
 return start+moves+`<p class="small">SermonIndex digital edition · Historical exposition. Compare all quotations with the King James text.${id==='daniel'&&n===6?' The notes for Daniel 6:11–23 were transcribed from Thomas Robinson’s 1892 edition.':''}</p>`+
 (!rows.length?`<p>This edition has no separate entry for ${title}. Consult the <a href="/bibliography/read/pg-58062?paragraph=p-00231#p-00231">printed Isaiah volume and its outline</a>.</p>`:
 `<nav class="actions">${rows.map((r,i)=>`<a href="#entry-${i+1}">${label(r)}</a>`).join('')}</nav><article class="study-text">${rows.map((r,i)=>`<h2 id="entry-${i+1}"><a href="/bible/${id}/${n}${r[0]?'#v'+r[0]:''}">${label(r)}</a></h2>${r[2].split(/\n+/).filter(Boolean).map(p=>'<p>'+safe(p)+'</p>').join('')}`).join('')}</article>`)+moves
}

const volumes=directory.transcriptions||{};
const archiveURL=id=>'/bibliography/volume/'+id;
function readingNav(id,entries,index,pg=false){
 if(index<0)return '';
 const row=entries[index],links=[];
 const to=r=>pg?readAt(id,r[1]):'#'+r[1];
 const prev=entries[index-1],next=entries[index+1];
 if(prev)links.push(`<a href="${to(prev)}">Previous reading</a>`);
 links.push(`<a href="/watch/pulpit#find?series=${encodeURIComponent(row[4])}">Search this series</a>`);
 if(next)links.push(`<a href="${to(next)}">Next reading</a>`);
 return `<nav class="reading-step" aria-label="Reading ${index+1} of ${entries.length}"><small>${index+1} of ${entries.length}</small>${links.join('')}</nav>`;
}
function bookPreaching(id){
 const entries=pulpitIndex.filter(r=>r[0]===id).sort((a,b)=>Number(a[1].slice(2))-Number(b[1].slice(2)));
 const position=new Map(entries.map((r,i)=>[r[1],i]));
 return (p,pg=false)=>{
  if(!position.has(p))return '';
  const index=position.get(p),item=entries[index];
  const refs=pg&&item[6].length?`<aside class="small park-reference">${item[11]?'Compare the KJV':'Opening match in the KJV'} · ${item[6].map(key=>passage(key)).join(' · ')}</aside>`:'';
  const note=pg&&item[12]?'<aside class="small park-reference"><strong>Veymont note</strong> · '+safe(item[12])+'</aside>':'';
  return note+refs+readingNav(id,entries,index,pg);
 };
}
async function volumeReader(id,asset){
 const {author,title,source,note}=volumes[id];
 const opening=`<p class="eyebrow">${safe(author)}</p><h1>${safe(title)}</h1>${inSeries(id)}`;
 if(!asset)return opening+`<p><a href="https://veymont.io${archiveURL(id)}">Read this volume on Veymont</a></p>`;
 const {paragraphs,headings,citations={},notes={},labels={}}=await asset('/research/volumes/'+id+'.json');
 const verseNote=i=>{
  const refs=citations[i]||[],note=notes[i];
  if(!refs.length&&!note)return '';
  const links=refs.map(key=>{
   const [b,c,v]=key.split('/');
   const name=books.find(x=>x.id===b)?.name;
   return `<a href="/bible/${b}/${c}#v${v.split('-')[0]}">${safe(name==='Psalms'?'Psalm':name)} ${c}:${v.replace('-','–')}</a>`;
  });
  return `<aside class="small park-reference">${note?'<strong>Veymont note</strong> · '+safe(note)+' ':''}${links.length?'Compare the KJV · '+links.join(' · '):''}</aside>`;
 };
 const marked=new Set(headings),nav=bookPreaching(id);
 const sourceLabel=volumes[id].edition==='NPNF'?'Check the historical edition':'Check the scanned edition';
 return opening+`<p class="small">${safe(note)} Transcription errors may remain. <a href="${safe(source)}" rel="noreferrer">${sourceLabel}</a> before quoting.</p>
 <details class="ed-contents" id="sections"><summary>Contents · ${headings.length} sections</summary><ol>${headings.map(i=>`<li><a href="#p-${i+1}">${safe(labels[i]||paragraphs[i].slice(0,170))}</a></li>`).join('')}</ol></details>
 <article class="study-text">${paragraphs.map((p,i)=>marked.has(i)?`<h2 id="p-${i+1}"><a href="#p-${i+1}">${safe(p)}</a></h2>${verseNote(i)}${nav('p-'+(i+1))}`:`<p id="p-${i+1}">${safe(p)}</p>`).join('')}</article>
 <a class="small" href="#sections">Back to contents</a>${inSeries(id)}`
}

const collections=directory.sets||[];
const members=new Map();
for(const group of collections)for(const [number,id] of group.volumes)members.set(id,{group,number});
const setURL='/bibliography/sets',treasuryURL='/bibliography/treasury';
const partURL=id=>volumes[id]?archiveURL(id):id==='luther'?'/bibliography/luther':readAt(id);
const partName=id=>volumes[id]?volumes[id].title:id==='luther'?'Epistle Sermons, Vol. 1 · Advent and Christmas':local.get(id)[1];
function inSeries(id){
 if(id==='pg-131')return '<nav class="ed-series" aria-label="The Pilgrim’s Progress"><a href="/bibliography/read/pg-6048?paragraph=p-00020#p-00020">Part I in Bunyan’s collected works</a><a href="/bibliography/read/pg-6048?paragraph=p-01265#p-01265">Read Part II · Christiana’s journey</a></nav>';
 const entry=members.get(id);
 if(!entry)return '';
 const {group,number}=entry;
 const adjacent=n=>group.volumes.find(([v])=>v===number+n)?.[1];
 const move=(n,label)=>adjacent(n)&&group.kind!=='related'?`<a href="${partURL(adjacent(n))}">${label}</a>`:'';
 return `<nav class="ed-series" aria-label="Collection"><a href="${setURL}#${group.slug}">${safe(group.title)}</a><span>${group.kind==='set'?group.volumes.length>1?number+' of '+group.volumes.length:'In one edition':group.kind==='partial'?'Partial set':'Related editions'}</span>
 ${group.slug==='preacher'?'<a href="/bibliography/homiletic">Commentary on all 66 books</a>':''}${move(-1,'Previous volume')}${move(1,'Next volume')}${group.slug==='treasury'?'<a href="/bibliography/treasury">All 150 psalms</a>':''}</nav>`
}
function setPage(){
 function card({slug,title,note,volumes,kind}){
  return `<details class="book-set" id="${slug}"><summary><strong>${safe(title)}</strong> <small>${volumes.length===1?'1 edition':volumes.length+' editions'}</small></summary>
  <p>${safe(note)}</p>
  ${slug==='preacher'?'<p><a href="/bibliography/homiletic">Read the separate 66-book digital edition</a></p>':''}${slug==='treasury'?'<p><a href="/bibliography/treasury">Read all 150 psalms with Spurgeon</a></p>':''}
  <ol class="ed-list${kind==='related'?' unnumbered':''}">${volumes.map(([n,id])=>`<li value="${n}"><a href="${partURL(id)}">${safe(partName(id))}</a>${id.startsWith('pg-')?` <a class="small" href="${record(id)}">Contents</a>`:''}</li>`).join('')}</ol>
  <a class="small" href="#collections">Return to the shelves</a></details>`
 }
 const shelves=[['set','Complete sets','Read in the order shown. Some editions bind several volumes together.'],['partial','Selected volumes','Some volumes are unavailable or held for editorial review. Original volume numbers are preserved.'],['related','Other collections','Related editions and continuing series for which a final volume has not been established.']];
 return `<p class="eyebrow">Historical library</p><h1 id="collections">Books in series</h1>
 <p class="lead">Choose a work to see its volumes in order. Open a volume to read it, or use its contents to find an indexed sermon.</p>
 <nav class="actions">${shelves.map(([key,label])=>`<a href="#${key}">${label} (${collections.filter(s=>s.kind===key).length})</a>`).join('')}</nav>
 <section class="reading-guide"><p class="eyebrow">From the pulpit</p><h2>Find a sermon to study</h2>
 <p>Search the available historical sermons by speaker, text or subject, or choose a reviewed recording in the Lecture Hall.</p>
 <nav class="actions"><a href="/watch/pulpit">Written sermon index</a><a href="/watch#sermons">Recorded KJV teaching</a></nav></section>
 ${shelves.map(([key,label,intro])=>`<section id="${key}"><h2>${label}</h2><p>${intro}</p>${collections.filter(s=>s.kind===key).map(card).join('')}</section>`).join('')}`
}
function treasuryIndex(){
 return `<p class="eyebrow">Charles H. Spurgeon</p><h1>The Treasury of David</h1>
 <p class="lead">Read the exposition, collected observations and preaching hints for any psalm. Each chapter links to the King James text.</p>
 <nav class="actions"><a href="${treasuryURL}/0">Six prefaces</a><a href="${treasuryURL}/indexes">Author indexes</a><a href="/bible/psalms">KJV Psalms</a><a href="${setURL}#treasury">Other editions</a></nav>
 ${[1,42,73,90,107].map((a,i)=>{const b=[41,72,89,106,150][i];return `<section><h2>Book ${['I','II','III','IV','V'][i]} · Psalms ${a}–${b}</h2><nav class="chapters" aria-label="Psalms ${a} to ${b}">${Array.from({length:b-a+1},(_,j)=>`<a href="${treasuryURL}/${a+j}">${a+j}</a>`).join('')}</nav></section>`}).join('')}
 <h2>About this reading text</h2><p>This historical reading transcription follows the six-volume Marshall Brothers edition held by the University of Toronto. The six prefaces and author indexes are collected separately. Selected bibliographies draw on CrossWire’s TDavid transcription. The historical commentary quotes many writers. Transcription errors may remain, especially in names, languages other than English and index page numbers. Consult the cited scan before quoting.</p>`
}
async function studyVolume(n,asset){
 const luther=n==='luther',indexes=n==='indexes',title=indexes?'Author indexes':luther?'Epistle Sermons · Volume I':n?'Psalm '+n:'Six prefaces';
 const path=luther?'/bibliography/luther':treasuryURL+'/'+n;
 const first=`<p class="eyebrow">${luther?'Martin Luther · Advent and Christmas':'<a href="/bibliography/treasury">The Treasury of David</a> · C. H. Spurgeon'}</p><h1>${title}</h1>`;
 if(!asset)return first+`<p>This transcription is held in the main library. <a href="https://veymont.io${path}">Read it on Veymont</a>.</p>`;
 const {paragraphs,headings,scan}=await asset('/research/treasury/'+n+'.json');
 const index=new Set(headings);
 const name=i=>i===0?'Preface':'Psalm '+i;
 const moves=indexes?'<nav class="actions"><a href="/bibliography/treasury">All psalms</a></nav>':luther?inSeries('luther'):`<nav class="actions">${n>0?`<a rel="prev" href="${treasuryURL}/${n-1}">${name(n-1)}</a><a href="/bible/psalms/${n}">Psalm ${n} in the KJV</a>`:''}<a href="${treasuryURL}">All psalms</a>${n<150?`<a rel="next" href="${treasuryURL}/${n+1}">Psalm ${n+1}</a>`:''}</nav>`;
 const source=luther?'John Nicholas Lenker edition, Minneapolis, 1908. Reading text prepared from the Wellesley scan (precioussacredwr07luth) with the passage missing from pages 210–211 supplied from two matching digital copies. Historical quotations reflect this edition. Check the scan before quoting.':`Spurgeon, The Treasury of David · Marshall Brothers. ${scan?`<a rel="noreferrer" href="${safe(scan.url)}">Check the scan · Vol. ${scan.volume}, PDF pages ${scan.first}–${scan.last}</a>`:''}`;
 return first+moves+`<p class="small">${source} Transcription errors are possible.</p>
 ${headings.length?`<details class="ed-contents" id="sections"><summary>Go to a section</summary><ol>${headings.map(i=>`<li><a href="#p-${i+1}">${safe(paragraphs[i].slice(0,125))}</a></li>`).join('')}</ol></details>`:''}
 <article class="study-text">${paragraphs.map((p,i)=>index.has(i)?`<h2 id="p-${i+1}"><a href="#p-${i+1}">${safe(p)}</a></h2>`:`<p id="p-${i+1}">${safe(p)}</p>`).join('')}</article>
 <a class="small" href="#main">Back to the beginning</a>${moves}`
}

function list(entries,credits=true){
 entries=entries.filter(Boolean);
 if(!entries.length)return '<p class="small">The historical editions on this shelf are under editorial review. Begin with the linked KJV passage and the school’s subject course.</p>';
 return '<ol class="ed-list">'+entries.map(([id,title,author])=>`<li><a href="${readAt(id)}">${safe(title)}</a>${credits?' · '+safe(lead(author)):''} <a class="small" href="${record(id)}">Edition ${id.slice(3)}</a></li>`).join('')+'</ol>'
}
function authorPage(added){
 const writers=new Map([...authors].map(([key,rows])=>[key,rows.slice()]));
 for(const id of added){
  const row=pending.get(id);
  if(!row)continue;
  const key=lead(row[2]);
  if(!writers.has(key))writers.set(key,[]);
  writers.get(key).push([id,row[1],row[2]])
 }
 const keys=[...writers.keys()].sort(alpha);
 const letters=[...new Set(keys.map(k=>k[0].toUpperCase()))];
 return `<h1>Authors and editors</h1><p>Choose a name to see the books credited to it. Each edition lists the other contributors in the catalogue. Full texts require separate installation on a US computer.</p>
 <nav class="ed-letters" aria-label="Author initials">${letters.map(c=>`<a href="#letter-${safe(c)}">${safe(c)}</a>`).join('')}</nav>`+letters.map(c=>`<section id="letter-${safe(c)}"><h2>${safe(c)}</h2>${keys.filter(k=>k[0].toUpperCase()===c).map(k=>{
  const entries=writers.get(k);
  return `<h3 id="author-${entries[0][0]}">${safe(k)}</h3>${list(entries.slice().sort((a,b)=>alpha(a[1],b[1])),false)}`
 }).join('')}<a class="small" href="#main">Back to initials</a></section>`).join('')
}
const shelves=[
 ['biblical-studies','Biblical studies','luke/1/1-4','Where does the writer place an event in time? Mark the order Luke gives and compare it with a proposed harmony.',[15771,36264,42891,42027]],
 ['biblical-languages','Biblical languages','nehemiah/8/8','Choose a word whose English sense has shifted. Use the glossary to describe the shift, then test the sense in two KJV passages.',[70210,6480,20900,62598]],
 ['bibliology','Bibliology','2-timothy/3/14-17','Read Mark 16 as a complete chapter. Trace the commission, the disciples’ response and the Lord’s work with them; distinguish the text from later explanations.',[36548,36549,26134,21112,36722,38960]],
 ['eschatology','Eschatology','daniel/7/15-18','Make two columns for the vision and its interpretation. Note which details the interpreter explains and which the commentators supply.',[44103,15836,52648]],
 ['systematic-theology','Systematic theology','john/14/16-18','List the names and actions Christ gives the Comforter. Which of them does each account of the Holy Spirit emphasize?',[30241,53884,52648]],
 ['historical-theology','Historical theology','hebrews/13/7','Choose one life and locate the oldest witness cited. How much of the story comes from that witness?',[32451,22400,10846]],
 ['apologetics','Apologetics','1-peter/3/15-16','Write the strongest form of the objection before setting down an answer. Which part of the answer needs evidence?',[130,65688,30499,41280]],
 ['christian-philosophy','Christian philosophy','acts/17/22-28','State Paul’s premises and conclusion. Use one exercise in logic to check whether your summary has left out a premise.',[4763,28696,22105,65097]],
 ['practical-theology','Practical theology','1-timothy/2/1-4','Prepare a prayer for a congregation. Compare the people named in the passage with those you remembered in the first draft.',[26709,29296,57121,51931,61883]],
 ['homiletics','Homiletics','2-timothy/4/1-5','Take one illustration out of a sermon. What remains of the exposition? Write an opening that brings the hearer directly to the passage.',[42518,42558,24311,58767,62148]],
 ['biblical-archaeology','Biblical archaeology','acts/17/16-21','Read about the setting of Paul’s journey. Distinguish what Acts says about Athens from a comparison drawn from the wider Roman world.',[21828,22259,76392,12910]]
];
function subjectPage(){
 return `<h1>Subject shelves</h1><p>Eleven short bibliographies for the courses. Begin with the King James Bible, then test the historical readings against the passage. Books require separate installation on a US computer.</p>
 <ol>${shelves.map(([slug,title])=>`<li><a href="#${slug}">${title}</a></li>`).join('')}</ol>
 ${shelves.map(([slug,title,ref,exercise,ids])=>`<section class="reading-guide" id="${slug}"><p class="eyebrow">${passage(ref)}</p><h2>${title}</h2>
 <p>${exercise}</p>${list(ids.map(id=>local.get('pg-'+id)))}<nav class="actions"><a href="/topics/${slug}">Study this subject</a><a href="/writing">Write a response</a><a href="#main">All shelves</a></nav></section>`).join('')}`
}
function contents(id){
 const titles=(directory.collectionSermons||[]).filter(entry=>entry[1]===id);
 if(titles.length)return '<h2>Indexed sermons and discourses</h2><ol class="ed-list">'+titles.map(([,,,,name,p])=>`<li><a href="${readAt(id,p)}">${safe(name)}</a></li>`).join('')+'</ol>';
 const rows=toc.get(id);
 if(!rows)return '';
 let result=`<h2>Indexed readings</h2><p>Choose one of ${grouped(rows.length)} headings. Each opens at its first paragraph.</p>`;
 for(let i=0;i<rows.length;i+=36){
  const part=rows.slice(i,i+36);
  result+=`<details class="ed-contents"><summary>${i+1}–${i+part.length} · ${safe(part[0][0])} … ${safe(part.at(-1)[0])}</summary><ol start="${i+1}">${part.map(([title,a,z])=>`<li><a href="${readAt(id,a)}">${safe(title)}</a> <small>${a}–${z}</small></li>`).join('')}</ol></details>`
 }
 return result
}
function editionPage([id,title,credit,,subjects],ed){
 const key=lead(credit),number=id.slice(3),related=shelves.filter(s=>s[4].includes(+number));
 return `<p class="eyebrow">Project Gutenberg · No. ${number}</p><h1>${safe(title)}</h1><p>${safe(credit)}</p>
 <nav class="actions"><a href="${readAt(id)}">Read on Veymont</a>${authors.has(key)?`<a href="/bibliography/authors#author-${authors.get(key)[0][0]}">More by this author</a>`:''}<a href="/bibliography#find-${id}">Save to a shelf</a></nav>
 <p class="small">${safe(subjects)}</p>${related.length?'<p>On the '+related.map(([slug,name])=>`<a href="/bibliography/subjects#${slug}">${name}</a>`).join(' and ')+' shelf.</p>':''}
 ${inSeries(id)}<h2>Edition and use</h2>
 <p>The original edition uses the complete English transcription, issued ${ed.issued}. The source record identifies it as public domain in the USA. Outside the United States, check local copyright law before use. Read the <a href="${readAt(id,ed.last)}">licence at the end</a> before redistributing a copy.</p>
 <p>For a citation, give the author, title, Project Gutenberg number ${number}, and the paragraph identifier from this copy. There are ${grouped(ed.total)} paragraphs in the transcription, including the front matter and licence.</p>
 <details class="ed-contents"><summary>Source files and verification</summary><p>Veymont archived the text and catalogue evidence on ${safe(ed.checked)}. These SHA-256 checksums identify the original files.</p>
 <p>Text<br><code>${ed.hash}</code></p><p>Rights record (RDF)<br><code>${ed.evidence}</code></p><p class="small">Source catalogue identifier · www.gutenberg.org/ebooks/${number}</p></details>${contents(id)}`
}
export function writingSources(){
 const entries={};
 for(const [id,[title,author]] of Object.entries(legacy))entries[id]=[title,author,'','Earlier reference · no local edition'];
 for(const [id,[n,title,author,,,issued]] of pending){
  entries[id]=[title,author,readAt(id),'Project Gutenberg #'+n+' · '+issued];
  entries['ext-'+n]=entries[id]
 }
 for(const [id,title,author] of local.values()){
  const ed=data.editions[id],label='Project Gutenberg #'+id.slice(3)+' · '+ed.issued;
  entries[id]=[title,author,readAt(id),label];entries['ext-'+id.slice(3)]=entries[id];
  for(const [piece,start] of toc.get(id)||[])entries[id+'-'+start]=[piece+' · '+title,author,readAt(id,start),label];
 }
 return '<script type="application/json" id="writing-sources">'+JSON.stringify(entries).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')+'</script>'
}


async function readPage([id,title,credit],ed,url,asset){
 const start=`<p class="eyebrow"><a href="${record(id)}">Edition ${id.slice(3)} and contents</a></p><h1>${safe(title)}</h1><p class="small">${safe(credit)}</p>${inSeries(id)}`;
 if(!asset)return start+`<p>This book needs a verified local copy. See the installation instructions in README.md.</p><p><a href="${record(id)}">Edition and contents</a> · <a href="/bibliography#reading-guides">Reading guides</a></p>`;
 const bad=start+`<p>This location does not occur in the edition. <a href="${readAt(id)}">Return to the first page</a>.</p>`;
 let p=url.searchParams.get('paragraph');
 const offset=url.searchParams.get('offset')??'0';
 if(p!==null){
  if(/^\d{1,6}$/.test(p))p='p-'+p.padStart(5,'0');
  if(!/^p-\d{5,6}$/.test(p))return bad;
 }else if(!/^\d{1,6}$/.test(offset))return bad;
 const folder='/research/library/';
 const idx=ed.extra?null:await asset(folder+'chunks/'+id+'/index.json');
 const position=p?(ed.extra?Number(p.slice(2))-1:idx.anchors[p]):Number(offset);
 if(!Number.isInteger(position)||position<0||position>=ed.total)return bad;
 const from=position-position%40;
 let part;
 if(ed.extra){
  const rows=await asset(folder+'editions/'+id+'/'+Math.floor(from/320)+'.json');
  part=rows.slice(from%320,from%320+40).map((text,i)=>({id:'p-'+String(from+i+1).padStart(5,'0'),text}))
 }else part=await asset('/research/'+idx.chunks[from/40]);
 if(p&&!part.some(r=>r.id===p))return bad;
 const nav=bookPreaching(id);
 const moves=`<nav class="actions">${from?`<a rel="prev" href="?offset=${from-40}">Previous page</a>`:''}<span>Page ${grouped(from/40+1)} of ${grouped(Math.ceil(ed.total/40))}</span>${from+40<ed.total?`<a rel="next" href="?offset=${from+40}">Next page</a>`:''}</nav>`;
 return start+`<section id="library-reader" data-book="${id}">
 <p class="small">Project Gutenberg · <a href="${readAt(id,ed.last)}">Licence</a>. Outside the US, check local law before use.</p>
 <form method="get" class="actions"><label for="go-line">Paragraph</label><input id="go-line" name="paragraph" inputmode="numeric" maxlength="8" placeholder="${part[0].id.slice(2)}" required><button class="text-button">Go</button><a href="/bibliography#saved">My shelves</a></form>
 <p class="small">Select a phrase or save the whole paragraph. Its edition and location go with it to your <a href="/writing">writing desk</a>.</p>
 <form id="reader-save" hidden autocomplete="off"><h3 id="reader-label">Save quotation</h3>
 <label for="reader-quote">Exact words from this paragraph · up to 1,000 characters</label>
 <textarea id="reader-quote" rows="5" maxlength="1000" required></textarea>
 <label for="reader-shelf">Reading shelf</label><input id="reader-shelf" list="reader-shelves" maxlength="80" value="Reading" required><datalist id="reader-shelves"></datalist>
 <div class="actions"><button class="primary">Save to shelf</button><button class="text-button" type="button" id="reader-cancel">Cancel</button></div>
 <p id="reader-warning" role="alert"></p></form>
 <p id="reader-status" role="status"></p>${moves}
 ${part.map(row=>`<article class="ed-paragraph${row.id===p?' ed-current':''}" id="${row.id}"><div class="ed-tools"><a href="${readAt(id,row.id)}">${row.id}</a><button class="text-button" data-quote="${row.id}" hidden>Save quotation</button></div>${nav(row.id,true)}<p class="ed-prose">${safe(row.text)}</p></article>`).join('')}
 ${moves}${from+40>=ed.total?inSeries(id):''}<nav class="actions"><a href="${record(id)}">Edition and contents</a><a href="/bibliography#saved">My shelves</a><a href="/writing">Writing desk</a></nav></section>`
}
export async function libraryView(path,url,asset,store){
 const show=(title,description,html)=>({section:'Library',title,description,body:top+html,cls:'narrow bibliography'});
 if(path===commentary)return show('The Preacher’s Complete Homiletical Commentary','Choose a biblical book to read the SermonIndex historical commentary by chapter.',homileticIndex());
 const section=/^\/bibliography\/homiletic\/([a-z0-9-]+)\/([1-9]\d{0,2})$/.exec(path);
 if(section){
  const b=books.findIndex(x=>x.id===section[1]),n=+section[2];
  if(b<0||n>books[b].chapters)return null;
  const ref=books[b].name+' '+n;
  return show('Homiletical commentary · '+ref,'Find historical preaching notes and the King James reading for '+ref+'.',await homileticPage(b,n,asset));
 }
 const historical=/^\/bibliography\/volume\/([a-z]+[1-9])$/.exec(path);
 if(historical&&Object.hasOwn(volumes,historical[1])){
  const id=historical[1],record=volumes[id];
  return show(record.title,'Read '+record.title+' by '+record.author+' in the historical library, with a table of contents and source information.',await volumeReader(id,asset))
 }
 if(path===setURL)return show('Books in series','Find multipart editions in reading order, check for missing volumes and go straight to the books.',setPage());
 if(path===treasuryURL)return show('The Treasury of David','Charles Spurgeon’s exposition and notes for Psalms 1–150. Choose a psalm to begin.',treasuryIndex());
 if(path===treasuryURL+'/indexes')return show('The Treasury of David · Author indexes','Find the writers cited in the six volumes of Spurgeon’s commentary on the Psalms.',await studyVolume('indexes',asset));
 if(path==='/bibliography/luther')return show('Epistle Sermons · Volume I','Martin Luther’s sermons for Advent and Christmas, edited by John Nicholas Lenker.',await studyVolume('luther',asset));
 const psalm=/^\/bibliography\/treasury\/(0|[1-9]\d{0,2})$/.exec(path);
 if(psalm&&+psalm[1]<=150)return show('The Treasury of David · '+(+psalm[1]?'Psalm '+psalm[1]:'Preface'),'Read Spurgeon’s '+(+psalm[1]?'observations on Psalm '+psalm[1]:'preface to The Treasury of David')+'. Compare the historical reading with the King James text.',await studyVolume(+psalm[1],asset));
 if(path==='/bibliography/authors')return show('Authors and editors','Browse the historical library by author or editor and open a complete edition on Veymont.',authorPage(store?await store.list():[]));
 if(path==='/bibliography/subjects')return show('Subject shelves for Bible study','Consult eleven subject bibliographies, each with a King James passage and a question to guide your reading.',subjectPage());
 const match=/^\/bibliography\/(edition|read)\/(pg-\d+)$/.exec(path);
 let book=match&&local.get(match[2]),stored;
 if(match&&pending.has(match[2])){
  const id=match[2],[n,title,credit,kind,subjects,issued]=pending.get(id);
  try{if(store)stored=await store.open(id,match[1]==='read')}catch{
   return show(title,'A book from the research collection.','<h1>'+safe(title)+'</h1><p>The library store is temporarily unavailable. Please try again later.</p>')
  }
  if(!stored){
   const state=url.searchParams.get('request');
   const feedback=state==='busy'?'Another book is being checked. Please try again in one minute.':state==='retry'?'We could not verify or store a complete edition. No unverified text has been added. Please try again later.':'';
   const form=store?`<form method="post" action="/bibliography/request/${id}"><button class="primary">Add to Veymont and read</button></form><p class="small">Allow a moment for verification. One book can be checked per minute across the school. Veymont sends only the book number to the source. The verified edition joins the library.</p>`:'<p>Book requests are unavailable on this copy.</p>';
   return show(title,'A title available for consideration in the Veymont library.',`<p class="eyebrow">Request a book · ${safe(kind)}</p><h1>${safe(title)}</h1><p>${safe(credit)}</p><p class="small">Project Gutenberg #${n} · ${issued}</p><p>Veymont doesn’t yet hold this title. We check its identity, US rights and complete text before adding a copy.</p>${feedback?'<p role="alert">'+feedback+'</p>':''}${form}<p><a href="/bibliography#requests">Other titles to request</a></p>`)
  }
  book=[id,title,credit,kind,subjects];if(stored.asset)asset=stored.asset
 }
 if(!book)return null;
 const [id,title,credit]=book,ed=stored?.meta||data.editions[id];
 if(match[1]==='edition')return show(title+' · Edition '+id.slice(3),'Project Gutenberg edition '+id.slice(3)+' on Veymont. '+title+' by '+credit+'. Check the source files, licence and paragraph numbers before citing.',editionPage(book,ed));
 return show(title,'Read the complete historical edition with paragraph references on Veymont.',await readPage(book,ed,url,asset))
}
