import {alphabet} from './margins.mjs';
import {assets,books,red,psalter,voices,proverbPairs,closeReadings} from './data.mjs';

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
 return {section:'Notebook',title:'Sermon preparation',cls:'sermons medium',body:`
 <header class="sermon-header">
 <p class="eyebrow">The pastor’s study</p><h1>Sermon preparation</h1>
 <p class="lead">Set out the passage, gather your notes and shape one thought at a time. Keep the manuscript for the pulpit or print an outline for the congregation.</p>
 </header>
 <noscript><p>Enable JavaScript to save drafts. On paper, begin with the passage and its main claim. Give each point a verse, an explanation and a question your hearers can take home.</p></noscript>
 <div id="sermon-desk" data-canon='${JSON.stringify(canon)}' hidden>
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
 <button id="s-download" type="button" class="text-button">Download text</button></div>
 <div id="compose">
 <div class="paper-head">
 <label>Sermon title<input id="s-title" maxlength="160" placeholder="A voice from the tent"></label>
 <label>Preaching text<input id="s-passage" maxlength="200" placeholder="Leviticus 1:1–17"></label>
 </div>
 ${gb?'<p class="small">Use your own King James Bible to check the preaching text.</p>':'<div id="s-check"></div>'}
 <label for="s-claim">What is the passage saying?</label>
 <textarea class="ruled" id="s-claim" rows="2" maxlength="1800" placeholder="State the main thought in a sentence."></textarea>
 <details id="sources"><summary>Gather from My Notebook</summary>
 <p class="small">Choose writing to copy into a new point. Your original work stays as it is. Questions saved for later stay in your notebook.</p>
 <input type="search" id="s-search" placeholder="Find a passage or phrase" aria-label="Find writing to include">
 <div id="s-sources"></div>
 </details>
 <div class="points-head"><h2>Sermon outline</h2><button class="text-button" id="add-point">Add a point</button></div>
 <div id="s-points"></div>
 <label for="s-appeal">Closing appeal</label><textarea class="ruled" id="s-appeal" rows="3" maxlength="15000" placeholder="What would you ask your hearers to remember or do?"></textarea>
 </div>
 <article class="sermon-paper" id="s-paper" aria-label="Prepared text" tabindex="-1"></article>
 <p class="small save-help">Drafts stay in this browser. Use <a href="/notebook">Download notebook</a> to back up all your work.</p></div>
 <script src="${assets['sermons.js']}" defer></script>`};
}
