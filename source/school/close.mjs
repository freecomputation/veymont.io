import {inReader,citationText} from './margins.mjs';
import {books,guides,closeReadings,guided,psalter} from './data.mjs';
import {words,musicLink,psalmHeading} from './reading.mjs';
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
 return `<aside class="companion"><p class="eyebrow">${c?'Optional close reading':g.name+' 1–'+g.chapters+' &nbsp; · &nbsp; Close readings'}</p><h3><a href="${link}">${text(row.title||row.heading)}</a></h3><p>${text(row.intro)}</p><a href="${link}">${c?'Explore the three readings':'Browse all '+g.chapters+' chapters'}</a></aside>`
}
function shelf(){
 return result('Close readings',`<p class="crumb"><a href="/courses">Courses</a></p><h1>Close readings</h1>
 <p class="lead">Stay with a chapter for four sittings. Read it in three parts, each beside another passage of Scripture. Then bring your answers together and see where your first reading has changed.</p>
 <form id="course-picker" class="course-picker" hidden>
 <label>Book<select id="course-book">${volumes.map(g=>'<option value="'+g.id+'" data-count="'+g.chapters+'">'+g.name+'</option>').join('')}</select></label>
 <label>Chapter<select id="course-chapter"></select></label>
 <label>Section<select id="course-part"><option value="">Chapter outline</option><option value="1">First reading</option><option value="2">Second reading</option><option value="3">Third reading</option><option value="4">Chapter exercise</option></select></label>
 <button class="primary">Open</button></form>
 <a hidden id="last-close" class="return-to"></a>
 ${volumes.map(g=>companion(g)).join('')}
 <p>For the complete Bible, see <a href="/courses">all 66 book courses</a>.</p>`)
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
 <p class="eyebrow">${g.name} &nbsp; · &nbsp; ${g.chapters*3} readings &nbsp; · &nbsp; ${g.chapters} exercises</p>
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
 ${g.id==='ecclesiastes'?`<details class="voice-note"><summary>Follow one question through the book</summary>
 <p>What does a person keep after a lifetime of work? Begin with <a href="/bible/ecclesiastes/1#note-v3">the question of profit</a>. Then sit down to <a href="/bible/ecclesiastes/5#note-v19">a meal the owner enjoys</a> and <a href="/bible/ecclesiastes/6#note-v2">one a stranger eats</a>. Open <i>In context</i> in each tray to follow the argument.</p></details>`:''}
 ${g.id==='song-of-solomon'?`<details class="voice-note"><summary>Where does the voice change?</summary>
 <p>Give one reader <a href="/bible/song-of-solomon/2#note-v8">the words at the window</a>. Let another begin when the beloved speaks. Then listen to <a href="/bible/song-of-solomon/7#note-v11">the invitation to the fields</a>. Which reader will you ask to take that part?</p>
 <p>Open <i>In context</i> beside a verse for a second scene to compare. Try the different voices without giving every line a settled speaker.</p></details>`:''}
 <section id="contents" class="close-contents" data-volume="${g.id}" data-name="${g.name}" data-count="${g.chapters}"><h2>Contents</h2>
 <p class="small">Choose any chapter. Three readings and a written exercise cover the entire chapter. Your answers stay in <a href="/notebook#long-work">My Notebook</a>.</p>
 <nav aria-label="Sections of ${g.name}">${units.map(u=>`<a href="#group-${u.a}"><span>${span(u)}</span>${text(u.title)}</a>`).join('')}</nav></section>
 ${sections}`,'medium close-reading');
}
function onward(g,c){
 if(c<g.chapters)return `<a href="${chapterPath(g,c+1)}">Continue to ${chapterName(g)} ${c+1}</a>`;
 const next=guides[g.number];
 return `<a href="/courses/${g.id}/paper">${g.name} final paper</a>`+(next?`<a href="${closeReadings[next.id]?chapterPath(next,1):regular(next,1)}">Begin ${chapterName(next)} 1</a>`:'');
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
 <summary>For discussion · ${text(d.title)}</summary>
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
