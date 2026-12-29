import {extended,paperNumber,studyItems,feedback} from './rigor.mjs';
import {books} from '../.local/data.mjs';
import {foundationChecks} from './foundations-checks.mjs';
import {higherStudies} from './higher-studies.mjs';

const root='/curriculum';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const href=(url,t,cl='')=>`<a class="${cl}" href="${esc(url)}">${esc(t)}</a>`;
const roman=['','I','II','III'];
const awards=['','Diploma in Biblical Studies and Ministry','Advanced Diploma in Biblical Exposition','Diploma in Independent Biblical Research'];
const blurb=['','Read all 1,189 chapters. Study the twelve departments in order or begin anywhere. Apply the text to six ministry situations.','Trace a Hebrew or Greek argument, examine the history of the King James Bible and teach a passage to two different audiences.','Test a new interpretation against the evidence. Work through primary sources, exceptions and competing explanations.'];
const aim=['','Four years at your own pace','Six advanced seminars','Three research studies'];
const finalPrompts=['',
 'A new believer asks what it means to believe on the Lord Jesus Christ. Trace the question in Acts 16, follow the argument in Romans 4 and address the difficulty in James 2. Explain one application and one possible misunderstanding.',
 'Choose a passage used in both Testaments. Identify the speakers, trace what the later writer quotes, examine the Hebrew and Greek wording with the course tools and defend your reading against a well-supported objection.',
 'Propose a question that can be answered from a defined set of passages or historical witnesses. Document your selection method, hold back test cases, publish your evidence table within the paper and report what changed when you tested the strongest contrary explanation.'];
