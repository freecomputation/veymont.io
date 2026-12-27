import {guided,books,assets,guides} from './data.mjs';
import {words,psalmHeading,stanza} from './reading.mjs';
import {inReader} from './margins.mjs';
import {closeLink} from './close.mjs';

const safe=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const course=guided.flatMap((unit,i)=>unit.lessons.map((l,j)=>({...l,unit:i,place:j})));
const url=n=>'/guided/'+n;
const render=(title,description,body)=>({title,description,body:body+'<script defer src="'+assets['guided.js']+'"></script>',cls:'medium guided',section:'Courses'});
const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI'];
function passage(ref){
 const [id,c,span]=ref.split('/'),[a,z=a]=span.split('-').map(Number),book=books.findIndex(b=>b.id===id);
 const label=(id==='psalms'?'Psalm':books[book].name)+' '+c+':'+span.replace('-','–');
 return {label,id,c,a,z,book};
}

const planRoot='/guided/plan';
const dailyCanon=books.map(b=>[b.name,b.chapters]);
const chapters=guides.flatMap((g,b)=>g.studies.map((study,i)=>({b,id:g.id,c:i+1,study,label:(g.id==='psalms'?'Psalm':g.name)+' '+(i+1)})));
const art=`<figure class="daily-art"><img src="/anna.jpg" alt="Light catches the open book and the hand of a woman in a red cloak" width="1225" height="1536"><figcaption><a href="https://www.rijksmuseum.nl/en/collection/object/Old-Woman-Reading-Probably-the-Prophetess-Anna--c40e58abcb8b5d2d29343e130836d538" rel="noreferrer">Rembrandt · <i>Old Woman Reading</i></a><span>1631 · Rijksmuseum</span></figcaption></figure>`;
export function dailyCard(){
 return `<section id="daily-card" class="daily-card" data-books="${safe(JSON.stringify(dailyCanon))}">
 <p class="eyebrow" id="daily-date">From Genesis to Revelation</p>
 <h2 id="daily-range">Your daily reading</h2>
 <p id="daily-copy">Read the whole Bible with one question and a study note for each chapter.</p>
 <div class="actions"><a id="daily-go" class="primary" href="${planRoot}/1">Begin Genesis 1</a><a href="${planRoot}#schedule">My schedule</a></div>
 <p id="daily-warning" class="small" role="status"></p></section>`;
}
const pace=`<label for="daily-pace">My pace</label>
 <select id="daily-pace"><option value="365">One year · 3–4 chapters a day</option><option value="730">Two years · 1–2 chapters a day</option><option value="1189">One chapter a day</option></select>`;
