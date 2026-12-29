import {books} from '../.local/data.mjs';

export function writingDesk(){
 const canon=JSON.stringify(books.map(({id,name,chapters})=>[id,name,chapters])).replaceAll('&','&amp;').replaceAll("'",'&#39;').replaceAll('<','&lt;');
 return `<section id="writing-desk" data-canon='${canon}'>
 <header class="wd-header">
  <div><p class="eyebrow">The pastor’s study</p><h1>Writing desk</h1></div>
  <nav aria-label="Study tools"><a href="/notebook">Notebook</a> · <a href="/sermons">Sermon builder</a></nav>
 </header>
 <noscript>Enable JavaScript to write, save and print in this browser.</noscript>
 <div id="wd-controls" hidden>
  <div class="wd-line wd-files">
   <label>My documents<select id="wd-open"></select></label>
   <button id="wd-new">New</button><button id="wd-copy">Duplicate</button>
   <button id="wd-more" aria-expanded="false" aria-controls="wd-manage">Manage</button>
  </div>
  <div id="wd-manage" class="wd-panel" hidden>
   <p>Change the title on the page to rename a document. Up to 100 documents can be kept here, subject to your browser’s storage limit.</p>
   <div class="wd-line"><button id="wd-rename">Rename</button><button id="wd-backup">Back up this document</button>
    <button id="wd-import">Open a backup</button><input type="file" id="wd-file" accept=".json,application/json" aria-label="Writing backup file" hidden>
    <button id="wd-delete">Delete this document</button></div>
   <p class="small">Private JSON backups include delivery notes. Opening one creates a new copy. Use the <a href="/notebook">notebook</a> to back up everything.</p>
  </div>
  <div id="wd-start" class="wd-panel" hidden>
   <p><strong>Start a new document</strong></p>
   <div class="wd-line" id="wd-templates">
   <button id="wd-blank">Blank page</button><button id="wd-sermon">Sermon</button><button id="wd-lesson">Bible lesson</button><button id="wd-devotion">Devotion</button><button id="wd-letter">Pastoral letter</button>
   </div>
   <p class="small">Choose a starting outline or begin writing on the blank page. You can change every line.</p>
  </div>
  <div id="wd-savebar" class="wd-line">
   <span role="status" id="wd-status"></span><button id="wd-save">Save now</button>
  </div>
  <div id="wd-warning" role="alert" hidden></div>
  <div id="wd-conflict" class="wd-line" hidden>
   <button id="wd-fork">Save as another copy</button><button id="wd-reload">Reopen saved version</button>
  </div>
  <div class="wd-line wd-views" role="group" aria-label="Document view">
   <button id="wd-edit" aria-pressed="true">Write</button>
   <button id="wd-reader" aria-pressed="false">Reader copy</button>
   <button id="wd-pulpit" aria-pressed="false">Pulpit copy</button>
   <button id="wd-print">Print / PDF</button><button id="wd-export" aria-expanded="false" aria-controls="wd-downloads">Download</button>
  </div>
  <div class="wd-panel" id="wd-downloads" hidden>
   <p id="wd-explain"></p>
   <div class="wd-line">
    <button id="wd-rtf">Rich text (.rtf)</button><button id="wd-html">Formatted page</button><button id="wd-md">Editable Markdown</button><button id="wd-txt">Plain text</button>
    <button id="wd-json">Private backup</button>
   </div>
   <p class="small">Open rich text in a word processor. Choose a private backup to edit on Veymont again. Print / PDF opens your device’s print options. On iPhone, open the print preview with two fingers, then use Share to save a PDF. Private backups always include delivery notes.</p>
   <p id="wd-ready" hidden><a id="wd-link">Save the file</a></p>
  </div>
  <p id="wd-copy-help" class="small" hidden></p>
 </div>
 <div id="wd-page" hidden>
  <label class="wd-title"><span>Title</span><input id="wd-title" maxlength="200" placeholder="Untitled manuscript" autocomplete="off"></label>
  <div class="wd-byline"><label>Author<input id="wd-author" maxlength="200" autocomplete="off" placeholder="Optional"></label>
  <label>Scripture reference<input id="wd-passage" maxlength="200" autocomplete="off" placeholder="John 10:27–30"></label></div>
  <div class="wd-line wd-tools" role="group" aria-label="Format manuscript">
   <button id="wd-heading">Heading</button><button id="wd-bold" title="Bold" aria-label="Bold"><b>B</b></button><button id="wd-italic" title="Italic" aria-label="Italic"><i>I</i></button>
   <button id="wd-list">Bullets</button><button id="wd-number">Number</button><button id="wd-quote">Quote</button>
   <button id="wd-undo">Undo</button><button id="wd-redo">Redo</button>
  </div>
  <div class="wd-line wd-insert">
   <button id="wd-bible" aria-expanded="false" aria-controls="wd-verses">Insert KJV</button>
   <button id="wd-books" aria-expanded="false" aria-controls="wd-shelf">Cite my shelves</button>
   <button id="wd-help" aria-expanded="false" aria-controls="wd-format">Formatting help</button>
  </div>
  <p class="small" id="wd-format" hidden>Select text, then choose a style. Ctrl or Command with B, I, Z or S applies bold, italic, undo or save. Use **bold**, *italic*, ## for headings, &gt; for quotations, and a dash or 1. for lists. Start a new paragraph with a blank line. The marks appear as type in Reader copy and Pulpit copy. Undo and Redo apply to the manuscript.</p>
  <div id="wd-verses" class="wd-panel" hidden>
   <div class="wd-line"><label>King James Bible<input id="wd-ref" maxlength="90" autocomplete="off" placeholder="Psalm 23 or John 3:16–18"></label><button id="wd-find">Read here</button></div>
   <p class="small">Enter one chapter or a verse range. Only the book and chapter are requested.</p>
   <div id="wd-reading" aria-live="polite"></div>
   <button id="wd-add" hidden>Insert at cursor</button>
  </div>
  <div id="wd-shelf" class="wd-panel" hidden>
   <label>Saved readings<select id="wd-sources"></select></label>
   <p id="wd-citation"></p>
   <div class="wd-line"><button id="wd-cite" hidden>Insert at cursor</button><a href="/bibliography#search">Browse the library</a></div>
  </div>
  <textarea id="wd-body" aria-label="Manuscript" autocomplete="off" maxlength="150000" placeholder="Begin writing here…" rows="15" spellcheck="true"></textarea>
  <p id="wd-count" class="small"></p>
  <details id="wd-private">
   <summary>Delivery notes · pulpit copy only</summary>
   <p class="small">These appear at the end of the pulpit copy and in your private backup. Keep confidential details off shared devices.</p>
   <textarea id="wd-notes" aria-label="Delivery notes" autocomplete="off" rows="4" maxlength="30000" placeholder="Where to pause, what to read aloud, names to remember…"></textarea>
  </details>
 </div>
 <article id="wd-paper" aria-label="Formatted manuscript" hidden></article>
 <p class="small wd-privacy">Writing stays in this browser, separate from progress sync. Anyone using this browser profile can open saved documents. Download a private backup before clearing your data or changing devices.</p>
 </section>`;
}
