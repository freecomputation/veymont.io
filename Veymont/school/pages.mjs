import {viewingGuide,testament as commentaryData} from '../.local/data.mjs';
import {explore,siteMap} from './navigation.mjs';
import {frontispiece,credits} from './art.mjs';
import {declarationPage,gospelPage,testimony} from './faith.mjs';
import {editorialResponse} from './curation.mjs';
import {dailyView,dailyCard} from './daily.mjs';
import {portalPage} from './portal.mjs';
import {oldPage} from './old.mjs';
import {readingWeek,readerPractice} from './guided.mjs';

import {curriculum,grade} from './curriculum.mjs';
import {offlinePack} from './offline.mjs';
import {writingDesk} from './writing.mjs';
import {bibliography,libraryView,writingSources,requestEdition} from './bibliography.mjs';
import {metadata,privateStudy} from './discovery.mjs';
import {sermonChapter} from './sermons.mjs';
import {closeLink,volumeSizes,teachingCopy} from './close.mjs';
import {margin,marginText,inReader,hasViewing,verseIndex,citationTray,citationText,furtherStudy} from './margins.mjs';
import {annotatedChapters,ornament,bookOpening,chapterCrown,chapterGrid,settings,words,stacks,bookList,psalmHeading,stanza,chapterPlayer,audioPage} from './reading.mjs';
import {theatre,watchBeside} from './media.mjs';
import {view,readingProgress,record,journeyNotebook} from './path.mjs';
import {requestState,unpack} from './progress.mjs';
import {assets,courses,books,passes,guides,films,directory} from '../.local/data.mjs';
const lessons=courses.flatMap(c=>c.lessons);
const N=lessons.length, numerals='I II III IV V VI VII VIII IX X XI XII'.split(' ');
const esc=x=>String(x).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const nav=[['/my-study','My Study'],['/bible','Holy Bible'],['/courses','Academy'],['/library','Library'],['/watch','Lecture Hall'],['/desk-tools','Study Desk']];
const parentSection={Scripture:'Holy Bible',Bible:'Holy Bible',Courses:'Academy',Watch:'Lecture Hall',Notebook:'Study Desk'};
const icon=(path,w=22)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const notebook=icon('M5 3h14a1 1 0 0 1 1 1v17H6a2 2 0 0 1-2-2V5q0-2 1-2M5 18h15M8 3v15m8-15v9l-2-2-2 2V3',20);
const book=icon('M12 6Q7 3 1.5 4.5V19Q7 17.5 12 20q5-2.5 10.5-1V4.5Q17 3 12 6Zm0 0v14',21);
export function header(section){
 return `<a class="vm-skip" href="#main">Skip to content</a><header class="vm-head" id="vm-top"><div class="vm-wrap"><a class="vm-brand" href="/"><img alt="" src="/mark.svg" width="55" height="55">Veymont</a><nav aria-label="School">${nav.map(([u,t])=>`<a href="${u}"${(parentSection[section]||section)===t?' aria-current="page"':''}>${t}</a>`).join('')}</nav><a class="vm-book" aria-label="My Notebook" href="/notebook"${section==='Notebook'?' aria-current="page"':''}>${notebook}<span>My Notebook</span></a>${explore}</div></header>`
}
export const footer=`<footer class="vm-foot"><div class="vm-wrap vm-colophon"><a href="/site-map">Site map</a><a href="/help">Help</a><a href="/standards">Sources</a><a href="/privacy">Privacy</a><a href="#vm-top">Back to top ↑</a></div></footer>`;
const progressPanel='';
// The two reading pages have no progress, account or activity scripts.
function faithPage(body,form){
 const client='';
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#26140e"><title>Veymont</title><link rel="icon" href="/mark.svg"><link rel="stylesheet" href="${assets['school.css']}"><link rel="stylesheet" href="${assets['refinement.css']}"><link rel="stylesheet" href="${assets['faith.css']}">${client}</head><body class="vm">${header('About')}<main id="main" class="vm-wrap narrow">${body}</main>${footer}</body></html>`;
}
function page(section,title,html,done,cls=''){
 if(html.includes('id="my-study"'))html=html.replace('<div class="study-spread">',progressPanel+'<div class="study-spread">');
 if(html.includes('id="daily-record"'))html=html.replace('<div class="rec-spread">',progressPanel+'<div class="rec-spread">');
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#26140e"><title>${esc(title)} | Veymont</title>${cls==="home"?'<link rel="preload" href="/jerusalem.jpg" as="image">':""}<link rel="icon" href="/mark.svg"><link rel="stylesheet" href="${assets['school.css']}"><link rel="stylesheet" href="${assets['refinement.css']}">${cls==='home'||cls.includes('daily-page')?'<link rel="stylesheet" href="'+assets['daily.css']+'">':''}${html.includes('id="daily-data"')?'<script src="'+assets['daily.js']+'" defer></script>':''}${cls.includes('theatre')||cls.includes('hall')?'<link rel="stylesheet" href="'+assets['lecture-hall.css']+'">':''}${cls.includes('music-lounge')?'<link rel="manifest" href="/music.webmanifest">':''}<script src="${assets['student.js']}" defer></script><script src="${assets['review.js']}" defer></script><script src="${assets['music.js']}" defer></script>${html.includes('id="portal-course"')?'<script src="'+assets['portal.js']+'" defer></script>':''}${cls.includes('ot-school')?'<script src="'+assets['old.js']+'" defer></script>':''}${section==='Bible'?'<link rel="stylesheet" href="'+assets['folio.css']+'">':''}${html.includes('data-academic')||html.includes('id="daily-record"')?'<script src="'+assets['academic.js']+'" defer></script>':''}${cls.startsWith('nt')?'<link rel="stylesheet" href="'+assets['testament.css']+'">':''}${cls.startsWith('nt')||html.includes('data-nt-report')?'<script src="'+assets['testament.js']+'" defer></script>':''}${cls==='institute'?'<link rel="stylesheet" href="'+assets['institute.css']+'">'+(html.includes('data-map-record')?'<link rel="stylesheet" href="'+assets['atlas-map.css']+'"><script src="'+assets['atlas-map.js']+'" defer></script>':'')+'<script src="'+assets['institute.js']+'" defer></script>':''}<script src="${assets['resume.js']}" defer></script><script src="${assets['reading-position.js']}" defer></script><script src="${assets['record.js']}" defer></script><script src="${assets['room.js']}" defer></script>${cls==='home'||html.includes('id="daily-record"')||html.includes('id="my-study"')?'<script src="'+assets['guided.js']+'" defer></script>':''}<script src="${assets['journal.js']}" defer></script><script src="${assets['notebook.js']}" defer></script>${html.includes('id="writing-desk"')?'<script src="'+assets['writing.js']+'" defer></script>':''}${cls.includes('hall')||cls==='narrow lecture'?'<script src="'+assets['hall.js']+'" defer></script>':''}${cls==='narrow lecture'?'<script src="'+assets['lecture.js']+'" defer></script>':''}${cls==='narrow bibliography'?'<script src="'+assets['bibliography.js']+'" defer></script>':''}${html.includes('id="margin"')||cls.startsWith('nt')||section==="Notebook" ?'<script src="'+assets['margins.js']+'" defer></script>':""}${cls.includes('f-reader')?'<script src="'+assets['folio.js']+'" defer></script>':''}</head><body class="vm" data-done="${done}" data-count="${N}" data-volumes="${volumeSizes}">${header(html.includes('id="my-study"')||html.includes('id="daily-record"')?'My Study':section)}<main class="vm-wrap ${cls}" id="main"><p hidden id="storage" role="status"></p>${html}</main>${footer}</body></html>`
}
function start(marks){
 const all=marks.done===N;
 return `<a class="primary" href="${all?'/notebook#my-seminars':'/lesson/'+marks.first}">${book}${all?'Review my work':marks.done?'First unfinished lesson':'Begin with lesson one'}</a>`
}
function lessonRows(ci,marks){
 return courses[ci].lessons.map((l,j)=>{
  const n=ci*3+j+1;
  return `<li><a href="/lesson/${n}"><span class="number">${j+1}.</span><span>${esc(l.title)}<small>${esc(l.ref.replace('-','–'))}</small></span><span class="state">${marks.has(n)?'Complete':'Open lesson'}</span></a></li>`
 }).join('')
}
function seminars(marks){
 const {done}=marks;
 const cards=courses.map((c,i)=>{
  const count=c.lessons.filter((_,j)=>marks.has(i*3+j+1)).length;
  const state=count===c.lessons.length?'Complete':count+' of '+c.lessons.length;
  return `${[0,6].includes(i)?`<h2 class="part">${i===0?'Reading the Bible':'Theology and interpretation'}</h2>`:''}<article class="course" id="course-${i+1}"><span class="roman">${numerals[i]}</span><div><h3>${esc(c.title)}</h3><p>${esc(c.intro)}</p><ol class="lesson-list">${lessonRows(i,marks)}</ol></div><span class="state">${state}</span></article>`
 }).join('');
 return page('Courses','Seminars',`<div class="intro"><p class="eyebrow">Twelve seminars &nbsp;·&nbsp; Thirty-six lessons</p><h1>Biblical and theological seminars</h1>
 <p class="lead">Choose any seminar and start with the lesson that interests you. Write about the passage, then answer a question to mark the lesson complete. Your <a href="/notebook#my-seminars">notebook</a> keeps these lessons separate from the <a href="/courses">book courses</a>.</p>
 <div class="actions">${start(marks)}<span>${done} of ${N} lessons complete</span></div>
 </div>${cards}<p>Looking for the earlier courses? <a href="/study?archive=1">Open the course archive</a>.</p>`,done,'medium')
}
function parse(ref){
 const m=/^(.+) (\d+):(\d+)(?:[-–](\d+))?$/.exec(ref);
 const b=books.find(x=>x.name===(m[1]==='Psalm'?'Psalms':m[1]));
 return {id:b.id,chapter:+m[2],start:+m[3],end:+(m[4]||m[3])}
}
const verses=(list,start,id,ch)=>list.map((s,i)=>`${stanza(id,ch,start+i)}<p id="v${start+i}"><sup>${start+i}</sup>${words(id,ch,start+i,s)}</p>`).join('');
function lesson(n,marks,gb){
 const l=lessons[n-1],i=Math.floor((n-1)/3), c=courses[i],p=parse(l.ref);
 const complete=marks.has(n);
 const after=complete?marks:marks.with(n);
 const remaining=c.lessons.map((_,j)=>i*3+j+1).filter(k=>!after.has(k));
 const next=remaining.find(k=>k>n)||remaining[0];
 const all=after.done===N;
 return page('Courses',l.title,`<div id="lesson" data-id="${n}">
 <p class="crumb"><a href="/seminars#course-${i+1}">Seminar ${numerals[i]} &nbsp; · &nbsp; ${esc(c.title)}</a></p>
 <p class="eyebrow">Lesson ${(n-1)%3+1} of 3</p><h1>${esc(l.title)}</h1>
 <section class="passage"><h2>${esc(l.ref.replace('-','–'))} <small>KJV</small></h2>
 ${gb?'<p>Please read this passage in your own Bible. The text archive is unavailable in your region.</p>':`<div class="verses">${verses(l.passage,p.start,p.id,p.chapter)}</div><a href="/bible/${p.id}/${p.chapter}#v${p.start}">Read the whole chapter</a>`}</section>
 <article class="teaching"><h2>Read closely</h2>${l.text.map(t=>'<p>'+citationText(t)+'</p>').join('')}
 ${l.sources?.length?'<h3>Further reading</h3>'+l.sources.map(s=>`<p><a href="${esc(s.url)}" rel="noreferrer">${esc(s.title)}</a></p>`).join(''):''}</article>
 <section class="work"><h2>In your notebook</h2>
 <label for="reflection">${citationText(l.prompt)}</label>
 <textarea class="ruled" rows="${n===N?15:6}" id="reflection" aria-describedby="saved" maxlength="20000" placeholder="Write your observations here."></textarea>
 <p class="small" id="saved" role="status">Your writing stays in this browser. <a href="/notebook">Save a copy</a> to keep it.</p>
 <noscript>Turn on JavaScript to save your notes and complete the lesson.</noscript>
 <form id="check" ${complete?'hidden':''}><fieldset><legend>${esc(l.question)}</legend>
 ${l.answers.map((a,j)=>`<label class="option"><input required type="radio" name="choice" value="${j}"> ${esc(a)}</label>`).join('')}</fieldset>
 <button class="primary" type="submit">Check my reading</button></form>
 <div id="feedback" role="status">${complete?esc(l.why):''}</div>
 <div class="finish" id="finish" ${complete?'':'hidden'}><p class="script">${all?'All seminars complete.':next?'Lesson complete.':'Seminar complete.'}</p>
 <a class="primary" href="${all?'/notebook#my-seminars':next?'/lesson/'+next:'/seminars'}">${all?'Review your notebook':next?'Continue with lesson '+((next-1)%3+1):'Choose another seminar'}</a></div>
 </section></div>${gb?'':citationTray}`,marks.done,'narrow lesson')
}