function schedule(){
 return render('Through the Bible','Daily Guided Study from Genesis to Revelation',`
 <nav class="crumb"><a href="/guided">Guided Study</a> &nbsp; / &nbsp; Daily plan</nav>
 <article id="daily-plan">
 <h1>Through the Bible</h1>${dailyCard()}
 <section id="schedule">
 <div class="daily-settings" hidden>${pace}</div>
 <div class="guided-progress"><span id="daily-percent">All 66 books · 1,189 chapters</span><progress id="daily-meter" aria-label="Bible chapters studied" max="1189" value="0"></progress></div>
 <p class="small">Read each chapter and try its question. A walkthrough counts too. Future dates adjust if you miss a day or change pace. The dates you finished chapters stay with them.</p>
 <section id="daily-week" hidden><h2>My schedule</h2>
 <div id="daily-list"></div>
 <div class="actions"><button class="text-button" id="daily-before">Previous seven</button><button class="text-button" id="daily-now">My place</button><button class="text-button" id="daily-after">Next seven</button></div>
 <p class="small"><a id="offline-week" download>Download these readings</a> · Save an HTML copy to study offline. Return here to record your answers.</p>
 <form class="daily-settings" id="daily-jump"><label for="daily-number">Go to day</label><input id="daily-number" type="number" min="1" max="365" value="1" required><button class="text-button">Show</button></form></section>
 <noscript>Turn on JavaScript to schedule readings and save your place. You can read from the list below without it.</noscript>
 <details class="daily-index"><summary>Choose any chapter</summary>
 ${books.map(b=>`<details><summary>${b.name}</summary><div class="daily-chapters">${chapters.map((ch,i)=>ch.id===b.id?`<a data-chapter="${i+1}" aria-label="${ch.label}" href="${planRoot}/${i+1}">${ch.c}</a>`:'').join('')}</div></details>`).join('')}</details>
 <p class="small">Your dates stay in this browser. <a href="/notebook">Back up your work</a> or see your <a href="/my-stats">study record</a>.</p>
 </section></article>`);
}
async function dailyReading(n,asset,gb){
 const entry=chapters[n-1];if(!entry)return null;
 const {b,id,c,study,label}=entry;
 const [v,ask,right,wrong,other]=study.check;
 const lines=gb?[]:(await asset('/scripture/'+id+'.json'))[c-1];
 const ix=(n*7+Math.floor(n/3)+1)%3;
 const choices=[wrong,other];choices.splice(ix,0,right);
 const ref=label+':'+v,chapter='/bible/'+id+'/'+c;
 const hint=gb?'Look at verse '+v+' in your Bible.':'Look back at <a href="#v'+v+'">verse '+v+'</a>.';
 const next=n<chapters.length?'<a href="'+planRoot+'/'+(n+1)+'">Read '+chapters[n].label+'</a>':'';
 return render(label+' · Daily reading',study.question,`
 <nav class="crumb"><a href="/guided">Guided Study</a> &nbsp; / &nbsp; <a href="${planRoot}">Daily plan</a></nav>
 <article class="daily-reading" id="daily-reading" data-n="${n}" data-books="${safe(JSON.stringify(dailyCanon))}">
 <p id="daily-place" class="eyebrow">Reading ${n} of 1,189</p>
 <h1>${label}</h1>
 <p class="lead">${safe(study.question)}</p>
 <nav class="daily-links"><a href="#check">Go to the question</a><a href="${planRoot}#schedule">My schedule</a></nav>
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
 <h3>One thing to notice</h3><p>${safe(study.note)}</p>
 <div class="daily-end"><h2 tabindex="-1" id="daily-result"></h2><p id="daily-next-line"></p>
 <div class="actions"><a class="primary" id="daily-continue" href="${planRoot}">My schedule</a><a id="daily-extra" href="/my-study">My Study</a></div></div></div>
 <p id="daily-warning" class="small" role="status"></p>
 <noscript><details><summary>Read the answer</summary><p>${safe(right)} · ${ref}</p><p>${safe(study.note)}</p></details>${next}</noscript></section>
 <nav class="daily-links"><a href="${chapter}">Bible reader</a><a href="/courses/${id}/${c}">Chapter study</a>${closeLink(id,c)}<a href="/my-stats">Study record</a></nav></article>`);
}
function shelf(){
 let n=0;
 const units=guided.map((unit,i)=>`<section class="guided-unit" id="unit-${i+1}">
  <p class="eyebrow">Unit ${roman[i]||i+1} <span data-unit-progress></span></p>
  <h2>${safe(unit.title)}</h2><p>${safe(unit.lead)}</p>
  <ol class="lesson-list" start="${n+1}">${unit.lessons.map(l=>`
   <li><a href="${url(++n)}" data-lesson="${n}"><span class="number">${n}.</span><span>${safe(l.title)}<small>${passage(l.ref).label}</small></span><span class="state">Open</span></a></li>`).join('')}</ol>
 </section>`).join('');
 return render('Guided Study','',`<p class="crumb"><a href="/courses">Courses</a></p>
 <div id="guided-shelf" data-size="${course.length}">
 <section class="guided-open"><div><h1>Guided Study</h1>${dailyCard()}</div>${art}</section>
 <section class="short-lessons"><div><p class="eyebrow">At your own pace &nbsp; · &nbsp; ${course.length} short lessons</p>
 <h2>Study a few verses</h2><p>Choose a passage and try three questions with hints. These lessons are independent of your daily plan.</p>
 <div class="actions"><a id="guided-resume" class="primary" href="/guided/1">Begin the first lesson</a><a href="#lessons">Choose a lesson</a><a href="/my-stats">Study record</a></div>
 </div></section>
 <div class="guided-progress"><span id="guided-count">All lessons are open</span><progress id="guided-meter" value="0" max="${course.length}" aria-label="Lessons complete"></progress></div>
 <p class="small" id="guided-storage">No writing, grades or time limits. Your place stays in this browser and travels with your <a href="/notebook">notebook backup</a>.</p>
 <div class="guided-units" id="lessons">${units}</div></div>`);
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
 const end=next?`<a class="primary" href="${url(n+1)}">${next.unit!==l.unit?'Begin unit '+(next.unit+1):'Next lesson'} · ${safe(next.title)}</a>`:'<a class="primary" href="/guided">Review your lessons</a>';
 return render(l.title+' · '+label,l.intro,`
 <nav class="crumb" aria-label="Location"><a href="/guided">Guided Study</a> &nbsp; / &nbsp; <a href="${back}">${safe(unit.title)}</a></nav>
 <article id="guided-lesson" data-number="${n}" data-size="${course.length}">
 <p class="eyebrow">Unit ${roman[l.unit]||l.unit+1} &nbsp; · &nbsp; Lesson ${l.place+1} of ${unit.lessons.length}</p>
 <h1>${safe(l.title)}</h1><p class="lead">${safe(l.intro)}</p>
 <div class="guided-spread">
 <section class="guided-reading" id="reading"><h2><a href="${bible}">${label}</a> <small>KJV</small></h2>
 ${gb?'<p>Read this short passage in your own Bible, then try the questions.</p>':psalmHeading(id,c)+inReader(book,c,a,z)+`<div class="verses" id="scripture">${text.map((v,j)=>`<p id="v${a+j}"><sup>${a+j}</sup>${words(id,c,a+j,v)}</p>`).join('')}</div>`}
 </section>
 <div id="guided-work" hidden>
 ${l.steps.map((q,i)=>question(q,i,n)).join('')}
 <section id="guided-finish" hidden><p class="eyebrow">Lesson complete</p><h2 tabindex="-1">${l.place===unit.lessons.length-1?'A moment at the end of the unit':'One thought to keep'}</h2>
 <p>${safe(l.takeaway)}</p><p class="small" id="guided-summary"></p>
 <div class="actions">${end}<button type="button" class="text-button" id="guided-again">Try these questions again</button></div></section>
 <p class="small" id="guided-storage" role="status"></p>
 </div>
 <noscript><h2>Think it through</h2>${l.steps.map(s=>`<p>${safe(s.ask)}</p><details><summary>Read the answer</summary><p>${safe(s.options[0].join(' '))}</p></details>`).join('')}<p>${safe(l.takeaway)}</p>${end}</noscript>
 </div>
 <nav class="actions guided-exits" aria-label="Study choices"><a href="#reading">Read again</a><a href="${back}">All lessons</a><a href="/my-stats">Study record</a>${n>1?`<a href="${url(n-1)}">Previous lesson</a>`:''}${next?`<a href="${url(n+1)}">Skip to next lesson</a>`:''}</nav>
 <p class="small guided-deeper">For a longer study &nbsp; <a href="/courses/${id}/${c}">Chapter study</a> ${closeLink(id,+c)}</p>
 </article>`);
}

