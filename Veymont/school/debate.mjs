import {citationText} from './margins.mjs';
import {tutorials} from '../.local/data.mjs';

const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const path=t=>'/questions/'+t.slug;
const link=(url,label)=>'<a href="'+safe(url)+'">'+safe(label)+'</a>';
const voice=s=>'<a href="'+safe(s.voice[1])+'" rel="noreferrer">'+safe(s.voice[0])+'</a>';
const rules='<a href="/questions/sources#review">Review and corrections</a>';
const report=()=>link('/questions/sources#review','How to report an error');
const trail='<nav class="crumb" aria-label="Location"><a href="/courses">Courses</a><span aria-hidden="true"> / </span><a href="/questions">Questions of faith</a></nav>';
const render=(title,body,cls='narrow prose')=>({section:'Courses',title,body,cls});
const number=i=>String(i+1).padStart(2,'0');
const topicNames=['Perseverance','Grace and calling','Election','Faith and works','Preservation','Israel and the church','Lament'];

function index(){
 return render('Questions of faith',`<p class="eyebrow">The theological debate hall</p>
 <h1>Questions of faith</h1>
 <p class="lead">Choose a question. Read the KJV passages, hear both cases and put the harder one in your own words. You can leave your judgment open.</p>
 <nav class="term-nav" aria-label="Debate resources"><a href="/questions/sources">Historical sources</a>${rules}<a href="/notebook#find-writing">My writing</a></nav>
 <div class="hall-list">${tutorials.map((t,i)=>`<article>
 <p class="eyebrow">${number(i)} &nbsp; · &nbsp; ${topicNames[i]}</p>
 <h2>${link(path(t),t.title)}</h2>
 <p>${safe(t.debate.hinge)}</p>
 <div class="hall-pair">${t.debate.sides.map((s,n)=>`<a href="${path(t)}#case-${n+1}"><small>Case ${n+1} &nbsp; · &nbsp; ${safe(s.trace.passage)}</small>${safe(s.title)}</a>`).join('')}</div>
 <nav class="hall-links" aria-label="${safe(t.title)}">${link(path(t)+'#debate','Compare the two cases')}${link(path(t)+'/guide','Group guide')}</nav>
 </article>`).join('')}</div>
 <p class="small">Your notebook is private. There is no vote or public comment thread. Each guide can be printed without anyone’s writing.</p>`);
}
function brief(t){
 const {hinge,sides,decision,common,test}=t.debate;
 return `<section class="debate" id="debate" tabindex="-1" aria-labelledby="debate-title">
 <p class="eyebrow">The debate hall</p>
 <h2 id="debate-title">${citationText(hinge)}</h2>
 <p><strong>Common ground</strong> &nbsp; ${citationText(common)}</p>
 <p>Start with the case you find harder to accept. Each argument is a study exercise. Use the historical sources to check how far each author would go.</p>
 <nav class="hall-pair" aria-label="Compare the arguments">${sides.map((s,i)=>`<a href="#case-${i+1}"><small>Case ${i+1} &nbsp; · &nbsp; ${safe(s.trace.passage)}</small>${safe(s.title)}</a>`).join('')}</nav>
 <nav class="hall-links" aria-label="Debate tools">${link('#compare','Compare the evidence')}${link(path(t)+'/guide','Group guide')}${link('/questions/sources#'+t.slug,'Both historical sources')}</nav>
 ${sides.map((s,i)=>`<article id="case-${i+1}" tabindex="-1">
  <p class="eyebrow">Case ${i+1} of 2</p>
  <h3>${safe(s.title)}</h3>
  <p>${citationText(s.case)}</p>
  <p class="challenge"><strong>Objection</strong> &nbsp; ${citationText(s.objection)}</p>
  <details><summary>Read a reply</summary><p>${citationText(s.reply)}</p></details>
  <details><summary>Consult the historical source</summary>
  <p>${voice(s)}</p><p>${citationText(s.voice[2])}</p>
  <h4>What the author argues</h4><p>${citationText(s.trace.context)}</p>
  <h4>Where the comparison ends</h4><p>${citationText(s.trace.limit)}</p>
  <p class="small">${report(t,'Suggest a correction')} to the public text. Give the case number, section and evidence. Leave private notes out.</p></details>
  <nav class="actions">${link('#case-'+(i?1:2),i?'Return to the first case':'Read the second case')}${link('#compare','Compare the evidence')}${link('#judgement','Weigh the evidence')}</nav>
  </article>`).join('')}
 <section id="compare" tabindex="-1"><p class="eyebrow">Put the readings together</p>
 <h3>Compare the evidence</h3><div class="hall-compare">
 ${sides.map((s,i)=>`<div><h4>${link('#case-'+(i+1),'Case '+(i+1))} &nbsp; · &nbsp; ${citationText(s.trace.passage)}</h4><p>${citationText(s.trace.evidence)}</p>
 <p class="hall-question">${citationText(s.trace.fairness)}</p></div>`).join('')}</div>
 <p class="challenge">${citationText(test)}</p></section>
 <section id="judgement" tabindex="-1"><h3>Weigh the evidence</h3><p>${citationText(decision)}</p>
 <p class="small">Use one private note for this exercise, the tutorial assignment or both. You can change your mind. No answer is graded or posted.</p></section>
 </section>`;
}
const compareWriting=`<div class="judgment-tools" id="judgment-tools" hidden>
 <p class="small">Keep one earlier version here while you revise. Your notebook backup and any writing file you make with this study will include both versions. The group guide includes neither.</p>
 <button type="button" id="keep-judgment">Keep a copy before revising</button>
 <details id="old-judgment" hidden><summary>Read my earlier judgment</summary>
 <p class="small" id="judgment-date"></p><p id="judgment-copy"></p><p id="judgment-question"></p>
 <div class="hall-links"><button type="button" id="swap-judgment">Swap the two versions</button>
 <button type="button" id="forget-judgment">Remove earlier copy</button></div></details>
 <p id="judgment-status" role="status" class="small"></p></div>`;

