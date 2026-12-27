import {citationText} from './margins.mjs';
import {themes,books} from '../.local/data.mjs';
import {words} from './reading.mjs';
import {watchBeside} from './media.mjs';

const safe=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const route=t=>'/topics/'+t.slug;
const render=(title,body,cls='narrow prose')=>({title,body,cls,section:'Courses'});
const link=(url,t)=>`<a href="${url}">${safe(t)}</a>`;
const trail='<a href="/courses">Courses</a> &nbsp; / &nbsp; <a href="/topics">Topical courses</a>';
function reference(key){
 const [id,c,vs]=key.split('/'),[a,b=a]=vs.split('-').map(Number);
 const name=id==='psalms'?'Psalm':books.find(x=>x.id===id).name;
 return {id,c,a,b,ref:name+' '+c+':'+vs.replace('-','–'),url:'/bible/'+id+'/'+c+'#v'+a};
}
function studyGroup(t,lesson,k){
 const seminar=lesson.seminar;
 if(!seminar)return '';
 const {method,example,objection,review,sources=[]}=seminar;
 const offset=+k-4;
 const earlier=+k%4===0?`<details class="review-notes" data-review="topic-${t.slug}-" data-offset="${offset}">
 <summary>Bring this unit’s lessons together</summary><p>Compare your earlier conclusions with today’s evidence. You can return to any reading, even if you haven’t written a note.</p>
 ${t.lessons.slice(offset,+k-1).map((l,i)=>`<article><h3>${link(route(t)+'/'+(offset+i+1),l.title)}</h3>
 <div id="answer-${i+1}"><p>Open the lesson to review the question.</p></div></article>`).join('')}</details>`:'';
 const sourcesHTML=sources.length?`<section class="topic-sources"><h3>Read the sources</h3><ul>${sources.map(([name,url,guide])=>{
  const address=new URL(url);
  const href=address.origin==='https://veymont.io'?address.pathname+address.search+address.hash:url;
  return `<li><a href="${safe(href)}" rel="noreferrer">${safe(name)}</a><p>${citationText(guide)}</p></li>`;
 }).join('')}</ul></section>`:'';
 return `<section class="topic-practice"><h2>Try the method</h2><p>${citationText(method)}</p>
 ${sourcesHTML}
 <details><summary>Consider an objection</summary><p>${citationText(objection)}</p></details>
 <details><summary>Read a worked example</summary><p>${citationText(example)}</p></details>
 ${earlier}<p class="topic-review"><strong>Check your reading</strong> &nbsp; ${citationText(review)}</p></section>`;
}
function listCourses(courses){
 return `<div class="theme-list">${courses.map((t,i)=>`<article><p class="eyebrow">${t.subject?safe(t.subject):'Course '+String(i+1).padStart(2,'0')}</p><h2>${link(route(t),t.title)}</h2><p>${safe(t.lead)}</p>${link(route(t),'View four lessons')}</article>`).join('')}</div>`;
}
function outline(t){
 return `<p class="crumb">${trail}</p>${t.subject?`<p class="eyebrow">${link('/courses#subject-'+t.slug,t.subject)}</p>`:''}<h1>${safe(t.title)}</h1>
 <p class="lead">${safe(t.lead)}</p>
 <p>Plan four sittings. Read both passages before looking at the commentary. Keep a verse beside each conclusion so that you can check your reasoning in the final lesson.</p>
 ${t.subject?'<p>Try each method before opening the example. The fourth lesson brings your notes back to the page. You may also work on paper.</p>':''}
 <div id="topic-outline" data-topic="${t.slug}">${t.lessons.map((l,i)=>`<a class="screen-row" href="${route(t)}/${i+1}"><span>${i+1}. ${safe(l.title)}<small>${l.refs.map(r=>reference(r).ref).join(' &nbsp; · &nbsp; ')}</small></span><span id="topic-mark-${i+1}"></span></a>`).join('')}</div>
 <div class="actions"><a class="primary" id="topic-next" href="${route(t)}/1">Begin the course</a><a href="/notebook">Review my notes</a></div>`;
}