// One week at the selected pace. This attachment is built only from published
// material. It needs neither the notebook nor a service worker to open offline.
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
  for(let n=a;n<z;n++){
   const {id,c,label,study}=chapters[n];
   const [verse,ask,answer]=study.check;
   const listed='/scripture/'+id+'.json';
   if(!gb&&!sources.has(id))sources.set(id,await asset(listed));
   const verses=gb?'':sources.get(id)[c-1].map((t,i)=>stanza(id,c,i+1)+'<p><sup>'+(i+1)+'</sup> '+words(id,c,i+1,t)+'</p>').join('');
   readings+=`<article><h3>${label}</h3><p><i>${safe(study.question)}</i></p>
    ${gb?'<p>Read this chapter in your own King James Bible.</p>':psalmHeading(id,c)+verses}
    <section><h4>${safe(ask)}</h4><details><summary>Check your answer</summary>
    <p><strong>${safe(answer)}</strong> · ${label}:${verse}</p><p>${safe(study.note)}</p></details>
    <a href="https://veymont.io/guided/plan/${n+1}#check" rel="noreferrer">Record ${label} online</a></section></article>`;
  }
  const range=chapters[a].label+(z-a===1?'':' – '+chapters[z-1].label);
  index.push(`<li><a href="#day-${day}">${range}</a></li>`);
  days.push(`<section id="day-${day}"><h2>Day ${day}</h2>${readings}<a href="#contents">Contents</a></section>`);
 }
 return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
 <title>${title} | Veymont</title>
 <style>
 body{max-width:38rem;padding:2rem 6% 5rem;margin:auto;background:#faf4e7;color:#382b21;font:1.2rem/1.65 Georgia,serif}
 a,summary{color:#783415;text-underline-offset:.2em}summary{cursor:pointer}li{padding:.25rem}article{margin-bottom:3rem}
 h1,h2,h3{line-height:1.15;font-weight:normal}h2{border-top:3px double #997c5c;padding-top:1rem}h3{font-size:1.7rem}
 .psalm-letter{font-size:1rem;text-align:center;letter-spacing:.1em}.psalm-heading{font-style:italic}
 sup{font-size:.8rem;color:#80502e}.christ{color:#932a24;font-weight:400}
 article section{border-left:3px solid #ab8853;padding:0 1.2em}summary{padding-bottom:.5em}
 @media print{body{background:white;font-size:12pt}h2{break-before:page}h3,h4{break-after:avoid}a{color:inherit}}
 </style></head><body><header id="contents">Veymont · School of Scripture<h1>${title}</h1>
 <p>Read each chapter in the King James Bible and try the question before opening the answer. This copy works offline. To save a completion date when you’re back online, follow the link after the question and answer it in your usual browser.</p>
 <ol start="${start}">${index.join('')}</ol></header>${days.join('')}</body></html>`,{headers});
}
