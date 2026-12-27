import {guided,guides} from './data.mjs';

const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const metric=(label,id)=>`<div><dt>${label}</dt><dd id="rec-${id}">—</dd></div>`;
const meter=(title,target,id,n,total)=>`<div class="rec-row">
 <a href="${target}">${title}</a>
 <span id="rec-${id}">${n} of ${total} · ${Number((n*100/total).toFixed(1))}%</span>
 <progress id="bar-${id}" aria-label="${title}" value="${n}" max="${total}"></progress></div>`;

export function recordPage(progress){
 const count=guided.flatMap(u=>u.lessons).length;
 const papers=guides.filter(g=>progress.has(g.offset+g.chapters+1)).length;
 const chapters=progress.done-papers;
 // Only the public course marks already carried by this page are needed.
 const books=guides.map(g=>[g.id,g.name,g.chapters,
  Array.from({length:g.chapters},(_,i)=>i+1).filter(n=>progress.has(g.offset+n)).length,
  progress.has(g.offset+g.chapters+1)]);
 const units=guided.map((unit,i)=>`<tr data-unit="${unit.lessons.length}"><th scope="row"><a href="/guided#unit-${i+1}">${safe(unit.title)}</a></th><td></td><td></td></tr>`).join('');
 const body=`<p class="crumb"><a href="/my-study">My Study</a> &nbsp; / &nbsp; <a href="/notebook">My Notebook</a></p>
 <article id="record-page" data-lessons="${count}">
 <p class="eyebrow">Private to this browser</p><h1>Study record</h1>
 <p class="lead">See where you’ve spent time, what you’ve finished and which passages you might like to revisit.</p>
 <noscript>Turn on JavaScript to see your local study time and practice record.</noscript>
 <p id="rec-alert" class="small" role="status"></p>
 <dl class="rec-metrics">${metric('Active time','total')}${metric('Last 7 days','week')}${metric('Study days','days')}${metric('First try','accuracy')}</dl>
 <section class="rec-daily" id="daily-record" data-books="${JSON.stringify(guides.map(g=>[g.name,g.chapters])).replaceAll('"','&quot;')}">
 <h2><a href="/guided/plan">Daily Bible plan</a></h2>
 ${meter('Readings','/guided/plan','readings',0,1189)}
 <p class="small" id="daily-totals"></p>
 <details><summary>Dates and readings</summary>
 <label for="rec-search">Find a book or a date</label>
 <input type="search" autocomplete="off" id="rec-search" placeholder="Psalm 23 or 2028-02-29">
 <p id="rec-hits" class="small" role="status"></p><div id="daily-history"></div></details>
 <details id="transcript" hidden data-ledger="${JSON.stringify(books).replaceAll('"','&quot;')}">
 <summary>Study transcript and certificates</summary>
 <p>See the daily readings, written chapter studies and final papers you’ve completed. Each is counted separately. A personal certificate is available for any book you finish in the daily plan and for the whole Bible.</p>
 <div class="actions"><button type="button" class="text-button" id="print-transcript">Print transcript</button></div>
 <section id="transcript-copy"><p class="eyebrow">Veymont · School of Scripture</p><h2>Personal study transcript</h2>
 <p class="small" id="transcript-total"></p>
 <table><thead><tr><th scope="col">Book</th><th scope="col">Daily</th><th scope="col">Written</th><th scope="col">Paper</th></tr></thead>
 <tbody id="transcript-rows"></tbody></table>
 <p class="small">Independent study recorded in this browser. No grades or academic credit are awarded.</p></section>
 <div id="certificate-tools" hidden>
 <div class="daily-settings"><label for="certificate-book">Completed reading</label><select id="certificate-book"></select></div>
 <label for="certificate-student">Name on certificate (optional)</label>
 <input id="certificate-student" type="text" autocomplete="off" maxlength="90">
 <p class="small">This name is used for printing only. Veymont doesn’t save it.</p>
 <button type="button" class="text-button" id="print-certificate">Print certificate</button>
 </div></details></section>
 <div class="rec-spread">
 <section><h2>Course progress</h2>
 ${meter('Guided lessons','/guided','guided',0,count)}
 ${meter('Chapter studies','/courses','chapters',chapters,1189)}
 ${meter('Final papers','/courses','papers',papers,guides.length)}
 ${meter('Seminar lessons','/seminars','seminars',0,36)}
 <p class="small">Chapter studies, papers and seminars count the work you marked complete. Guided lessons count after the third question.</p></section>
 <section><h2>Last seven days</h2><div id="rec-weekdays"></div>
 <p id="rec-change" class="small"></p></section></div>
 <section class="rec-practice"><p class="eyebrow">Guided Study</p><h2>How your answers are changing</h2>
 <p id="rec-trend" role="status">Start with <a href="/guided">a short lesson</a> to build a practice record.</p>
 <dl class="rec-metrics">${metric('First answers','asked')}${metric('Right first time','right')}${metric('Retries','retries')}${metric('Walkthroughs','help')}</dl>
 <table><thead><tr><th scope="col">Unit</th><th scope="col">Lessons</th><th scope="col">Right first time</th></tr></thead><tbody><tr><th scope="row"><a href="/guided/plan">Daily Bible plan</a></th><td id="daily-completed">—</td><td id="rec-daily-score">—</td></tr>${units}</tbody></table>
 <p id="rec-practise" hidden>For another reading, try <a id="rec-practise-link"></a>.</p>
 <p class="small">Each question starts a new attempt when you replay a lesson. Only the first answer counts towards accuracy. A walkthrough before you answer counts as help only. You can use a hint freely.</p></section>
 <section class="rec-settings"><h2>About these numbers</h2>
 <p>Active time is an estimate for the school reader, courses, notebook, sermon preparation and study pages. It pauses when you leave the tab or after 90 seconds without activity. Older completions can appear here, but time and first answers begin with this feature.</p>
 <p>Time and practice counts stay in this browser. Your <a href="/notebook">notebook backup</a> includes them. Pausing keeps your saved place. It also lets you continue marking daily readings complete with their dates.</p>
 <button class="text-button" type="button" id="rec-toggle" hidden>Pause time and practice recording</button></section></article>
 <section id="certificate-copy" aria-label="Certificate preview" hidden>
 <p class="eyebrow">Veymont · School of Scripture</p>
 <h2>Certificate of completion</h2><p id="certificate-name"></p>
 <p>Daily study of the King James Bible</p>
 <h3 id="certificate-title"></h3>
 <p id="certificate-dates"></p>
 <p class="small">Personal record of independent study · Non-degree · No academic credit</p></section>`;
 return {title:'Study record',body,section:'Notebook',cls:'medium study-record'};
}
