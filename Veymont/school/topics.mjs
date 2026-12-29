import {citationText} from './margins.mjs';
import {themes,books,seminary,languageCourses} from '../.local/data.mjs';
import {words} from './reading.mjs';
import {watchBeside} from './media.mjs';

const safe=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const route=t=>'/topics/'+t.slug;
const render=(title,body,cls='narrow prose')=>({title,body,cls,section:'Courses'});
const link=(url,t)=>`<a href="${url}">${safe(t)}</a>`;
const trail='<a href="/guided/plan#school">My curriculum</a> &nbsp; / &nbsp; <a href="/courses">Courses</a> &nbsp; / &nbsp; <a href="/topics">Topical courses</a>';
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
 <p class="eyebrow">Theology and ministry</p><h2>Academic subjects</h2><p><a href="/guided/plan#school">Plan one to four years of study</a></p>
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
 <nav class="term-nav" aria-label="Choose a course list"><a href="/seminary">Pastoral Seminary</a><a href="/languages">Biblical Languages</a><a href="#subjects">Academic subjects</a><a href="#themes">Bible themes</a><a href="/my-study">My Study</a></nav>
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
 const clips=[...new Set(refs.map(r=>watchBeside(r.id+'/'+r.c,r.a,r.b,r.ref)))].join('');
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

