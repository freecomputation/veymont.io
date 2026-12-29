import {testamentPage} from './testament.mjs';
import {institutePage} from './institute.mjs';
import {debatePage} from './debate.mjs';
import {inReader,citationText} from './margins.mjs';
import {requestState,unpack} from './progress.mjs';
import {closeCourse,companion,closeLink} from './close.mjs';
import {words,psalmHeading,stanza} from './reading.mjs';
import {watchBeside} from './media.mjs';
import {sermons} from './sermons.mjs';
import {guidedPage} from './guided.mjs';
import {myStudy} from './study.mjs';
import {recordPage} from './record.mjs';
import {topics,seminaryPage,languagePage} from './topics.mjs';
import {subjects} from './subjects.mjs';
import {guides,tutorials,milestones,books,closeReadings} from '../.local/data.mjs';
const safe=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const link=(url,text,cls='')=>`<a class="${cls}" href="${url}">${safe(text)}</a>`;
const roman=n=>{let s='';for(const [v,k] of [[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){s+=k;n-=v}return s};
const end=g=>g.offset+g.chapters+1;
const total=milestones.length;
const slug=g=>'/courses/'+g.id;
const step=(g,c)=>slug(g)+'/'+(c>g.chapters?'paper':c);
const label=(g,c)=>c>g.chapters?g.name+' · Final paper':(g.id==='psalms'?'Psalm':g.name)+' '+c;
function position(d){
 const g=guides.find(x=>end(x)>d)||guides[65],c=d-g.offset+1;
 return {g,c,url:d===total?'/notebook':step(g,c),title:d===total?'Review your studies':label(g,c)}
}
const groupNames=[['The Law',0,5],['History',5,17],['Poetry and wisdom',17,22],['Major prophets',22,27],['Minor prophets',27,39],['Gospels and Acts',39,44],['Paul’s letters',44,57],['Hebrews and general letters',57,65],['Revelation',65,66]];
const icon=d=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55" width="30" height="30" aria-hidden="true"><path d="${d}"/></svg>`;
const openBook=icon('M16 8Q10 4 3 6v19q7-2 13 2 6-4 13-2V6Q22 4 16 8v19M7 11q3 0 6 1m-6 3q3 0 6 1m6-4q3-1 6-1m-6 5q3-1 6-1');
const shelf=icon('M4 5h5v22H4zm6-2h6v24h-6zm8 4 5-1 5 20-5 1zM5 10h3m3-3h4m5 4 3-1M5 23h3m3-1h4m7 1 4-1');
const pen=icon('M3 28l10-10m-7 7 2-11L25 3q6 10-7 18l-12 4m5-5L24 6M17 8l-1 6m3 0 6-1M3 29h19');
const badge=icon('M6 3h20v16L16 28 6 19zM16 8v12m-5-8h10');
const result=(title,body,cls='narrow',section='Courses')=>({title,body,cls,section});
const crumb=(...items)=>'<nav class="crumb" aria-label="Location">'+items.join('<span aria-hidden="true"> / </span>')+'</nav>';
function summary(g,marks){
 let count=0,n=1;
 for(let c=1;c<=g.chapters;c++){
  if(marks.has(g.offset+c)){count++;if(c===n)n++}
 }
 const paper=marks.has(end(g));
 return {count,n,paper,complete:paper&&count===g.chapters}
}
function status(g,marks){
 const x=summary(g,marks);
 if(x.complete)return 'Complete';
 if(x.count)return x.count+' of '+g.chapters;
 return x.paper?'Paper saved':g.chapters+' ch.'
}
const resumeLink='<a hidden id="last-study" class="return-to"></a>';
function home(marks){
 const d=marks.done,{g,title,url}=position(marks.first-1);
 const done=d===total;
 const cta=d?(done?'Review studies':'Continue in order'):'Begin with Genesis';
 const mark=d===0?'/courses/genesis':url;
 return result('School of Scripture',`<section class="hall"><div class="vm-wrap">
 <p class="eyebrow">Genesis to Revelation</p><h1>School <em>of</em><br>Scripture</h1>
 <p class="lead">Study the King James Bible in its entirety, with a free course for every book and a lesson for every chapter.</p>
 <div class="actions"><a id="home-study" class="primary" href="${mark}">${openBook}${cta}</a><a class="ghost" href="/my-study" id="daily-home">Today’s study</a><a href="/courses" class="all-home">All courses</a></div>
 </div><p class="plate"><a href="/about#art">Jerusalem from the Mount of Olives, 1870</a></p></section>
 <div class="vm-wrap home-columns"><section>
 <h2 class="section-title">${d?(done?'Your studies':'Next in order'):'Start here'}</h2>
 <article class="feature">
 ${g.id==='genesis'?'<img src="/cole-eden.jpg" width="180" height="180" alt="Detail of The Garden of Eden by Thomas Cole">':`<div class="binding"><span>${roman(g.number)}</span>${badge}</div>`}
 <div><p class="eyebrow">Book ${roman(g.number)} &nbsp; · &nbsp; ${g.number<=39?'Old':'New'} Testament</p>
 <h3>${link(slug(g),g.name)}</h3><p>${d?(done?'All sixty-six books and final papers complete.':'Continue with '+safe(title)+'.'):'Follow the promise of blessing from the first days of creation to Joseph’s last words in Egypt.'}</p>
 <div class="meta">${g.chapters} chapter${g.chapters===1?'':'s'} &nbsp; · &nbsp; ${g.units.length} unit${g.units.length===1?'':'s'} &nbsp; · &nbsp; Final paper</div>
 ${link(slug(g),'Course outline','textlink')}</div></article>
 <p class="guided-start"><a href="/old-testament">School of Old Testament Studies</a><span>Trace the promise from Genesis to Malachi with three close readings in every chapter.</span></p>
 <p class="guided-start"><a href="/new-testament">School of New Testament Studies</a><span>Study every verse from Matthew to Revelation, with a dedicated course in Paul’s letters.</span></p>
 <p class="guided-start"><a href="/guided">Guided Study</a><span>Follow the daily Bible plan or choose a short lesson with a little help along the way.</span></p></section>
 <aside><h2 class="section-title">Around the school</h2>
 <a class="resource" href="/watch">${icon('M3 5h26v21H3zM13 10l8 5.5-8 5.5z')}<span>Lecture Hall<small>Films, sermons and illustrated studies</small></span></a>
 <a class="resource" href="/my-study">${icon('M3 15 16 4l13 11M6 13v15h20V13M12 28V17h8v11')}<span>My Study<small>Resume your reading and see your progress</small></span></a>
 ${[['/bible','Holy Bible','Read the KJV',openBook],['/courses','Academy','Book courses, languages and seminary',badge],['/library','Library','Historical works and reference books',shelf],['/desk-tools','Study Desk','Search for words and phrases',pen]].map(([u,t,s,i])=>`<a class="resource" href="${u}">${i}<span>${t}<small>${s}</small></span></a>`).join('')}
 <a class="resource" href="/preserve">${icon('M4 5h24v7H4zm2 7v15h20V12M12 17h8')}<span>Preserve Veymont<small>Keep an independent copy of the school</small></span></a></aside></div>
 <div class="vm-wrap fm-home"><a href="/curriculum">Independent diplomas</a><span>Study the whole Bible in twelve terms and continue into exposition and research.</span></div>
 <section class="vm-wrap home-extra"><div><h2>Questions of faith</h2><p>Read the promises in John alongside the warnings in Hebrews. Then make the strongest case you can for each reading.</p></div><div>${link('/gospel','What must I do to be saved?')}${link('/declaration','Declaration of Faith')}${link('/questions/security','Can a believer fall away?')}${link('/questions/calling','Who can come to Christ?')}${link('/questions','All seven tutorials')}${link('/topics','Topical courses')}</div></section>`,'home','Home')
}
function catalogue(marks){
 const {url,title,g}=position(marks.first-1);
 const d=marks.done;
 const groups=groupNames.map(([heading,a,z])=>`${a===0||a===39?`<h2 id="${a?'new':'old'}" class="part">${a?'New':'Old'} Testament</h2>`:''}
  <section class="collection"><h3>${heading}</h3><div>${guides.slice(a,z).map(x=>`<a href="${slug(x)}" class="bookrow ${x===g?'current':''}"><span class="no">${roman(x.number)}</span><span>${x.name}<small>${safe(x.theme)}</small></span><span class="bookstatus">${status(x,marks)}</span></a>`).join('')}</div></section>`).join('');
 return result('Courses',`<header class="frontis academy-plate"><div><p class="eyebrow">66 books &nbsp; · &nbsp; 1,189 chapters</p><h1>Academy</h1><a href="/about#art">Rembrandt, 1634</a></div></header>
 <nav class="academy-ways" aria-label="Find a course"><a href="/curriculum">Independent diplomas</a><a href="https://veymont.io/reading-room">Scholars’ Reading Room</a><a href="#book-courses">Book courses</a><a href="#schools">Schools &amp; subjects</a><a href="#subjects">Passage index</a><a href="/guided">Guided Study</a></nav>
 <h2 id="book-courses">Course of study</h2><p>Begin with any book or chapter. All studies and final papers are open from the start.</p>
 ${resumeLink}
 <form id="course-picker" class="course-picker" hidden><label>Book<select id="course-book">${guides.map(x=>'<option value="'+x.id+'" data-count="'+x.chapters+'">'+x.name+'</option>').join('')}</select></label><label>Chapter<select id="course-chapter"></select></label><button class="primary">Open study</button></form>
 <div class="actions">${link(d?url:slug(g),d?'In order · '+title:'Begin Genesis','primary')}${link('#old','Old Testament')}${link('#new','New Testament')}${link('#subjects','By subject')}${link('/close-reading','Close readings')}${link('/guided','Guided Study')}</div>
 <div id="schools" class="academy-departments"><h2 class="section-title">Schools and subjects</h2><div>
 <a href="/old-testament">School of Old Testament Studies<small>Study 39 books and 929 chapters.</small></a>
 <a href="/new-testament">School of New Testament Studies<small>Study all 27 books, verse by verse.</small></a>
 <a href="/topics#subjects">Academic subjects<small>Eleven subjects with examinations and papers.</small></a>
 <a href="/institute">Historical Research Institute<small>Read manuscripts, letters and early editions.</small></a>
 <a href="/languages">School of Biblical Languages<small>Hebrew, Greek and Aramaic with the KJV.</small></a>
 <a href="/seminary">Pastoral Seminary<small>Practise preaching, teaching and pastoral care.</small></a>
 <a href="/seminars">Seminars<small>Short lessons in interpretation and theology.</small></a>
 </div><p class="academy-related"><a href="/new-testament/pauline">Pauline studies</a><a href="/new-testament/doctrine">Advanced doctrine</a><a href="/topics#themes">Short Bible themes</a><a href="/questions">Questions of faith</a></p></div>
 ${groups}${subjects}<p>${link('/study?archive=1','Earlier coursework and account records')}</p>`,'medium course-index')
}
function bookCourse(g,marks){
 const {count,n,paper,complete}=summary(g,marks);
 const rows=g.units.map(([start,t,note],i)=>{
  const stop=(g.units[i+1]?.[0]||g.chapters+1)-1;
  const chapters=[];
  for(let c=start;c<=stop;c++){
   const finished=marks.has(g.offset+c),cls=finished?'finished':c===n?'now':'';
   const name=label(g,c);
   chapters.push(`<a href="${step(g,c)}" class="${cls}" aria-label="${name}${finished?', complete':''}">${c}</a>`);
  }
  return `<section class="unit" id="unit-${i+1}"><p class="eyebrow">Unit ${roman(i+1)} &nbsp; · &nbsp; ${start===stop?'Chapter '+start:'Chapters '+start+'–'+stop}</p><h2>${safe(t)}</h2><p>${safe(note)}</p><nav class="chapters" aria-label="Unit ${i+1} chapters">${chapters.join('')}</nav></section>`
 }).join('');
 return result(g.name,`${crumb(link('/courses','Courses'),g.name)}
 <p class="eyebrow">Book ${roman(g.number)} of LXVI &nbsp; · &nbsp; ${g.chapters} chapter${g.chapters===1?'':'s'}</p>
 <h1>${g.name}</h1><h2 class="subtitle">${safe(g.theme)}</h2>
 <p class="opening">${safe(g.intro)}</p>
 <div class="actions">${link(complete?step(g,1):step(g,n),complete?'Revisit the first chapter':count?'Next unfinished · '+label(g,n):'Begin '+label(g,1),'primary')}${link('/bible/'+g.id,'Open the Bible')}${link(step(g,g.chapters+1),'Final paper')}</div><p class="small">${g.chapters===1?(count?'Chapter study complete.':'One chapter study.'):(count+' of '+g.chapters+' studies complete.')} ${paper?'Final paper complete.':count===g.chapters?'Your paper is still open.':g.chapters===1?'The final paper is also open.':'Choose any chapter below.'}</p>
 ${g.number>39?link("/new-testament/"+g.id,"New Testament studies · "+g.name,"textlink"):link("/old-testament/"+g.id,"Old Testament studies · "+g.name,"textlink")}
 ${companion(g)}
 <div class="outline">${rows}</div>
 <section class="unit"><p class="eyebrow">Final paper</p><h2>Reading the book as a whole</h2><p>${safe(g.project)}</p>${link(step(g,g.chapters+1),paper?'Review your paper':'Write your paper','primary')}</section>`)
}
const pairs=g=>`<h3>Read alongside</h3>${g.links.map(x=>`<p>${link(x.url,x.ref,'citation')} &nbsp; ${citationText(x.note)}</p>`).join('')}`;
const firstStudy=`<div class="tutorial"><h2>Before you read a commentary</h2>
<p>Take your Bible and a separate sheet of paper. Read Genesis 1 aloud through the end of verse 5. Read it again, a little more slowly. On the second reading listen for the first thing God calls good. Write the noun down. What had already been mentioned before that verdict?</p>
<p>Draw two columns. On the left put days one, two and three. On the right put four, five and six. Record what God separates or names in each of the first three days. Beside it put what he appoints or creates on the corresponding later day.</p>
<p>Test the arrangement against the details. Where did you put the plants? Were they made on the same day as the creatures that eat them? A pattern is useful until it starts making you leave things out.</p>
<p>Now compare verses 22 and 28. Which words does God repeat, and which responsibilities are given to mankind alone? Save your answer. When you reach the other side of the flood in chapter 9, you will need it again.</p></div>`;
function passageLink(i,c,n,last=n){return link('/bible/'+books[i].id+'/'+c+'#v'+n,label(books[i],c)+':'+n+(last>n?'–'+last:''))}
const writing=(key,title,prompt,min,opts='')=>`<section class="work" data-writing="${key}" data-title="${safe(title)}" data-words="${min}">
 <h2>${min===0?'Your conclusion':min>100?'Write your paper':'Put it in your own words'}</h2>
 <label for="study-text">${citationText(prompt)}</label>${opts}
 <textarea id="study-text" class="ruled" rows="${min>100?17:7}" maxlength="80000" aria-label="Written study" placeholder="Write here…" disabled></textarea>
 <p class="small" id="study-status" role="status">Opening your notebook…</p>
 <a class="sermon-use" id="s-use" href="/sermons#from-${key}">Use in a sermon</a>
 <noscript>Use a paper notebook or enable JavaScript for saved work.</noscript>
 <label class="later" for="open-question">A question to return to <small>(optional)</small></label><textarea disabled rows="2" id="open-question" maxlength="2500"></textarea>`;
function paperLibrary(){return ` <details id="paper-sources" data-books="${safe(JSON.stringify(guides.map(b=>[b.id,b.name,b.studies.map(s=>s.length)])))}" hidden>
 <summary>Copy from My Notebook</summary>
 <div id="paper-library">
 <p class="small">Place the cursor in your paper. Choose a title to review and edit a copy. Search stays in this browser and leaves your original writing untouched.</p>
 <div class="paper-filters">
 <input id="paper-query" type="search" maxlength="160" aria-label="Find saved writing" placeholder="Passage, title or phrase" autocomplete="off" spellcheck="false">
 <select id="paper-kind" aria-label="Kind of writing">
 <option value="">All writing</option><option value="note">Notebook notes</option><option value="chapter">Chapter studies</option>
 <option value="close">Close readings</option><option value="journal">Journal</option><option value="sermon">Sermons</option>
 </select>
 </div>
 <p class="small" id="paper-count" role="status"></p>
 <div id="paper-results"></div>
 <div class="paper-buttons">
 <button type="button" class="text-button" id="paper-prev" hidden>Previous results</button>
 <button type="button" class="text-button" id="paper-next" hidden>Next results</button>
 </div>
 </div>
 <div id="paper-review" hidden>
 <p class="small">This source line will appear above your excerpt.</p>
 <strong id="paper-attribution"></strong>
 <label for="paper-excerpt">Edit the copy before inserting it</label>
 <textarea id="paper-excerpt" rows="6" maxlength="120000" autocomplete="off" spellcheck="false" aria-describedby="paper-attribution paper-fit"></textarea>
 <div class="paper-buttons">
 <button type="button" class="text-button" id="paper-keep">Keep selected text only</button>
 <button type="button" class="text-button" id="paper-back">Choose another</button>
 </div>
 <p class="small" id="paper-fit" role="status"></p>
 <button type="button" class="primary" id="paper-insert">Insert at cursor</button>
 </div>
 </details>`}
const related={
 'john-10':'security','hebrews-3':'security','hebrews-6':'security','1-john-2':'security','john-6':'calling','john-12':'calling','romans-10':'calling','romans-9':'election','romans-11':'election','genesis-15':'faith','genesis-22':'faith','james-2':'faith','romans-4':'faith','psalms-12':'preservation','nehemiah-8':'preservation','2-timothy-3':'preservation','2-timothy-2':'division','matthew-10':'division','matthew-28':'division','ephesians-3':'division','psalms-13':'lament','psalms-88':'lament','mark-14':'lament','romans-8':'lament'
};
// Review an earlier, already studied chapter without imposing a calendar.
function recall(g,c,marks){
 const n=g.offset+c;
 if(n===1)return '';
 let distance=[1,7,3,14,2,30,5][(n-2)%7];
 while(distance>=n)distance=Math.max(1,Math.floor(distance/2));
 let target=n-distance;
 while(target>0&&!marks.has(target))target--;
 if(!target)return '';
 const book=guides.find(b=>end(b)>=target);
 if(target===end(book))target--;
 if(!marks.has(target))return "";
 const ch=target-book.offset;
 return `<div class="recall"><p class="eyebrow">From memory &nbsp; · &nbsp; ${label(book,ch)}</p>
 <p>${safe(book.studies[ch-1].question)}</p>
 <button type="button" class="text-button" id="look-back" aria-expanded="false" aria-controls="remember" data-note="study-${target}">Compare with my earlier answer</button>
 <div hidden id="remember"><p id="remember-text"></p>${link(step(book,ch),'Return to '+label(book,ch))}</div></div>`
}
function modelParagraph(g){
 const model=closeReadings[g.id]?.model;
 if(!model)return '';
 const {ch,a,z,title,sample,review,rewrite}=model;
 return `<details class="pastoral model-paragraph"><summary>Examine a sample paragraph</summary>
 <h3>${safe(title)}</h3><p>${passageLink(g.number-1,ch,a,z)}</p>
 <blockquote>${citationText(sample)}</blockquote><p><strong>Read as an editor</strong></p><p>${citationText(review)}</p>
 <p><strong>Your next paragraph</strong></p><p>${citationText(rewrite)}</p></details>`
}
async function chapter(g,c,marks,asset,gb){
 const num=g.offset+c,project=c>g.chapters,title=label(g,c),key='study-'+num;
 const u=g.units.filter(x=>x[0]<=c).pop(),q=g.studies[c-1],completed=marks.has(num);
 const next=position(num),unit=g.units.indexOf(u)+1;
 const tutorial=tutorials.find(t=>t.slug===related[g.id+'-'+c]);
 const reading=project||gb?[]:(await asset('/scripture/'+g.id+'.json'))[c-1];
 const beyond=q?.refs.map(([v,i,ch,k,last],j)=>`<p>${passageLink(g.number-1,c,v)} <span>with</span> ${passageLink(i,ch,k,last)}</p>
 ${gb?'':`<div class="paired" hidden><p>${words(g.id,c,v,reading[v-1])}</p><div class="parallel">${q.parallel[j].map((text,r)=>'<p><sup>'+(k+r)+'</sup> '+words(books[i].id,ch,k+r,text)+'</p>').join('')}</div></div>`}`).join('');
 const evidence=project?`<p>Cite at least two distinct verses from this book (for example, 1:1 and 1:2). Present a serious objection to your reading and show where the text answers it, or where it remains open. Write at least 300 words.</p>
 <button type="button" id="prior" class="text-button" aria-expanded="false" aria-controls="prior-panel">Consult your chapter notes</button>
 <div id="prior-panel" hidden><div class="note-filters">
 <select id="prior-chapter" aria-label="Choose a chapter for review"><option value="">All chapters</option>${Array.from({length:g.chapters},(_,i)=>`<option value="${i+1}">${label(g,i+1)}</option>`).join('')}</select>
 <input id="prior-search" type="search" aria-label="Find a phrase in this book’s notes" placeholder="Search this book’s notes">
 <label><input id="prior-open" type="checkbox"> Open questions</label>
 </div><div id="prior-notes"></div></div>
 ${paperLibrary()}`:
 `<p>Choose one verse that bears on your answer. Explain your reading in at least twenty words. Name a detail another reader might see differently.</p>
 <label for="evidence">Verse number <small>(1–${q.length})</small></label> <input id="evidence" type="text" inputmode="numeric" maxlength="3" size="4" data-max="${q.length}">
 <p class="selected-verse" id="verse-preview"></p>`;
 const head=`${crumb(link('/courses','Courses'),link(slug(g),g.name))}
 <p class="eyebrow">${project?'Final paper':'Unit '+roman(unit)+' &nbsp; · &nbsp; '+safe(u[1])}</p><h1>${safe(title)}</h1><nav class="lesson-nav" aria-label="Chapter navigation">${c>1?link(step(g,c-1),'Previous chapter'):''}${link(slug(g),'All chapters')}${project?link('/courses','All courses'):link(step(g,c+1),c===g.chapters?'Final paper':'Next chapter')}</nav>`;
 const lesson=project?`<p class="lead">${citationText(g.project)}</p>${pairs(g)}${modelParagraph(g)}`:`<p class="lead focus">${citationText(q.question)}</p>
 <div class="actions read-actions">${gb?'Use your own King James Bible.':`<button class="primary" hidden id="show-reading" aria-expanded="false" aria-controls="chapter-text">Read ${title} here</button><noscript><a href="/bible/${g.id}/${c}">Read ${title}</a></noscript>`}
 <a href="#study">Study notes</a>${closeLink(g.id,c)}${watchBeside(g.id+'/'+c)}</div>
 <article hidden id="chapter-text"><p class="eyebrow">King James Version</p>${gb?'':psalmHeading(g.id,c)+inReader(g.number-1,c)}<div class="verses"${gb?'':' id="scripture"'}>${reading.map((s,j)=>`${stanza(g.id,c,j+1)}<p id="v${j+1}"><sup>${j+1}</sup><span>${words(g.id,c,j+1,s)}</span></p>`).join('')}</div></article>
 <section id="study">${num===1?firstStudy:`<h2>${c===u[0]?'As you begin this section':'Keep the whole section in view'}</h2><p>${citationText(u[2])}</p>`}
 ${g.id==='genesis'&&c===9?'<p>Reopen '+link('/courses/genesis/1','your study of creation')+'. Which command returns after the flood? Where did the language about blood first enter the story?</p>':''}
 ${c===1||c===g.chapters?pairs(g):''}
 ${beyond?`<div class="comparison"><h3>Compare the passages</h3>${gb?'':'<button type="button" hidden id="show-pairs" class="text-button" aria-expanded="false">Read the verses together</button>'}${beyond}<p class="small">Which words connect the two passages? Read the surrounding verses before you decide whether the writers make the same point. References adapted from <a href="https://www.openbible.info/labs/cross-references/">OpenBible.info</a>.</p></div>`:''}
 ${companion(g,c)}
 <section class="reread"><h2>A second reading</h2><p>${citationText(q.note)}</p></section>
 ${tutorial?`<p class="inset">Further study &nbsp; ${link('/questions/'+tutorial.slug,tutorial.title)}</p>`:''}
 </section>`;
 return result(title,head+lesson+writing(key,title,project?'State your thesis, then trace the passages that led you to it.':q.question,project?300:20,evidence)+`
 <div data-book="${g.id}" data-resume-title="${safe(title)}" data-follow-title="${safe(next.title)}" data-follow-url="${next.url}" data-sequence="${num}" data-first="${g.offset+1}" data-lengths="${project?g.studies.map(x=>x.length).join(','):''}" id="progression">
 <p id="course-message" role="status"></p>
 <button class="primary" id="record-study" ${completed?'hidden':''} disabled>${project?'Complete final paper':'Complete chapter study'}</button>
 <div id="proceed" tabindex="-1" ${completed?'':'hidden'}><p class="eyebrow">${project?'Paper complete':'Study complete'}</p>

 ${link(project&&num<total?slug(guides[g.number]):next.url,project&&num<total?'Begin '+guides[g.number].name:next.title,'primary')}
 ${project?'':recall(g,c,marks)}</div></div></section>`,'narrow chapter')
}
export function readingProgress(request){return requestState(request,'vm_books',milestones)}
export function record(input,marks,reply,restore){
 if(restore){
  const restored=unpack(input?.pass,milestones);
  if(!restored||input.done!==undefined&&input.done!==restored.done)return reply({error:'Unrecognised reading record.'},400);
  if(input.combine===true){
   const {done,pass}=marks.union(restored);
   return reply({done,pass},200,pass||'none')
  }
  return reply({done:restored.done},200,restored.pass||'none')
 }
 const n=input?.number;
 if(!Number.isInteger(n)||n<1||n>total)return reply({error:'Choose a chapter or final paper.'},400);
 const g=guides.find(x=>n<=end(x)),study=g.studies[n-g.offset-1];
 if(study&&(!Number.isInteger(input.verse)||input.verse<1||input.verse>study.length))return reply({error:'Choose a verse from the assigned chapter.'},400);
 const {done,pass}=marks.with(n);
 return reply({done,pass},200,pass)
}
export function journeyNotebook(marks){
 const {url,title,g}=position(marks.first-1);
 return `<section id="long-work" class="work">
 ${resumeLink}<p class="eyebrow">Genesis to Revelation &nbsp; · &nbsp; Next in order</p><h2>${link(url,title)}</h2>
 <p>${guides.filter(x=>summary(x,marks).complete).length} of 66 books complete. ${link(slug(g),'Course outline')}</p>
 <h3>Study notes</h3><p class="small">Filter your studies and sermons or return to a question you set aside. <a href="/close-reading">Browse close readings</a>.</p>
 <details id="collection" hidden data-order="${books.map(b=>b.id).join(' ')}">
 <summary>Make a study collection</summary>
 <p>Select your writing below to make a reading copy with a title page and contents. Your questions for later and sermon drafts stay out. The reading copy contains your own words, so review it before sharing.</p>
 <div id="collection-shelf" hidden>
 <label for="collection-saved">Saved collections</label>
 <div class="note-filters"><select id="collection-saved"></select>
 <button type="button" class="text-button" id="collection-open">Open collection</button>
 <button type="button" class="text-button" id="collection-remove">Remove collection</button></div>
 </div>
 <label>Title<input id="collection-title" maxlength="160" placeholder="Collected studies"></label>
 <label>Byline (optional)<input id="collection-author" maxlength="120" placeholder="Your name or study group"></label>
 <div class="actions"><button type="button" class="text-button" id="collection-match">Select matching studies</button><button type="button" class="text-button" id="collection-reset">Clear selection</button></div>
 <p id="collection-count" role="status" class="small"></p>
 <div id="collection-list"></div>
 <div id="collection-actions" class="actions" hidden>
 <button type="button" class="primary" id="collection-read">Read collection</button><button type="button" class="text-button" id="collection-canon">Order by Scripture</button>
 <button type="button" class="text-button" id="collection-keep">Save collection</button>
 </div>
 <p class="small">Save a title and selection to reopen it here with your latest writing. A new title makes a separate collection. Download a notebook backup to move your collections and studies to another browser.</p>
 <p class="small" id="collection-status" role="status"></p>
 </details>
 <div hidden id="collection-preview">
 <div class="actions"><button type="button" class="text-button" id="collection-edit">Edit selection</button><button type="button" class="text-button" id="collection-print">Print or save PDF</button><button type="button" class="text-button" id="collection-save">Save offline copy</button></div>
 <article id="collection-book" class="collected" tabindex="-1"></article></div>
 <div class="note-filters"><select id="study-kind" aria-label="Filter by study"><option value="">All studies</option><option value="sermon-">Sermons</option><option value="nt-">New Testament studies</option><option value="study-">Book courses</option><option value="close-">Close readings</option><option value="seminary-">Pastoral Seminary</option><option value="topic-">Topical courses</option><option value="tutorial-">Questions of faith</option></select><input id="find-notes" type="search" aria-label="Filter studies and sermons" placeholder="Filter studies and sermons"> <label><input type="checkbox" id="questions-only"> Open questions</label></div>
 <div id="book-pages"></div></section>`
}
export async function view(path,d,asset,gb){
 if(path==='/my-study')return myStudy(gb);
 if(path==='/my-stats')return recordPage(d);
 if(path==='/guided'||path.startsWith('/guided/'))return guidedPage(path,asset,gb);
 if(path==='/close-reading'||path.startsWith('/close-reading/'))return closeCourse(path,writing,asset,gb);
 if(path==='/new-testament'||path.startsWith('/new-testament/'))return testamentPage(path,asset,gb,writing,paperLibrary);
 if(path==='/institute'||path.startsWith('/institute/'))return institutePage(path,asset,gb);
 if(path==='/languages'||path.startsWith('/languages/'))return languagePage(path,asset,gb);
 if(path==='/seminary'||path.startsWith('/seminary/'))return seminaryPage(path,writing,asset,gb,paperLibrary);
 if(path==='/topics'||path.startsWith('/topics/'))return topics(path,writing,asset,gb,paperLibrary);
 if(path==='/sermons')return sermons(gb);
 if(path==='/')return home(d);
 if(path==='/courses')return catalogue(d);
 if(path==='/questions'||path.startsWith('/questions/'))return debatePage(path,writing);
 const m=path.match(/^\/courses\/([a-z0-9-]+)(?:\/([1-9]\d{0,2}|paper))?$/);
 if(!m)return null;
 const g=guides.find(x=>x.id===m[1]);if(!g)return null;
 if(!m[2])return bookCourse(g,d);
 if(m[2]!=='paper'&&+m[2]>g.chapters)return null;
 return chapter(g,m[2]==='paper'?g.chapters+1:+m[2],d,asset,gb)
}
