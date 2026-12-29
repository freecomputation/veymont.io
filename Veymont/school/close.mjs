import {inReader,citationText} from './margins.mjs';
import {books,guides,closeReadings,guided,psalter} from '../.local/data.mjs';
import {words,musicLink,psalmHeading,stanza} from './reading.mjs';
import {watchBeside} from './media.mjs';

const text=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const root='/close-reading';
const result=(title,body,cls='narrow close-reading')=>({title,section:'Courses',cls,body});
const volumes=guides.filter(g=>Object.hasOwn(closeReadings,g.id));
export const volumeSizes=volumes.map(g=>g.id+'='+g.chapters).join(' ');
const outlinePath=g=>root+'/'+g.id;
const chapterName=g=>g.id==='psalms'?'Psalm':g.name;
const regular=(g,c)=>'/courses/'+g.id+'/'+c;
const bible=(g,c)=>'/bible/'+g.id+'/'+c;
const chapterPath=(g,c)=>outlinePath(g)+'/'+c;
const trail=g=>`<a href="${root}">Close readings</a> &nbsp; / &nbsp; <a href="${outlinePath(g)}">${g.name}</a>`;
export function closeLink(id,c){
 return closeReadings[id]?.rows?.[c-1]?`<a href="${root}/${id}/${c}">Close reading</a>`:'';
}
export function companion(g,c){
 const volume=closeReadings[g.id];
 if(!volume)return '';
 const row=c?volume.rows[c-1]:volume,link=c?chapterPath(g,c):outlinePath(g);
 return `<aside class="companion"><p class="eyebrow">${c?'Optional close reading':g.name+(g.chapters===1?'':' 1–'+g.chapters)+' &nbsp; · &nbsp; Close readings'}</p><h3><a href="${link}">${text(row.title||row.heading)}</a></h3><p>${text(row.intro)}</p><a href="${link}">${c?'Explore the three readings':g.chapters===1?'Open the three readings':'Browse all '+g.chapters+' chapters'}</a></aside>`
}
function shelf(){
 return result('Close readings',`<p class="crumb"><a href="/courses">Courses</a></p><h1>Close readings</h1>
 <p class="eyebrow">Genesis to Revelation &nbsp; · &nbsp; 66 books &nbsp; · &nbsp; 1,189 chapters</p>
 <p class="lead">Choose any chapter. Read it in three parts, each alongside two other passages. Then bring your answers together and consider a question from the congregation.</p>
 <p class="small">For a daily assignment, open <a href="/guided/plan">your reading plan</a>. These longer studies are optional. Find your written answers in <a href="/notebook#long-work">My Notebook</a>.</p>
 <form id="course-picker" class="course-picker" hidden>
 <label>Book<select id="course-book">${volumes.map(g=>'<option value="'+g.id+'" data-count="'+g.chapters+'">'+g.name+'</option>').join('')}</select></label>
 <label>Chapter<select id="course-chapter"></select></label>
 <label>Section<select id="course-part"><option value="">Chapter outline</option><option value="1">First reading</option><option value="2">Second reading</option><option value="3">Third reading</option><option value="4">Chapter exercise</option></select></label>
 <button class="primary">Open</button></form>
 <a hidden id="last-close" class="return-to"></a>
 <h2>Choose a book</h2>
 ${volumes.map(g=>companion(g)).join('')}
 <p>For a single lesson per chapter and a final paper for each book, see <a href="/courses">all 66 book courses</a>.</p>`)
}
function index(g){
 const {heading,intro,rows}=closeReadings[g.id];
 const unit=guided.findIndex(u=>u.lessons.every(l=>l.ref.startsWith(g.id+'/')));
 const psalms=g.id==='psalms';
 const units=psalms?psalter.books.map(([a,z,number,name,lead])=>({a,z,title:'Book '+number+' · '+name,lead})):g.units.map(([a,title],i)=>({a,z:(g.units[i+1]?.[0]||g.chapters+1)-1,title}));
 const span=({a,z})=>a===z?a:a+'–'+z;
 const sections=units.map(u=>`<section class="close-unit" id="group-${u.a}"><p class="eyebrow">${g.name} ${span(u)}</p><h2>${text(u.title)}</h2>${u.lead?'<p class="psalm-lead">'+text(u.lead)+'</p>':''}
 ${rows.slice(u.a-1,u.z).map(({chapter,title,intro})=>`<a class="screen-row close-row" href="${chapterPath(g,chapter)}"><span><span class="eyebrow">${chapterName(g)} ${chapter}</span><strong>${text(title)}</strong><small>${text(intro)}</small></span><span id="entry-${chapter}">Open</span></a>`).join('')}
 <a class="small top-link" href="#contents">Contents</a></section>`).join('');
 return result(g.name+' in detail',`<p class="crumb"><a href="/courses">Courses</a> &nbsp; / &nbsp; <a href="${root}">Close readings</a></p>
 <p class="eyebrow">${g.name} &nbsp; · &nbsp; ${g.chapters*3} readings &nbsp; · &nbsp; ${g.chapters} exercise${g.chapters===1?'':'s'}</p>
 <h1>${text(heading)}</h1><p class="lead">${text(intro)}</p>
 <div class="actions"><a class="primary" id="return-reading" href="${chapterPath(g,1)}">Begin ${chapterName(g)} 1</a><a href="/courses/${g.id}">Main course</a>${unit<0?'':'<a href="/guided#unit-'+(unit+1)+'">Try a short lesson</a>'}</div>
 ${psalms?`<details class="voice-note"><summary>How to read the five books</summary>
 <p>Hear the blessings that close <a href="/bible/psalms/41#v13">Psalm 41</a>, <a href="/bible/psalms/72#v18-20">Psalm 72</a>, <a href="/bible/psalms/89#v52">Psalm 89</a> and <a href="/bible/psalms/106#v48">Psalm 106</a>. What happens to the music when the invitation goes out to everything that breathes in <a href="/bible/psalms/150">Psalm 150</a>?</p>
 <p>Start with a question the whole congregation asks in <a href="/close-reading/psalms/44">Psalm 44</a>, two lines sung to the nations in <a href="/close-reading/psalms/117">Psalm 117</a> or the twenty-two stanzas of <a href="/close-reading/psalms/119">Psalm 119</a>. Read any <a href="/about#psalm-headings">heading</a> before you decide whose voice you hear.</p></details>`:''}
 ${g.id==='job'?`<details class="voice-note"><summary>Who is speaking in Job?</summary>
 <p>Try reading <a href="/bible/job/22#v7">Job 22:7</a> aloud. Say “Eliphaz tells Job” first. Now hear <a href="/bible/job/31#v16-20">Job’s sworn answer</a>. What would a listener miss if you left the speaker out?</p>
 <p>Choose any word or verse in Job and open the speaker’s name. You can read a second passage there. The notes flag places where the voice is uncertain, including <a href="/bible/job/28">the poem about wisdom</a>.</p></details>`:''}
 ${g.id==='psalms'?`<details class="voice-note"><summary>Choosing a psalm to read with someone</summary>
 <p>When someone wants company in grief, try <a href="/close-reading/psalms/88">Psalm 88</a>. Let the last word stand. For a household seeking rest, read <a href="/close-reading/psalms/127">Psalm 127</a> and ask who could take the next watch. For a community beginning again, listen for the fresh request among the memories of <a href="/close-reading/psalms/126">Psalm 126</a>.</p>
 <p>For a group, open any psalm and choose <em>For discussion</em>. You can also <a href="/guided#unit-10">read a psalm from each book</a>.</p>
 <p>For a longer practice, open <a href="/bible/psalms/119#alphabet">the alphabet of Psalm 119</a> and choose eight verses. Bring one question from each stanza to your next meeting.</p></details>`:''}
 ${g.id==='proverbs'?`<details class="voice-note"><summary>Which saying fits this moment?</summary>
 <p>Start with <a href="/bible/proverbs/10#note-v4">a worker’s hand</a>, <a href="/bible/proverbs/17#note-v28">the wisdom of silence</a> or <a href="/bible/proverbs/26#note-v17">a dispute on the road</a>. Open <i>Read together</i> in the study tray. A second saying may change the advice you would give.</p>
 <p>Try the same passages in <a href="/sermons#text-proverbs-26-v17">sermon preparation</a>. Ask what you would need to know about the people involved before applying either saying.</p></details>`:''}
 ${g.id==='isaiah'?`<details class="voice-note"><summary>How to follow Jerusalem through Isaiah</summary>
 <p>Listen at <a href="/close-reading/isaiah/5/1">the vineyard</a>. Then stand with <a href="/close-reading/isaiah/7/1">Ahaz</a> and <a href="/close-reading/isaiah/36/1">Hezekiah’s officers</a> at the same water supply. Whose words could a person on the wall hear?</p>
 <p>Read <a href="/close-reading/isaiah/56/2">the promise about the house of prayer</a> alongside <a href="/close-reading/isaiah/66/3">the last gathering</a>. For a class, open any chapter and choose <i>Teach this chapter</i> for two printable copies.</p></details>`:''}
 ${g.id==='ecclesiastes'?`<details class="voice-note"><summary>Follow one question through the book</summary>
 <p>What does a person keep after a lifetime of work? Begin with <a href="/bible/ecclesiastes/1#note-v3">the question of profit</a>. Then sit down to <a href="/bible/ecclesiastes/5#note-v19">a meal the owner enjoys</a> and <a href="/bible/ecclesiastes/6#note-v2">one a stranger eats</a>. Open <i>In context</i> in each tray to follow the argument.</p></details>`:''}
 ${g.id==='song-of-solomon'?`<details class="voice-note"><summary>Where does the voice change?</summary>
 <p>Give one reader <a href="/bible/song-of-solomon/2#note-v8">the words at the window</a>. Let another begin when the beloved speaks. Then listen to <a href="/bible/song-of-solomon/7#note-v11">the invitation to the fields</a>. Which reader will you ask to take that part?</p>
 <p>Open <i>In context</i> beside a verse for a second scene to compare. Try the different voices without giving every line a settled speaker.</p></details>`:''}
 ${g.id==='jeremiah'?`<details class="voice-note"><summary>Which king is on the throne?</summary>
 <p>The order of the chapters can take you back to an earlier reign. Begin with the names in <a href="/bible/jeremiah/1#v1-3">Jeremiah 1:1–3</a>. Then put these scenes in the order the people lived through them.</p>
 <ol>
 <li><strong>Josiah’s thirteenth year.</strong> The word comes to the young prophet. Listen for the first objection in <a href="/bible/jeremiah/1#v4-10">1:4–10</a>.</li>
 <li><strong>Jehoiakim’s fourth year.</strong> Follow a roll from <a href="/bible/jeremiah/36#v1-4">36:1–4</a> to the man who wrote it. Turn forward to <a href="/bible/jeremiah/45#v1-5">45:1–5</a> to hear what troubled Baruch that same year.</li>
 <li><strong>After Jeconiah is taken.</strong> The baskets in <a href="/bible/jeremiah/24#v1-8">24:1–8</a> separate people in Babylon from those left with Zedekiah. To whom is the <a href="/bible/jeremiah/29#v1-7">letter about planting gardens</a> sent?</li>
 <li><strong>Zedekiah’s reign.</strong> Start with <a href="/bible/jeremiah/51#v59-64">a journey in year four</a>. Return to <a href="/bible/jeremiah/32#v1-9">a purchase in year ten</a>. Read <a href="/bible/jeremiah/39#v1-7">the breach in year eleven</a> last.</li>
 <li><strong>After the fall.</strong> From <a href="/bible/jeremiah/41#v16-18">the road by Bethlehem</a> listen to the remnant’s fears about staying. The book ends far away, in <a href="/bible/jeremiah/52#v31-34">the thirty-seventh year of Jehoiachin’s captivity</a>. Whose years are being counted now?</li>
 </ol><p>Compare <a href="/bible/2-kings/24#v8-17">2 Kings 24:8–17</a> with the deportation in chapter 24. Jehoiachin and Jeconiah are names for the same king. Keep him distinct from his father Jehoiakim.</p></details>`:''}
 ${g.id==='lamentations'?`<details class="voice-note"><summary>Listen for the change of voice</summary>
 <p>Try reading <a href="/bible/lamentations/1#note-v9">verse 9 of the first poem</a> with two people. Where does the city interrupt the description of her grief? Turn to <a href="/bible/lamentations/3#note-v22">the word we in chapter 3</a> and ask whether a second voice has joined in.</p>
 <p>Compare the <a href="/bible/lamentations/3#alphabet">groups of three</a> in the middle poem with the <a href="/bible/lamentations/5#alphabet">last twenty-two lines</a>. The letters are taken from the Hebrew text. The English verse numbers remain unchanged.</p></details>`:''}
 ${g.id==='ezekiel'?`<details class="voice-note"><summary>Follow the glory from the river to the city</summary>
 <p>Draw the river Chebar on one side of a sheet of paper. Put the city on the other. Use a solid line for a journey someone makes in person and a dotted line for a journey he makes in a vision. Keep a different colour for the glory.</p>
 <ol>
 <li><strong>By the river.</strong> Find the priest in <a href="/bible/ezekiel/1#v1-3">1:1–3</a>. Where does he first see the likeness of the glory in <a href="/bible/ezekiel/1#v26-28">1:26–28</a>? Add the people with whom he sits for seven days in <a href="/bible/ezekiel/3#v14-15">3:14–15</a>.</li>
 <li><strong>A house and a gate.</strong> Pause at the doorway of <a href="/bible/ezekiel/8#v1-4">chapter 8</a>. Who is still sitting before Ezekiel while he sees the northern gate? Follow the glory to <a href="/bible/ezekiel/10#v3-5">the threshold</a> and then <a href="/bible/ezekiel/10#v18-20">the east gate</a>.</li>
 <li><strong>Two journeys.</strong> Before drawing another line, listen to the argument about distance and possession in <a href="/bible/ezekiel/11#v14-17">11:14–17</a>. Trace <a href="/bible/ezekiel/11#v22-25">the two movements that follow</a>. Where does the prophet begin speaking again?</li>
 <li><strong>News from the city.</strong> Put the messenger of <a href="/bible/ezekiel/33#v21-22">33:21–22</a> on the map. Whose journey has to be drawn in a different way at the opening of <a href="/bible/ezekiel/40#v1-4">chapter 40</a>?</li>
 <li><strong>The east side again.</strong> Draw an arrow for <a href="/bible/ezekiel/43#v1-7">the return</a> and a second one for <a href="/bible/ezekiel/47#v1-5">the water</a>. Which way is each travelling? Write <a href="/bible/ezekiel/48#v35">the city’s new name</a> on your drawing.</li>
 </ol><p>Use the drawing for your <a href="/courses/ezekiel/paper">final paper</a>. Mark any part of the journey whose means of travel the text leaves open.</p></details>`:''}
 ${g.id==='daniel'?`<details class="voice-note"><summary>Two languages and a change of dreamer</summary>
 <p>Open <a href="/bible/daniel/2#v4">Daniel 2:4</a>. The KJV says the Chaldeans spoke to the king in Syriack. Inspect the words at the start of the verse and the words of their greeting. The language changes from Hebrew to Aramaic within the verse.</p>
 <p>Read past the end of the quotation. <a href="/bible/daniel/2#v12-13">The king’s reaction</a> is told in Aramaic too. So are the stories that follow and <a href="/bible/daniel/7#v1-2">the account of Daniel’s own dream</a>. Compare <a href="/bible/daniel/7#v28">the last verse of chapter 7</a> with <a href="/bible/daniel/8#v1">the return to Hebrew</a>. Does the change from a king’s dream to Daniel’s fall at the boundary between languages?</p>
 <p>For the <a href="/courses/daniel/paper">final paper</a>, put <a href="/bible/daniel/2#v44-45">the last kingdom in the interpretation</a> beside <a href="/bible/daniel/7#v13-14">the dominion given in court</a>. Where in these two accounts does the interpreter become the person who needs help?</p></details>`:''}
 <section id="contents" class="close-contents" data-volume="${g.id}" data-name="${g.name}" data-count="${g.chapters}"><h2>Contents</h2>
 <p class="small">Choose any chapter. Three readings and a written exercise cover the entire chapter. Your answers stay in <a href="/notebook#long-work">My Notebook</a>.</p>
 <nav aria-label="Sections of ${g.name}">${units.map(u=>`<a href="#group-${u.a}"><span>${span(u)}</span>${text(u.title)}</a>`).join('')}</nav></section>
 ${sections}`,'medium close-reading');
}
function onward(g,c){
 if(c<g.chapters)return `<a href="${chapterPath(g,c+1)}">Continue to ${chapterName(g)} ${c+1}</a>`;
 const next=guides[g.number];
 return `<a href="/courses/${g.id}/paper">${g.name} final paper</a>`+(next?`<a href="${closeReadings[next.id]?chapterPath(next,1):regular(next,1)}">Begin ${chapterName(next)} 1</a>`:'<a href="/my-stats">Review my study record</a><a href="/courses#subjects">Study by subject</a>');
}
function discussion(row,id){
 const d=row.discussion;
 if(!d)return '';
 const [verse,question,example,review]=d.case;
 const passage=key=>{
  const {path,label}=reference(key);
  return '<a href="'+path+'">'+text(label)+'</a>';
 };
 return `<details class="workshop voice-note" id="discussion">
 <summary><h2>For discussion · ${text(d.title)}</h2></summary>
 <p class="lead">${citationText(d.intro)}</p>
 <p class="small">Read the passages aloud. Give everyone a chance to answer before you open the leader’s notes. This discussion is optional.</p>
 ${d.sessions.map((s,i)=>`<section><h3>${i+1}. ${text(s.title)}</h3>
 <p class="small">${[passage(id+'/'+d.chapter+'/'+s.range),passage(s.paired),passage(s.further)].join(' &nbsp; · &nbsp; ')}</p>
 <p>${citationText(s.prompt)}</p>
 <details><summary>Leader’s notes</summary>${s.paragraphs.map(p=>'<p>'+citationText(p)+'</p>').join('')}</details></section>`).join('')}
 <h3>Bring the group together</h3><p>${citationText(d.synthesis)}</p>
 <h3>A question from the congregation</h3><p>${passage(id+'/'+d.chapter+'/'+verse)} · ${citationText(question)}</p>
 <details><summary>One possible reply</summary><p>${citationText(example)}</p><p><em>${citationText(review)}</em></p></details></details>`
}
function outline(g,row,gb){
 const c=row.chapter,chapter=chapterPath(g,c);
 return result(row.title,`<p class="crumb">${trail(g)}</p><p class="eyebrow">${chapterName(g)} ${c} &nbsp; · &nbsp; Close reading</p><h1>${text(row.title)}</h1><p class="lead">${text(row.intro)}</p>
 ${gb?'':psalmHeading(g.id,c)}
 ${g.id==='psalms'&&c===117?'<p class="small">Read each verse on its own, then read both together. What links the invitation with the reason for it?</p>':''}
 <div id="topic-outline" data-topic="${g.id}-${c}" data-close="${chapter}">
 ${row.sessions.concat({title:'Bring the readings together'}).map((s,i)=>`<a class="screen-row" href="${chapter}/${i+1}"><span>${i+1}. ${text(s.title)}<small>${i===3?'Chapter exercise':chapterName(g)+' '+c+':'+s.range.replace('-','–')+' &nbsp; · &nbsp; '+reference(s.paired).label}</small></span><span id="topic-mark-${i+1}"></span></a>`).join('')}</div>
 <div class="actions"><a class="primary" id="topic-next" href="${chapter}/1">Begin the first reading</a><a href="${bible(g,c)}">Read the whole chapter</a><a href="${regular(g,c)}">Chapter assignment</a></div>
 ${discussion(row,g.id)}
 <details class="voice-note teaching-copies" id="teaching"><summary>Teach this chapter</summary>
 <p>Download ${row.discussion?'the group discussion':'the three readings and their questions'} for a class. The handout leaves room to write. The leader’s guide includes the teaching notes. Your own writing stays private.</p>
 <nav class="actions" aria-label="Teaching copies"><a href="/teaching/${g.id}/${c}/group" download>Group handout</a><a href="/teaching/${g.id}/${c}/leader" download>Leader’s guide</a><a href="/sermons#text-${g.id}-${c}">Prepare a sermon</a></nav>
 <p class="small">Both HTML files work offline. Open either one in a browser to print it or save a PDF.${gb?' Read the references in your own Bible.':' Expand the readings at the end for the KJV passages.'}</p></details>
 <nav class="actions close-neighbours" aria-label="Other chapters">${c>1?`<a href="${chapterPath(g,c-1)}">${chapterName(g)} ${c-1}</a>`:''}<a href="${outlinePath(g)}#contents">All chapters</a>${onward(g,c)}</nav>`);
}
function reference(key){
 const [id,c,vs]=key.split('/'),[a,b=a]=vs.split('-').map(Number);
 const name=id==='psalms'?'Psalm':books.find(book=>book.id===id).name;
 return {id,c,a,b,label:name+' '+c+':'+vs.replace('-','–'),path:'/bible/'+id+'/'+c+'#v'+a};
}
async function excerpt(key,asset,gb,primary=false){
 const {id,c,a,b,label,path}=reference(key);
 const list=gb?[]:(await asset('/scripture/'+id+'.json'))[c-1].slice(a-1,b);
 return `<section class="topic-note"><h2><a href="${path}">${label}</a></h2>
 ${primary&&!gb?psalmHeading(id,c)+inReader(books.findIndex(book=>book.id===id),c,a,b):''}
 <div class="verses"${primary&&!gb?' id="scripture"':''}>${list.map((s,i)=>`<p${primary?' id="v'+(a+i)+'"':''}><sup>${a+i}</sup>${words(id,c,a+i,s)}</p>`).join('')}</div></section>`;
}
function contextNote(context){
 if(!context)return '';
 const {title,paragraphs,source,url}=context;
 return `<details class="pastoral source-note"><summary>Historical evidence · ${text(title)}</summary>
 ${paragraphs.map(p=>'<p>'+citationText(p)+'</p>').join('')}
 <p class="small"><a href="${text(url)}" rel="noreferrer">${text(source)}</a></p></details>`;
}
export async function closeCourse(path,writing,asset,gb){
 if(path===root)return shelf();
 const m=path.match(/^\/close-reading\/([a-z0-9-]+)(?:\/([1-9]\d{0,2})(?:\/([1-4]))?)?$/);
 if(!m)return null;
 const g=volumes.find(x=>x.id===m[1]);
 if(!g)return null;
 if(!m[2])return index(g);
 const c=+m[2],part=+m[3];
 if(c>g.chapters)return null;
 const row=await asset('/companions/'+g.id+'-'+c+'.json');
 if(!part)return outline(g,row,gb);
 const end=part===4,session=row.sessions[part-1],chapter=chapterPath(g,c);
 const title=end?'Bring the readings together':session.title;
 const head=`<p class="crumb">${trail(g)} &nbsp; / &nbsp; <a href="${chapter}">Chapter ${c}</a></p>
 <p class="eyebrow">${chapterName(g)} ${c} &nbsp; · &nbsp; ${end?'Chapter exercise':'Reading '+part+' of 3'}</p><h1>${text(title)}</h1>`;
 const key='close-'+g.id+'-'+c+'-';
 let body;
 if(end){
  body=`<p class="lead">Read <a href="${bible(g,c)}">${chapterName(g)} ${c}</a> once more. Compare your first impressions with what you wrote about each section.</p>
  <section class="review-notes" data-review="${key}">${row.sessions.map((s,i)=>`<article><h3><a href="${chapter}/${i+1}">${text(s.title)}</a></h3><p>${citationText(s.prompt)}</p><div id="answer-${i+1}"></div></article>`).join('')}</section>`;
 }else{
  const primary=g.id+'/'+c+'/'+session.range,cache=new Map();
  function read(p){if(!cache.has(p))cache.set(p,asset(p));return cache.get(p)}
  const [one,two]=await Promise.all([excerpt(primary,read,gb,true),excerpt(session.paired,read,gb)]);
  const film=part===3?watchBeside(g.id+'/'+c):'';
  body=`<nav class="actions close-nav"><a href="#teaching">Commentary</a><a href="#response">Written exercise</a>${musicLink}</nav>
  ${gb?'<p>Read the following passages in your own Bible.</p>':''}${one}${two}
  <section id="teaching" class="topic-text"><h2>${session.reread?'Read both verses together':'Read closely'}</h2>${session.paragraphs.map(p=>'<p>'+citationText(p)+'</p>').join('')}</section>
  ${contextNote(session.context)}
  ${film?'<div class="actions">'+film+'</div>':''}`;
 }
 const refs=(end?row:session).references;
 const further=refs.length?`<nav class="lesson-nav further-refs" aria-label="Additional Scripture"><span>Also read</span>${refs.map(([url,name])=>`<a href="${url}">${text(name)}</a>`).join('')}</nav>`:'';
 if(end&&row.pastoral){
  const {verse,question,example,revision}=row.pastoral;
  body+=`<section class="pastoral"><p class="eyebrow">At the pulpit &nbsp; · &nbsp; <a href="${bible(g,c)}#v${verse}">${chapterName(g)} ${c}:${verse}</a></p>
   <h2>Before you teach</h2><p>${citationText(question)}</p>
   <details><summary>Consider one answer</summary><blockquote>${citationText(example)}</blockquote>
   <p><strong>Check your reasoning</strong></p><p>${citationText(revision)}</p></details></section>`;
 }
 const label=end?chapterName(g)+' '+c+' · '+row.title:reference(g.id+'/'+c+'/'+session.range).label+' · '+title;
 const task=writing(key+part,label,end?row.synthesis:session.prompt,0);
 const rendered=result(chapterName(g)+' '+c+' · '+title,head+body+further+`<div id="response">${task}
 <div class="actions"><a class="primary" href="${end?regular(g,c):chapter+'/'+(part+1)}">${end?'Return to the chapter assignment':part===3?'Chapter exercise':'Next reading'}</a>${part===1?'':`<a href="${chapter}/${part-1}">Previous reading</a>`}<a href="${chapter}">Chapter outline</a></div>${end?'<nav class="actions close-neighbours" aria-label="Further study">'+onward(g,c)+'</nav>':''}</section></div>`);
 rendered.description=end?row.synthesis:session.paragraphs[0];
 return rendered;
}