// Each course has a stable public slug and a separate numeric mark namespace.
// Written work is stored by the notebook, never sent to the progress service.
const semRoot='/seminary';
const semOrder=['1','2','3','4','5','6','exam','paper','practice'];
const semLabel=(c,part)=>part==='exam'?'Examination':part==='paper'?'Research paper':part==='practice'?'Ministry practicum':c.lessons[+part-1].title;
function semOutline(c,index){
 const base=semRoot+'/'+c.slug;
 return `<article class="term" data-academic data-seminary-course="s${index+1}">
 <p class="crumb">${link(semRoot,'Pastoral Seminary')} &nbsp; / &nbsp; Course ${index+1}</p>
 <h1>${safe(c.title)}</h1><p class="lead">${safe(c.goal)}</p>
 <div class="term-head"><div><p id="sem-counter">Six cases · Exam · Paper · Practicum</p>
 <progress id="sem-meter" max="9" value="0" aria-label="Requirements complete"></progress></div><a href="${base}/1" class="primary" id="sem-next">Begin case one</a></div>
 <div class="term-unit">${semOrder.map((part,i)=>`${i===6?'<h2>Assessment and practice</h2>':''}
 <a href="${base}/${part}" class="screen-row" data-sem-step="${part}"><span>${i<6?(i+1)+'. ':''}${safe(semLabel(c,part))}<small>${i<6?c.lessons[i].refs.map(key=>safe(reference(key).ref)).join(' · '):part==='exam'?'Eight questions · Six correct to pass':safe(c[part].title)}</small></span><span class="term-marks"></span></a>`).join('')}</div>
 <h2>Work through the course</h2><p>Allow a week per case. Write your reading of the evidence before opening the example. Reserve a week for the exam, two for the paper and one for the practicum. The schedule is a suggestion. Every part is open.</p>
 <details><summary>Review with a pastor or study partner</summary><p>Show a fictional case and your response. Ask the reader to identify the strongest verse, the largest inference and one sentence a hearer could misunderstand. Revise that sentence and keep both versions with your notes.</p></details>
 <nav class="actions">${link('/notebook','My notebook')}${link('/my-stats#transcript','Study record')}${link(semRoot,'All six courses')}</nav></article>`;
}
export async function seminaryPage(path,writing,asset,gb,paperLibrary){
 if(path===semRoot)return render('Pastoral Seminary',`<article data-academic id="pastoral-school">
 <p class="crumb">${link('/courses','Courses')} &nbsp; / &nbsp; Advanced study</p>
 <p class="eyebrow">King James Version · Independent study</p><h1>Pastoral Seminary</h1>
 <p class="lead">Bring a passage to the pulpit, a hard conversation or a church meeting. Read the text, make a decision and explain what warrants it.</p>
 <div class="term-head"><div><p id="sem-summary">36 cases · Six courses</p><progress id="sem-progress" max="54" value="0" aria-label="Seminary requirements complete"></progress></div><a id="sem-continue" class="primary" href="/seminary/exposition/1">Begin the first case</a></div>
 <p>Choose any course. Each has six KJV case studies, an exam with explanations, a research paper and a written ministry practicum. The last course brings your work together in a capstone project. You can complete every task without a recording or a public submission.</p>
 <div class="term-list">${seminary.map((c,i)=>`<article><p class="eyebrow">Course ${i+1}</p><h2>${link(semRoot+'/'+c.slug,c.title)}</h2><p>${safe(c.goal)}</p><a class="term-start" data-sem-resume="s${i+1}" data-slug="${c.slug}" href="${semRoot}/${c.slug}">Course outline</a></article>`).join('')}</div>
 <h2>Keep a ministry portfolio</h2><p>Use fictional details in every exercise. In <a href="/notebook#collection">My Notebook</a>, collect your six papers and six practicum drafts. Print a copy for review or keep it for your own use. The <a href="/my-stats#transcript">study record</a> lists your progress.</p>
 <p class="small">Veymont offers independent, non-degree study. Papers and practical work are self-reviewed. Completion carries no academic credit, ordination or appointment to ministry.</p>
 <nav class="actions">${link('/guided/plan#school','My curriculum')}${link('/topics#subjects','Academic subjects')}${link('/writing','Pastoral writing desk')}</nav></article>`,'medium');
 const [,,slug,part,...rest]=path.split('/'),i=seminary.findIndex(c=>c.slug===slug),c=seminary[i];
 if(!c||rest.length)return null;
 if(!part)return render(c.title,semOutline(c,i));
 if(!semOrder.includes(part))return null;
 const base=semRoot+'/'+slug,step=semOrder.indexOf(part),title=semLabel(c,part);
 const next=semOrder[step+1],following=seminary[i+1];
 const nav=`<nav class="actions">${next?link(base+'/'+next,'Next · '+semLabel(c,next)):following?link(semRoot+'/'+following.slug,'Next course · '+following.title):link('/notebook#collection','Gather my portfolio')}${link(base,'Course outline')}${link(semRoot,'Pastoral Seminary')}</nav>`;
 const head=`<article class="term" data-academic="s${i+1}"><p class="crumb">${link(semRoot,'Pastoral Seminary')} &nbsp; / &nbsp; ${link(base,c.title)}</p>
 <p class="eyebrow">${step<6?'Case '+part+' of 6':'Course '+(i+1)+' · '+title} · KJV</p>`;
 if(part==='exam')return render(title,head+`<h1>Examination</h1><p>Choose one answer per question. Six of eight meets the requirement. The best score is recorded. Individual choices stay on this page.</p>
 <p id="term-best"></p><noscript>Enable JavaScript to grade your answers.</noscript>
 <div id="term-exam">${c.exam.map(({ask,choices,why},j)=>`<fieldset><legend>${j+1}. ${safe(ask)}</legend>
 ${[0,1,2].map(k=>(k+[1,0,2,2,1,2,0,1][j]+i)%3).map((n,k)=>`<label><input type="radio" name="sem-${j}" value="${k}"${n===0?' data-key':''}><span>${safe(choices[n])}<span class="term-reason" hidden>${n===0?safe(why):''}</span></span></label>`).join('')}
 <p class="small" hidden>${link(base,'Review the cases in '+c.title)}</p></fieldset>`).join('')}</div>
 <p id="term-result" tabindex="-1" role="status"></p><p id="term-status" role="status"></p>
 <div class="actions"><button class="primary" type="button" id="term-grade">Check my answers</button><button type="button" class="text-button" hidden id="term-retry">Try again</button></div>${nav}</article>`);
 const isCase=step<6,paper=part==='paper',item=isCase?c.lessons[step]:c[part];
 const slot=isCase?+part:paper?18:7,min=isCase?80:paper?1200:350,refs=isCase?0:paper?3:2;
 let body=`<h1>${safe(item.title)}</h1>`;
 if(isCase){
  body+=`<p class="lead">${safe(item.case)}</p>${gb?'<p>Read the following passages in your own Bible.</p>':''}`;
  for(const key of item.refs){
   const {id,c:chapter,a,b,url,ref}=reference(key);
   const text=gb?[]:(await asset('/scripture/'+id+'.json'))[+chapter-1].slice(a-1,b);
   body+=`<section class="topic-note"><h2>${link(url,ref)}</h2><div class="verses">${text.map((v,n)=>`<p><sup>${a+n}</sup>${words(id,chapter,a+n,v)}</p>`).join('')}</div></section>`;
  }
  body+=`<h2>Work through the evidence</h2><p>${citationText(item.method)}</p>
  <details><summary>Compare a worked example</summary><p>${citationText(item.example)}</p></details>`;
 }else{
  body+=`<p class="lead">${citationText(item.task)}</p>
  <p>${paper?'State your thesis. Trace each claim to the KJV in context. Identify a historical or pastoral source by author, title, edition and page or section. Answer a substantial objection and document any revision.':'Use a fictional setting. Include the words you would use, a reason for each decision and a way to check the outcome. A written rehearsal is sufficient.'}</p>
  <nav class="actions">${link('/bibliography','Find sources')}${link('/writing','Writing desk')}${link('/notebook','Review my notes')}</nav>`;
 }
 body+=`<p class="small">Write at least ${min.toLocaleString('en-US')} words. ${refs?'Cite '+refs+' distinct KJV verses using full references such as John 1:1. The word and reference counts are automatic. Assess the quality yourself using the checklist. ':''}Use fictional details only.</p>`;
 body+=writing('seminary-'+slug+'-'+part,c.title+' · '+item.title,isCase?item.task:paper?'Write and revise your argument.':'Write your ministry rehearsal.',min,refs?paperLibrary():'').replace('Write your paper',paper?'Write your paper':'Prepare your practicum').replace('Put it in your own words','Your response');
 if(!isCase)body+=`<fieldset id="term-criteria"><legend>Review your work</legend>${item.rubric.map(r=>`<label><input type="checkbox"><span>${safe(r)}</span></label>`).join('')}</fieldset>`;
 body+=finish(slot).replace('data-slot=',`data-min="${min}" data-refs="${refs}" data-slot=`).replace('Mark lesson complete',isCase?'Record case study':'Record practicum');
 return render(item.title,head+body+`<div class="actions"><button type="button" class="text-button" id="sem-download">Download my writing</button><button class="text-button" type="button" id="sem-print">Print my writing</button></div><div hidden id="sem-copy"></div></section>${nav}</article>`);
}

