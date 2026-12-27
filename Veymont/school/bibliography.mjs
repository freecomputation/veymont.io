import {books,directory} from '../.local/data.mjs';
import {citationText} from './margins.mjs';

const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const {data,guides}=directory;
const local=new Map(data.books.filter(([id])=>id.startsWith('pg-')).map(b=>[b[0],b]));
const external=data.books.length-local.size;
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
  return `<li><h3><a href="/library/${id}?paragraph=${p}#${p}">${safe(title)}</a></h3>
  <p class="small">${safe(author)} · ${p}</p>
  <p>${citationText(annotation)}</p></li>`;
 }).join('')}</ol>
 <p class="topic-review"><strong>For the pulpit</strong> &nbsp; ${citationText(g.exercise)}</p>
 <nav class="actions"><a href="/sermons#text-${g.ref.replaceAll('/','-').replace(/-(\d+)-(\d+)-(\d+)$/,'-$1-v$2-$3')}">Prepare a sermon</a>
 <a href="#reading-guides">Other guides</a><a href="#search">Search the library</a></nav></article>`;
}
export function bibliography(){
 // Inert JSON. User entries never enter the server response.
 const json=JSON.stringify(data).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
 return `<p class="crumb"><a href="/library">Library</a></p>
 <p class="eyebrow">Books and preaching</p><h1>Find a reading</h1>
 <p class="lead">Search ${grouped(local.size)} Veymont editions, ${grouped(passages)} sermons, homilies and addresses within those volumes, and ${grouped(external)} further records at Project Gutenberg.</p>
 <nav class="actions"><a href="#search">Find a title</a><a href="#reading-guides">Six reading guides</a><a href="#editions">About the editions</a></nav>
 <section id="search"><h2>Library search</h2>
 <p class="small">Search here in your browser. Save a reading with a short quotation and a page or paragraph. Choose a shelf to download its bibliography. Your shelves and private quotations travel with your <a href="/notebook">notebook backup</a>.</p>
 <p class="small">Veymont hosts complete texts for eligible US readers. External titles open the source catalogue, where you can check the edition and access terms.</p>
 <noscript><p>Use the <a href="/library?catalogue=1">historical catalogue</a> or the reading guides below. Enable JavaScript for the combined search and personal shelves.</p></noscript>
 <script type="application/json" id="book-data">${json}</script>
 <section id="book-finder" hidden aria-label="Library search and shelves">
  <form id="book-search" role="search" autocomplete="off">
    <div class="book-filters">
      <div class="book-query">
        <label for="book-query">Title, author or subject</label>
        <input id="book-query" type="search" maxlength="200" placeholder="Try prayer or Maclaren Matthew">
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
 <section id="reading-guides"><p class="eyebrow">A pastor’s reading list</p><h2>Three readings beside a passage</h2>
 <p>Start with the passage. Each guide takes you to a particular paragraph in three historical works. Read around it, decide where the writer is persuasive and try the preaching exercise.</p>
 <ol>${guides.map(g=>`<li><a href="#${g.slug}">${safe(g.title)}</a></li>`).join('')}</ol>
 ${guides.map(guide).join('')}</section>
 <section id="editions"><h2>About the editions</h2>
 <p>The <a href="/library?catalogue=1">Veymont collection</a> retains the source transcription and its licence. The numbered locations refer to paragraphs in that edition. The preaching index includes published sermons, revised addresses and written homilies. A heading can recur when a preacher treats different texts.</p>
 <p>The supplementary bibliography draws on the school’s September 2026 snapshot of the Project Gutenberg catalogue. We selected English texts by library classification and subject, with exclusions for unsuitable matches and duplicates. Volumes of a series can appear separately. An external entry links to the provider’s catalogue record. Its inclusion makes no claim about local rights or endorsement of its teaching.</p>
 <p><a href="/standards#rights">Rights and sources</a> &nbsp; · &nbsp; <a href="#search">Return to search</a></p></section>`;
}
