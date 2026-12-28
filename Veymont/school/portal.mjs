import {guides,lectures} from '../.local/data.mjs';
import {years} from './syllabus.mjs';
import {studies} from './independent.mjs';
import {reviewPanel,reviewPage} from './review.mjs';

const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const schedule={
 books:guides.map(g=>[g.id,g.name,g.studies.map(s=>s.length)]),
 studies:studies.map(s=>[s.id,s.title]),
 terms:years.flatMap(y=>y.terms.map(t=>t.units.map(u=>[u.title,u.study,u.studyTitle,u.read]))),
 sermons:lectures.sermons.map(s=>[s.id,s.title,s.ref])
};
export const portalData='<div hidden id="portal-course" data-program="'+esc(JSON.stringify(schedule))+'"></div>';
export const portalLink='<a href="/my-study/portal">Student portal</a>';
export function portalPage(url){
 const practice=reviewPage(url);if(practice)return practice;
 return {section:'My Study',cls:'medium scholar-portal',title:'Student portal',body:`
 ${portalData}
 <nav class="crumb"><a href="/my-study">My Study</a> &nbsp; / &nbsp; Independent study</nav>
 <header><p class="eyebrow">Veymont &nbsp; · &nbsp; School of Scripture</p><h1>Student portal</h1>
 <nav class="portal-tabs"><a href="#today">Today</a><a href="#calendar">Calendar</a><a href="#transcript">Transcript</a><a href="#review">Review</a><a href="/curriculum/awards">Diplomas</a></nav></header>
 <noscript>Enable JavaScript to view your private record. You can always <a href="/curriculum">read the curriculum</a>.</noscript>
 <p role="status" id="portal-status"></p>
 <section id="today" class="portal-today">
 <p class="eyebrow" id="portal-stage">Independent diploma studies</p><h2 id="portal-title">Today’s assignment</h2>
 <p id="portal-intro"></p><ol id="portal-list" class="portal-list"></ol>
 <div class="actions" id="portal-go"><a href="/curriculum/1/1">Begin Year 1</a></div>
 <div id="portal-extra"></div>
 <p class="review-today" id="review-today" hidden></p>
 </section>
 <section id="calendar"><p class="eyebrow">Plan your studies</p><h2>Academic calendar</h2>
 <form id="portal-settings" class="portal-settings">
 <label>Start date<input type="date" required min="1900-01-01" max="2998-12-31" name="start"></label>
 <label>Study days<select name="days"><option value="7">Every day</option><option value="6">Monday to Saturday</option><option value="5">Monday to Friday</option></select></label>
 <label>Time per day<select name="minutes">${[15,30,45,60].map(n=>'<option value="'+n+'">'+n+' minutes</option>').join('')}</select></label>
 <button class="primary">Save schedule</button></form>
 <p class="small" id="portal-save" role="status">A saved schedule puts the diploma plan first in My Study. Change plans there at any time.</p>
 <p>These seven study days are estimates. Longer lessons span several sittings. Until you finish one, each new day still begins with that lesson.</p>
 <ol id="portal-week" class="portal-dates"></ol>
 <div class="actions"><button type="button" class="text-button" id="portal-ics">Download calendar</button><a href="/curriculum#years">View all twelve terms</a></div>
 <p class="small">Calendar files include assignment titles and dates. Keep your copy private. Refresh your calendar file after changing the plan.</p></section>
 <section id="transcript">
 <div id="portal-print">
 <p class="eyebrow">Veymont &nbsp; · &nbsp; Independent study</p><h2>Academic transcript</h2>
 <p id="portal-asof"></p>
 <div id="portal-progress"></div>
 <div id="portal-grades"></div>
 <h3>Examination history</h3><p class="small">The latest 1,000 recorded attempts appear here. Earlier work retains its best and last scores in the record above.</p>
 <ol id="portal-history" class="portal-list"></ol>
 <p class="small">Nondegree independent study. Readings are self-reported and examinations are automatically marked. A pass requires at least 90% on each examination. The highest score stands. Veymont does not verify student identity or confer academic credit.</p>
 </div>
 <div class="actions"><button id="portal-download" class="primary" type="button">Download transcript</button><button type="button" class="text-button" id="portal-paper">Print or save PDF</button></div>
 <p class="small">The transcript download is a standalone HTML file. Use <a href="/notebook#backup">Download notebook</a> to keep a restorable copy, including private writing.</p>
 <p><a href="/my-stats#transcript">Other courses and study time</a> &nbsp; · &nbsp; <a href="/curriculum/awards">My diplomas and requirements</a></p></section>
 <section id="review"><p class="eyebrow">Return to the evidence</p><h2>Review and remember</h2>${reviewPanel()}<h3>Subjects from your latest examinations</h3><div id="portal-review"></div>
 <p class="small">Review a missed topic, then start a fresh open-book attempt. An earlier pass still counts. There is no limit on retakes.</p></section>
 `};
}
