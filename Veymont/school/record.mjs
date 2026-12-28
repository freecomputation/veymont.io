import {guided,guides,themes,seminary,languageCourses} from '../.local/data.mjs';

const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const metric=(label,id)=>`<div><dt>${label}</dt><dd id="rec-${id}">—</dd></div>`;
const meter=(title,target,id,n,total)=>`<div class="rec-row">
 <a href="${target}">${title}</a>
 <span id="rec-${id}">${n} of ${total} · ${Number((n*100/total).toFixed(1))}%</span>
 <progress id="bar-${id}" aria-label="${title}" value="${n}" max="${total}"></progress></div>`;

export function recordPage(progress){
 const short=guided.flatMap(u=>u.lessons.map(l=>{
  const [book,ch,range]=l.ref.split('/');
  const name=book==='psalms'?'Psalm':guides.find(g=>g.id===book).name;
  return name+' '+ch+':'+range.replace('-','–');
 }));
 const count=short.length;
 const papers=guides.filter(g=>progress.has(g.offset+g.chapters+1)).length;
 const chapters=progress.done-papers;
 // Only the public course marks already carried by this page are needed.
 const books=guides.map(g=>[g.id,g.name,g.chapters,
  Array.from({length:g.chapters},(_,i)=>i+1).filter(n=>progress.has(g.offset+n)).length,
  progress.has(g.offset+g.chapters+1)]);
 const units=guided.map((unit,i)=>`<tr data-unit="${unit.lessons.length}"><th scope="row"><a href="/guided#unit-${i+1}">${safe(unit.title)}</a></th><td></td><td></td></tr>`).join('');
 const body=`<p class="crumb"><a href="/my-study">My Study</a> &nbsp; / &nbsp; <a href="/notebook">My Notebook</a></p>
 <article id="record-page" data-lessons="${count}">
 <p class="eyebrow">Your private record</p><h1>Study record</h1>
 <p class="lead">See where you’ve spent time, what you’ve finished and which passages you might like to revisit.</p>
 <noscript>Turn on JavaScript to see your local study time and practice record.</noscript>
 <p id="rec-alert" class="small" role="status"></p>
 <dl class="rec-metrics">${metric('Active time','total')}${metric('Last 7 days','week')}${metric('Study days','days')}${metric('First try','accuracy')}</dl>
 <section class="rec-daily"><h2><a href="/new-testament/plan">New Testament studies</a></h2><p data-nt-report>Open your five-year study plan.</p></section>
 <section class="rec-daily" id="daily-record" data-books="${JSON.stringify(guides.map(g=>[g.name,g.chapters])).replaceAll('"','&quot;')}">
 <h2><a href="/guided/plan">Daily Bible plan</a></h2>
 ${meter('Readings','/guided/plan','readings',0,1189)}
 <p class="small" id="daily-totals"></p><a href="/guided/plan#school">My curriculum</a>
 <details id="rec-calendar" hidden>
 <summary>My study calendar</summary>
 <div class="month-spread">
 <div>
 <div class="month-nav">
 <button type="button" id="month-prev" aria-label="Previous month with activity">‹</button>
 <select id="month-picker" aria-label="Choose a month"></select>
 <button type="button" id="month-next" aria-label="Next available month">›</button></div>
 <div class="month-grid" aria-hidden="true"><span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span></div>
 <div id="month-days" class="month-grid" role="group" aria-label="Study dates"></div>
 </div>
 <div class="month-page">
 <p id="month-total" class="small" role="status"></p>
 <p class="small">Choose a marked day to revisit it. Underlined dates include completed readings.</p>
 <div id="month-selection" aria-live="polite" aria-atomic="true"></div>
 </div></div>
 </details>
 <details><summary>Dates and readings</summary>
 <label for="rec-search">Find a book or a date</label>
 <input type="search" autocomplete="off" id="rec-search" placeholder="Psalm 23 or 2028-02-29">
 <p id="rec-hits" class="small" role="status"></p><div id="daily-history"></div></details>
 <details id="transcript" data-academic-list="${JSON.stringify([...themes.filter(t=>t.term).map(t=>[t.term.id,t.slug,t.subject]),...seminary.map((t,i)=>['s'+(i+1),t.slug,t.title]),...languageCourses.map(t=>[t.id,t.slug,t.name])]).replaceAll('"','&quot;')}" data-ledger="${JSON.stringify(books).replaceAll('"','&quot;')}">
 <summary>Study transcript and certificates</summary>
 <p class="small" id="transcript-local">This transcript uses work saved in this browser. Your writing and individual answers stay private.</p>
 <p id="transcript-empty" role="status">Checking this browser for study progress…</p>
 <div id="transcript-controls" hidden>
 <label for="certificate-student">Name on transcript and certificate (optional)</label>
 <input id="certificate-student" type="text" autocomplete="off" maxlength="90" aria-describedby="transcript-privacy">
 <p class="small" id="transcript-privacy">Veymont doesn’t save this name. Anyone with the file can read the details you include.</p>
 <div class="note-filters">
 <label><input id="include-practice" type="checkbox" autocomplete="off"> Include practice totals</label>
 <label><input id="include-dates" type="checkbox" autocomplete="off"> Include reading dates</label></div>
 <div class="actions"><a class="primary" id="open-transcript" href="#transcript" target="_blank" rel="noopener">Open PDF</a>
 <button type="button" class="text-button" id="share-transcript" hidden>Save or share PDF</button>
 <button type="button" class="text-button" id="save-transcript">Download transcript (HTML)</button>
 <button type="button" class="text-button" id="print-transcript">Print transcript</button></div>
 <p class="small">On iPhone, open the PDF, tap Share and choose Save to Files.</p>
 <p class="small" id="transcript-status" role="status"></p>
 <p class="small" id="certificate-tip">Finish a book in the daily plan to print a personal certificate. Finish all 66 for a whole Bible certificate. For a subject certificate, finish 16 lessons, score at least 6 of 8 and complete the paper. A seminary course requires six cases, 6 of 8, a paper and a practicum. For a language certificate, finish all 12 lessons and score at least 6 of 8 on the exam.</p>
 <div id="certificate-tools" hidden>
 <div class="daily-settings"><label for="certificate-book">Completed book or subject</label><select id="certificate-book"></select></div>
 <button type="button" class="text-button" id="print-certificate">Print certificate</button>
 </div>
 </div>
 <details class="transcript-move"><summary>Studied on another device?</summary>
 <p>To transfer a notebook by hand, back up both copies first. On the device with your work, open <a href="/notebook">My Notebook</a> and choose <b>Download notebook</b>. Transfer that private file to this device. Here, choose <b>Restore from file</b> in My Notebook, review the counts and use <b>Add missing work</b> to keep what’s here.</p></details>
 <section id="transcript-copy"><p class="eyebrow">Veymont · School of Scripture</p><h2>Personal study transcript</h2>
 <p id="transcript-name" hidden></p>
 <p class="small" id="transcript-total"></p>
 <p class="small" id="transcript-lessons"></p>
 <table id="transcript-books" aria-label="Completed work by book"><thead><tr><th scope="col">Book</th><th scope="col">Daily</th><th scope="col">Written</th><th scope="col">Paper</th></tr></thead>
 <tbody id="transcript-rows"></tbody></table>
 <table id="transcript-subjects" aria-label="Academic subjects" hidden><thead><tr><th scope="col">Subject</th><th scope="col">Lessons</th><th scope="col">Best exam</th><th scope="col">Paper</th></tr></thead>
 <tbody id="transcript-term-rows"></tbody></table>
 <p class="small" id="transcript-practice" hidden></p>
 <table id="transcript-dates" hidden><thead><tr><th scope="col">Reading date</th><th scope="col">Chapters</th></tr></thead>
 <tbody id="transcript-days"></tbody></table>
 <p class="small" id="transcript-disclaimer">Independent study recorded in this browser. No grades or academic credit are awarded.</p></section>
 </details></section>
 <div class="rec-spread">
 <section><h2>Course progress</h2>
 ${meter('Guided lessons','/guided','guided',0,count)}
 ${meter('Chapter studies','/courses','chapters',chapters,1189)}
 ${meter('Final papers','/courses','papers',papers,guides.length)}
 ${meter('Seminar lessons','/seminars','seminars',0,36)}
 <div id="term-record"><a href="/curriculum/awards">My independent diplomas</a> <a href="/curriculum/record">Four-year record and examinations</a> <a href="/topics#subjects">Academic subjects</a><p class="small" id="term-tally"></p><a href="/seminary">Pastoral Seminary</a><p class="small" id="sem-tally"></p><a href="/languages">Biblical languages</a><p class="small" id="lang-tally"></p></div>
 <p class="small">Chapter studies, papers and seminars count the work you marked complete. Guided lessons count after the third question.</p></section>
 <section><h2>Last seven days</h2><div id="rec-weekdays"></div>
 <p id="rec-change" class="small"></p></section></div>
 <section class="rec-practice"><p class="eyebrow">Guided Study</p><h2>How your answers are changing</h2>
 <p id="rec-trend" role="status">Start with <a href="/guided">a short lesson</a> to build a practice record.</p>
 <dl class="rec-metrics">${metric('First answers','asked')}${metric('Right first time','right')}${metric('Retries','retries')}${metric('Walkthroughs','help')}</dl>
 <table><thead><tr><th scope="col">Unit</th><th scope="col">Lessons</th><th scope="col">Right first time</th></tr></thead><tbody><tr><th scope="row"><a href="/guided/plan">Daily Bible plan</a></th><td id="daily-completed">—</td><td id="rec-daily-score">—</td></tr>${units}</tbody></table>
 <p id="rec-practise" hidden>For another reading, try <a id="rec-practise-link"></a>.</p>
 <details id="rec-passages" data-short="${JSON.stringify(short).replaceAll('"','&quot;')}" hidden>
 <summary>Review by passage</summary>
 <p class="small">Start with the passages where you missed a first answer or used a walkthrough. Open a completed lesson and choose “Try these questions again” to practise. Your completion stays recorded.</p>
 <div class="note-filters">
 <label for="passage-query">Find a passage</label>
 <input id="passage-query" type="search" autocomplete="off" maxlength="110" placeholder="Book or chapter" aria-controls="passage-results">
 <label><input type="checkbox" id="passage-all"> Show all practice</label></div>
 <p class="small" id="passage-count" role="status"></p>
 <ul id="passage-results"></ul>
 <button class="text-button" id="passage-more" type="button" hidden>Show more passages</button>
 </details>
 <p class="small">Each question starts a new attempt when you replay a lesson. Only the first answer counts towards accuracy. A walkthrough before you answer counts as help only. You can use a hint freely.</p></section>
 <section class="rec-settings"><h2>About these numbers</h2>
 <p>Active time is an estimate for the school reader, courses, notebook, sermon preparation and study pages. It pauses when you leave the tab or after 90 seconds without activity. Older completions can appear here, but time and first answers begin with this feature.</p>
 <p>This browser saves time and practice counts. Your <a href="/notebook">notebook backup</a> includes them. Pausing keeps your saved place. It also lets you continue marking daily readings complete with their dates.</p>
 <button class="text-button" type="button" id="rec-toggle" hidden>Pause time and practice recording</button></section></article>
 <section id="certificate-copy" aria-label="Certificate preview" hidden>
 <p class="eyebrow">Veymont · School of Scripture</p>
 <h2>Certificate of completion</h2><p id="certificate-name"></p>
 <p id="certificate-kind">Daily study of the King James Bible</p>
 <h3 id="certificate-title"></h3>
 <p id="certificate-dates"></p>
 <p class="small">Personal record of independent study · Non-degree · No academic credit</p></section>`;
 return {title:'Study record',body,section:'Notebook',cls:'medium study-record'};
}