// Printed materials are assembled only from published readings. The member
// sheet never contains answers, even in collapsed elements or hidden markup.
export async function teachingCopy(path,asset,gb,method){
 const match=/^\/teaching\/([a-z0-9-]+)\/([1-9]\d{0,2})\/(group|leader)$/.exec(path);
 const guide=match&&volumes.find(x=>x.id===match[1]&&+match[2]<=x.chapters);
 const headers={'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff',
  'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, noarchive',
  'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
 if(!guide)return new Response('No chapter sheet found.',{status:404,headers});
 const [,id,c,role]=match,leader=role==='leader';
 headers['Content-Disposition']='attachment; filename="Veymont-'+id+'-'+c+'-'+role+'.html"';
 if(method==='HEAD')return new Response(null,{headers});
 const chapter=await asset('/companions/'+id+'-'+c+'.json');
 const d=chapter.discussion||chapter;
 const title=chapterName(guide)+' '+c,edition=leader?'Leader’s guide':'Group handout';
 const at='https://veymont.io',back=at+chapterPath(guide,c)+(chapter.discussion?'#discussion':'');
 const linked=key=>{
  const {label,path,a,b}=reference(key);
  return '<a rel="noreferrer" href="'+at+path+(b>a?'-'+b:'')+'">'+text(label)+'</a>';
 };
 const follow=new Set(),notes='<div class="notes" aria-hidden="true"><hr><hr></div>';
 const sections=d.sessions.map((s,i)=>{
  const refs=[s.paired,s.further].filter(Boolean);
  for(const ref of refs)follow.add(ref);
  const reading=linked(id+'/'+c+'/'+s.range);
  return '<section><h2>'+(i+1)+' · '+text(s.title)+'</h2><p class="refs">'+[reading,...refs.map(linked)].join(' &nbsp; · &nbsp; ')+'</p>'+
   '<p>'+text(s.prompt)+'</p>'+(leader?'<aside>'+s.paragraphs.map(t=>'<p>'+text(t)+'</p>').join('')+'</aside>':notes)+'</section>';
 }).join('');
 const pastoral=chapter.pastoral;
 const situation=d.case||(pastoral&&[pastoral.verse,pastoral.question,pastoral.example,pastoral.revision]);
 let application='';
 if(situation){
  const [v,ask,reply,revise]=situation;
  application='<section><h2>A question from the congregation</h2><p>'+linked(id+'/'+c+'/'+v)+' · '+text(ask)+'</p>'+
   (leader?'<aside><h3>One possible reply</h3><p>'+text(reply)+'</p><p><i>'+text(revise)+'</i></p></aside>':notes)+'</section>';
 }
 const contexts=leader?chapter.sessions.filter(s=>s.context).map(s=>{
  const note=s.context;
  return '<section><h2>'+text(note.title)+'</h2><p class="refs">'+linked(id+'/'+c+'/'+s.range)+'</p>'+
   note.paragraphs.map(p=>'<p>'+text(p)+'</p>').join('')+
   '<p class="refs"><a rel="noreferrer" href="'+text(note.url)+'">'+text(note.source)+'</a></p></section>';
 }).join(''):'';
 const sources=new Map();
 async function reading(key,main=false){
  const {id,c,a,b}=reference(key);
  const file='/scripture/'+id+'.json';
  if(!sources.has(file))sources.set(file,asset(file));
  const lines=(await sources.get(file))[c-1];
  const heading=main?psalmHeading(id,c):'';
  return '<article><h3>'+linked(key)+'</h3>'+heading+lines.slice(a-1,b).map((t,i)=>stanza(id,c,a+i)+'<p><sup>'+(a+i)+'</sup> '+words(id,c,a+i,t)+'</p>').join('')+'</article>';
 }
 const appendix=gb?'<p>Read the chapter and the linked passages in your own King James Bible.</p>':
  '<details class="readings"><summary>King James Bible · Read offline</summary>'+
  await reading(id+'/'+c+'/1-'+guide.studies[c-1].length,true)+(await Promise.all([...follow].map(key=>reading(key)))).join('')+'</details>';
 return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
 <title>${title} · ${edition} | Veymont</title>
 <style>
 body{margin:auto;max-width:40rem;padding:2rem 6% 4rem;color:#39261e;background:#fcf7ea;font:1.14rem/1.55 Georgia,serif;overflow-wrap:anywhere}
 header{border-top:4px double #97703e;border-bottom:1px solid #ae926a}header small{display:block;padding-top:1rem;text-transform:uppercase;letter-spacing:.1em;font-size:.74em;color:#763720}
 h1,h2,h3{font-weight:400;line-height:1.16;margin:1.25em 0 .35em}h1{font-size:2em;margin-top:.5em}h2{font-size:1.4em;color:#732e20}p{margin:.5em 0 1em}
 aside{border-left:2px solid #c5a878;padding-left:1em}a,summary{color:#73361e;text-underline-offset:.2em}summary{cursor:pointer;padding:1em 0}
 .refs,.directions,footer{font-size:.9em}.notes hr{border:0;border-top:1px solid #bca787;margin:1.7em 0}
 .readings,footer{margin-top:2em;border-top:3px double #a8865b}article p{margin:.35em 0}.psalm-heading{font-style:italic}.psalm-letter{text-align:center}sup{color:#7f5632;font-size:.7em}.christ{color:#8f211d;font-weight:400}
 @media print{@page{margin:17mm}body{max-width:none;padding:0;background:white;color:black;font-size:11pt;line-height:1.32}h1{font-size:19pt}h2{font-size:14pt;margin-top:.9em}a,h2{color:inherit;text-decoration:none}header,h1,h2,h3,.refs{break-after:avoid}p{orphans:3;widows:3;margin:.3em 0 .5em}.notes{break-inside:avoid}.notes hr{margin:1.5em 0}section:has(.notes){break-inside:avoid}.directions,.readings:not([open]),summary{display:none}.readings[open]{break-before:page}aside{border:0;padding:0}}
 </style></head><body>
 <header><small>Veymont · ${edition} · ${title}</small><h1>${text(d.title)}</h1><p>${text(d.intro)}</p></header>
 <p class="directions">${leader?'Let the group answer first. Keep the indented notes for your preparation.':'Read each passage together. Use the lines for a question or a detail you want to remember.'}${gb?'':' Open the readings at the end to include the Bible text when you print.'}</p>
 <main>${sections}<section><h2>Bring the readings together</h2><p>${text(d.synthesis)}</p>${leader?'':notes}</section>${application}${contexts}</main>
 ${appendix}<footer><p>Veymont · School of Scripture &nbsp; · &nbsp; <a rel="noreferrer" href="${back}">${title} online</a></p></footer></body></html>`,{headers});
}