export const studies=[...foundationChecks,...higherStudies.map((item,i)=>({...item,id:i<6?'seminar-'+(i+1):'research-'+(i-5)}))];
const index=new Map(studies.map(s=>[s.id,s]));
const slug=s=>root+'/study/'+s.id;
const questionPath=id=>root+'/check/'+id;
const levelPath=n=>root+'/level/'+n;
const term=i=>root+'/'+(Math.floor((i-1)/3)+1)+'/'+((i-1)%3+1);
const examLink=(id,text='Open examination')=>`<a data-ia-link="${id}" href="${questionPath(id)}">${text}</a>`;
const result=id=>`<span class="ia-status" data-ia-result="${id}">Not yet taken</span>`;
const subjects=n=>studies.filter(s=>s.level===n);
const matches=Object.fromEntries(books.map(b=>[b.name.toLowerCase(),b]));
function passage(s){
 const match=/^(.+?) (\d+)(?::(\d+))?/.exec(s);
 const book=match&&matches[match[1].toLowerCase().replace(/^psalm$/,'psalms')];
 if(!book||+match[2]<1||+match[2]>book.chapters)return esc(s);
 return `<a href="/bible/${book.id}/${match[2]}${match[3]?'#v'+match[3]:''}" target="_blank" rel="noopener">${esc(s)}</a>`;
}
export function independentPaths(){
 return [1,2,3].map(levelPath).concat(studies.map(slug));
}
function steps(){
 return `<ol class="ia-steps">${[1,2,3].map(n=>`<li><div class="ia-numeral" aria-hidden="true">${roman[n]}</div><div>
 <span class="eyebrow">Level ${roman[n]} &nbsp; · &nbsp; ${aim[n]}</span><h2>${href(levelPath(n),awards[n])}</h2><p>${blurb[n]}</p>
 <div class="ia-row"><span data-ia-progress="${n}">Study independently</span>${href(levelPath(n),'View level '+roman[n])}</div></div></li>`).join('')}</ol>`;
}
const rules=`<p>All examinations are open-book. Use your KJV and course materials freely. Earn at least <strong>90% on each exam</strong>. Start over as often as you like. Your best score stands. No timed sittings, essays, meetings or endorsements are required.</p>`;
const room=`<a href="https://veymont.io/reading-room">Scholars’ Reading Room</a>`;
export function pathway(){
 return `<p class="eyebrow">Veymont &nbsp; · &nbsp; Independent study</p><h1>Independent Bible studies</h1>
 <p class="lead">Begin with a whole-Bible education. Continue into advanced exposition and independent research. Every lesson is free and open from the start.</p>
 <div class="actions"><a class="primary" data-ia-next href="/curriculum/1/1">Begin your studies</a>${href(root+'/awards','My diplomas & transcript')}</div>
 ${steps()}<h2>How to earn a diploma</h2>${rules}<p>Each level builds on the previous award. Finish privately, then download or print your diploma here. A final paper is optional at every level. Read student work in the ${room}.</p>
 <p class="small">These are nondegree records of independent study. They confer no academic credit, accreditation, ministry appointment or ordination.</p>`;
}
function paper(n){
 return `<details class="ia-paper" id="paper"><summary>Optional final paper</summary>
 <p>${finalPrompts[n]}</p><p>Use this prompt or develop your own question. Include a title, passages and sources. Nothing you type counts toward a score or goes online automatically.</p>
 <label for="ia-paper">My private manuscript</label><textarea rows="12" id="ia-paper" data-level="${n}" autocomplete="off" spellcheck="true"></textarea>
 <p class="small" id="ia-size"></p><div class="actions"><button class="primary" type="button" id="ia-save">Save on this device</button><button class="text-button" type="button" id="ia-export">Download text</button></div><p role="status" id="ia-paper-note"></p>
 <p class="small">Use a private notebook backup before switching devices. After graduation, you may import a copy into the Reading Room for review. Including a paper is always your decision.</p></details>`;
}
function group(items){
 return `<ol class="ia-list">${items.map(s=>`<li><h3>${href(slug(s),s.title)}</h3>
 <p>${esc(s.intro)}</p><div class="ia-row">${s.id.startsWith('dept-')?href(term(+s.id.split('-')[1]),'Term readings'):`<span data-ia-read="${s.id}">Study pending</span>`}${examLink(s.id,'Examination')} ${result(s.id)}</div></li>`).join('')}</ol>`;
}
export function openLevel(n){
 const items=subjects(n);
 return `<p class="eyebrow">Level ${roman[n]} &nbsp; · &nbsp; ${aim[n]}</p><h1>${awards[n]}</h1><p class="lead">${blurb[n]}</p>
 <div class="ia-guide"><p data-ia-progress="${n}"></p><div class="actions"><a class="primary" data-ia-next="${n}" href="${n===1?root+'/1/1':slug(items[0])}">Continue this level</a>${href(root+'/awards#level-'+n,'My requirements')}</div></div>
 <p>${n===1?'Mark the 144 weekly readings, study the six cases and pass the twelve department checks, six case exams, four annual exams and comprehensive final.':'Read and mark each study, then pass each examination and the combined final. You can study now. Your diploma also requires Level '+roman[n-1]+'.'} Writing is optional.</p>
 <p class="small">Open book &nbsp; · &nbsp; 90% on every examination &nbsp; · &nbsp; Unlimited retakes</p>
 ${n===1?`<h2>Four years of Bible study</h2><p>${href('/curriculum#years','See all four years')} &nbsp; · &nbsp; ${href('/curriculum/record','Annual exams & reading record')}</p>
 <h2>Department examinations</h2>${group(items.slice(0,12))}<h2>Six ministry cases</h2><p>Practise making decisions in fictional situations. No placement or partner is needed.</p>${group(items.slice(12))}`:'<h2>Studies and examinations</h2>'+group(items)}
 <h2>Final examination</h2><p>${n===1?`<a data-exam-link="5" href="/curriculum/final">Comprehensive examination</a> <span data-score="5"></span>`:examLink('final-'+n,'Level '+roman[n]+' final')+' '+result('final-'+n)}</p>
 ${paper(n)}<div class="actions">${href(root+'/awards','View diploma requirements')}${n<3?href(levelPath(n+1),'Explore Level '+roman[n+1]):room}</div>`;
}
function unit(s){
 const siblings=subjects(s.level),i=siblings.indexOf(s),isDept=s.id.startsWith('dept-');
 return `<p class="eyebrow">Level ${roman[s.level]} &nbsp; · &nbsp; ${isDept?'Department '+(i+1):s.level===1?'Ministry case '+(i-11):'Study '+(i+1)+' of '+siblings.length}</p>
 <h1>${esc(s.title)}</h1><p class="lead">${esc(s.intro)}</p>
 ${isDept?`<p>Study the ${href(term(i+1),'twelve-week term')} alongside this review.</p>`:''}
 <nav class="ia-outline" aria-label="Contents">${s.lessons.map((l,k)=>href('#section-'+k,l.title)).join('')}${href('#test','Examination')}</nav>
 ${s.lessons.map((l,k)=>`<section id="section-${k}" class="ia-lesson"><h2>${esc(l.title)}</h2>
 ${l.refs?.length?`<p class="ia-refs">${l.refs.map(passage).join(' &nbsp; · &nbsp; ')}</p>`:''}
 ${l.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}</section>`).join('')}
 <section id="test" class="ia-guide">${isDept?'':`<label><input type="checkbox" data-ia-done="${s.id}"> I studied all sections and checked the evidence.</label>`}
 <h2>Open-book examination</h2><p>${s.level===1?'9 of 10':'18 of 20'} correct to pass. Each retake starts at question one. ${result(s.id)}</p>
 <div class="actions">${examLink(s.id)} ${siblings[i+1]?href(slug(siblings[i+1]),'Next study'):href(levelPath(s.level),'Return to this level')}</div></section>`;
}
function record(){
 return `<p class="eyebrow">Veymont &nbsp; · &nbsp; Independent study</p><h1>My diplomas & transcript</h1>
 <p><a href="/my-study/portal">Student portal · Exam history and review</a></p>
 <p>Every assessment is open-book. A pass means at least 90% on that examination. You can retake any paper from the beginning. The highest score counts. All writing and uploads are optional.</p>
 <p>When you finish a level, enter the name you want on your diploma. Preview it here, download the PDF or print another copy at any time. Your name stays on this device.</p>
 <div class="ia-actions actions"><button class="primary" type="button" id="ia-transcript">Print transcript</button>${href('/notebook#backup','Back up my record')}</div>
 <p class="small">Your progress is saved here. On the hosted school you can opt into diploma sync in <a href="/my-study">My Study</a>. A private notebook backup carries your work to another device. Do not share a backup or leave your record on a shared computer.</p>
 ${[1,2,3].map(n=>`<section class="ia-award" id="level-${n}"><p class="eyebrow">Level ${roman[n]}</p><h2>${href(levelPath(n),awards[n])}</h2>
 <div data-ia-award="${n}"><p>Checking the record on this device…</p></div>
 <details class="ia-sheet"><summary>Scores and remaining requirements</summary><ul class="ia-lines" data-ia-lines="${n}"></ul></details>
 <div class="ia-actions"><p>${href(levelPath(n)+'#paper','Optional final paper')}</p></div></section>`).join('')}
 <p class="small">Nondegree, self-directed study. Readings are self-reported, examinations are automatically scored and optional papers carry no marks. The school does not verify the identity or ministry practice of the student.</p>
 <details class="fm-delete ia-actions"><summary>Clear independent studies</summary><p>Remove additional study marks, scores, awards and optional final drafts from this browser. Your separate four-year record stays intact.</p><button type="button" id="ia-clear">Clear independent studies</button></details>`;
}