function notebookPage(marks,progress){
 const {done,first}=marks;
 return page('Notebook','My Notebook',`<p class="eyebrow">Private study record</p><h1>My Notebook</h1><p class="lead">Your writing stays in this browser. Download a copy before clearing your browser or moving to another computer. Anyone with the file can read your notes.</p>
 <div class="actions"><button class="primary" id="backup">Download notebook</button><label class="textlink restore-label" for="file">Restore from file</label><input type="file" id="file" accept="application/json,.json"></div>
 <nav class="note-menu"><a href="/my-study">My Study</a><a href="/my-stats">Study record</a><a href="/sermons">My sermons</a><a href="/writing">Writing desk</a><a href="#long-work">Course notes</a><a href="/bibliography#search">Reading shelves</a><a href="#collection">Study collection</a><a id="to-verses" hidden href="#my-verses">My verses</a><a href="#my-seminars">Seminars</a><a href="#journal">Commonplace book</a></nav>
 <p id="restore-status" role="status"></p><noscript>Turn on JavaScript to use your notebook.</noscript>
 <section id="restore-preview" class="work" aria-labelledby="restore-title" hidden>
 <h2 id="restore-title" tabindex="-1">Review your backup</h2>
 <p class="small" id="restore-source"></p>
 <table><thead><tr><th scope="col">Record</th><th scope="col">Here</th><th scope="col">File</th></tr></thead>
 <tbody id="restore-counts"></tbody></table>
 <p class="small" id="restore-conflicts"></p>
 <label for="restore-mode">How would you like to restore your work?</label>
 <select id="restore-mode" aria-describedby="restore-effect">
 <option value="combine">Add missing work</option>
 <option value="replace">Replace from backup</option>
 </select>
 <p id="restore-effect" class="small" aria-live="polite"></p>
 <div class="actions"><button type="button" class="text-button" id="restore-copy">Download current notebook</button>
 <button type="button" class="primary" id="restore-apply" disabled>Apply changes</button>
 <button type="button" class="text-button" id="restore-cancel">Cancel</button></div>
 <p id="restore-reminder" class="small" role="status"></p>
 </section>
 <section id="find-writing" class="work" aria-labelledby="finder-title" data-lessons="${esc(JSON.stringify(lessons.map(l=>[l.title,l.ref])))}" hidden>
 <h2 id="finder-title"><label for="finder-query">Search my notebook</label></h2>
 <div class="note-filters">
 <input type="search" id="finder-query" autocomplete="off" spellcheck="false" maxlength="160" aria-describedby="finder-hint" placeholder="Words or a passage, e.g. John 3:16">
 <select id="finder-scope" aria-label="Search within">
 <option value="">All writing</option><option value="study">Course notes</option><option value="sermon">Sermons</option>
 <option value="verse">My verses</option><option value="seminar">Seminar notes</option><option value="journal">Commonplace book</option><option value="later">Open questions</option>
 </select>
 <button class="text-button" type="button" id="finder-clear" hidden>Clear</button>
 </div>
 <p class="small" id="finder-hint">Search stays in this browser. Use quotation marks for a phrase like “living water”.</p>
 <p class="small" id="finder-count" role="status" aria-atomic="true"></p>
 <div id="finder-results"></div>
 <button class="text-button" type="button" id="finder-more" hidden>Show more results</button>
 </section><script src="${assets['finder.js']}" defer></script>
 <details class="work exchange" id="exchange" hidden>
 <summary>Sync writing between devices</summary>
 <p>Take selected studies and sermons with you. Download a file here and open it in this panel on your other device. Bring a fresh copy back when you’re ready to compare changes.</p>
 <p class="small">Only the writing you select goes in the file, including pulpit notes, earlier debate judgments and questions marked for later. Anyone with it can read those pages. Use a private folder. Veymont keeps no online copy or connection to the folder. Delete the file from your devices and any storage service when you finish. For marks, bookmarks and your complete record, use Download notebook above.</p>
 <div class="actions">
 <button type="button" class="text-button" id="exchange-export">Choose writing to take</button>
 <label class="textlink restore-label" for="exchange-in">Compare a file</label>
 <input type="file" id="exchange-in" accept=".json,application/json">
 </div>
 <p class="small">Compare a writing file or a full Veymont notebook that includes chapter studies. Selecting a file leaves this notebook unchanged until you apply your choices.</p>
 <p id="exchange-info" role="status" tabindex="-1"></p>
 <section id="exchange-preview" hidden>
 <h3 id="exchange-title" tabindex="-1"></h3>
 <p class="small" id="exchange-help"></p>
 <div class="note-filters"><input type="search" id="exchange-find" maxlength="150" aria-label="Search writings by title, passage or words" placeholder="Title, passage or words">
 <select id="exchange-kind" aria-label="Kind of writing"><option value="">All writing</option><option value="study">Chapters and papers</option><option value="close">Close readings</option><option value="sermon">Sermons</option><option value="topic">Topics</option><option value="tutorial">Questions of faith</option></select></div>
 <div class="actions"><button type="button" class="text-button" id="exchange-select">Select all shown</button>
 <button type="button" class="text-button" id="exchange-none">Clear selection</button></div>
 <p class="small" id="exchange-total" role="status"></p>
 <div id="exchange-rows"></div>
 <div class="actions"><button type="button" class="text-button" id="exchange-more">Show more</button>
 <button type="button" class="text-button" id="exchange-safety" hidden>Download originals before replacing</button>
 <button type="button" class="primary" id="exchange-apply" disabled>Apply selection</button>
 <button type="button" class="text-button" id="exchange-cancel">Cancel</button></div>
 </section></details>
 ${journeyNotebook(progress)}${verseIndex()}<section class="work" id="my-seminars"><p class="eyebrow">Seminars &nbsp; · &nbsp; ${done} of ${N} lessons complete</p><h2>${done===N?'Seminars complete':'Your seminar studies'}</h2>
 ${done<N?`<p>First unfinished lesson &nbsp; · &nbsp; <a href="/lesson/${first}">${esc(lessons[first-1].title)}</a> &nbsp; · &nbsp; ${esc(lessons[first-1].ref)}</p>`:''}
 <a href="/seminars">${done===N?'Review the seminars':'Choose any seminar or lesson'}</a>
 <h2>Seminar notes</h2><div id="entries"><p>When you write in a lesson, your work will appear here.</p></div>
 <h2><label for="journal">Commonplace book</label></h2><p>Keep a favourite verse, a question for later, or a thought from your reading.</p>
 <textarea id="journal" class="ruled" rows="7" maxlength="120000"></textarea><p class="small" role="status" id="saved">Saved in this browser as you write.</p></section>
 <h2>Historical research</h2><p><a href="/institute/desk">Open my research paper and annotations</a>. Your full notebook backup includes the research desk.</p><h2>Other records</h2>
 <p>Keep a separate, private backup of your notebook. This independent edition saves your work in this browser.</p>`,done,'narrow notebook')
}
const links=groups=>`<div class="shelves vm-shelves">${groups.map(([title,items])=>`<details><summary>${title}</summary>${items.map(([t,u])=>`<a href="${u}">${t}</a>`).join('')}</details>`).join('')}</div>`
function library(done){
 return page('Library','Library',`${stacks()}
 ${links([
 ['Bible study',[['Old Testament Studies','/old-testament'],['New Testament Studies','/new-testament'],['Bible concordance','/concordance'],['Parallel passages','/desk-tools#research'],['Cross-references','/cross-references'],['Guides to all 66 books','/desk-tools#survey']]],
 ['Browse the library',[['Authors and editors','/bibliography/authors'],['Subject shelves','/bibliography/subjects'],['Books in series','/bibliography/sets'],['Pastors’ reading guides','/bibliography#reading-guides'],['Original archive','/library?catalogue=1'],['Study Desk volumes','/desk-tools#archive']]],
 ['Historical research',[['Historical Research Institute','/institute'],['Manuscripts and early editions','/museum'],['Compare editions','/museum/compare'],['Research collections','/collections'],['G. A. Riplinger · New Age Bible Versions','/watch/riplinger-study#study']]],
 ['Words and languages',[['School of Biblical Languages','/languages'],['English dictionaries','/desk-tools#dictionary'],['Hebrew and Greek','/language'],['Word forms','/morphology'],['Grammar','/dictionary/grammar']]],
 ['Places and people',[['Biblical atlas','/atlas'],['Journeys and chronology','/atlas/chronology'],['People and places','/encyclopedia'],['Biblical timeline','/desk-tools#timeline']]],
 ['Lectures and sermons',[['Illustrated studies','/watch/hall'],['Sermon library','/watch/pulpit'],['Lecture Hall','/watch'],['Study Desk lectures','/desk-tools#lectures']]],
 ['Courses and topics',[['Pastoral Seminary','/seminary'],['Topical courses','/topics'],['Questions of faith','/questions'],['Theological seminars','/seminars'],['Topical outlines','/desk-tools#doctrine'],['Supplementary seminars','/desk-tools#academy']]],
 ['Writing and research',[['Writing desk','/writing'],['Journal','/journal'],['Research desk','/research'],['Research projects','/desk-tools#practicum']]],
 ['School records',[['Earlier coursework','/study?archive=1'],['Sources and standards','/standards'],['Report a correction','/errata']]]
 ])}`,done,'library reading-hall')
}
function bibleIndex(done){return page('Bible','The Holy Bible',bookList(),done,'library f-library')}
// Reuse the catalogue's paths and asset gate. The independent edition can
// serve a historical book here only after its supplement has been restored.
// Bound each excerpt to the indexed edition. Only explicit VERSE headings
// identify coverage. Translation and editorial material stay in the library.
async function galatiansReadings(chapter,load){
 const limits=[37,214,453,763,968,1182,1261],start=limits[chapter-1],end=limits[chapter];
 const first=Math.floor(start/320),pages=[];
 for(let i=first;i<=Math.floor((end-1)/320);i++){
  pages.push(...await load('/research/library/editions/pg-1549/'+i+'.json'));
 }
 const lines=pages.slice(start-first*320,end-first*320);
 if(lines[0]!=='CHAPTER '+chapter||lines.length!==end-start)throw Error('Edition changed');
 const rows=[];
 let row;
 for(let i=1;i<lines.length;i++){
  const text=lines[i].trim();
  const heading=/^VERSES? (\d+(?:(?:,\s*| and )\d+)*)\./.exec(text);
  if(heading){
   const verses=heading[1].split(/,\s*| and /).map(Number);
   // Two adjacent headings introduce one exposition at 4:1–2 and 5:7–8.
   if(row&&!row.paragraphs.length&&row.z+1===verses[0]){row.z=verses.at(-1);continue}
   row={a:verses[0],z:verses.at(-1),anchor:'p-'+String(start+i+1).padStart(5,'0'),paragraphs:[]};
   rows.push(row);
  }else if(row&&text)row.paragraphs.push(text);
 }
 return rows.filter(row=>row.paragraphs.length);
}
async function readingPassages(path,asset,bookAsset,gb,params){
 if(path==='/bibliography/read/pg-1549'){
  const c=params.get('chapter');
  const result=(value,status)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}});
  if(!/^[1-6]$/.test(c)||!bookAsset)return result([],404);
  if(gb)return result([],451);
  try{return result(await galatiansReadings(Number(c),bookAsset),200)}
  catch{return result([],503)}
 }
 const group=/^\/(bible|bibliography\/homiletic)\/([a-z0-9-]+)\/([1-9]\d{0,2})$/.exec(path);
 const psalm=/^\/bibliography\/treasury\/([1-9]\d{0,2})$/.exec(path);
 const id=psalm?'psalms':group?.[2],k=+(psalm?.[1]||group?.[3]);
 const b=books.findIndex(x=>x.id===id);
 const reply=(rows,status=200)=>Response.json(rows,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 if(b<0||k>books[b].chapters)return reply([],404);
 if(gb)return reply([],451);
 try{
  if(group?.[1]==='bible'){
   const {sessions}=await asset('/companions/'+id+'-'+k+'.json');
   return reply(sessions.map(({range,title,paragraphs,paired},index)=>{
    const [a,z=a]=range.split('-').map(Number);
    const [book,chapter,span]=paired.split('/');
    const name=books.find(g=>g.id===book).name;
    const compare={name:name+' '+chapter+':'+span.replace('-','–'),href:'/bible/'+book+'/'+chapter+'#v'+span};
    return {a,z,title,paragraphs,compare,study:'/close-reading/'+id+'/'+k+'/'+(index+1)};
   }));
  }
  if(!bookAsset)return reply([],404);
  if(psalm){
   const {headings,paragraphs}=await bookAsset('/research/treasury/'+k+'.json');
   const rows=[];
   for(const [i,h] of headings.entries()){
    const label=paragraphs[h];
    if(!/^EXPOSITION\b/i.test(label))continue;
    const span=/VERSES\s+(\d+)\s+(?:TO|[-–])\s*(\d+)/i.exec(label);
    const a=span?+span[1]:1,z=span?+span[2]:guides[b].studies[k-1].length;
    const section=paragraphs.slice(h+1,headings[i+1]);
    // Numbered verse comments have a full stop. Scripture blocks do not.
    // Keep a whole section when even one marker is missing or ambiguous.
    const starts=[];
    section.forEach((p,j)=>{
     const mark=/^(\d+)\.\s/.exec(p);
     if(mark)starts.push({j,n:+mark[1]});
    });
    if(starts.length===z-a+1&&starts.every(({n},j)=>n===a+j)){
     starts.forEach(({j,n},i)=>{
      let stop=starts[i+1]?.j??section.length;
      while(stop>j+1&&/^\d+\s/.test(section[stop-1]))stop--;
      rows.push({a:n,z:n,anchor:'p-'+(h+2+j),paragraphs:section.slice(j,stop)});
     });
    }else{
     const opening=section.findIndex(p=>!/^\d+\s/.test(p));
     rows.push({a,z,anchor:'p-'+(h+1),paragraphs:section.slice(Math.max(0,opening))});
    }
   }
   // Preserve anomalous transcription headings as a whole-psalm reading.
   return reply(rows.length?rows:[{a:1,z:guides[b].studies[k-1].length,anchor:'p-1',paragraphs}]);
  }
  const rows=(await bookAsset('/research/phc/'+id+'.json'))[k-1];
  return reply(rows.map(([a,z,text],i)=>({a,z:z||a,anchor:'entry-'+(i+1),paragraphs:text.split(/\n+/).filter(p=>p.trim())})));
 }catch{return reply([],503)}
}
function sourceSelect(id,hasVerse){
 return `<label class="f-source" hidden><span>Commentary</span>
 <select data-source-choice><option value="veymont">Veymont · ${hasVerse?'verse by verse':'passage study'}</option>
 ${id==='galatians'?'<option value="luther">Martin Luther · Galatians</option>':''}</select>
 <small class="f-feedback" role="status"></small></label>`;
}
function notesBeside(title,id,k,companion,previous,following){
 const setting=commentaryData.settings[id];
 const rows=companion?.exposition,nt=books.findIndex(g=>g.id===id)>=39;
 // Use the companion that supplied the notes to locate the relevant reading.
 const ends=rows?companion.sessions.map(s=>Number(s.range.split('-').at(-1))):[];
 const move=(path,v,name)=>annotatedChapters[path]?'<a class="f-link-chapter" href="/bible/'+path+'#comment-'+v+'">'+name+'</a>':'';
 return `<aside class="f-comment" id="commentary" data-volume="${id}" data-number="${k}" aria-label="Commentary"${rows?'':' hidden'}><div class="f-pin">
 <div class="f-note-top"><h2>${rows?'Verse commentary':'Commentary'}</h2><button type="button" data-done-notes hidden>Close</button></div>
 ${sourceSelect(id,!!rows)}
 <section id="reading-source" class="f-reading" hidden tabindex="-1"></section>
 ${setting?'<details class="vm-setting"><summary>Book setting · '+esc(setting.title)+'</summary><p>'+citationText(setting.text)+'</p></details>':''}
 <div class="f-leaves">${(rows||[]).map(([heading,...paragraphs],i)=>{
 const ref=title+':'+(i+1),day=ends.findIndex(x=>x>=i+1)+1;
 const lesson=nt?'/new-testament/'+id+'/'+k+'/'+day+'#v'+(i+1):'/close-reading/'+id+'/'+k+'/'+day;
 return `<section class="f-leaf" id="comment-${i+1}" tabindex="-1"><header><a class="f-reference" href="#v${i+1}">${ref}</a><h3>${esc(heading)}</h3></header>
 ${paragraphs.map(t=>'<p>'+citationText(t)+'</p>').join('')}
 ${furtherStudy(companion.further?.[i])}
 <div class="f-note-links">${hasViewing(id,k,i+1)?'<a href="#watch-v'+(i+1)+'">Watch</a>':''}<a href="#note-v${i+1}">My notes</a><a href="${lesson}">Study the passage</a></div>
 ${i===0&&previous?move(previous,annotatedChapters[previous],'Previous chapter’s commentary'):''}
 ${i===rows.length-1&&following?move(following,1,'Next chapter’s commentary'):''}
 </section>`;
 }).join('')}</div><nav class="f-turn" hidden aria-label="Browse the verse commentary"><button type="button" data-step="-1">Previous</button><span aria-live="polite"></span><button type="button" data-step="1">Next</button></nav>
 </div></aside>${citationTray}`;
}
async function biblePage(path,done,asset,gb){
 const [, ,id,k,...extra]=path.split('/'), b=books.findIndex(x=>x.id===id), info=books[b];
 if(!info||extra.length||k!==undefined&&(!/^[1-9]\d*$/.test(k)||+k>info.chapters))return null;
 const title=(id==='psalms'&&k?'Psalm':info.name)+(k?' '+k:'');
 const crumb=`<p class="crumb"><a href="/bible">Bible</a> &nbsp; · &nbsp; <a href="/bible/${id}">${info.name}</a></p>`;
 if(!k)return page('Bible',title,bookOpening(b),done,'narrow f-volume');
 if(gb)return page('Bible',title,`${crumb}<h1>${title}</h1><p>For this reading, use your own Bible. See <a href="/standards#rights">source and access details</a>.</p>`,done,'narrow');
 const [data,companion]=await Promise.all([asset('/scripture/'+id+'.json'),annotatedChapters[id+'/'+k]?asset('/companions/'+id+'-'+k+'.json'):null]);
 const notes=companion?.exposition;
 const prev=+k>1?id+'/'+(+k-1):b?books[b-1].id+'/'+books[b-1].chapters:'';
 const next=+k<info.chapters?id+'/'+(+k+1):b<65?books[b+1].id+'/1':'';
 const compare=[info.name+' '+k,...guides[b].studies[k-1].refs.map(([,i,ch,a,z])=>books[i].name+' '+ch+':'+a+(z>a?'-'+z:''))].join('; ');
 return page('Bible',title,`<div class="running">${crumb}${settings(sourceSelect(id,!!notes))}</div>
 <div class="f-sheet">${chapterCrown(b,+k,title,prev,next)}
 <p hidden id="missing-verse" role="status">That verse is beyond the end of the chapter.</p>
 <div class="f-compass"><details><summary>Chapters</summary>${chapterGrid(b,+k)}</details>
 ${notes?'<a href="#comment-1" class="f-open" aria-controls="commentary">Verse commentary</a>':`<a class="f-open f-collection" href="/courses/${id}/${k}" aria-controls="commentary">Commentary</a>`}
 ${notes?`<details class="f-outline"><summary>Find a verse note</summary>
 <nav aria-label="${title} commentary index">${notes.map(([name],i)=>`<a href="#comment-${i+1}"><span>${i+1}</span>${esc(name)}</a>`).join('')}</nav></details>`:''}
 <details><summary>Study tools</summary><div class="actions annotations"><a href="/desk-tools#read/${b}/${k}">Study Desk</a><a href="/courses/${id}/${k}">Chapter study</a>${b>=39?`<a href="/new-testament/${id}/${k}">New Testament studies</a>`:`<a href="/old-testament/${id}/${k}">Old Testament studies</a>`}${closeLink(id,+k)}<a href="/desk-tools#research/${encodeURIComponent(compare)}">Compare passages</a><a href="/sermons#text-${id}-${k}">Prepare a sermon</a>${watchBeside(id+'/'+k)}</div></details></div>
 ${chapterPlayer(id,+k,data,!gb)}
 ${psalmHeading(id,+k)}${inReader(b,k,1,data[+k-1].length,true)}
 <div class="f-spread"><article class="verses" id="scripture">${verses(data[+k-1],1,id,+k)}</article>
 ${notesBeside(title,id,k,companion,prev,next)}</div>
 ${ornament()}
 ${readerPractice(id,+k)}
 <div class="actions chapter-end">${prev?`<a href="/bible/${prev}">Previous chapter</a>`:''}<a href="/bible/${id}">All chapters</a>${next?`<a class="primary" href="/bible/${next}">Next chapter</a>`:''}</div></div>
 `,done,'narrow reader f-reader')
}
function about(done,help){
 return page('',help?'Help':'About',help?`<p class="eyebrow">A reader’s guide</p><h1>Help with your studies</h1>
 <h2>How do I plan today’s study?</h2>
 <p>Open <a href="/my-study">My Study</a> and choose your study plan. Pick a reading, the time you have and a subject. Reading times are estimates. Use the completion control in each lesson, then return to today’s study. Opening a page alone earns no credit. The list stays in this browser for the day and refreshes after midnight. You can change the plan at any time without losing marks.</p>
 <p>To follow a course calendar, choose <a href="/guided/plan#school">My curriculum</a> and set a start date. With no calendar, the first unfinished course is suggested. You can still open any course from the <a href="/courses">Academy</a>.</p>
 <h2>How do I plan my diploma?</h2><p>Use the <a href="/my-study/portal">student portal</a> to set your study days and time. Finish each reading with its question. Use the weekly checkbox after completing the readings and weekly assignment. The portal also shows your latest scores, retakes and subjects for review. You can print the transcript or download a copy.</p>
 <h2>How do I study for four years?</h2><p>The <a href="/curriculum">four-year curriculum</a> covers the entire KJV in 144 study weeks. Choose any year. On My Study, return to the first unfinished reading or assignment. Each diploma requires 90% on its open-book examinations. Retake any exam from question one. Papers and publication are optional. <a href="/curriculum/awards">View requirements</a>. Include your work and marks in a <a href="/notebook#backup">notebook backup</a> if you move to another browser.</p>
 <h2>Where should I begin?</h2><p>Choose any <a href="/courses">book of the Bible</a> or <a href="/seminars">seminar</a>. Every chapter and lesson is open. Read the passage in full, record the verse that best supports your answer and explain why. You can switch subjects at any time. The notebook records your book studies and seminar lessons separately.</p>
 <h2>Can I study the whole Bible a little each day?</h2><p>Open <a href="/guided/plan">your daily reading</a>. Choose one year, two years or one chapter a day. Read the chapter and answer its question. A walkthrough counts too. If you started in the Bible reader, the link at the end of each chapter takes you straight to its daily question. Each finished reading gets a date in this browser. When the last reading is done, the day is complete. If you miss a day, your next reading waits for you. You can change pace, work ahead or revisit any chapter.</p>
 <h2>Can I study without a connection?</h2><p>Open <a href="/guided/plan#schedule">My schedule</a>, choose the days you want and download the week. Open the saved file in a browser. Read each chapter, try its question and use the verse hint or the two related passages. Your choices last while the file stays open. Choose “Print only the question sheet” to keep a paper record. When you’re back online, use “Check your answer online” and answer there to record the chapter. The completion date is the day you finish the online question.</p>
 <h2>How can I study offline?</h2><p>Choose Save offline on a lesson or book course, then visit your <a href="/offline">offline shelf</a>. For a separate, complete school installation on a computer, see <a href="/preserve">Preserve Veymont</a>.</p>
 <h2>Where can I revisit a reading?</h2><p>Open <a href="/my-stats#rec-calendar">My study calendar</a> in your study record. Select a marked day to see your active time and revisit its chapters. A reading keeps its original completion date when you review it.</p>
 <h2>Can I print my study record?</h2><p>In your <a href="/my-stats#transcript">study transcript</a>, choose Open PDF to view your record. On an iPhone, tap Share and choose Save to Files. You can also print or download an HTML copy. You can include reading dates and practice totals. Your notes and individual answers stay out of the transcript. Finish any book in the daily plan for a personal certificate, or all 66 for a whole-Bible certificate. The optional name appears on your copy. Veymont does not save it. These are records of independent study and carry no academic credit.</p>
 <h2>Where is my progress?</h2><p>This copy keeps work in the current browser. Use the <a href="/notebook">notebook backup</a> to save a private copy.</p>
 <h2>Can I start with something shorter?</h2><p>For a survey, <a href="/guided#by-book">follow five lessons in each of the 66 books</a>. The list shows what you have finished and where to continue. These lessons are separate from the daily reading plan.</p><p>Try <a href="/guided">Guided Study</a>. Read a short passage and choose an answer to each of three questions. Ask for a hint or a walkthrough at any point. You can come back through <a href="/my-study">My Study</a>. Your writing courses keep their own place.</p>
 <h2>Where can I see my progress?</h2><p>Your <a href="/my-stats">study record</a> shows completed work, active time and how your answers change with practice. Your notebook download includes practice counts and time. You can pause recording at any time.</p>
 <h2>Where can I hear a sermon?</h2><p>Search the <a href="/watch/pulpit">sermon library</a> by subject, author or Scripture. Try the <a href="/watch/hall">lecture hall</a> for an illustrated study. You can add a private note to your commonplace book, print the text or keep your place in this browser.</p>
 <h2>Can I bring a chapter to my class?</h2><p>Open the chapter in <a href="/close-reading">Close readings</a> and choose <i>Teach this chapter</i>. Download the group handout and a separate leader’s guide. Both print from a browser. These copies use published material only. To include your own writing, start with <a href="/sermons">Sermon preparation</a> and choose Handout.</p>
 <h2>How do the close readings work?</h2><p>Choose a chapter in <a href="/close-reading">Close readings</a>. Work through the three passages at your own pace. The chapter exercise brings your earlier answers together. Your notes are also available when you write the final paper. You can move freely between readings without changing your place in the main course.</p>
 <h2>Can I check a reference without leaving my lesson?</h2><p>Choose a linked reference in a commentary, written exercise or sample paper to read the passage beside your work. Close it to return to your place. Choose “Open in Bible” to study a word, or “Prepare a sermon” to carry the passage into a draft. Where the text is unavailable, use your own King James Bible.</p>
 <h2>Can I write and print a full manuscript?</h2><p>Open the <a href="/writing">pastoral writing desk</a> to prepare a sermon, lesson, devotion or letter. Insert a KJV passage or a quotation from a reading shelf. Check the reader or pulpit copy before printing. For an editable backup with private notes, download the document or your full notebook. These drafts stay in this browser and are excluded from progress sync.</p>
 <h2>How do I collect readings for a sermon?</h2><p>Use <a href="/bibliography#search">Library search</a> to find an author or a subject. Save a work to a shelf named for your passage or series, with a short quotation and its location if you wish. Choose the shelf to download a bibliography. Private quotations are included only when selected. A full notebook backup includes your shelves and quotations.</p>
 <h2>How do I study the Old Testament?</h2><p>Open <a href="/old-testament">Old Testament studies</a> and choose any of the 39 books. Study three passages in a chapter, compare the evidence and answer the question. Chapter reviews and original verse commentary are listed separately.</p>
 <h2>How can I study the New Testament in depth?</h2><p>Open <a href="/new-testament">New Testament studies</a> for a book seminar or a daily lesson. Each chapter includes three close readings, a doctrinal study and a five-question examination. See your marks on the <a href="/new-testament/plan">five-year plan</a>. Save a copy of your writing in My Notebook.</p>
 <h2>Can I study both sides of a disputed question?</h2><p>Open the <a href="/questions">debate hall</a> and choose a question. Compare two KJV passages, answer the objections and consult the <a href="/questions/sources">historical sections</a>. Choose “Keep a copy before revising” below your answer to compare it with a later judgment. Both versions stay in your browser and are included if you export that study. The separate group guide contains only public teaching material.</p>
 <h2>Where did I write that?</h2><p>Use <a href="/notebook#find-writing">Search my notebook</a> for studies, sermon outlines, verse notes, bookmarks, seminar work and your commonplace book. Enter a reference or a few words in any order. For an exact sequence, try “good shepherd”. Choose Open questions to revisit things you set aside. Select a result to open its page.</p>
 <h2>How can I practise verses offline?</h2><p>Bookmark a verse in the <a href="/bible">Bible reader</a>. In <a href="/notebook#my-verses">My verses</a>, choose the bookmarks you want and select “Download memory cards”. Open the saved file in your browser, even without a connection. Try each verse from memory, use “First letters” for a hint and choose “Show verse” to check. The file contains the references and verse text. Your private notes stay in the notebook.</p>
 <h2>How can I bring a sermon back from another device?</h2><p>Use <a href="/notebook#exchange">Sync writing between devices</a>. Choose a draft, check its contents and download the writing file. On the other device use “Compare a file” and select what to add. If a page differs, compare both copies, save your originals and choose whether to replace it. For a round trip, repeat the process in the other direction. Sync is manual. No account is required.</p>
 <h2>Can I use my notes to teach?</h2><p>Choose “Use in a sermon” under a written study. In <a href="/sermons">Sermon preparation</a>, select the notes to copy. Edit these copies freely. The pulpit copy includes your explanations and appeal. The handout keeps the title, passage, main thought, headings, references and discussion questions. Review it before printing. Back up your manuscripts in My Notebook.</p>
 <h2>Can I check the text as I prepare a sermon?</h2><p>Enter the full book name and a chapter or verse range in <a href="/sermons">Sermon preparation</a>. Open “Read the passage here” beside the preaching text or a point. You can add the passage to the pulpit copy and keep the handout brief. Only the book and chapter are requested from Veymont. Your draft stays in your browser.</p>
 <h2>Can I keep a book of my studies?</h2><p>Choose <a href="/notebook#collection">Make a study collection</a> and select your entries. You can arrange them in Bible order or move them individually, add a title and byline, then print or download a reading copy. Save the collection by name to keep the order with the latest version of each study. Back up your notebook to move your studies and saved collections to another device.</p>
 <h2>How can I read Psalm 119 in shorter sections?</h2><p>In <a href="/bible/psalms/119">Psalm 119</a>, expand “Eight verses at a time” and select a Hebrew letter. The reader highlights those eight verses and saves your place in this browser. Open any verse and choose “In context” for a question and a companion passage.</p>
 <h2>Where can I watch a study on a verse?</h2><p>Choose a verse number in the Bible and open <strong>Watch</strong>. Choose a subject to see more. A companion reading is a connection the school suggests. A listed reading comes from the recording’s catalogue. The teacher’s profile gives the source for the tradition or ministry shown. Guest speakers may use other translations. The school’s English Scripture is the KJV.</p>
 <h2>How do I study a word or a passage?</h2><p>Tap a word in the <a href="/bible">Bible reader</a>. In the tray, tap the last word of a phrase to study the whole expression. Use the <a href="/dictionary/grammar">KJV English guide</a> to examine older forms, then compare the word in its surrounding passage. Some source scans and their transcriptions are available only in the United States. Choose a verse number with the keyboard, then use Study to choose words. In <a href="/bible/job/22#v7">Job</a>, open the speaker’s name to check a claim against another passage without leaving the verse. References shows related passages, available close readings and historical works. Notes saves your writing as you type. The links point to references detected in historical texts, so read the paragraph before using it as evidence. Bookmarks and notes appear under “My verses” in <a href="/notebook">My Notebook</a>.</p>
 <h2>How do I compare historical sources?</h2><p>Open the <a href="/institute">Historical Research Institute</a>. Save two records, then choose them at the research desk. Write down what each witness can establish and cite both in your paper. Only the paper and its selected bibliography appear on the printed copy.</p>
 <h2>How do I begin reading the original languages?</h2><p>Choose a course in the <a href="/languages">School of Biblical Languages</a>. Begin with the first lesson for the alphabet or open any passage exercise. Your best results appear on your study record.</p>
 <h2>Why does the language tab change?</h2><p>The tab follows the verse. In <a href="/bible/ezra/7#v26">Ezra 7:26</a> it reads “Aramaic”. In the blessing that follows, it reads “Hebrew”. Where a verse contains both, choose “Languages” and tap a source word. The labels follow the grammatical analysis in the <a href="/research/morphology/README.md">Open Scriptures Hebrew Bible</a>.</p>
 <h2>Can I put the study aids aside?</h2><p>Use Reading view at the top of a chapter to hide study links, change line spacing or typeface, or switch to dark paper. The verse tools still open when you choose a word or number. Your choices stay in this browser until you reset them.</p>
 <h2>How do I keep my place?</h2><p>On <a href="/courses">Courses</a>, “Resume” returns you to the book you were studying. After you finish a chapter, it offers the next one. “In order” finds the first unfinished study from Genesis onward. Studying ahead never marks skipped chapters complete.</p><p>Use the same browser and allow site storage and first-party cookies. Your notebook saves as you type. Private browsing, clearing site data or changing browsers can remove your work. In <a href="/notebook">My Notebook</a>, use “Download notebook” to keep a copy.</p>
 <h2>How do I move my writing to a new computer?</h2><p>Choose “Download notebook” in <a href="/notebook">My Notebook</a>. On the other computer, choose “Restore from file” and compare the two columns. Save a recovery copy if you have work there. Keep both files private.</p><p>“Add missing work” combines completed lessons and adds missing notes. Where records overlap, it keeps the writing, dates and practice totals already here. To choose between two drafts, use <a href="/notebook#exchange">Compare a file</a>.</p><p>“Replace from backup” restores a whole notebook. Older files replace only the categories they contain. To undo a restore, open the recovery copy and choose “Replace from backup”. If recording was paused, it stays paused.</p>
 
 <h2>Can I read on an older computer?</h2><p>The Bible and lesson readings use ordinary web pages. Writing and checking answers require JavaScript. Use your browser’s Print command for a paper copy. Some reference tools require a newer browser.</p>`:
 `<p class="eyebrow">About the school</p><h1>How to study</h1>
 <p class="lead">Read the first chapter of Genesis with a question in mind. When does God first speak to a creature, and how does that differ from speaking a thing into being? Keep your answer beside you as you read on.</p>
 <p>We use the King James Bible exclusively for Veymont’s Scripture text. Guest teachers may use any translation. Read our <a href="/declaration-of-liberty">Declaration of Academic and Spiritual Liberty</a>.</p>
 <p> Give a chapter as many sittings as it needs. At one chapter a week the readings alone span nearly twenty-three years. At three each week they take more than seven years. There is no calendar to fall behind on.</p>
 <p>When two readers disagree, try putting the strongest case for each in your notebook. Which words does each reader linger over? What does each find difficult to explain? The reading checks ask you to understand an argument. Your convictions are your own.</p>
 <p>Anyone may study here, free of charge. There are no enrolment forms, deadlines or degrees. The <a href="/library">library</a> is open from your first visit. Historical books and older lectures speak for their authors.</p><a class="primary" href="/courses">Course of study</a>
 <section id="art" class="unit"><h2>Art in the school</h2>${credits()}
 <p>The Academy opens with Rembrandt van Rijn’s <a href="https://commons.wikimedia.org/wiki/File:Rembrandt_Harmensz_van_Rijn_-_Scholar_at_his_Study_-_Google_Art_Project.jpg"><i>Scholar at his Study</i></a> (1634), National Gallery Prague. Public domain image via Google Art Project and Wikimedia Commons.</p>
 <p>Frederic Edwin Church painted <a href="https://commons.wikimedia.org/wiki/File:Church_Frederick_Edwin_Jerusalem_from_the_Mount_of_Olives.jpg"><i>Jerusalem from the Mount of Olives</i></a> in 1870. A band of sunlight picks out the city in the distance. The original belongs to the Nelson-Atkins Museum of Art.</p>
 <p>The home page introduces Genesis with a detail of Thomas Cole’s <a href="https://commons.wikimedia.org/wiki/File:Thomas_Cole_-_The_Garden_of_Eden_-_1828.jpg"><i>The Garden of Eden</i></a> (1828), in the Amon Carter Museum of American Art. </p>
 <p>The library shows Jan Davidsz. de Heem’s <a href="https://commons.wikimedia.org/wiki/File:Jan_Davidsz_de_Heem_-_Books_and_Pamplets_-_1628.jpg"><i>Books and Pamphlets</i></a> (1628). The Bible opens with Vincent van Gogh’s <a href="https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Stillleben_mit_Bibel.jpeg"><i>Still Life with Bible</i></a> (1885). Follow each title to see the entire painting.</p>
 <p>Guided Study shows Rembrandt van Rijn’s <a href="https://www.rijksmuseum.nl/en/collection/object/Old-Woman-Reading-Probably-the-Prophetess-Anna--c40e58abcb8b5d2d29343e130836d538"><i>Old Woman Reading, Probably the Prophetess Anna</i></a> (1631), Rijksmuseum, Amsterdam, SK-A-3066. Notice where the light falls on her hand and the page. The museum identifies the painting as public domain.</p>
 <p>My Study shows a <a href="https://commons.wikimedia.org/wiki/File:Antonello_da_Messina_-_St_Jerome_in_his_study_-_National_Gallery_London_detail.jpg">detail</a> from Antonello da Messina’s <a href="https://www.nationalgallery.org.uk/paintings/antonello-da-messina-saint-jerome-in-his-study"><i>Saint Jerome in his Study</i></a>, about 1475, National Gallery, London.</p>
 <p class="small">The other paintings are reproduced via Wikimedia Commons. The <a href="https://commons.wikimedia.org/wiki/File:Walnut_veneer_02_diff_8k_(JPG).jpg">walnut grain</a> comes from Poly Haven’s wood collection (CC0).</p></section>
 <section id="psalm-headings" class="unit"><h2>Reading the psalm headings</h2>
 <p>Where the King James Bible prints a heading above a psalm, the reader keeps it above the numbered lines. Compare <a href="/bible/psalms/3">Psalm 3</a> with <a href="/bible/psalms/4">Psalm 4</a>. The first points to an event in David’s life. The second includes a direction to the chief Musician. The short titles of Veymont’s lessons are our own.</p>
 <p>The headings and names of the Hebrew letters follow the KJV. See <a href="https://ebible.org/kjv/PSA051.htm" rel="noreferrer">Psalm 51 at eBible</a> and <a href="https://ebible.org/kjv/PSA119.htm" rel="noreferrer">the alphabet in Psalm 119</a>. The reader keeps the English verse numbers even where a Hebrew edition counts a heading as a verse.</p></section>
 <section class="unit"><h2>Red letters</h2><p>The red type marks words attributed to Christ. The boundaries of some speeches, especially in John 3 and Revelation, are an editorial judgment. Read the passage in black by clearing “Red letters” above a chapter. The words stay the same.</p><p>Markings adapted to the <a href="/scripture/SOURCE.md">school’s KJV text</a> from the <a href="https://github.com/nolanbaxter/kjv-bible">public domain KJV red-letter data</a>.</p></section>`,done,'narrow prose')
}

