import {readingWeek} from './guided.mjs';
import {crawl} from './crawl.mjs';
import {metadata,privateStudy} from './discovery.mjs';
import {sermonChapter} from './sermons.mjs';
import {closeLink,volumeSizes,teachingCopy} from './close.mjs';
import {margin,inReader,verseIndex,citationTray,citationText} from './margins.mjs';
import {settings,words,stacks,bookList,psalmHeading,stanza} from './reading.mjs';
import {theatre,watchBeside} from './media.mjs';
import {view,readingProgress,record,journeyNotebook} from './path.mjs';
import {requestState,unpack} from './progress.mjs';
import {assets,courses,books,passes,tracks,guides,films} from './data.mjs';
const lessons=courses.flatMap(c=>c.lessons);
const N=lessons.length, numerals='I II III IV V VI VII VIII IX X XI XII'.split(' ');
const esc=x=>String(x).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const nav=[['/','Home'],['/courses','Courses'],['/bible','Bible'],['/library','Library'],['/watch','Watch'],['/desk-tools','Study Desk']];
const icon=(path,w=22)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const notebook=icon('M5 3h14a1 1 0 0 1 1 1v17H6a2 2 0 0 1-2-2V5q0-2 1-2M5 18h15M8 3v15m8-15v9l-2-2-2 2V3',20);
const book=icon('M12 6Q7 3 1.5 4.5V19Q7 17.5 12 20q5-2.5 10.5-1V4.5Q17 3 12 6Zm0 0v14',21);
export function header(section){
 return `<a class="vm-skip" href="#main">Skip to content</a><header class="vm-head"><div class="vm-wrap"><a class="vm-brand" href="/"><img alt="" src="/mark.svg" width="55" height="55">Veymont</a><nav aria-label="School">${nav.map(([u,t])=>`<a href="${u}"${section===t?' aria-current="page"':''}>${t}</a>`).join('')}</nav><a class="vm-book" href="/notebook"${section==='Notebook'?' aria-current="page"':''}>${notebook}My Notebook</a></div></header>`
}
export const footer=`<footer class="vm-foot"><div class="vm-wrap"><a href="/my-study">My Study</a><a href="/guided">Guided Study</a><a href="/sermons">Sermon preparation</a><a href="/topics">Topical courses</a><a href="/music" target="_blank" rel="noopener">Study music</a><a href="/seminars">Seminars</a><a href="/questions">Questions of faith</a><a href="/about">About the school</a><a href="/help">Help</a><a href="/standards">Sources</a><a href="/privacy">Privacy</a><a href="/my-account">Student accounts</a></div></footer>`;
function page(section,title,html,done,cls=''){
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#26140e"><title>${esc(title)} | Veymont</title>${cls==="home"?'<link rel="preload" href="/jerusalem.jpg" as="image">':""}<link rel="icon" href="/mark.svg"><link rel="stylesheet" href="${assets['school.css']}"><script src="${assets['record.js']}" defer></script><script src="${assets['room.js']}" defer></script>${cls==='home'||html.includes('id="daily-record"')||html.includes('id="my-study"')?'<script src="'+assets['guided.js']+'" defer></script>':''}<script src="${assets['journal.js']}" defer></script><script src="${assets['notebook.js']}" defer></script>${html.includes('id="margin"')||section==="Notebook" ?'<script src="'+assets['margins.js']+'" defer></script>':""}</head><body class="vm" data-done="${done}" data-count="${N}" data-volumes="${volumeSizes}">${header(section)}<main class="vm-wrap ${cls}" id="main"><p hidden id="storage" role="status"></p>${html}</main>${footer}</body></html>`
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
 return page('Notebook','My Notebook',`<p class="eyebrow">Private study record</p><h1>My Notebook</h1><p class="lead">Your work stays in this browser. Download a copy before clearing your browser or moving to another computer. Anyone with the file can read your notes.</p>
 <div class="actions"><button class="primary" id="backup">Download notebook</button><label class="textlink restore-label" for="file">Restore from file</label><input type="file" id="file" accept="application/json,.json"></div>
 <nav class="note-menu"><a href="/my-study">My Study</a><a href="/my-stats">Study record</a><a href="/sermons">My sermons</a><a href="#long-work">Course notes</a><a href="#collection">Study collection</a><a id="to-verses" hidden href="#my-verses">My verses</a><a href="#my-seminars">Seminars</a><a href="#journal">Commonplace book</a></nav>
 <p id="restore-status" role="status"></p><noscript>Turn on JavaScript to use your notebook.</noscript>
 ${journeyNotebook(progress)}${verseIndex()}<section class="work" id="my-seminars"><p class="eyebrow">Seminars &nbsp; · &nbsp; ${done} of ${N} lessons complete</p><h2>${done===N?'Seminars complete':'Your seminar studies'}</h2>
 ${done<N?`<p>First unfinished lesson &nbsp; · &nbsp; <a href="/lesson/${first}">${esc(lessons[first-1].title)}</a> &nbsp; · &nbsp; ${esc(lessons[first-1].ref)}</p>`:''}
 <a href="/seminars">${done===N?'Review the seminars':'Choose any seminar or lesson'}</a>
 <h2>Seminar notes</h2><div id="entries"><p>When you write in a lesson, your work will appear here.</p></div>
 <h2><label for="journal">Commonplace book</label></h2><p>Keep a favourite verse, a question for later, or a thought from your reading.</p>
 <textarea id="journal" class="ruled" rows="7" maxlength="120000"></textarea><p class="small" role="status" id="saved">Saved in this browser as you write.</p></section>
 <h2>Other records</h2>
 <p><a href="/desk-tools#notebook">Verse notes and bookmarks</a> and <a href="/desk-tools#research">research folios</a> made here travel with your download. Earlier work kept at <a href="https://study.veymont.io/#notebook">study.veymont.io</a> stays there until you transfer a copy.</p><p>Used a school account before? <a href="/my-account">Visit your account</a> to find the earlier coursework.</p>`,done,'narrow notebook')
}
const links=groups=>`<div class="shelves">${groups.map(([title,items])=>`<section><h2>${title}</h2>${items.map(([t,u])=>`<a href="${u}">${t}</a>`).join('')}</section>`).join('')}</div>`
function library(done){
 return page('Library','Library',`${stacks()}
 ${links([
 ['Scripture',[['Read the Bible','/bible'],['Audio Bible','/lectures'],['Bible concordance','/concordance'],['Parallel passages','/desk-tools#research'],['Cross-references','/cross-references']]],
 ['Historical texts',[['Catalogue of 216 works','/library?catalogue=1'],['Selected volumes','/desk-tools#archive'],['Manuscripts and early editions','/museum'],['Compare editions','/museum/compare'],['Research collections','/collections']]],
 ['Words and languages',[['English dictionaries','/desk-tools#dictionary'],['Historical wordbook','/dictionary/historical'],['Hebrew and Greek','/language'],['Word forms','/morphology'],['Grammar','/dictionary/grammar']]],
 ['Places and people',[['Biblical atlas','/atlas'],['Journeys and chronology','/atlas/chronology'],['People and places','/encyclopedia'],['Biblical timeline','/desk-tools#timeline']]],
 ['Further study',[['Topical courses','/topics'],['Watch','/watch'],['Questions of faith','/questions'],['Theological seminars','/seminars'],['Guides to all 66 books','/desk-tools#survey'],['Topical outlines','/desk-tools#doctrine'],['Research projects','/desk-tools#practicum'],['Supplementary seminars','/desk-tools#academy'],['Lectures and sermons','/desk-tools#lectures']]],
 ['School records',[['Journal','/journal'],['Research desk','/research'],['Earlier coursework','/study?archive=1'],['Sources and standards','/standards'],['Report a correction','/errata']]]
 ])}`,done,'library')
}
function bibleIndex(done){return page('Bible','The Holy Bible',bookList(),done,'library')}
async function biblePage(path,done,asset,gb,audioAllowed){
 const [, ,id,k,...extra]=path.split('/'), b=books.findIndex(x=>x.id===id), info=books[b];
 if(!info||extra.length||k!==undefined&&(!/^[1-9]\d*$/.test(k)||+k>info.chapters))return null;
 const title=(id==='psalms'&&k?'Psalm':info.name)+(k?' '+k:'');
 const crumb=`<p class="crumb"><a href="/bible">Bible</a> &nbsp; · &nbsp; <a href="/bible/${id}">${info.name}</a></p>`;
 if(!k)return page('Bible',title,`${crumb}<p class="eyebrow">King James Version</p><h1>${title}</h1><h2>Choose a chapter</h2><p><a href="/courses/${id}">Study this book</a></p><nav class="chapters" aria-label="Chapters">${Array.from({length:info.chapters},(_,i)=>`<a href="/bible/${id}/${i+1}">${i+1}</a>`).join('')}</nav>`,done,'narrow');
 if(gb)return page('Bible',title,`${crumb}<h1>${title}</h1><p>For this reading, use your own Bible. See <a href="/standards#rights">source and access details</a>.</p>`,done,'narrow');
 const data=await asset('/scripture/'+id+'.json');
 const prev=+k>1?id+'/'+(+k-1):b?books[b-1].id+'/'+books[b-1].chapters:'';
 const next=+k<info.chapters?id+'/'+(+k+1):b<65?books[b+1].id+'/1':'';
 const compare=[info.name+' '+k,...guides[b].studies[k-1].refs.map(([,i,ch,a,z])=>books[i].name+' '+ch+':'+a+(z>a?'-'+z:''))].join('; ');
 const track=audioAllowed&&tracks.find(t=>t.book===id&&t.firstChapter<=+k&&t.lastChapter>=+k);
 return page('Bible',title,`<div class="running">${crumb}${settings}</div><header class="chapter-title"><p class="eyebrow">King James Version</p><h1 id="chapter">${title}</h1></header>
 <p hidden id="missing-verse" role="status">That verse is beyond the end of the chapter.</p>
 <div class="actions annotations"><a href="/desk-tools#read/${b}/${k}">Study Desk</a><a href="/courses/${id}/${k}">Chapter study</a>${closeLink(id,+k)}<a href="/desk-tools#research/${encodeURIComponent(compare)}">Compare passages</a><a href="/sermons#text-${id}-${k}">Prepare a sermon</a>${watchBeside(id+'/'+k)}</div>
 ${track?`<div class="recording"><span>${esc(track.title.replace(/^\d+ - /,''))} · LibriVox</span><audio controls preload="none" src="${esc(track.audioUrl)}"></audio></div>`:''}
 ${psalmHeading(id,+k)}${inReader(b,k,1,data[+k-1].length,true)}
 <article class="verses" id="scripture">${verses(data[+k-1],1,id,+k)}</article>
 <div class="actions chapter-end">${prev?`<a href="/bible/${prev}">Previous chapter</a>`:''}<a href="/bible/${id}">All chapters</a>${next?`<a class="primary" href="/bible/${next}">Next chapter</a>`:''}</div>`,done,'narrow reader')
}
function about(done,help){
 return page('',help?'Help':'About',help?`<p class="eyebrow">A reader’s guide</p><h1>Help with your studies</h1>
 <h2>Where should I begin?</h2><p>Choose any <a href="/courses">book of the Bible</a> or <a href="/seminars">seminar</a>. Every chapter and lesson is open. Read the passage in full, record the verse that best supports your answer and explain why. You can switch subjects at any time. The notebook records your book studies and seminar lessons separately.</p>
 <h2>Can I study the whole Bible a little each day?</h2><p>Open <a href="/guided/plan">your daily reading</a>. Choose one year, two years or one chapter a day. Read the chapter and answer its question. A walkthrough counts too. Each finished reading gets a date in this browser. When the last reading is done, the day is complete. If you miss a day, your next reading waits for you. You can change pace, work ahead or revisit any chapter.</p>
 <h2>Can I study without a connection?</h2><p>Open <a href="/guided/plan#schedule">My schedule</a>, choose the days you want and download the week. Open the saved HTML file in a browser for readings, questions and answers. Use the links at the end of each chapter when you’re back online to record the work. The date recorded is the day you complete the online question.</p>
 <h2>Can I print my study record?</h2><p>In your <a href="/my-stats#transcript">study transcript</a>, print your progress by book. Finish any book in the daily plan for a personal certificate, or all 66 for a whole-Bible certificate. The name you type for printing stays on this page. These are records of independent study and carry no academic credit.</p>
 <h2>Can I start with something shorter?</h2><p>Try <a href="/guided">Guided Study</a>. Read a short passage and choose an answer to each of three questions. Ask for a hint or a walkthrough at any point. You can come back through <a href="/my-study">My Study</a>. Your writing courses keep their own place.</p>
 <h2>Where can I see my progress?</h2><p>Your <a href="/my-stats">study record</a> shows completed work, active time and how your answers change with practice. Practice counts and time are stored in this browser and included in your notebook download. You can pause recording at any time.</p>
 <h2>Can I bring a chapter to my class?</h2><p>Open the chapter in <a href="/close-reading">Close readings</a> and choose <i>Teach this chapter</i>. Download the group handout and a separate leader’s guide. Both print from a browser. These copies use published material only. To include your own writing, start with <a href="/sermons">Sermon preparation</a> and choose Handout.</p>
 <h2>How do the close readings work?</h2><p>Choose a chapter in <a href="/close-reading">Close readings</a>. Work through the three passages at your own pace. The chapter exercise brings your earlier answers together. Your notes are also available when you write the final paper. You can move freely between readings without changing your place in the main course.</p>
 <h2>Can I check a reference without leaving my lesson?</h2><p>Choose a linked reference in a commentary, written exercise or sample paper to read the passage beside your work. Close it to return to your place. Choose “Open in Bible” to study a word, or “Prepare a sermon” to carry the passage into a draft. Where the text is unavailable, use your own King James Bible.</p>
 <h2>Can I use my notes to teach?</h2><p>Choose “Use in a sermon” under a written study. In <a href="/sermons">Sermon preparation</a>, select the notes to copy. Edit these copies freely. The pulpit copy includes your explanations and appeal. The handout keeps the title, passage, main thought, headings, references and discussion questions. Review it before printing. Back up your manuscripts in My Notebook.</p>
 <h2>Can I check the text as I prepare a sermon?</h2><p>Enter the full book name and a chapter or verse range in <a href="/sermons">Sermon preparation</a>. Open “Read the passage here” beside the preaching text or a point. You can add the passage to the pulpit copy and keep the handout brief. Only the book and chapter are requested from Veymont. Your draft stays in your browser.</p>
 <h2>Can I keep a book of my studies?</h2><p>Choose <a href="/notebook#collection">Make a study collection</a> and select your entries. You can arrange them in Bible order or move them individually, add a title and byline, then print or download a reading copy. Save the collection by name to keep the order with the latest version of each study. Back up your notebook to move your studies and saved collections to another device.</p>
 <h2>How can I read Psalm 119 in shorter sections?</h2><p>In <a href="/bible/psalms/119">Psalm 119</a>, expand “Eight verses at a time” and select a Hebrew letter. The reader highlights those eight verses and saves your place in this browser. Open any verse and choose “In context” for a question and a companion passage.</p>
 <h2>How do I study a word or a passage?</h2><p>Tap a word in the <a href="/bible">Bible reader</a>. In the tray, tap the last word of a phrase to study the whole expression. For matching words, open Wright’s <a href="/dictionary/historical">Bible Word-Book</a> to compare the 1884 entry with your passage. Some source scans and their transcriptions are available only in the United States. Choose a verse number with the keyboard, then use Study to choose words. In <a href="/bible/job/22#v7">Job</a>, open the speaker’s name to check a claim against another passage without leaving the verse. References shows related passages, available close readings and historical works. Notes saves your writing as you type. The links point to references detected in historical texts, so read the paragraph before using it as evidence. Bookmarks and notes appear under “My verses” in <a href="/notebook">My Notebook</a>.</p>
 <h2>Why does the language tab change?</h2><p>The tab follows the verse. In <a href="/bible/ezra/7#v26">Ezra 7:26</a> it reads “Aramaic”. In the blessing that follows, it reads “Hebrew”. Where a verse contains both, choose “Languages” and tap a source word. The labels follow the grammatical analysis in the <a href="/research/morphology/README.md">Open Scriptures Hebrew Bible</a>.</p>
 <h2>Can I put the study aids aside?</h2><p>Use Reading view at the top of a chapter to hide study links, change line spacing or typeface, or switch to dark paper. The verse tools still open when you choose a word or number. Your choices stay in this browser until you reset them.</p>
 <h2>How do I keep my place?</h2><p>On <a href="/courses">Courses</a>, “Resume” returns you to the book you were studying. After you finish a chapter, it offers the next one. “In order” finds the first unfinished study from Genesis onward. Studying ahead never marks skipped chapters complete.</p><p>Use the same browser and allow site storage and first-party cookies. Your notebook saves as you type. Private browsing, clearing site data or changing browsers can remove your work. In <a href="/notebook">My Notebook</a>, use “Download notebook” to keep a copy.</p>
 <h2>How do I move to a new computer?</h2><p>Download your notebook, then open My Notebook on the other computer and choose “Restore from file”. Make a copy of existing work first. Restoring a school notebook replaces the local notebook and study records on that browser. The file contains plain text, so keep it somewhere private.</p>
 <h2>Where are my older notes?</h2><p>Sign in to <a href="/my-account">an earlier school account</a> for its records. Open <a href="https://study.veymont.io/#notebook">the original Scripture Desk</a> in the browser where you used it to download its records. You can import that file here.</p>
 <h2>Can I read on an older computer?</h2><p>The Bible and lesson readings use ordinary web pages. Writing and checking answers require JavaScript. Use your browser’s Print command for a paper copy. Audio and some reference tools require a newer browser.</p>`:
 `<p class="eyebrow">About the school</p><h1>How to study</h1>
 <p class="lead">Read the first chapter of Genesis with a question in mind. When does God first speak to a creature, and how does that differ from speaking a thing into being? Keep your answer beside you as you read on.</p>
 <p>Our common text is the King James Bible. Give a chapter as many sittings as it needs. At one chapter a week the readings alone span nearly twenty-three years. At three each week they take more than seven years. There is no calendar to fall behind on.</p>
 <p>When two readers disagree, try putting the strongest case for each in your notebook. Which words does each reader linger over? What does each find difficult to explain? The reading checks ask you to understand an argument. Your convictions are your own.</p>
 <p>Anyone may study here, free of charge. There are no enrolment forms, deadlines or degrees. The <a href="/library">library</a> is open from your first visit. Historical books and older lectures speak for their authors.</p><a class="primary" href="/courses">Course of study</a>
 <section id="art" class="unit"><h2>Art in the school</h2>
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

export async function school(request,asset){
 const url=new URL(request.url),path=url.pathname.replace(/\/+$/,'')||'/';
 const discovery=crawl(request);if(discovery)return discovery;
 const marks=requestState(request,'vm_place',passes),done=marks.done;
 const gb=request.cf?.country==='GB',progress=readingProgress(request);
 const literary=path==='/school/advance'||path==='/school/resume';
 if(literary||path==='/school/check'||path==='/school/restore'){
  const reply=(obj,status=200,token)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store',...(token?{'Set-Cookie':(literary?'vm_books=':'vm_place=')+token+'; Max-Age=31536000; Path=/; SameSite=Lax'+(url.protocol==='https:'?'; Secure':'')}:{} )}});
  if(request.method!=='POST'||request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Open the lesson on Veymont and try again.'},403);
  if(Number(request.headers.get('Content-Length'))>450)return reply({error:'Request too long.'},400);
  const buf=await request.text();if(buf.length>450)return reply({error:'Request too long.'},400);
  let input;try{input=JSON.parse(buf)}catch{}
  if(literary)return record(input,progress,reply,path==='/school/resume');
  if(path==='/school/restore'){
   const restored=unpack(input?.pass,passes);
   if(!restored||(input.done!==undefined&&input.done!==restored.done))return reply({error:'This record is not recognised.'},400);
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
 if(path.startsWith('/teaching/'))return teachingCopy(path,asset,gb,request.method);
 if(path.startsWith('/guided/week/'))return readingWeek(path,asset,gb,request.method);
 if(path.startsWith('/sermons/text/'))return sermonChapter(path,gb,asset);
 if(path.startsWith('/margin/'))return margin(path,gb,asset,request.cf?.country==='US');
 let html;
 if(path==='/study'&&!url.searchParams.has('archive'))return Response.redirect(new URL('/courses',url),308);
 if(path==='/support'||path==='/membership')return Response.redirect(new URL('/',url),302);
 const v=path==='/music'||path==='/watch'||path.startsWith('/watch/')?theatre(path,gb):await view(path,progress,asset,gb);
 if(v){
  const refs=!gb&&v.section==='Courses'&&v.body.includes('data-writing="');
  html=page(v.section,v.title,v.body+(refs?citationTray:''),done,v.cls);
 }
 else if(path==='/seminars')html=seminars(marks);
 else if(path==='/library'&&!['catalogue','q','subject','offset'].some(k=>url.searchParams.has(k)))html=library(done);
 else if(path==='/notebook')html=notebookPage(marks,progress);
 else if(path==='/about'||path==='/help')html=about(done,path==='/help');
 else if(path==='/bible')html=bibleIndex(done);
 else if(path.startsWith('/bible/'))html=await biblePage(path,done,asset,gb,request.cf?.country==='US');
 else if(/^\/lesson\/[1-9]\d?$/.test(path)&&+path.slice(8)<=N)html=lesson(+path.slice(8),marks,gb);
 else return null;
 if(request.cf?.country==='US'&&html)html=html.replace('id="term-wordbook"','id="term-wordbook" data-excerpts');
 if(!html)return new Response('Page not found',{status:404});
 const hidden=privateStudy(path)||gb&&(/^\/bible\/[^/]+\/\d+$/.test(path)||films.some(f=>path==='/watch/'+f.slug));
 const head=metadata(path,v?.title,v?.description,hidden);
 html=html.replace(/<title>[^<]*<\/title>/,()=>head);
 html=html.replace('<body class="vm"','<body class="vm" data-progress="'+progress.done+'"');
 return new Response(request.method==='HEAD'?null:html,{headers:{
  'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
  'Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; frame-src https://www.sermonaudio.com/embed/; media-src 'self' https://archive.org https://*.archive.org; form-action 'self'",
  ...(hidden?{'X-Robots-Tag':'noindex, noarchive'}:{})
 }})
}
