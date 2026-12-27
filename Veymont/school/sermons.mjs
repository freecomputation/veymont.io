import {alphabet} from './margins.mjs';
import {assets,books,courses,red,psalter,voices,proverbPairs,closeReadings} from '../.local/data.mjs';

// Send only a canonical book id and chapter to this route. Draft text and
// the verses a preacher selects within the chapter stay on the device.
export async function sermonChapter(path,gb,asset){
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}});
 if(gb)return reply({error:'Use your own King James Bible for this reading.'},451);
 const m=path.match(/^\/sermons\/text\/([a-z0-9-]+)\/([1-9]\d{0,2})$/);
 const book=m&&books.find(b=>b.id===m[1]&&+m[2]<=b.chapters);
 if(!book)return reply({error:'Check the book and chapter.'},404);
 const lines=(await asset('/scripture/'+book.id+'.json'))[m[2]-1];
 const chapter=lines.map((s,i)=>[s,red[book.id]?.[m[2]+':'+(i+1)]||[]]);
 return reply({chapter,bookName:book.name,teaching:closeReadings[book.id]?'/teaching/'+book.id+'/'+m[2]+'/':undefined,heading:book.id==='psalms'?psalter.headings[m[2]]:undefined,pairs:book.id==='proverbs'?proverbPairs[m[2]]:undefined,voices:voices[book.id]?.[m[2]-1],stanzas:book.id==='psalms'&&m[2]==='119'?alphabet:undefined})
}

export function sermons(gb=false){
 const canon=books.map(({id,name,chapters})=>[id,name,chapters]);
 const lessons=JSON.stringify(courses.flatMap(c=>c.lessons.map(l=>[l.title,l.ref.replace('-','–')]))).replaceAll('&','&amp;').replaceAll("'",'&#39;').replaceAll('<','&lt;');
 return {section:'Notebook',title:'Sermon preparation',cls:'sermons medium',body:`
 <header class="sermon-header">
 <p class="eyebrow">The pastor’s study</p><h1>Sermon preparation</h1>
 <p class="lead">Set out the passage, gather your notes and shape one thought at a time. Keep the manuscript for the pulpit or print an outline for the congregation.</p>
 <a href="/writing">Open the full writing desk</a> · <a href="/watch/pulpit">Browse the sermon library</a>\n </header>
 <noscript><p>Enable JavaScript to save drafts. On paper, begin with the passage and its main claim. Give each point a verse, an explanation and a question your hearers can take home.</p></noscript>
 <div id="sermon-desk" data-lessons='${lessons}' data-canon='${JSON.stringify(canon)}' hidden>
 <div class="draft-bar">
 <label for="manuscripts">My sermons</label>
 <select id="manuscripts"><option value="">New manuscript</option></select>
 <button type="button" class="text-button" id="new-draft">Start another</button>
 </div>
 <p class="small" id="sermon-state" role="status">Opening your notebook…</p>
 <nav class="actions editions" aria-label="Manuscript views">
 <button id="s-edit" aria-pressed="true">Write</button><button id="s-pulpit" aria-pressed="false">Pulpit copy</button><button id="s-handout" aria-pressed="false">Handout</button>
 </nav>
 <div class="editions-info"><p id="s-mode" class="small"></p>
 <button id="s-print" type="button" class="text-button">Print or save PDF</button>
 <button id="s-download" type="button" class="text-button">Download text</button>
 <button id="s-offline" type="button" class="text-button" aria-describedby="s-offline-help">Save offline pulpit copy</button>
 <p class="small" id="s-offline-help">Open the saved HTML file in a browser without a connection. Choose Handout to leave out preaching notes and the closing appeal.</p></div>
 <div id="compose">
 <div class="paper-head">
 <label>Sermon title<input id="s-title" maxlength="160" placeholder="A voice from the tent"></label>
 <label>Preaching text<input id="s-passage" maxlength="200" placeholder="Leviticus 1:1–17"></label>
 </div>
 ${gb?'<p class="small">Use your own King James Bible to check the preaching text.</p>':'<div id="s-check"></div>'}
 <label for="s-claim">What is the passage saying?</label>
 <textarea class="ruled" id="s-claim" rows="2" maxlength="1800" placeholder="State the main thought in a sentence."></textarea>
 <details id="sources"><summary>Gather from My Notebook</summary>
 <p class="small">Review a study or final paper, then copy all or part of it to a new point. The excerpt and its citation go in your pulpit notes. Your original writing and questions for later stay in your notebook.</p>
 <div class="s-find">
 <label>Search your writing<input type="search" id="s-search" placeholder="Passage, title or phrase" autocomplete="off" spellcheck="false"></label>
 <label>Source<select id="s-kind">
 <option value="">All writing</option><option value="paper">Final papers</option><option value="chapter">Chapter studies</option>
 <option value="close">Close readings</option><option value="verse">Verse notes and bookmarks</option>
 <option value="topic">Topical studies</option><option value="question">Questions of faith</option>
 <option value="lesson">Seminar lessons</option><option value="journal">Commonplace book</option>
 </select></label>
 </div>
 <p id="s-found" class="small" role="status"></p>
 <div id="s-sources"></div>
 <section id="s-review" hidden aria-labelledby="s-name">
 <button type="button" class="text-button" id="s-back">Back to results</button>
 <h3 id="s-name"></h3>
 <a id="s-original" class="small" target="_blank" rel="noopener noreferrer">Open the original in a new tab</a>
 <label for="s-excerpt">Select a passage from your writing</label>
 <p id="s-hint" class="small">This copy is read-only. Drag across a passage, use the selection handles on a phone, or hold Shift and use the arrow keys.</p>
 <textarea id="s-excerpt" rows="7" readonly aria-describedby="s-hint" spellcheck="false"></textarea>
 <div class="s-buttons">
 <button type="button" id="s-pick" class="text-button">Preview selection</button>
 <button type="button" id="s-whole" class="text-button">Preview full entry</button>
 </div>
 <p class="small" id="s-feedback" role="status"></p>
 <div id="s-confirm" hidden>
 <h3>For the pulpit only</h3>
 <p id="s-preview" tabindex="0"></p>
 <label id="s-reference-option" hidden><input type="checkbox" id="s-share-ref" autocomplete="off"> <span id="s-reference-label"></span></label>
 <button type="button" id="s-insert" class="primary">Add as preaching notes</button>
 </div>
 </section>
 </details>
 <div class="points-head"><h2>Sermon outline</h2><button class="text-button" id="add-point">Add a point</button></div>
 <div id="s-points"></div>
 <label for="s-appeal">Closing appeal</label><textarea class="ruled" id="s-appeal" rows="3" maxlength="15000" placeholder="What would you ask your hearers to remember or do?"></textarea>
 </div>
 <article class="sermon-paper" id="s-paper" aria-label="Prepared text" tabindex="-1"></article>
 <p class="small save-help">Drafts stay in this browser. Use <a href="/notebook">Download notebook</a> to back up all your work.</p></div>
 <script src="${assets['sermons.js']}" defer></script>`};
}
