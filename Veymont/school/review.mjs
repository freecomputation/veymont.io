import {studies} from './independent.mjs';
import {studyItems,feedback} from './rigor.mjs';
import {books} from '../.local/data.mjs';

const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const index=new Map(studies.map(s=>[s.id,s]));
const root='/my-study/portal';
const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
function passage(ref){
 const [,name,c,v]=/^(.+?) (\d+)(?::(\d+))?/.exec(ref)||[];
 const book=books.find(b=>b.name.toLowerCase()===(name==='Psalm'?'Psalms':name)?.toLowerCase());
 return book?{text:ref,url:'/bible/'+book.id+'/'+c+(v?'#v'+v:'')}:null;
}

export function reviewPanel(){
 return `<div class="review-panel" id="review-plan" data-review-subjects="${esc(JSON.stringify(studies.map(s=>[s.id,s.title])))}">
 <p class="eyebrow">A little at a time</p><h3>Keep earlier learning in view</h3>
 <p>Take four open-book practice questions, drawn from the school’s existing studies. Revisit a subject after a day, a week and a month. Practice is optional and carries no diploma marks.</p>
 <p id="review-summary" role="status">Your review schedule stays in this browser.</p>
 <div class="review-actions actions" id="review-go"></div>
 <ol class="review-topics portal-list" id="review-due"></ol>
 <details class="review-settings"><summary>Review settings and subjects</summary>
 <label class="review-option"><input type="checkbox" id="review-enable"> Keep a review schedule on this browser</label>
 <p class="small">Use the examination results saved here to suggest subjects. A pause in My Study also pauses review saving. Your schedule travels in a private notebook backup; it is not part of account sync.</p>
 <label for="review-subject">Choose a subject to practise</label>
 <div class="review-picker"><select id="review-subject">${studies.map(s=>`<option value="${s.id}">${esc(s.title)}</option>`).join('')}</select><button class="text-button" type="button" id="review-practise">Open four questions</button></div>
 <details class="review-reset"><summary>Clear this review schedule</summary><p>This removes only practice dates and results. Your coursework, examination scores and diplomas stay in their existing records.</p><button type="button" class="text-button" id="review-clear">Clear review schedule</button></details>
 </details></div>`;
}

export function reviewQuestions(topics,round){
 if(!Array.isArray(topics)||!topics.length||topics.length>4||new Set(topics).size!==topics.length||topics.some(id=>!index.has(id))||!Number.isInteger(round)||round<0||round>999998)return null;
 const items=[];
 for(let n=0;n<topics.length;n++){
  const s=index.get(topics[n]),take=Math.floor(4/topics.length)+(n<4%topics.length?1:0);
  // A full six-question sample keeps the rigorous bank's analytical and
  // passage quotas intact. Practice then takes only its small allocation.
  const pool=studyItems({source:[s],take:6},1000001+round);
  for(const q of pool.slice(0,take)){
   const lesson=Number(q.unit?.match(/#section-(\d+)$/)?.[1]);
   const refs=q.source?[q.source]:(s.lessons[Number.isInteger(lesson)?lesson:0]?.refs||[]).map(passage).filter(Boolean);
   items.push({prompt:q.prompt,choices:q.choices,answer:q.answer,study:s.id,title:s.title,
    refs,unit:q.practice||q.unit,feedback:q.choices.map((_,choice)=>feedback(q,choice).why)});
  }
 }
 return items;
}

export function reviewPage(url){
 if(!url?.searchParams.has('review'))return null;
 const topics=url.searchParams.get('review').split(','),raw=url.searchParams.get('round')||'0';
 const round=/^\d{1,6}$/.test(raw)?Number(raw):-1,items=reviewQuestions(topics,round);
 if(!items)return {section:'My Study',cls:'narrow scholar-review',title:'Choose a review',body:`<p class="eyebrow">Optional practice</p><h1>Choose a subject to review</h1><p>This review link is incomplete. Open your portal to choose a subject or begin the questions due today.</p><a class="primary" href="${root}#review">Return to review</a>`};
 const paper={version:1,topics,round,items};
 return {section:'My Study',cls:'narrow four-year scholar-review',title:'A short review',body:`
 <nav class="crumb" aria-label="Study review"><a href="${root}">Student portal</a><a href="${root}#review">My review schedule</a></nav>
 <header class="review-opening"><p class="eyebrow">Four questions &nbsp; · &nbsp; Open book</p><h1>A short review</h1><p class="lead">Return to the passage. Notice what it says, weigh the alternatives, and check your reasoning.</p>
 <p>${topics.map(id=>esc(index.get(id).title)).join(' &nbsp; · &nbsp; ')}</p></header>
 <p class="small">This is optional practice. It does not award or change examination marks. The explanations appear after you check your answers.</p>
 <p id="review-status" role="status"></p>
 <form id="review-practice" data-paper="${esc(JSON.stringify(paper))}" autocomplete="off">
 ${items.map((q,n)=>`<fieldset class="review-question"><legend><b>${n+1}.</b> ${esc(q.prompt)}</legend>
 <p class="review-evidence small">${q.refs.map(r=>link(r.url,r.text)).join(' &nbsp; · &nbsp; ')} &nbsp; · &nbsp; ${link(q.unit,'Study notes')}</p>
 ${q.choices.map((choice,k)=>`<label><input type="radio" required name="review-${n}" value="${k}"><span>${esc(choice)}</span></label>`).join('')}
 <div class="fm-feedback review-feedback" id="review-feedback-${n}" hidden></div></fieldset>`).join('')}
 <button class="primary" type="submit" id="review-mark" disabled>Check my answers</button></form>
 <section class="review-result ia-guide" id="review-result" tabindex="-1" hidden aria-live="polite"></section>
 <p class="small">Readings open in another tab so your current answers stay here. An unfinished practice is kept only on this page. Close it whenever you wish, or choose another subject in the portal.</p>
 <noscript>Enable JavaScript to check these practice questions. You can still open every reading and study note.</noscript>`};
}