function study(t,writing){
 return render(t.title,`${trail}<h1>${safe(t.title)}</h1><p class="lead">${safe(t.lead)}</p>
 <nav class="term-nav" aria-label="Reading and debate">${link('#debate','Enter the debate hall')}${link('#compare','Compare the evidence')}${link('#judgement','Weigh the evidence')}${link(path(t)+'/guide','Group guide')}</nav>
 <nav class="passages">${t.readings.map(x=>'<a class="citation" href="'+safe(x.url)+'">'+safe(x.ref)+'</a>').join('')}</nav>
 ${t.sections.map(([heading,...prose])=>`<h2>${safe(heading)}</h2>${prose.map(p=>'<p>'+citationText(p)+'</p>').join('')}`).join('')}
 ${t.slug==='preservation'?'<p>'+link('/museum/compare','Compare editions')+' &nbsp; · &nbsp; '+link('/dictionary/historical','Historical wordbook')+'</p>':''}
 ${brief(t)}
 ${writing('tutorial-'+t.slug,t.title,t.assignment,0)}${compareWriting}
 <nav class="hall-links">${link('/notebook','Open my notebook')}${link('/questions','All questions')}${rules}</nav></section>`);
}


function guide(t){
 const {sides,common,test,hinge}=t.debate;
 return render('Group guide · '+t.title,`<div class="guide-controls">${trail}
 <nav class="hall-links"><button type="button" id="print-guide" class="primary" hidden>Print group guide</button>${link(path(t)+'#debate','Full debate')}${rules}</nav>
 <p class="small">Print this page for the group. It contains no student writing. Use your browser’s print command to save a PDF.</p></div>
 <article class="group-guide"><p class="eyebrow">Veymont &nbsp; · &nbsp; Group guide &nbsp; · &nbsp; 30 minutes</p>
 <h1>${safe(t.title)}</h1><p class="lead">${citationText(hinge)}</p>
 <h2>Read together <small>5 minutes</small></h2>
 <p>Read ${citationText(sides[0].trace.passage)} and ${citationText(sides[1].trace.passage)} from the King James Bible. Name the speaker and audience in each passage. Anyone may listen without speaking.</p>
 <p><strong>Common ground</strong> &nbsp; ${citationText(common)}</p>
 <h2>Exchange cases <small>10 minutes</small></h2>
 <p>In pairs, take five minutes per case. One reader presents the argument. The other raises the objection. Switch roles for the second reading. You can speak for a view without professing it.</p>
 ${sides.map((s,i)=>`<section><h3>${i+1}. ${safe(s.title)}</h3>
 <p>${citationText(s.trace.evidence)}</p>
 <p><strong>Objection</strong> &nbsp; ${citationText(s.objection)}</p>
 <p><strong>Ask the speaker</strong> &nbsp; ${citationText(s.trace.fairness)}</p></section>`).join('')}
 <div class="guide-part"><p class="eyebrow">Veymont &nbsp; · &nbsp; ${safe(t.title)}</p>
 <h2>Check the historical record <small>10 minutes</small></h2>
 <p>Choose one source each. Locate the claim in its original setting. Give the other reader a chance to correct your summary before you respond.</p>
 ${sides.map((s,i)=>`<section><h3>${i+1}. ${voice(s)}</h3>
 <p>${citationText(s.trace.context)}</p>
 <p><strong>Limit of the comparison</strong> &nbsp; ${citationText(s.trace.limit)}</p></section>`).join('')}
 <h2>Leave room for revision <small>5 minutes</small></h2>
 <p>${citationText(test)}</p>
 <p>Name one point that would change your reading. Leave unresolved questions open. No one needs to disclose a personal judgment or hand in notes.</p>
 <p class="small">For the replies and linked editions, visit ${link(path(t)+'#debate','veymont.io'+path(t))}. Bring a disputed attribution to the leader with its exact source location. Keep private conversations out of the report.</p>
 </div></article>`);
}
function sources(){
 return render('Historical sources and debate standards',`${trail}<p class="eyebrow">The debate hall</p>
 <h1>Historical sources</h1>
 <p class="lead">Follow both arguments back to the KJV and to the historical texts. A writer may support one step in an argument and disagree with the next.</p>
 <p>Use the King James Bible for Scripture. The historical links open other sites. Editions may use different wording or numbering. Check the named section and its surrounding argument.</p>
 <nav class="hall-links" aria-label="Source index">${tutorials.map((t,i)=>link('#'+t.slug,topicNames[i])).join('')}${rules}</nav>
 <div class="hall-sources">${tutorials.map(t=>`<article id="${t.slug}"><h2>${link(path(t)+'#debate',t.title)}</h2>
 ${t.debate.sides.map((s,i)=>`<section><h3>${link(path(t)+'#case-'+(i+1),s.title)}</h3>
 <p>${voice(s)}</p><p>${citationText(s.trace.context)}</p>
 <p><strong>Limit of the comparison</strong> &nbsp; ${citationText(s.trace.limit)}</p></section>`).join('')}
 <nav class="hall-links">${link(path(t)+'/guide','Group guide')}${report(t,'Report a source error')}</nav></article>`).join('')}</div>
 <section id="review" tabindex="-1"><p class="eyebrow">Editorial standards</p>
 <h2>Review and corrections</h2>
 <p>The cases are original exercises. The cited sections have had an initial source check for this edition. Independent readers still need to assess the historical claims and how fairly each position is presented.</p>
 <ol>
 <li><strong>Check the claim.</strong> Read the passage in context. Separate the words of Scripture, the historical writer’s argument and the conclusion drawn in the case.</li>
 <li><strong>Check the representation.</strong> Ask someone familiar with the position to restate it and identify a missing qualification. Give each side the same chance to challenge its summary.</li>
 <li><strong>Suggest a correction.</strong> Give the operator of this independent copy the question and page address. Give the case number, disputed sentence, work, edition and section. Propose replacement wording and explain how the source supports it. Omit names, contact details and private writing.</li>
 <li><strong>Review the result.</strong> Keep a local correction log with the old and new readings, evidence, date and reviewer decision. This independent copy has no online editorial service.</li>
 </ol>
 <h2>Conduct and moderation</h2>
 <p>There is no public posting here. Group leaders should make participation voluntary, give each case equal time and allow a reader to pass. Ask permission before attributing another person’s words. Keep notebooks and personal experiences private.</p>
 <p>Address the claim and give evidence. A leader should interrupt personal accusations, pressure to disclose beliefs, ridicule or repeated interruptions. Invite a fair restatement. End the exchange if the conduct continues or if anyone is threatened.</p>
 <p>Before opening any public discussion, Veymont must name moderators, review submissions before they appear, provide a reporting route and offer review by a different moderator. Withhold threats, harassment, private details, sales appeals and spam. A disagreement over doctrine alone is no reason to exclude a case.</p>
 <p>${link('/questions','Return to the debate hall')}</p></section>`);
}
export function debatePage(route,writing){
 if(route==='/questions')return index();
 if(route==='/questions/sources')return sources();
 const match=/^\/questions\/([a-z-]+)(\/guide)?$/.exec(route);
 const t=match&&tutorials.find(x=>x.slug===match[1]);
 return t?(match[2]?guide(t):study(t,writing)):null;
}
