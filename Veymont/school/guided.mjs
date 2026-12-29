import {guided,books,assets,guides,themes,viewingGuide,testament} from '../.local/data.mjs';
import {words,psalmHeading,stanza,chapterPlayer} from './reading.mjs';
import {inReader,hasViewing} from './margins.mjs';
import {closeLink} from './close.mjs';

const safe=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const course=guided.flatMap((unit,i)=>unit.lessons.map((l,j)=>({...l,unit:i,place:j})));
const url=n=>'/guided/'+n;
const render=(title,description,body)=>({title,description,body:body+'<script defer src="'+assets['guided.js']+'"></script>',cls:'medium guided',section:'Courses'});
function roman(index){
 let n=index+1,text='';
 for(const [value,letter] of [[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]){
  while(n>=value){text+=letter;n-=value}
 }
 return text;
}
function passage(ref){
 const [id,c,span]=ref.split('/'),[a,z=a]=span.split('-').map(Number),book=books.findIndex(b=>b.id===id);
 const label=(id==='psalms'?'Psalm':books[book].name)+' '+c+':'+span.replace('-','–');
 return {label,id,c,a,z,book};
}

const planRoot='/guided/plan';
const dailyCanon=books.map(b=>[b.name,b.chapters]);
const chapters=guides.flatMap((g,b)=>g.studies.map((study,i)=>({b,id:g.id,c:i+1,study,label:(g.id==='psalms'?'Psalm':g.name)+' '+(i+1)})));
// Chapter links use the same permanent numbers as the daily planner and
// existing short lessons. Neither reading a chapter nor following a link
// creates a completion date.
const dailyNumber=new Map(chapters.map(({id,c},i)=>[id+'/'+c,i+1]));
const shortByChapter=new Map();
for(const [i,lesson] of course.entries()){
 const {id,c,label}=passage(lesson.ref),key=id+'/'+c;
 if(!shortByChapter.has(key))shortByChapter.set(key,[]);
 shortByChapter.get(key).push({n:i+1,label,title:lesson.title});
}
export function readerPractice(id,c){
 const key=id+'/'+c,n=dailyNumber.get(key),lessons=shortByChapter.get(key)||[];
 if(!n)return '';
 const options=lessons.map(l=>'<li><a href="'+url(l.n)+'">'+safe(l.title)+'</a> · '+safe(l.label)+'</li>').join('');
 return '<nav class="reader-practice annotations" aria-label="Guided Study">'+
  '<a href="'+planRoot+'/'+n+'#check">Answer the daily question for '+safe(chapters[n-1].label)+'</a>'+
  (options?'<details><summary>Short lessons on this chapter</summary><p>Three questions with hints. These lessons are separate from the daily plan.</p><ul>'+options+'</ul></details>':'')+
  '</nav>';
}
const art=`<figure class="daily-art"><img src="/anna.jpg" alt="Light catches the open book and the hand of a woman in a red cloak" width="1225" height="1536"><figcaption><a href="https://www.rijksmuseum.nl/en/collection/object/Old-Woman-Reading-Probably-the-Prophetess-Anna--c40e58abcb8b5d2d29343e130836d538" rel="noreferrer">Rembrandt<i> · Old Woman Reading</i></a><span>1631 · Rijksmuseum</span></figcaption></figure>`;
export function dailyCard(){
 return `<section id="daily-card" class="daily-card" data-books="${safe(JSON.stringify(dailyCanon))}">
 <p class="eyebrow" id="daily-date">From Genesis to Revelation</p>
 <h2 id="daily-range">Your daily reading</h2>
 <p id="daily-copy">Read the whole Bible with one question and a study note for each chapter.</p>
 <div class="actions"><a id="daily-go" class="primary" href="${planRoot}/1">Begin Genesis 1</a><a href="${planRoot}#schedule">My schedule</a><a href="/guided/plan#school">My curriculum</a></div>
 <p id="daily-warning" class="small" role="status"></p></section>`;
}
const pace=`<label for="daily-pace">My pace</label>
 <select id="daily-pace"><option value="365">One year · 3–4 chapters a day</option><option value="730">Two years · 1–2 chapters a day</option><option value="1189">One chapter a day</option></select>`;
const syllabus=themes.filter(t=>t.term).map(t=>[t.term.id,t.slug,t.subject,t.lessons.map(l=>l.title)]);
function livingSchool(){
 return `<section id="school" aria-labelledby="school-heading" data-academic-list="${safe(JSON.stringify(syllabus))}">
 <p class="eyebrow">The Living School</p><h2 id="school-heading">My curriculum</h2>
 <p id="school-lead">Pair your daily KJV reading with 11 subjects. Choose where to begin. Every path includes 176 lessons, 11 examinations and 11 research papers.</p>
 <div id="school-today" hidden></div><p id="school-state" class="small" role="status"></p>
 <details id="school-edit" hidden><summary>Choose my study plan</summary>
 <form id="school-form">
 <div class="term-planner">
 <label>Study path<select id="school-path"><option value="scripture">Bible and doctrine first</option><option value="ministry">Preaching and ministry first</option><option value="history">Languages and history first</option></select></label>
 <label>Academic pace<select id="school-years"><option value="1">One year</option><option selected value="2">Two years</option><option value="3">Three years</option><option value="4">Four years</option></select></label>
 <label>First day<input type="date" id="school-start" required min="1900-01-01" max="9995-12-31"></label>
 <label>Course days<select id="school-days"><option value="any">Any day</option><option value="weekdays">Monday to Friday</option></select></label>
 </div><p class="small">Academic dates are targets. The Bible keeps its <a href="#schedule">own pace</a>. Adjusting dates preserves your work and leaves individual course calendars alone. This plan stays in this browser and travels with your <a href="/notebook">notebook backup</a>.</p>
 <div class="actions"><button type="submit" class="primary">Save my plan</button><button type="button" class="text-button" id="school-stop" hidden>Remove schedule and keep my work</button></div>
 </form></details>
 <div id="school-years-list"></div>
 <div class="actions"><a href="/topics#subjects">Browse all subjects</a><a href="/seminary">Pastoral Seminary</a><a href="/my-stats#transcript">My transcript</a><button id="school-print" class="text-button" hidden>Print curriculum</button></div>
 <noscript>Enable JavaScript to set your dates. You can always open individual courses.</noscript>
 </section>`;
}
function schedule(){
 return render('Through the Bible','Daily Guided Study from Genesis to Revelation',`
 <nav class="crumb"><a href="/guided">Guided Study</a> &nbsp; / &nbsp; Daily plan</nav>
 <article id="daily-plan">
 <h1>Through the Bible</h1>${dailyCard()}${livingSchool()}
 <section id="schedule">
 <div class="daily-settings" hidden>${pace}</div>
 <div class="guided-progress"><span id="daily-percent">All 66 books · 1,189 chapters</span><progress id="daily-meter" aria-label="Bible chapters studied" max="1189" value="0"></progress></div>
 <p class="small">Read each chapter and try its question. A walkthrough counts too. Future dates adjust if you miss a day or change pace. The dates you finished chapters stay with them.</p>
 <section id="daily-week" hidden><h2>My schedule</h2>
 <div id="daily-list"></div>
 <div class="actions"><button class="text-button" id="daily-before">Previous seven</button><button class="text-button" id="daily-now">My place</button><button class="text-button" id="daily-after">Next seven</button></div>
 <p class="small"><a id="offline-week" download>Download these readings</a> · Read and mark choices offline, or print the question sheet. Follow each chapter’s link to check your answer and save your progress online.</p>
 <form class="daily-settings" id="daily-jump"><label for="daily-number">Go to day</label><input id="daily-number" type="number" min="1" max="365" value="1" required><button class="text-button">Show</button></form></section>
 <noscript>Turn on JavaScript to schedule readings and save your place. You can read from the list below without it.</noscript>
 <details class="daily-index"><summary>Choose any chapter</summary>
 ${books.map(b=>`<details><summary>${b.name}</summary><div class="daily-chapters">${chapters.map((ch,i)=>ch.id===b.id?`<a data-chapter="${i+1}" aria-label="${ch.label}" href="${planRoot}/${i+1}">${ch.c}</a>`:'').join('')}</div></details>`).join('')}</details>
 <p class="small">Your dates stay in this browser. <a href="/notebook">Back up your work</a> or see your <a href="/my-stats">study record</a>.</p>
 </section></article>`);
}
// Use exactly the same order on the printable sheet and in the lesson.
// Only the online lesson receives the index of the correct choice.
function dailyChoices(n,check){
 const [, ,right,wrong,other]=check;
 const ix=(n*7+Math.floor(n/3)+1)%3;
 const choices=[wrong,other];choices.splice(ix,0,right);
 return {ix,choices};
}
async function dailyReading(n,asset,gb){
 const entry=chapters[n-1];if(!entry)return null;
 const {b,id,c,study,label}=entry;
 const [v,ask,right]=study.check;
 const book=gb?null:await asset('/scripture/'+id+'.json');
 const lines=book?book[c-1]:[];
 const {ix,choices}=dailyChoices(n,study.check);
 const ref=label+':'+v,chapter='/bible/'+id+'/'+c;
 const key=id+'/'+c,why=testament.reasons[key];
 const explanation=why?'<p class="daily-reason">'+safe(why)+'</p>':'';
 const annotated=testament.notes[key]||testament.oldNotes[key];
 const nextSteps=gb?'':[
  '<a href="'+chapter+'#comment-'+v+'">'+(annotated?'Commentary on ':'Passage study for ')+ref+'</a>',
  hasViewing(id,c,v)?'<a href="'+chapter+'#watch-v'+v+'">Watch with '+ref+'</a>':''
 ].filter(Boolean).join('');
 const related=nextSteps?'<nav class="daily-links" aria-label="Study the answer">'+nextSteps+'</nav>':'';
 const hint=gb?'Look at verse '+v+' in your Bible.':'Look back at <a href="#v'+v+'">verse '+v+'</a>.';
 const next=n<chapters.length?'<a href="'+planRoot+'/'+(n+1)+'">Read '+chapters[n].label+'</a>':'';
 return render(label+' · Daily reading',study.question,`
 <nav class="crumb"><a href="/guided">Guided Study</a> &nbsp; / &nbsp; <a href="${planRoot}">Daily plan</a></nav>
 <article class="daily-reading" id="daily-reading" data-n="${n}" data-books="${safe(JSON.stringify(dailyCanon))}">
 <p id="daily-place" class="eyebrow">Reading ${n} of 1,189</p>
 <h1>${label}</h1>
 <p class="lead">${safe(study.question)}</p>
 <nav class="daily-links"><a href="#check">Go to the question</a><a href="${planRoot}#schedule">My schedule</a></nav>
 ${chapterPlayer(id,c,book,!gb)}
 ${gb?'<p>Read '+label+' in your own Bible. Then try the question below.</p>':psalmHeading(id,c)+inReader(b,c)+`<section id="scripture" class="verses">${lines.map((s,i)=>`${stanza(id,c,i+1)}<p id="v${i+1}"><sup>${i+1}</sup>${words(id,c,i+1,s)}</p>`).join('')}</section>`}
 <section id="check" class="guided-question" data-answer="${ix}"><p class="eyebrow">A question for ${label}</p>
 <h2 id="daily-ask">${safe(ask)}</h2>
 <details><summary>Give me a hint</summary><p>${hint}</p></details>
 <div class="guided-options" hidden role="group" aria-labelledby="daily-ask">${choices.map((a,j)=>`<button type="button" aria-pressed="false"><span aria-hidden="true">${'ABC'[j]}</span>${safe(a)}</button>`).join('')}</div>
 <p id="daily-feedback" class="guided-feedback" role="status"></p>
 <button id="daily-help" hidden class="text-button">Walk me through it</button>
 <div id="daily-answer" hidden>
 <p><strong>${safe(right)}</strong> · ${ref}</p>
 ${gb?'':`<blockquote>${words(id,c,v,lines[v-1])}</blockquote>`}
 ${explanation}${related}
 <h3>One thing to notice</h3><p>${safe(study.note)}</p>
 <div class="daily-end"><h2 tabindex="-1" id="daily-result"></h2><p id="daily-next-line"></p>
 <div class="actions"><a class="primary" id="daily-continue" href="${planRoot}">My schedule</a><a id="daily-extra" href="/my-study">My Study</a></div></div></div>
 <p id="daily-warning" class="small" role="status"></p>
 <noscript><details><summary>Read the answer</summary><p>${safe(right)} · ${ref}</p>${explanation}<p>${safe(study.note)}</p></details>${next}</noscript></section>
 <nav class="daily-links"><a href="${chapter}">Bible reader</a><a href="/courses/${id}/${c}">Chapter study</a>${closeLink(id,c)}<a href="/my-stats">Study record</a></nav></article>`);
}
// Preserve all historical lesson IDs, including cross-book units. The first
// dedicated five-lesson unit in each book supplies its entry on this path.
const byBook=books.map(b=>{
 const unit=guided.findIndex(u=>u.lessons.length===5&&u.lessons.every(l=>l.ref.startsWith(b.id+'/')));
 return {name:b.name,unit,first:course.findIndex(l=>l.unit===unit)+1};
});
function bookPath(){
 const list=byBook.map(({name,first})=>`<li><a href="${url(first)}" data-first="${first}">${safe(name)}<span></span></a></li>`).join('');
 return `<details class="book-path" id="by-book">
 <summary>Five lessons in every book <span id="path-count"></span></summary>
 <p>Read from Genesis to Revelation, one short passage at a time. Each book has five lessons. The numbers may jump because the same lessons also appear in the list below. You can start anywhere.</p>
 <p class="small" id="path-summary">330 lessons · Your completed lessons count here too.</p>
 <a class="primary" id="path-resume" href="/guided/1">Start with Genesis</a>
 <ol>${list}</ol></details>`;
}
// Only references and counts are sent to the finder. No verse text or reading history.
const passageIndex=safe(JSON.stringify({
 chapters:guides.map(g=>[g.id,g.studies.map(s=>s.length)]),
 entries:[...new Set(viewingGuide.rows.flatMap(r=>r.refs))]
}));
function shelf(){
 const included=new Set(course.map(l=>l.ref.split('/')[0]));
 const choices=books.filter(b=>included.has(b.id)).map(b=>`<option>${safe(b.name)}</option>`).join('');
 let n=0;
 const units=guided.map((unit,i)=>`<section class="guided-unit" id="unit-${i+1}">
  <p class="eyebrow">Unit ${roman(i)} <span data-unit-progress></span></p>
  <h2>${safe(unit.title)}</h2><p>${safe(unit.lead)}</p>
  <ol class="lesson-list" start="${n+1}">${unit.lessons.map(l=>`
   <li><a href="${url(++n)}" data-lesson="${n}" data-title="${safe(l.title)}"><span class="number">${n}.</span><span>${safe(l.title)}<small>${passage(l.ref).label}</small></span><span class="state">Open</span></a></li>`).join('')}</ol>
 </section>`).join('');
 return render('Guided Study','',`<div id="guided-shelf" data-size="${course.length}">
 <div class="guided-open"><div><h1>Guided Study</h1>${dailyCard()}</div>${art}</div>
 <section id="lessons" class="short-lessons" aria-labelledby="lesson-heading">
 <div class="lesson-head"><h2 id="lesson-heading">Short lessons</h2>
 <a id="guided-resume" class="lesson-continue" href="/guided/1">Begin the first lesson</a></div>
 <p class="small lesson-intro">Choose a passage for three questions with hints. Short lessons are separate from the daily plan.</p>
 <div id="lesson-finder" hidden>
 <div class="note-filters" role="search" aria-label="Short lessons">
 <label class="lesson-query">Find a lesson or passage<input type="search" id="lesson-search" placeholder="Try Romans 9:16 or a title" aria-controls="lesson-results" autocomplete="off" maxlength="140" data-passages="${passageIndex}"></label>
 <label class="lesson-book">Book<select id="lesson-book" aria-controls="lesson-results"><option value="">All books</option>${choices}</select></label>
 <label class="lesson-unfinished"><input id="lesson-unfinished" type="checkbox" aria-controls="lesson-results"> Unfinished only</label>
 <button type="button" class="text-button" id="lesson-reset" hidden>Clear filters</button></div>
 <nav class="lesson-reading" id="lesson-reading" hidden aria-label="Read this passage"><a id="lesson-bible"></a><a id="lesson-watch" hidden>Watch with this verse</a><a id="lesson-daily">Daily reading</a></nav>
 <p class="small" id="lesson-path" hidden>Every chapter has a reading and a question in the <a href="/guided/plan#schedule">daily plan</a>.</p>
 </div>
 <div class="guided-progress"><span id="guided-count">All ${course.length} lessons are open</span><progress id="guided-meter" value="0" max="${course.length}" aria-label="Lessons complete"></progress><a href="/my-stats">Study record</a></div>
 ${bookPath()}
 <div class="lesson-list-tools" hidden id="lesson-tools">
 <p class="small" role="status" id="lesson-status" aria-atomic="true"></p>
 <button type="button" class="text-button" id="lesson-all" aria-controls="lesson-results" hidden>Show all lessons</button>
 </div>
 <div class="guided-units" id="lesson-results">${units}</div>
 <nav class="lesson-pager" aria-label="Lesson pages" id="lesson-pager" hidden>
 <button type="button" class="text-button" id="lesson-prev" aria-controls="lesson-results">Previous</button>
 <span id="lesson-page"></span>
 <button type="button" class="text-button" id="lesson-next" aria-controls="lesson-results">Next</button>
 </nav>
 <p class="small" id="guided-storage" role="status">Your place stays in this browser and travels with your <a href="/notebook">notebook backup</a>. <a href="/courses">All courses</a></p>
 </section></div>`);
}

function question(step,i,n){
 // Fixed order across a reload. Each lesson places the answer in all three positions.
 const orders=[[0,2,1],[2,1,0],[1,0,2],[2,0,1],[1,2,0],[0,1,2]];
 const right=orders[(n*5+Math.floor(n/3))%6][i];
 const answers=step.options.slice();answers.splice(right,0,answers.shift());
 return `<section class="guided-question" data-answer="${right}"${i?' hidden':''}>
 <p class="eyebrow">Question ${i+1} of 3</p>
 <h2 id="ask-${i}" tabindex="-1">${safe(step.ask)}</h2>
 <details><summary>Give me a hint</summary><p>${safe(step.hint)}</p></details>
 <div role="group" aria-labelledby="ask-${i}" class="guided-options">${answers.map(([label,why],j)=>`
 <button type="button" aria-pressed="false" data-reason="${safe(why)}"><span aria-hidden="true">${'ABC'[j]}</span>${safe(label)}</button>`).join('')}</div>
 <div class="guided-feedback" role="status" aria-atomic="true"></div>
 <button type="button" class="text-button guided-reveal">Walk me through it</button>
 <button type="button" hidden class="primary guided-next">${i===2?'Finish lesson':'Next question'}</button>
 </section>`;
}
export async function guidedPage(path,asset,gb){
 if(path==='/guided')return shelf();
 if(path===planRoot)return schedule();
 if(/^\/guided\/plan\/[1-9]\d{0,3}$/.test(path))return dailyReading(+path.split('/')[3],asset,gb);
 if(!/^\/guided\/[1-9]\d{0,3}$/.test(path))return null;
 const n=Number(path.split('/')[2]),l=course[n-1];if(!l)return null;
 const {id,c,a,z,label,book}=passage(l.ref),unit=guided[l.unit],next=course[n];
 const text=gb?[]:(await asset('/scripture/'+id+'.json'))[c-1].slice(a-1,z);
 const bible='/bible/'+id+'/'+c+'#v'+a,back='/guided#unit-'+(l.unit+1);
 const nextBook=byBook[book+1],atBoundary=l.unit===byBook[book].unit&&l.place===4;
 const follow=!atBoundary?'':!nextBook?'<a class="primary" href="/guided#by-book">Review all 66 books</a>':nextBook.first!==n+1?`<a class="primary" href="${url(nextBook.first)}">Next book · ${safe(nextBook.name)}</a>`:'';
 const end=next?`<a${follow?'':' class="primary"'} href="${url(n+1)}">${next.unit!==l.unit?'Begin unit '+roman(next.unit):'Next lesson'} · ${safe(next.title)}</a>`:'<a href="/guided">Review your lessons</a>';
 return render(l.title+' · '+label,l.intro,`
 <nav class="crumb" aria-label="Location"><a href="/guided">Guided Study</a> &nbsp; / &nbsp; <a href="${back}">${safe(unit.title)}</a></nav>
 <article id="guided-lesson" data-number="${n}" data-size="${course.length}">
 <p class="eyebrow">Unit ${roman(l.unit)} &nbsp; · &nbsp; Lesson ${l.place+1} of ${unit.lessons.length}</p>
 <h1>${safe(l.title)}</h1><p class="lead">${safe(l.intro)}</p>
 <div class="guided-spread">
 <section class="guided-reading" id="reading"><h2><a href="${bible}">${label}</a> <small>KJV</small></h2>
 ${gb?'<p>Read this short passage in your own Bible, then try the questions.</p>':psalmHeading(id,c)+inReader(book,c,a,z)+`<div class="verses" id="scripture">${text.map((v,j)=>`<p id="v${a+j}"><sup>${a+j}</sup>${words(id,c,a+j,v)}</p>`).join('')}</div>`}
 </section>
 <div id="guided-work" hidden>
 ${l.steps.map((q,i)=>question(q,i,n)).join('')}
 <section id="guided-finish" hidden><p class="eyebrow">Lesson complete</p><h2 tabindex="-1">${l.place===unit.lessons.length-1?'A moment at the end of the unit':'One thought to keep'}</h2>
 <p>${safe(l.takeaway)}</p><p class="small" id="guided-summary"></p>
 <div class="actions">${follow}${end}<button type="button" class="text-button" id="guided-again">Try these questions again</button></div></section>
 <p class="small" id="guided-storage" role="status"></p>
 </div>
 <noscript><h2>Think it through</h2>${l.steps.map(s=>`<p>${safe(s.ask)}</p><details><summary>Read the answer</summary><p>${safe(s.options[0].join(' '))}</p></details>`).join('')}<p>${safe(l.takeaway)}</p>${end}${follow}</noscript>
 </div>
 <nav class="actions guided-exits" aria-label="Study choices"><a href="#reading">Read again</a><a href="${back}">All lessons</a><a href="/my-stats">Study record</a>${n>1?`<a href="${url(n-1)}">Previous lesson</a>`:''}${next?`<a href="${url(n+1)}">Skip to next lesson</a>`:''}</nav>
 <p class="small guided-deeper">For a longer study &nbsp; <a href="/courses/${id}/${c}">Chapter study</a> ${closeLink(id,+c)}</p>
 </article>`);
}

// Paired passages are the same ones offered in the written study. For
// reference-only copies neither main nor comparison text enters the file.
function weeklyComparison(study,label,gb){
 const pairs=study.refs.map(([v,b,c,a,z],i)=>{
  const book=books[b],reference=(book.id==='psalms'?'Psalm':book.name)+' '+c+':'+a+(z>a?'–'+z:'');
  const quoted=gb?'':study.parallel[i].map((line,k)=>'<p><small>'+(a+k)+'</small> '+words(book.id,c,a+k,line)+'</p>').join('');
  return '<p><strong>'+label+':'+v+' with '+reference+'</strong></p>'+quoted;
 });
 return '<details class="comparisons"><summary>Compare passages</summary>'+pairs.join('')+'</details>';
}

function worksheet(n,book,gb){
 const {id,c,label,study}=chapters[n-1];
 const [verse,ask]=study.check;
 const {choices}=dailyChoices(n,study.check);
 const options=choices.map((option,i)=>{
  const letter='ABC'[i];
  return `<label><input type="radio" name="choice-${n}" value="${letter}" autocomplete="off"><span><b>${letter}.</b> ${safe(option)}</span></label>`;
 }).join('');
 const hint=gb?'Look up '+label+':'+verse+' in your Bible.':'Read <a href="#verse-'+n+'">'+label+':'+verse+'</a> again.';
 const reading=gb?'<p>Read this chapter in your own King James Bible.</p>':psalmHeading(id,c)+book[c-1].map((t,i)=>{
  const focus=i+1===verse;
  const back=focus?'<a class="return" href="#question-'+n+'">Back to the question</a>':'';
  return stanza(id,c,i+1)+'<p'+(focus?' id="verse-'+n+'"':'')+'><sup>'+(i+1)+'</sup> '+words(id,c,i+1,t)+back+'</p>';
 }).join('');
 return `<article id="chapter-${n}"><h3>${label}</h3><p><i>${safe(study.question)}</i></p>
  <div class="reading"><a class="screen" href="#question-${n}">Go to the question</a>${reading}</div>
  <section id="question-${n}">
   <fieldset><legend>${safe(ask)}</legend>${options}</fieldset>
   <details class="screen"><summary>Show verse hint</summary><p>${hint}</p></details>
   ${weeklyComparison(study,label,gb)}
   <div class="paper"><span>Supporting verse</span><span>Observation</span></div>
   <nav class="screen"><a href="https://veymont.io/guided/plan/${n}#check" target="_blank" rel="noopener noreferrer">Check your answer online <small>(${label}, new tab)</small></a>
    <a href="#contents">Contents</a></nav>
  </section></article>`;
}

// A self-contained week, using only native controls. No stored answers,
// scripts, grade keys or notebook data travel with the reading.
export async function readingWeek(path,asset,gb,method){
 const match=/^\/guided\/week\/(365|730|1189)\/([1-9]\d{0,3})$/.exec(path);
 if(!match||+match[2]>+match[1]||(+match[2]-1)%7!==0)return null;
 const pace=+match[1],start=+match[2],last=Math.min(pace,start+6);
 const title='Through the Bible · '+(start===last?'Day '+start:'Days '+start+'–'+last);
 const headers={
  'Content-Type':'text/html; charset=utf-8',
  'Content-Disposition':'attachment; filename="Veymont-'+pace+'-days-'+start+'-'+last+'.html"',
  'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store',
  'X-Robots-Tag':'noindex, noarchive',
  'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"
 };
 if(method==='HEAD')return new Response(null,{headers});
 const days=[],index=[],sources=new Map();
 for(let day=start;day<=last;day++){
  const a=Math.floor((day-1)*chapters.length/pace),z=Math.floor(day*chapters.length/pace);
  let readings='';
  const links=[];
  for(let n=a+1;n<=z;n++){
   const {id,label}=chapters[n-1];
   if(!gb&&!sources.has(id))sources.set(id,await asset('/scripture/'+id+'.json'));
   readings+=worksheet(n,sources.get(id),gb);
   links.push(`<a href="#chapter-${n}">${label}</a>`);
  }
  index.push(`<li><a href="#day-${day}">Day ${day}</a> &nbsp; ${links.join(' · ')}</li>`);
  days.push(`<section id="day-${day}"><h2>Day ${day}</h2>${readings}<p class="tally screen"> of ${z-a} marked for day ${day}</p></section>`);
 }
 return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
 <title>${title} | Veymont</title>
 <style>
 body{max-width:38rem;padding:2rem 6% 5rem;margin:auto;background:#faf4e7;color:#382b21;font:1.2rem/1.65 Georgia,serif}
 a,summary{color:#783415;text-underline-offset:.2em}summary,label,input{cursor:pointer}
 :focus-visible{outline:3px solid #80502e;outline-offset:4px}li{padding:.25rem 0}ul{padding:0;list-style:none}
 li a:first-child,legend{font-weight:bold}article{margin-bottom:3rem}article h3{margin-bottom:.4rem}
 h1,h2,h3{line-height:1.15;font-weight:normal}h1{font-size:clamp(1.9rem,7vw,2.5rem)}h2{border-top:3px double #997c5c;padding-top:1rem}h3{font-size:1.7rem}
 .psalm-letter{font-size:1rem;text-align:center;letter-spacing:.1em}.psalm-heading{font-style:italic}
 sup,small{font-size:.9rem;color:#80502e}.christ{color:#932a24;font-weight:400}
 article section{border-left:3px solid #ab8853;padding:0 0 0 1em}summary{padding:.35em 0}
 :target{scroll-margin-top:1.2rem}.reading p:target{background:#f6e5b7;outline:5px solid #f6e5b7}
 .return,.paper,.tally{display:none}.reading p:target .return{display:block;margin-top:.5rem}
 fieldset{border:0;min-width:0;margin:0;padding:0}legend{padding:0 0 .6rem}
 label{display:flex;align-items:baseline;gap:.7rem;padding:.6rem 0;line-height:1.45}
 label[for="sheet-only"]{display:inline}input{flex:none;accent-color:#654027;width:1.1rem;height:1.1rem;margin:0}
 input:checked+span{color:#384d30;font-weight:bold}input:checked+span b{text-decoration:underline}
 nav{display:flex;flex-wrap:wrap;gap:.3rem 1.5rem;padding:.7rem 0}nav a{padding:.3rem 0}
 @supports selector(article:has(:checked)){
  main>section{counter-reset:marks}article:has(input:checked){counter-increment:marks}
  .tally{display:block;color:#384d30;font-weight:bold}.tally::before{content:counter(marks)}
 }
 @media print{
  body{background:white;color:black;font-size:12pt;padding:0;max-width:none}
  main>section+section{break-before:page}h2,h3,legend{break-after:avoid}h3{font-size:15pt}
  .screen,details,.reading p:target .return,#sheet-only,label[for="sheet-only"]{display:none}
  article section{break-inside:avoid;border:0;padding:0}article{margin-bottom:1.3rem}
  .paper{display:block;line-height:2}.paper span{display:flex;gap:.5rem}.paper span::after{content:"";flex:1;border-bottom:1px solid;margin-bottom:.5rem}
  .reading p:target{background:none;outline:none}label{padding:.2rem 0}
  #sheet-only:checked~main .reading{display:none}
  #sheet-only:checked~main>section{break-before:auto}
  #sheet-only:checked~main article{break-inside:avoid}
 }
 </style></head><body><header id="contents">Veymont · School of Scripture<h1>${title}</h1>
 <div class="screen"><p>Read each chapter and mark a choice. Use the hint to find the verse, then compare the related passages. Your marks last only while this file stays open. Print a copy to keep them.</p>
 <p>When you’re online, open the question in a new tab and choose your answer there. Only the online lesson records completion.</p>
 <ul>${index.join('')}</ul></div></header>
 <input type="checkbox" id="sheet-only"> <label class="screen" for="sheet-only">Print only the question sheet</label>
 <main>${days.join('')}</main></body></html>`,{headers});
}