const languageRoot='/languages';
const sourceNote=`<details class="lang-source"><summary>About the texts and word numbers</summary>
<p>The King James Bible is the reading text. Compare the two lines as whole verses. A single English word may stand for several forms, and the two lines often put words in different orders.</p>
<p>Hebrew and Aramaic use the Westminster Leningrad Codex with word analysis by the <a href="https://github.com/openscriptures/morphhb">Open Scriptures Hebrew Bible</a> project, licensed under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. A slash separates parts of a word. Greek uses <a href="https://github.com/byztxt/greektext-textus-receptus">Maurice A. Robinson’s parsed Textus Receptus</a> in the public domain. The Greek display uses unaccented letters.</p>
<p>Veymont selects verses, formats the words and codes, and highlights the forms for each exercise. A number beginning with H or G identifies a dictionary entry. The other code describes how the word is used in that verse. Where a source gives several analyses, the list keeps them together.</p></details>`;
async function languageFigure(course,item,practice,asset,gb){
 const {lang}=course,{id,c,a,ref,url}=reference(practice?item.practice:item.ref);
 const tokens=practice?item.exercise:item.example,selected=practice?item.target:item.focus;
 const verse=gb?'':(await asset('/scripture/'+id+'.json'))[+c-1][a-1];
 const line=tokens.map(([word],i)=>selected.includes(i)?`<mark>${safe(word)}</mark>`:`<span>${safe(word)}</span>`).join(' ');
 const forms=tokens.map(([word,morph,lemma],i)=>selected.includes(i)?
  `<li><bdi lang="${lang}">${safe(word)}</bdi><span>${safe(morph)}</span>${lemma?`<span>${safe(lemma)}</span>`:''}</li>`:'').join('');
 return `<figure class="lang-text"><figcaption>${link(url,ref)} · KJV</figcaption>
 ${verse?`<div class="verses"><p>${words(id,c,a,verse)}</p></div>`:'<p>Read this verse in your own Bible.</p>'}
 <p class="lang-line" lang="${lang}" dir="${lang==='grc'?'ltr':'rtl'}">${line}</p>
 <details><summary>Highlighted forms and word numbers</summary><ul>${forms}</ul></details></figure>`;
}
function languageCheck(course,part,questions){
 const base=languageRoot+'/'+course.slug;
 const exam=part==='exam';
 return `<h2>${exam?'Course review':'Check your understanding'}</h2>
 <p>${exam?'Answer at least six of eight correctly to pass. Your best score goes on your study record.':'Answer all three correctly to record this lesson. You can read the explanations and try again as often as you like.'}</p>
 ${exam?'<p id="term-best"></p>':''}<noscript>Enable JavaScript to check your answers and record progress.</noscript>
 <div id="term-exam">${questions.map(({prompt,options,why,lesson},j)=>{
  const n=lesson||+part;
  const offset=(Number(course.id[1])+n+[1,0,2,2,0,1,0,2][j])%3;
  return `<fieldset><legend>${j+1}. ${safe(prompt)}</legend>
  ${[0,1,2].map(k=>[(k+offset)%3,k]).map(([index,k])=>`<label><input type="radio" name="lang-${j}" value="${k}"${index===0?' data-key':''}><span>${safe(options[index])}<span class="term-reason" hidden>${index===0?safe(why):''}</span></span></label>`).join('')}
  <p class="small" hidden>${link(base+'/'+n+'#study','Review lesson '+n+' · '+course.lessons[n-1].title)}</p></fieldset>`;
 }).join('')}</div>
 <p id="term-result" tabindex="-1" role="status"></p><p id="term-status" role="status"></p>
 <div class="actions"><button class="primary" type="button" id="term-grade">Check my answers</button><button type="button" class="text-button" hidden id="term-retry">Try again</button></div>`;
}
export async function languagePage(path,asset,gb){
 if(path===languageRoot)return render('School of Biblical Languages',`<article class="term lang-school">
 <p class="crumb">${link('/courses','Courses')} &nbsp; / &nbsp; ${link('/my-stats#transcript','Study record')}</p>
 <p class="eyebrow">Three introductory courses · 36 lessons · KJV</p><h1>School of Biblical Languages</h1>
 <p class="lead">Read a verse in the King James Bible, trace the highlighted words in the original language, then try a second passage on your own.</p>
 ${languageCourses.map((c,i)=>`<section class="lang-row"><div aria-hidden="true" lang="${c.lang}" dir="${i===1?'ltr':'rtl'}">${['אוֹר','λογος','שְׁלָם'][i]}</div><div><h2>${link(languageRoot+'/'+c.slug,c.name)}</h2><p>${safe(c.description)}</p>
 <a href="${languageRoot}/${c.slug}/1">Begin lesson one</a> &nbsp; · &nbsp; ${link(languageRoot+'/'+c.slug,'All 12 lessons')}</div></section>`).join('')}
 <h2>Where to begin</h2><p>Start with the first lesson of any course. Hebrew and Aramaic share a script, so a few lessons in Hebrew will help with Aramaic. Greek begins with its own alphabet. Every lesson and exam is open from the start.</p>
 <p>Complete all 12 lesson checks and pass the eight-question exam for a course to appear as complete in your <a href="/my-stats#transcript">study record</a>. Your answers stay on the page. Your browser keeps your marks and can sync them with your other devices if you have linked them.</p>
 ${sourceNote}<nav class="actions">${link('/language','Word studies')}${link('/morphology','Word forms')}${link('/dictionary/grammar','Grammar')}${link('/courses','All courses')}</nav></article>`);
 const [,,slug,part,...rest]=path.split('/'),course=languageCourses.find(c=>c.slug===slug);
 if(!course||rest.length||(part!==undefined&&!/^(?:[1-9]|1[0-2]|exam)$/.test(part)))return null;
 const base=languageRoot+'/'+slug,exam=part==='exam',step=part&&!exam;
 const head=`<article class="term lang-school" data-academic="${course.id}" data-language="${slug}"${step?` data-language-step="${part}"`:''}>
 <p class="crumb">${link(languageRoot,'Biblical Languages')} &nbsp; / &nbsp; ${part?link(base,course.name):link('/my-stats#transcript','Study record')}</p>`;
 const progress=`<div id="lang-progress" class="term-head"><div><span id="lang-count">12 lessons · One exam</span><progress aria-label="Lessons and exam passed" id="lang-meter" max="13" value="0"></progress></div><a id="lang-next" href="${base}/1">Begin lesson one</a></div>`;
 if(!part)return render(course.name,head+`<p class="eyebrow">Biblical Languages · KJV</p><h1>${safe(course.name)}</h1><p class="lead">${safe(course.description)}</p>${progress}
 <ol class="lang-outline">${course.lessons.map((item,i)=>`<li><h2>${link(base+'/'+(i+1),item.title)}</h2><span class="small" id="lang-step-${i+1}"></span><p>${safe(item.aim)}</p></li>`).join('')}</ol>
 <h2>${link(base+'/exam','Course examination')}</h2><span id="lang-step-17"></span><p>Complete all twelve lessons and score at least six of eight on the exam to finish this course. Repeat any exercise for practice.</p>
 ${sourceNote}<nav class="actions">${link('/my-stats#transcript','Study record')}${link(languageRoot,'All language courses')}</nav></article>`);
 if(exam)return render(course.name+' examination',head+`<p class="eyebrow">Course examination · KJV</p><h1>${safe(course.name)}</h1>
 ${languageCheck(course,part,course.exam)}${progress}<nav class="actions">${link(base,'Course outline')}${link('/my-stats#transcript','Study record')}</nav></article>`);
 const lesson=course.lessons[+part-1];
 const [example,exercise]=await Promise.all([false,true].map(practice=>languageFigure(course,lesson,practice,asset,gb)));
 return render(lesson.title+' · '+course.name,head+`<p class="eyebrow">${safe(course.name)} · Lesson ${part} of 12</p><h1>${safe(lesson.title)}</h1>
 <p class="lead">${safe(lesson.aim)}</p><section id="study">${example}${lesson.lesson.map(t=>`<p>${safe(t)}</p>`).join('')}<p class="lang-guide">${safe(lesson.guide)}</p></section>
 <section><h2>Try another passage</h2><p>${safe(lesson.task)}</p>${exercise}
 <details class="lang-solution"><summary>Compare your reading</summary><p>${safe(lesson.solution)}</p></details></section>
 ${languageCheck(course,part,lesson.questions)}
 <nav class="actions">${+part>1?link(base+'/'+(+part-1),'Previous lesson'):''}${link(base,'Course outline')}${+part===12?link(base+'/exam','Take the exam'):link(base+'/'+(+part+1),'Next lesson')}</nav>${progress}${sourceNote}</article>`);
}
