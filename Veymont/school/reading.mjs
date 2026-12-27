import {books,red,shelves,psalter,listening} from '../.local/data.mjs';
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
 <details><summary>Options</summary>
 <div class="listening-tools" id="listen-0-places" hidden>
 <button id="listen-0-resume" type="button" hidden class="text-button"></button>
 <p class="small" id="listen-0-status" role="status"></p></div>
 <div id="audio-controls" class="small" hidden>
 <label><input type="checkbox" id="audio-remember" aria-describedby="audio-help"> Remember my place on this browser</label>
 <p id="audio-help">The reader and daily plan share LibriVox listening times. Reopen a device recording when you return. Turn this off to clear them. Times stay out of notebook backups.</p>
 </div>
 <p class="small">LibriVox recordings stream from the Internet Archive. Verse boundaries are timed automatically. <a href="/errata">Report a timing error</a>.</p>
 <p class="small">Public domain in the United States. Elsewhere, check local terms before listening.</p>
 <div class="local-recording"><label>Optional recording of ${label} from this device<input type="file" accept="audio/*" id="listen-file"></label>
 <p class="small">Your file stays here. The verse buttons always use the school recording.</p></div>
 </details></div>
 <p class="small" id="endless-help">Endless starts here and returns to Genesis after Revelation.</p>
 <p class="small listen-credit">Read by ${program.tracks.map(t=>`<a href="${safe(t.source)}" rel="noreferrer">${safe(t.reader)}</a>`).join(' and ')} · LibriVox</p>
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
export const musicLink='';
export const settings=`<div class="type-controls"><div hidden id="reader-prefs">
 <label><input id="red-type" type="checkbox" checked> Red letters</label>
 <button type="button" id="smaller" aria-label="Smaller type">A</button>
 <button type="button" id="larger" aria-label="Larger type">A</button>
 <button type="button" id="page-style" aria-expanded="false" aria-controls="style-options">Reading view</button></div>${musicLink}</div>
 <div id="style-options" hidden>
 <label><input type="checkbox" id="quiet-view"> Hide study links</label>
 <label><input type="checkbox" id="night-view"> Night paper</label>
 <label><input type="checkbox" id="wide-view"> Extra line spacing</label>
 <label><input type="checkbox" id="simple-view"> Sans serif</label>
 <button type="button" class="text-button" id="reset-view">Reset</button>
 <button type="button" class="text-button" id="done-view">Done</button>
 </div>`;
const plate=(image,label,title,detail)=>`<div class="frontis ${image}"><div><p class="eyebrow">${label}</p><h1>${title}</h1><p>${detail}</p></div></div>`;
export function bookList(){
 const division=(start,end)=>`<section class="testament"><h2>${start?'New':'Old'} Testament</h2>${books.slice(start,end).map(b=>`<a href="/bible/${b.id}" data-chapters="${b.chapters}"><span>${b.name}</span><small>${b.chapters}</small></a>`).join('')}</section>`;
 return `${plate('folio','King James Version','The Holy Bible','Old and New Testaments')}
 <div class="opening-tools"><form id="passage" hidden><label for="reference">Find a passage</label><div><input type="text" id="reference" autocomplete="off" required placeholder="John 3:14–17"><button type="submit">Read</button></div><span id="ref-error" role="status"></span></form>
 <div class="actions"><a href="/desk-tools#search">Search Scripture</a><a href="/desk-tools#readingpath">Reading plan</a>${musicLink}</div></div>
 
 <a hidden class="return-to" id="lastchapter"></a>
 <div class="testaments">${division(0,39)}${division(39,66)}</div>`;
}
export function stacks(){
 const count=shelves.reduce((n,s)=>n+s[2].length,0);
 return `${plate('books','Historical collection','The Library','Commentaries, sermons and works of devotion')}
 <nav class="folio-tabs"><a href="/bibliography">Search the library</a><a href="#volumes">Selected volumes</a><a href="#tools">Reference desk</a><a href="/bibliography/authors">All authors</a><a href="/bibliography/subjects">Subject shelves</a><a href="/writing">Writing desk</a><a href="/museum">Manuscripts</a></nav>
 <section class="recommend"><h2 class="section-title">Where to begin</h2><div class="three">
 <article><small>Reading the Gospels</small><h3><a href="/bibliography/read/pg-36264">A Harmony of the Gospels</a></h3><p>Lay the accounts of the empty tomb side by side. Keep a separate list of the witnesses named by each evangelist.</p></article>
 <article><small>Private devotion</small><h3><a href="/bibliography/read/pg-26709">Lord, Teach Us to Pray</a></h3><p>Read Andrew Murray with Luke 11 open. Why do the disciples ask to be taught just after watching Jesus pray?</p></article>
 <article><small>Language</small><h3><a href="/bibliography/read/pg-6480">On the Study of Words</a></h3><p>Take one unfamiliar word from your King James Bible. Follow Trench’s examples, then test its meaning in another passage.</p></article></div></section>
 <section id="volumes"><h2 class="section-title">Selected volumes</h2>
 <div hidden id="filters" class="opening-tools"><label>Search ${count} works<input type="search" id="search-books" placeholder="Title, author or subject"></label>
 <label>Subject<select id="choose-shelf"><option value="">All subjects</option>${shelves.map(([s],i)=>`<option value="${i}">${s}</option>`).join('')}</select></label><span id="found" role="status"></span></div>
 ${shelves.map(([s,p,list],i)=>`<section class="stack" data-shelf="${i}"><h3>${s}</h3><p>${p}</p><div>${list.map(([id,t,a])=>`<a href="/bibliography/read/pg-${id}">${safe(t)}<small>${safe(a)}</small></a>`).join('')}</div></section>`).join('')}
 <p class="small">Titles are shortened on these shelves. Each volume carries its own catalogue entry. Historical authors speak for their own traditions. Access to full texts varies by country.</p></section>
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