export async function school(request,asset,store,bookAsset=asset){
 const restriction=editorialResponse(request);if(restriction)return restriction;
 const url=new URL(request.url),path=url.pathname.replace(/\/+$/,'')||'/';
 if(request.method==='POST'&&path.startsWith('/bibliography/request/'))return requestEdition(path,request,store);
 
 const marks=requestState(request,'vm_place',passes),done=marks.done;
 const gb=request.cf?.country==='GB',progress=readingProgress(request);
 const literary=path==='/school/advance'||path==='/school/resume';
 if(literary||path==='/school/examination'||path==='/school/check'||path==='/school/restore'){
  const reply=(obj,status=200,token)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store',...(token?{'Set-Cookie':(literary?'vm_books=':'vm_place=')+token+'; Max-Age=31536000; Path=/; SameSite=Lax'+(url.protocol==='https:'?'; Secure':'')}:{} )}});
  if(request.method!=='POST'||request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Open the lesson on Veymont and try again.'},403);
  if(Number(request.headers.get('Content-Length'))>450)return reply({error:'Request too long.'},400);
  const buf=await request.text();if(buf.length>450)return reply({error:'Request too long.'},400);
  let input;try{input=JSON.parse(buf)}catch{}
  if(path==='/school/examination'){
   const result=grade(input);
   return result?reply(result):reply({error:'Check every answer before submitting.'},400);
  }
  if(literary)return record(input,progress,reply,path==='/school/resume');
  if(path==='/school/restore'){
   const restored=unpack(input?.pass,passes);
   if(!restored||(input.done!==undefined&&input.done!==restored.done))return reply({error:'This record is not recognised.'},400);
   if(input.combine===true){
    const {done,pass}=marks.union(restored);
    return reply({done,pass},200,pass||'none')
   }
   return reply({done:restored.done},200,restored.pass||'none');
  }
  const n=input?.lesson,choice=input?.choice;
  if(!Number.isInteger(n)||n<1||n>N||!Number.isInteger(choice)||choice<0||choice>2)return reply({error:'Reopen the current lesson and try again.'},400);
  const l=lessons[n-1];
  if(choice!==l.correct)return reply({ok:false});
  const updated=marks.with(n);
  return reply({ok:true,why:l.why,pass:updated.pass,done:updated.done},200,updated.pass);
 }
 if(!['GET','HEAD'].includes(request.method))return null;
 if(url.searchParams.get('reader')==='passages'&&/^\/(?:bible|bibliography)\//.test(path))return readingPassages(path,asset,bookAsset,gb,url.searchParams);
 if(path.startsWith('/offline-pack/')){
  const pack=await offlinePack(path.slice('/offline-pack/'.length),asset);
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, noarchive'};
  return new Response(pack&&request.method!=='HEAD'?JSON.stringify(pack):null,{status:pack?200:404,headers})
 }
 if(path.startsWith('/listening/'))return audioPage(path,gb,asset,request.method);
 if(path.startsWith('/teaching/'))return teachingCopy(path,asset,gb,request.method);
 if(path.startsWith('/guided/week/'))return readingWeek(path,asset,gb,request.method);
 if(path.startsWith('/sermons/text/'))return sermonChapter(path,gb,asset);
 if(path==='/watch/verse-guide.json'){
  const headers={'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex','Cache-Control':'public, max-age=600'};
  return new Response(request.method==='HEAD'?null:JSON.stringify(viewingGuide),{headers});
 }
 if(path.startsWith('/margin-text/'))return marginText(path,gb,asset,request.method);
 if(path.startsWith('/margin/'))return margin(path,gb,asset,!!bookAsset);
 let html;
 if(path==='/study'&&!url.searchParams.has('archive'))return Response.redirect(new URL('/courses',url),308);
 if(path==='/verse-of-the-day'||path==='/daily/')return Response.redirect(new URL('/daily'+url.search,url),308);
 if(path==='/support'||path==='/membership')return Response.redirect(new URL('/',url),302);
 const quiet=path==='/declaration'||path==='/gospel';
 const v=quiet?null:path==='/site-map'?siteMap():path==='/daily'?dailyView(url, new Date(), annotatedChapters, ornament()):path==='/my-study/portal'?portalPage(url):path==='/old-testament'||path.startsWith('/old-testament/')?await oldPage(path,asset,gb):path==='/curriculum'||path.startsWith('/curriculum/')?curriculum(path,url):path.startsWith('/bibliography/')?await libraryView(path,url,bookAsset,store):path==='/music'||path==='/music/study'||path==='/watch'||path.startsWith('/watch/')?theatre(path,gb):await view(path,progress,asset,gb);
 if(v){
  if(path==='/daily'&&gb&&v.status===200){v.status=451;v.body='<p class="eyebrow">Veymont · King James Bible</p><h1>Verse of the Day</h1><p>The displayed KJV passage is unavailable in this territory. Use your own King James Bible for study.</p><p><a href="/standards#rights">Scripture delivery and sources</a> · <a href="/courses">Open the courses</a></p>'}
  if(path==='/'&&!gb)v.body=v.body.replace('<div class="vm-wrap home-columns">','<div class="vm-wrap daily-home">'+dailyCard()+'</div><div class="vm-wrap home-columns">');
  const refs=!gb&&(v.cls?.startsWith('nt')||v.guest||v.section==='Courses'&&v.body.includes('data-writing="'));
  const back=/^\/(?:guided\/(?:plan\/)?\d+|new-testament\/[a-z0-9-]+\/\d+\/[1-5]|topics\/[a-z0-9-]+\/(?:\d+|exam|paper))$/.test(path)?
    '<p class="return-day"><a href="/my-study#daybook">Return to today’s study</a></p>':'';
  html=page(v.section,v.title,v.body+back+(refs?citationTray:''),done,v.cls);
 }
 else if(path==='/offline')html=page('My Study','Offline shelf',`<article class="offline-page">
 <p class="crumb"><a href="/my-study">My Study</a> &nbsp; / &nbsp; On this device</p><h1>Offline shelf</h1>
 <p>Open a <a href="/courses">book course</a> or <a href="/guided">guided study</a> while connected. Choose <b>Save offline</b> for the material you want to take with you.</p>
 <div id="offline-shelf"></div>
 <noscript>Enable JavaScript to use your offline shelf.</noscript>
 <details><summary>Reading without a connection</summary>
 <p>Bookmark this page and open it once while connected. The shelf belongs to this browser. If you clear site data, you may lose these copies. Keep a downloaded copy for longer trips.</p>
 <p>Bring your King James Bible for the passages. The shelf keeps Veymont’s own study notes and references on this device. Linked editions and online assessments need a connection. You can separately save the <a href="/music">study music collection</a> for offline listening.</p></details></article>`,done,'narrow');
 else if(path==='/declaration')html=faithPage(await declarationPage(asset,gb),true);
 else if(path==='/gospel')html=faithPage(await gospelPage(asset,gb),false);
 else if(path==='/seminars')html=seminars(marks);
 else if(path==='/library'&&!['catalogue','q','subject','offset'].some(k=>url.searchParams.has(k)))html=library(done);
 else if(path==='/writing')html=page('Notebook','Pastoral writing desk',writingDesk()+writingSources(),done,'medium writing');
 else if(path==='/bibliography')html=page('Library','Find a reading',bibliography(store?await store.list():new Set()),done,'narrow bibliography');
 else if(path==='/notebook')html=notebookPage(marks,progress);
 else if(path==='/about'||path==='/help')html=about(done,path==='/help');
 else if(path==='/bible')html=bibleIndex(done);
 else if(path.startsWith('/bible/'))html=await biblePage(path,done,asset,gb);
 else if(/^\/lesson\/[1-9]\d?$/.test(path)&&+path.slice(8)<=N)html=lesson(+path.slice(8),marks,gb);
 else return null;
 if(request.cf?.country==='US'&&html)html=html.replace('id="term-wordbook"','id="term-wordbook" data-excerpts');
 if(!html)return new Response('Page not found',{status:404});
 if(path.startsWith('/curriculum')||path==='/my-study'||path==='/my-study/portal'||path==='/notebook'){
  html=html.replace('</body>','<script src="'+assets['four-years.js']+'" defer></script><script src="'+assets['awards.js']+'" defer></script></body>');
 }
 if(/^\/(?:offline$|curriculum\/[1-4]\/[1-3]$|courses\/[a-z0-9-]+(?:\/\d+)?$|bible\/[a-z0-9-]+\/\d+$|(?:lesson|guided(?:\/plan)?)\/\d+$|(?:topics|seminary|languages)\/[a-z0-9-]+\/\d+$|(?:close-reading|new-testament)\/[a-z0-9-]+\/\d+\/[1-5]$)/.test(path)&&(!gb||!path.startsWith('/bible/'))){
  html=html.replace('</body>','<script src="'+assets['offline.js']+'" defer></script></body>');
 }
 html=frontispiece(html,path);
 const hidden=v?.withheld||(v?.status&&v.status!==200)||(path==='/daily'&&url.searchParams.has('date'))||privateStudy(path)||path.startsWith('/bibliography/edition/')&&v?.body.includes('Request a book ·')||gb&&(/^\/bible\/[^/]+\/\d+$/.test(path)||films.some(f=>path==='/watch/'+f.slug));
 // Never forward notebook state, search terms, day numbers or a private writing path.
 const sharePage=!hidden&&/^\/(?:bible|courses|lesson|topics|close-reading|guided|questions|library|bibliography|watch|seminars)(?:\/[a-z0-9_-]+)*$/.test(path);
 const correctionLink=sharePage?'/errata?target='+encodeURIComponent(path)+'#suggest':'/errata';
 html=html.replace('<a href="/standards">Sources</a>',match=>match+'<a href="'+correctionLink+'">Corrections</a>');
 const head=metadata(path,v?.title,v?.description,hidden);
 html=html.replace(/<title>[^<]*<\/title>/,()=>head);
 if(!quiet)html=html.replace('<body class="vm"','<body class="vm" data-progress="'+progress.done+'"');
 return new Response(request.method==='HEAD'?null:html,{status:v?.status||200,headers:{
  'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':quiet?'no-referrer':'strict-origin-when-cross-origin',
  'Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'self'; object-src 'none'; frame-src 'self'; media-src 'self' blob:; form-action 'self'",
  ...(hidden?{'X-Robots-Tag':'noindex, noarchive'}:{})
 }})
}