const levels=['Foundations','Intermediate','Advanced','Research'];
const aims=['Observe who is speaking and what each passage says.','Compare the readings and trace a line of reasoning.','Test an objection and weigh a second source.','Form a claim, document it and revise it against the evidence.'];
function subjectsHTML(){
 return `<section id="subjects" class="term-catalogue" data-academic>
 <p class="eyebrow">Theology and ministry</p><h2>Academic subjects</h2>
 <p>Each course has four units of four lessons. Start anywhere. You can follow a weekly plan or set your own pace.</p>
 <div class="term-list">${themes.filter(t=>t.term).map(t=>`<article>
 <h3>${link(route(t),t.subject)}</h3><p>${safe(t.term.goal)}</p>
 <a class="term-start" href="${route(t)}" data-resume="${t.term.id}" data-slug="${t.slug}">Course outline</a>
 </article>`).join('')}</div>
 <p class="small">Prefer a shorter study? Try one of the <a href="/courses#subjects">eleven subject introductions</a>.</p></section>`;
}
function historical(t){
 const [title,url,task]=t.term.reading;
 return `<div class="term-witness"><h3>Read a historical witness</h3>
 <a href="${safe(url)}" rel="noreferrer">${safe(title)}</a><p>${citationText(task)}</p>
 <p class="small">Use your KJV for Scripture. Record the writer’s interpretation separately. If you cannot open this edition, consult the same section in another edition and note the translator.</p></div>`;
}
function outlineTerm(t){
 const base=route(t);
 return `<article class="term" data-academic="${t.term.id}" data-slug="${t.slug}">
 <p class="crumb">${trail} &nbsp; / &nbsp; <a href="/topics#subjects">Academic subjects</a></p>
 <p class="eyebrow">King James Bible &nbsp; · &nbsp; 16 lessons</p>
 <h1>${safe(t.subject)}</h1><p class="lead">${safe(t.term.goal)}</p>
 <div class="term-head"><div><p id="term-count">Four units · Examination · Research paper</p>
 <progress id="term-meter" aria-label="Subject lessons completed" max="16" value="0"></progress></div>
 <a class="primary" id="topic-next" href="${base}/1">Begin the course</a></div>
 <nav class="term-nav" aria-label="Course sections"><a href="#schedule">Schedule</a>${link(base+'/exam','Examination')}${link(base+'/paper','Research paper')}${link('/courses#subject-'+t.slug,'Introduction')}</nav>
 <details id="schedule"><summary>Plan your study weeks</summary>
 <p>Choose a first day and a pace. Dates appear beside the lessons below. Allow a further week for the exam and paper. The plan stays in this browser. Changing it keeps your work.</p>
 <div class="term-planner"><label>First day<input id="term-date" type="date" min="1900-01-01" max="9998-12-31"></label>
 <label>Lessons each week<select id="term-pace"><option value="1">One · 16 weeks</option><option value="2">Two · 8 weeks</option><option value="4">Four · 4 weeks</option></select></label>
 <button class="primary" id="term-plan" type="button">Set schedule</button>
 <button type="button" class="text-button" id="term-clear" hidden>Clear dates</button></div>
 <p class="small" id="plan-status" role="status"></p></details>
 <p id="term-target" class="small"></p><p class="small" id="term-status" role="status"></p>
 <div id="topic-outline" data-size="16" data-topic="${t.slug}">
 ${t.term.units.map((name,j)=>`<section class="term-unit" id="unit-${j+1}">
 <p class="eyebrow">Unit ${j+1} &nbsp; · &nbsp; ${levels[j]}</p>
 <h2>${safe(name)}</h2><p>${j===0?safe(t.lead):aims[j]}</p>
 ${t.lessons.slice(4*j,4*j+4).map((l,i)=>{
  const n=j*4+i+1;
  return `<a class="screen-row" href="${base}/${n}"><span>${n}. ${safe(l.title)}<small>${l.refs.map(r=>reference(r).ref).join(' &nbsp; · &nbsp; ')}</small><small id="due-${n}"></small></span><span class="term-marks"><span id="done-${n}"></span><span id="topic-mark-${n}"></span></span></a>`
 }).join('')}</section>`).join('')}</div>
 <section class="term-unit"><p class="eyebrow">Final work</p><h2>Examination and paper</h2>
 <p>Answer eight questions and review each explanation. A score of six or more meets the exam requirement. You may try again. Complete the paper using the checklist for your subject.</p>
 ${historical(t)}
 <a class="screen-row" href="${base}/exam"><span>Examination<small>Two questions from each unit</small></span><span id="term-best"></span></a>
 <a class="screen-row" href="${base}/paper"><span>Research paper<small>${safe(t.term.paper.title)}</small></span><span id="term-paper"></span></a>
 <p class="small">Complete all sixteen lessons, the exam and the paper to print a personal certificate. Your <a href="/my-stats#transcript">transcript</a> records independent study. Veymont awards no academic credit.</p></section>
 <details class="term-pilot"><summary>Review this course with a pastor or student</summary>
 <p>Choose a lesson from each unit. Read the two passages independently before comparing your conclusions. Which step in the example needs more evidence? Can the other reader restate the objection fairly?</p>
 <p>Trace one claim to its cited edition, chapter or paragraph. Record the exact wording that needs attention, the source location and a possible revision. Report errors to the operator of your copy. Keep names, marks and private responses out of the report.</p></details>
 <nav class="actions"><a href="/notebook">Review my notes</a><a href="/topics#subjects">All subjects</a></nav></article>`;
}
function assessmentHeader(t){
 return `<p class="crumb">${trail} &nbsp; / &nbsp; ${link(route(t),t.subject)}</p><p class="eyebrow">${safe(t.subject)} &nbsp; · &nbsp; Independent study</p>`;
}
function exam(t){
 const base=route(t);
 return render('Examination',`<article class="term" data-academic="${t.term.id}">
 ${assessmentHeader(t)}<h1>Examination</h1>
 <p class="lead">Choose one answer for each question. Check your reasoning against the readings. Six correct answers out of eight meet the course requirement.</p>
 <p class="small">You can retake this exam. Only the highest total goes on your study record. Individual answers stay on this page.</p>
 <p id="term-best"></p>
 <noscript>Enable JavaScript to check answers. You can still work through the questions on paper.</noscript>
 <div id="term-exam">${t.term.exam.map(({q,answers},i)=>{
  const unit=Math.floor(i/2);
  const order=[0,1,2].map(n=>(n+[1,2,0,1,0,2,2,1][i]+t.term.id)%3);
  return `${i%2===0?' <h2>'+levels[unit]+'</h2>':''}
  <fieldset><legend>${i+1}. ${safe(q)}</legend>${order.map((k,j)=>`<label><input type="radio" name="choice-${i}" value="${j}"${k===0?' data-key':''}><span>${safe(answers[k][0])}<span class="term-reason" hidden>${safe(answers[k][1])}</span></span></label>`).join('')}
  <p class="small" hidden>${link(base+'#unit-'+(unit+1),'Revisit '+t.term.units[unit])}</p></fieldset>`
 }).join('')}</div>
 <p tabindex="-1" id="term-result" role="status"></p>
 <p class="small" id="term-status" role="status"></p>
 <div class="actions"><button type="button" class="primary" id="term-grade">Check my answers</button>
 <button type="button" class="text-button" id="term-retry" hidden>Try again</button>
 ${link(base+'/paper','Research paper')}${link(base,'Course outline')}</div></article>`);
}
function finish(slot){
 return `<div class="term-finish">
 <button type="button" class="primary" id="term-submit" data-slot="${slot}">${slot===18?'Record my paper':'Mark lesson complete'}</button>
 <p class="small" id="term-status" role="status"></p>
 <p class="small">Your writing stays in this browser. Back up your progress and writing in My Notebook.</p>
 </div>`;
}
function paper(t,writing,paperLibrary){
 const {title,task,criteria}=t.term.paper;
 return render('Research paper',`<article class="term" data-academic="${t.term.id}">
 ${assessmentHeader(t)}<h1>${safe(title)}</h1><p class="lead">${citationText(task)}</p>
 ${historical(t)}
 <h2>Prepare your argument</h2>
 <p>Write at least 600 words. Give full references for two distinct KJV verses, such as John 1:1 and John 1:14. Compare one historical witness from the course with your argument, identifying the work, edition and section. Explain an objection and show what it changes.</p>
 <p>Only the length and references are checked automatically. Use the checklist to assess your reasoning. Recording the paper keeps it private.</p>
 ${writing('topic-'+t.slug+'-paper',t.subject+' · '+title,'State your conclusion and show how the evidence led you there.',600,paperLibrary())}
 <fieldset id="term-criteria"><legend>Review your paper</legend>
 ${[...criteria,'I identified a historical source and weighed its evidence.'].map(c=>`<label><input type="checkbox"><span>${safe(c)}</span></label>`).join('')}</fieldset>
 ${finish(18)}</section>
 <nav class="actions">${link(route(t),'Course outline')}${link(route(t)+'/exam','Examination')}${link('/my-stats#transcript','My transcript')}${link('/notebook#collection','Make a study collection')}</nav></article>`);
}
export async function topics(path,writing,asset,gb,paperLibrary){
 if(path==='/topics')return render('Topical courses',`<p class="crumb"><a href="/courses">Courses</a></p><p class="eyebrow">Independent studies</p><h1>Topical courses</h1>
 <p class="lead">Choose a subject for a full term or follow a single theme through four short lessons. Every reading is open.</p>
 <nav class="term-nav" aria-label="Choose a course list"><a href="#subjects">Academic subjects</a><a href="#themes">Bible themes</a><a href="/my-study">My Study</a></nav>
 ${subjectsHTML()}
 <h2 class="part" id="themes">Bible themes</h2>${listCourses(themes.filter(t=>!t.subject))}`,'medium');
 const [, ,slug,k,...extra]=path.split('/'),t=themes.find(x=>x.slug===slug);
 if(!t||extra.length)return null;
 if(!k)return render(t.subject||t.title,t.term?outlineTerm(t):outline(t));
 if(t.term&&k==='exam')return exam(t);
 if(t.term&&k==='paper')return paper(t,writing,paperLibrary);
 if(!/^[1-9]\d?$/.test(k)||+k>t.lessons.length)return null;
 const lesson=t.lessons[+k-1],refs=lesson.refs.map(reference),next=t.lessons[+k];
 const readings=await Promise.all(refs.map(async({id,c,a,b,url,ref})=>{
  const verses=gb?[]:(await asset('/scripture/'+id+'.json'))[+c-1].slice(a-1,b);
  return `<section class="topic-note"><h2>${link(url,ref)}</h2><div class="verses">${verses.map((s,i)=>`<p><sup>${a+i}</sup>${words(id,c,a+i,s)}</p>`).join('')}</div></section>`;
 }));
 const clips=[...new Set(refs.map(r=>watchBeside(r.id+'/'+r.c)))].join('');
 return render(lesson.title,`<p class="crumb">${trail} &nbsp; / &nbsp; ${link(route(t),t.subject||t.title)}</p>
 <p class="eyebrow">${t.term?levels[Math.floor((+k-1)/4)]+' &nbsp; · &nbsp; ':''}Lesson ${k} of ${t.lessons.length} &nbsp; · &nbsp; King James Version</p><h1>${safe(lesson.title)}</h1>
 ${gb?'<p>Use your own Bible for the following readings.</p>':''}${readings.join('')}
 <section class="topic-text"><h2>Read closely</h2>${lesson.text.split('\n').filter(Boolean).map(s=>'<p>'+citationText(s)+'</p>').join('')}</section>
 ${studyGroup(t,lesson,k)}
 ${clips?'<div class="actions">'+clips+'</div>':''}
 ${t.term?'<div data-academic="'+t.term.id+'"><p class="small">Write at least 20 words to record this lesson. You may always read ahead.</p>':''}
 ${writing('topic-'+slug+'-'+k,(t.subject||t.title)+' · '+k+'. '+lesson.title,lesson.prompt,0)}
 ${t.term?finish(+k):''}
 <div class="actions"><a class="primary" href="${next?route(t)+'/'+(+k+1):t.term?route(t)+'/exam':'/notebook'}">${next?'Next lesson · '+safe(next.title):t.term?'Take the examination':'Review my work'}</a>
 ${t.subject&&+k%4===0?link('/notebook#collection','Make a study collection')+link('/topics#subjects','Choose another subject'):''}
 ${+k>1?link(route(t)+'/'+(+k-1),'Previous lesson'):''}${link(route(t),'Course outline')}</div></section>${t.term?'</div>':''}`);
}