// Keep the original shuffle and window for pre-existing drafts.
function shuffled(values,seed){
 const a=values.slice();
 let x=seed>>>0;
 for(let i=a.length-1;i>0;i--){
  x=(Math.imul(1664525,x)+1013904223)>>>0;
  const j=Math.floor((x/4294967296)*(i+1));
  [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
function specification(id){
 const s=index.get(id);
 if(s)return {title:s.title,level:s.level,source:[s],take:s.level===1?10:20};
 if(id!=='final-2'&&id!=='final-3')return null;
 const level=Number(id.at(-1));
 return {title:'Level '+roman[level]+' final examination',level,source:subjects(level),take:level===2?5:10};
}
function itemsFor(spec,form){
 if(extended(form))return studyItems(spec,form);
 const items=[];
 spec.source.forEach((s,k)=>{
  const bank=s.questions;
  const start=(form*Math.max(1,Math.floor(spec.take/2))+k)%bank.length;
  const order=shuffled(bank,1999+studies.indexOf(s)*331);
  for(let n=0;n<spec.take;n++){
   const row=order[(start+n)%bank.length];
   const [prompt,correct,a,b,c,why]=row;
   const choices=shuffled([correct,a,b,c],Math.imul(2654435761,11+form*37+k*29+n));
   const lesson=Math.floor(bank.indexOf(row)/(s.level===1?5:8));
   items.push({s,prompt,answer:choices.indexOf(correct),choices,why,study:s.id,unit:slug(s)+'#section-'+lesson,title:s.lessons[lesson].title});
  }
 });
 return shuffled(items,Math.imul(2246822519,form+31));
}
export function gradeStudy(data){
 const {study,form,answers}=data||{},spec=specification(study);
 if(!spec||!Number.isSafeInteger(form)||form<0||(form>999999&&!extended(form))||!Array.isArray(answers)||answers.length!==spec.source.length*spec.take||Array.from(answers).some(a=>!Number.isInteger(a)||a<0||a>3))return null;
 const items=itemsFor(spec,form);
 if(items.some((q,i)=>answers[i]>=q.choices.length))return null;
 const review=items.map((q,i)=>feedback(q,answers[i]));
 const score=review.filter(q=>q.ok).length;
 return {review,score,total:review.length,passed:score*10>=review.length*9};
}
function exam(id,spec,form){
 const items=itemsFor(spec,form);
 return `<p class="eyebrow">Level ${roman[spec.level]} &nbsp; · &nbsp; Open book</p><h1>${esc(spec.title)}</h1>
 <p>Choose one answer per question. You need ${Math.ceil(items.length*.9)} of ${items.length} correct (90%). Use your King James Bible and lessons. There is no time limit. Retakes draw a new paper. Some questions may recur. Your answers stay in this browser until you submit them for marking.</p>
 <div class="ia-tools"><a href="/bible" target="_blank" rel="noopener">Open KJV</a><a href="${spec.source.length===1?slug(spec.source[0]):levelPath(spec.level)}" target="_blank" rel="noopener">Consult lessons</a><button type="button" id="ia-restart" class="text-button">Start over</button></div>
 <p data-ia-result="${id}"></p>
 <form id="ia-exam" data-id="${id}" data-form="${form}" autocomplete="off">
 <p id="ia-count" aria-live="polite"></p>
 ${items.map((q,n)=>`<fieldset><legend><b>${n+1}.</b> ${esc(q.prompt)}</legend>
 <a class="ia-study-link" href="${esc(q.source?.url||q.unit)}" target="_blank" rel="noopener">${esc(q.source?.text||q.title)} · ${q.source?'Open passage':'Study notes'}</a>
 ${q.choices.map((a,j)=>`<label><input type="radio" name="q${n}" value="${j}" required> <span>${esc(a)}</span></label>`).join('')}
 <div class="fm-feedback" hidden></div></fieldset>`).join('')}
 <button type="submit" class="primary">Mark examination</button></form>
 <section id="ia-result" hidden tabindex="-1" aria-live="polite"></section>`;
}
export function independentPage(path,url){
 const m=path.match(/^\/curriculum\/(level|check|study)\/([a-z0-9-]+)$/);
 let title,body,level;
 if(path===root+'/awards'){
  title='My diplomas and transcript';body=record();
 }else if(m){
  const [,section,id]=m;
  if(section==='level'&&/^[123]$/.test(id)){
   title=awards[Number(id)];body=openLevel(Number(id));
  }else if(section==='study'&&index.has(id)){
   const s=index.get(id);title=s.title+' · Level '+roman[s.level];level=s.level;body=unit(s);
  }else if(section==='check'){
   const spec=specification(id);if(!spec)return null;
   const q=url.searchParams.get('form');
   level=spec.level;title=spec.title+' · Examination';body=exam(id,spec,paperNumber(q,999999));
  }
 }
 if(!title)return null;
 return {title,section:'Courses',cls:'narrow four-year',description:title+' at Veymont. Free independent King James Bible study and open-book assessment.',
 body:`<article id="four-year"><nav class="crumb fm-nav" aria-label="Independent study">${href(root,'Curriculum')}${level?href(levelPath(level),'Level '+roman[level]):''}${path===root+'/awards'?'':href(root+'/awards','My diplomas')}</nav>
 ${body}<p class="fm-privacy small">On the hosted school, <a href="/my-study">My Study</a> offers optional diploma progress sync. Drafts and private papers stay in this browser. ${href('/notebook#backup','Save a notebook backup')} before clearing data or moving devices.</p>
 <p role="status" id="fm-status" class="small"></p><p role="status" id="ia-message" class="small"></p><noscript>Enable JavaScript for saved progress, assessments and diplomas.</noscript></article>`};
}

