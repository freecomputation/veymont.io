import {books,testament,guides,red,shelves,psalter,listening} from '../.local/data.mjs';
const safe=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// Only the open chapter travels with the page. Continuous reading requests
// one successor at a time and retains the original user-activated element.
export function listeningChapter(id,n){
 const key=id+'/'+n,program=listening.programs[key];
 if(!program)return null;
 const i=books.findIndex(b=>b.id===id),book=books[i];
 const next=n<book.chapters?id+'/'+(n+1):books[(i+1)%books.length].id+'/1';
 return {key,name:(id==='psalms'?'Psalm':book.name)+' '+n,next,
  tracks:program.ids.map(i=>listening.recordings[i]),verses:program.verses}
}
export async function audioPage(path,gb,asset,method){
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, noarchive','Content-Type':'application/json; charset=utf-8'};
 if(gb)return new Response(null,{status:451,headers});
 const parts=/^\/listening\/([a-z0-9-]+)\/([1-9]\d{0,2})$/.exec(path);
 const program=parts&&listeningChapter(parts[1],+parts[2]);
 if(!program)return new Response(null,{status:404,headers});
 if(method==='HEAD')return new Response(null,{headers});
 const lines=(await asset('/scripture/'+parts[1]+'.json'))[+parts[2]-1];
 return Response.json({...program,lines},{headers})
}
export function chapterPlayer(id,n,chapters,permitted){
 if(!permitted||!chapters?.[n-1])return '';
 const program=listeningChapter(id,n);
 if(!program)return '';
 const first=program.tracks[0],label=safe(program.name);
 return `<section class="chapter-listening" aria-label="Listen to ${label}">
 <audio id="listen-0-player" preload="none" data-reading="${first.id}" data-duration="${first.duration}" data-program="${safe(JSON.stringify(program))}" src="${safe(first.url)}" aria-label="${label} · LibriVox"></audio>
 <div class="reading-actions" id="reading-actions" hidden>
 <button class="hear-chapter" type="button" id="play-chapter"><span class="hear-icon" aria-hidden="true"></span>Play chapter</button>
 <button class="hear-all" type="button" id="play-endless" aria-describedby="endless-help"><span aria-hidden="true">∞</span> Endless</button>
 <button id="listen-0-resume" type="button" hidden class="text-button">Resume chapter</button>
 <details><summary>Options</summary>
 <div class="listening-tools" id="listen-0-places" hidden>
 <p class="small" id="listen-0-status" role="status"></p></div>
 <div id="audio-controls" class="small" hidden>
 <label><input type="checkbox" id="audio-remember" aria-describedby="audio-help"> Remember my place on this browser</label>
 <p id="audio-help">Use Resume to continue. Play chapter and verse buttons always start at the selected passage. Reopen a device recording when you return. Turn this off to clear Bible listening times on this device. Times stay out of notebook backups.</p>
 </div>
 <p class="small">LibriVox recordings stream from the Internet Archive. Verse boundaries are timed automatically. <a href="/errata">Report a timing error</a>.</p>
 <p class="small">Public domain in the United States. Elsewhere, check local terms before listening.</p>
 <div class="local-recording"><label>Optional recording of ${label} from this device<input type="file" accept="audio/*" id="listen-file"></label>
 <p class="small">Your file stays here. The verse buttons always use the school recording.</p></div>
 <p class="small" id="endless-help">Endless starts here and returns to Genesis after Revelation.</p>
 <p class="small listen-credit">Read by ${program.tracks.map(t=>`<a href="${safe(t.source)}" rel="noreferrer">${safe(t.reader)}</a>`).join(' and ')} · LibriVox</p>
 </details></div>
 <noscript>Enable JavaScript to hear a verse, a chapter or the whole Bible.</noscript>
 <div class="reading-dock" id="reading-dock" hidden>
 <div class="reading-now"><strong id="reading-reference"></strong><span id="reading-status" role="status"></span></div>
 <button type="button" id="reading-toggle">Pause</button><button type="button" id="reading-stop">Stop</button>
 <p id="next-line" hidden></p></div>
 </section>`;
}

export function words(id,ch,n,s){
 const ranges=red[id]?.[ch+':'+n];
 if(!ranges)return safe(s);
 let out='',i=0;
 for(const [a,b] of ranges){
  out+=safe(s.slice(i,a))+'<b class="christ">'+safe(s.slice(a,b))+'</b>';
  i=b;
 }
 return out+safe(s.slice(i));
}
export const musicLink='<a href="/music">Study music</a>';
export const settings=(choice='')=>`<div class="type-controls"><div hidden id="reader-prefs">
 <label><input id="red-type" type="checkbox" checked> Red letters</label>
 <button type="button" id="smaller" aria-label="Smaller type">A</button>
 <button type="button" id="larger" aria-label="Larger type">A</button>
 <button type="button" id="page-style" aria-expanded="false" aria-controls="style-options">Reading view</button></div>${musicLink}</div>
 <div id="style-options" hidden>
 ${choice}<label><input type="checkbox" id="quiet-view"> Hide study links</label>
 <label><input type="checkbox" id="night-view"> Night paper</label>
 <label><input type="checkbox" id="wide-view"> Extra line spacing</label>
 <label><input type="checkbox" id="simple-view"> Sans serif</label>
 <button type="button" class="text-button" id="reset-view">Reset</button>
 <button type="button" class="text-button" id="done-view">Done</button>
 </div>`;
const plate=(image,label,title,detail)=>`<div class="frontis ${image}"><div><p class="eyebrow">${label}</p><h1>${title}</h1><p>${detail}</p></div></div>`;
// A small printer's ornament. The path is mirrored, so it can be scaled for the
// chapter heading, title page and smaller running heads without another image.
export function ornament(){
 const sprig='<path d="M9 0C21 6 26 1 35-4S53-5 60 0C66 5 77 4 80 0M15 2Q28-11 31-5M37-4Q42 5 54 4M55-2Q67-10 71-4M80 0H117"/><path fill="currentColor" d="M15 2Q19-8 26-6Q25-2 15 2M33-3Q29 7 19 7Q24 2 33-3M48 3Q49 9 59 8L48 3M60-5Q65-10 76-7L60-5M99 0L103-2L107 0L103 2Z"/><circle cx="120" r="1.25"/>';
 return `<svg class="f-orn" aria-hidden="true" viewBox="-125 -13 250 26" width="250" height="26" fill="none" stroke="currentColor" stroke-width=".8">${sprig}<g transform="scale(-1 1)">${sprig}</g><path d="M0-11Q2-2 9 0Q2 2 0 11Q-2 2-9 0Q-2-2 0-11Z"/><path d="M0-5L3 0L0 5L-3 0Z" fill="currentColor"/></svg>`;
}
const sections=[
 [0,5,'The Law'],[5,17,'History'],[17,22,'Poetry & wisdom'],[22,27,'Major prophets'],[27,39,'Minor prophets'],
 [39,43,'The four Gospels'],[43,44,'The early Church'],[44,57,'Pauline epistles'],[57,58,'Hebrews'],[58,65,'General epistles'],[65,66,'Prophecy']
];
const shelf=b=>sections.find(([a,z])=>a<=b&&b<z)[2];
const heading=b=>`<p class="eyebrow">${b<39?'Old':'New'} Testament &nbsp;·&nbsp; ${safe(shelf(b))}</p>`;
const atlas=(b)=>books[b].id;
const paintedCorner='<svg viewBox="0 0 70 70" aria-hidden="true" width="70" height="70" fill="none" stroke="currentColor"><path d="M4 64V4H64M10 47V10H47M11 28Q28 28 28 11Q11 11 11 28ZM4 19L19 4M18 18L36 36M4 47L9 52L4 57M47 4L52 9L57 4"/><path fill="currentColor" d="M14 13Q26 14 24 21Q18 24 14 13M10 34Q24 33 23 41Q15 40 10 34M34 10Q33 24 41 23Q40 15 34 10M30 30L30 24L35 32L32 35L24 30Z"/></svg>';
export function bookList(){
 function division(start,end){
  const nt=start===39,id=nt?'new':'old';
  return `<section class="testament" id="${id}"><header><p class="eyebrow">${nt?'27 books &nbsp; · &nbsp; 260 chapters':'39 books &nbsp; · &nbsp; 929 chapters'}</p><h2>${nt?'New':'Old'} Testament</h2>${ornament()}</header>
   <div class="f-index">${sections.filter(([a])=>a>=start&&a<end).map(([a,z,name])=>`<div class="f-section"><h3>${safe(name)}</h3>${books.slice(a,z).map(b=>`<a href="/bible/${b.id}" data-chapters="${b.chapters}"><span>${b.name}</span><i aria-hidden="true"></i><small>${b.chapters}</small></a>`).join('')}</div>`).join('')}</div></section>`;
 }
 return `<header class="f-cover">${paintedCorner.repeat(4)}<div>
 <p class="eyebrow">King James Version</p>
 <h1>The Holy Bible</h1>${ornament()}<p>Old and New Testaments</p></div></header>
 <div class="opening-tools f-shelf"><form id="passage" hidden><label for="reference">Find a passage</label><div><input type="text" id="reference" autocomplete="off" required placeholder="John 3:14–17"><button type="submit">Read</button></div><span id="ref-error" role="status"></span></form>
 <nav aria-label="Bible tools"><a href="/desk-tools#search">Search Scripture</a><a href="/desk-tools#readingpath">Reading plan</a>${musicLink}</nav></div>
 <a hidden class="return-to" id="lastchapter"></a>
 <nav aria-label="Go to a testament" class="f-jump"><a href="#old">Old Testament</a><a href="#new">New Testament</a></nav>
 <div class="testaments">${division(0,39)}${division(39,66)}</div>`;
}
export const annotatedChapters={...testament.oldNotes,...testament.notes};
export function chapterGrid(b,current=0){
 const id=atlas(b);
 return `<nav class="chapters" aria-label="Chapters">${Array.from({length:books[b].chapters},(_,i)=>`<a href="/bible/${id}/${i+1}"${current===i+1?' aria-current="page"':''}${annotatedChapters[id+'/'+(i+1)]?' class="f-annotated" title="Includes verse commentary"':''}>${i+1}</a>`).join('')}</nav>`;
}
export function bookOpening(b){
 const {id,name,chapters}=books[b];
 const notes=Array.from({length:chapters},(_,i)=>annotatedChapters[id+'/'+(i+1)]||0);
 const count=notes.reduce((a,v)=>a+v,0);
 const total=guides[b].studies.reduce((a,s)=>a+s.length,0);
 return `<nav class="f-breadcrumb"><a href="/bible">All books</a><a href="/courses/${id}">Study this book</a></nav>
 <section class="f-book"><header>${heading(b)}<h1>${name}</h1>${ornament()}<p>${chapters} chapter${chapters===1?'':'s'} &nbsp; · &nbsp; ${total.toLocaleString('en-US')} verses</p></header>
 <a class="primary" href="/bible/${id}/1">Begin reading</a>
 <h2>Choose a chapter</h2>${chapterGrid(b)}
 ${count?`<p class="f-key"><span aria-hidden="true">◆</span> Verse commentary &nbsp; · &nbsp; ${count.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} verses</p>`:''}
 ${b>=39?`<a class="f-course" href="/new-testament/${id}">${name} &nbsp; · &nbsp; School of New Testament Studies</a>`:`<a class="f-course" href="/old-testament/${id}">${name} &nbsp; · &nbsp; School of Old Testament Studies</a>`}</section>`;
}
export function chapterCrown(b,k,title,prev,next){
 const jump=(to,dir)=>to?`<a aria-label="${dir} chapter" href="/bible/${to}"><span aria-hidden="true" class="f-turn-page"></span></a>`:'<span></span>';
 return `<header class="chapter-title">${jump(prev,'Previous')}<div><p class="eyebrow">King James Version</p><h1 id="chapter">${title}</h1>${ornament()}</div>${jump(next,'Next')}</header>`;
}
export function stacks(){
 const count=shelves.reduce((n,s)=>n+s[2].length,0);
 return `${plate('books','Historical collection','The Library','Commentaries, sermons and works of devotion')}
 <nav class="folio-tabs stacks-nav" aria-label="Library shortcuts"><a href="/bibliography">Search the full library</a><a href="/bibliography#saved">My shelves</a><a href="#volumes">Selected volumes</a><a href="/watch">Lecture Hall</a><a href="/watch/pulpit">Sermons</a><a href="#tools">Reference desk</a></nav>
 <section class="reading-cases" aria-labelledby="open-volume"><h2 class="section-title" id="open-volume">Scripture and commentary</h2>
 <div class="reading-options">
 <article><small>King James Version</small><h3><a href="/bible">The Holy Bible</a></h3><p>Choose a chapter. Open the book beside a verse to read a study or switch commentaries.</p></article>
 <article><small>Across the whole Bible</small><h3><a href="/courses">Chapter studies</a></h3><p>Follow the KJV passage through its setting, argument and application.</p></article>
 <article><small>Read with care</small><h3><a href="/bibliography">The school library</a></h3><p>Explore the current reading collection. Scripture remains the standard by which every explanation is tested.</p></article></div></section>
 <section id="volumes"><h2 class="section-title">Selected volumes</h2>
 <div hidden id="filters" class="opening-tools"><label>Search these ${count} works<input type="search" id="search-books" placeholder="Title, author or subject"></label>
 <label>Subject<select id="choose-shelf"><option value="">All subjects</option>${shelves.map(([s],i)=>`<option value="${i}">${s}</option>`).join('')}</select></label><button id="clear-volumes" type="button" hidden>Clear filters</button><span id="found" role="status"></span></div>
 ${shelves.map(([s,p,list],i)=>`<details class="stack" data-shelf="${i}"><summary><span>${s}</span><small>${list.length} works</small></summary><p>${p}</p><div>${list.map(([id,t,a])=>`<a href="/bibliography/read/pg-${id}">${safe(t)}<small>${safe(a)}</small></a>`).join('')}</div></details>`).join('')}
 <p class="small">Titles are shortened on these shelves. Each volume carries its own catalogue entry. Historical authors speak for their own traditions. Access to full texts varies by country.</p></section>
 <section class="recommend"><h2 class="section-title">Where to begin</h2><div class="three">
 <article><small>Reading the Gospels</small><h3><a href="/bibliography/read/pg-36264">A Harmony of the Gospels</a></h3><p>Lay the accounts of the empty tomb side by side. Keep a separate list of the witnesses named by each evangelist.</p></article>
 <article><small>Private devotion</small><h3><a href="/bibliography/read/pg-26709">Lord, Teach Us to Pray</a></h3><p>Read Andrew Murray with Luke 11 open. Why do the disciples ask to be taught just after watching Jesus pray?</p></article>
 <article><small>Language</small><h3><a href="/bibliography/read/pg-6480">On the Study of Words</a></h3><p>Take one unfamiliar word from your King James Bible. Follow Trench’s examples, then test its meaning in another passage.</p></article></div></section>
 <h2 class="section-title" id="tools">Reference desk</h2>`;
}

// Superscriptions have no verse number in the KJV. Preserve verse IDs, text
// and links when the Hebrew source counts a title as one or more verses.
export function psalmHeading(id,ch){
 if(id!=='psalms')return '';
 const heading=psalter.headings[ch];
 if(heading)return '<p class="psalm-heading">'+safe(heading)+'</p>';
 return '';
}
export function stanza(id,ch,v){
 if(id!=='psalms'||+ch!==119||(v-1)%8)return '';
 return `<h3 class="psalm-letter">${safe(psalter.letters[(v-1)/8])} <span>${v}–${v+7}</span></h3>`;
}
