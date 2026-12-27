import {books,shelves,guides,closeReadings,aramaic,lamInitials,voices,stanzas,proverbPairs} from './data.mjs';
import {words} from './reading.mjs';
const volumes=new Map(shelves.flatMap(s=>s[2]).map(([id,title,author])=>[id,{title,author}]));
const safe=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const label=(book,ch,v)=> (book.id==='psalms'?'Psalm':book.name)+' '+ch+':'+v;
// Only link named, single-chapter citations in the school's own prose.
// Never guess a missing book, or interpret a fragment of a cross-chapter range.
const names=new Map(guides.map(g=>[g.name,g]));
names.set('Psalm',names.get('Psalms'));
const fullRef=new RegExp('\\b('+[...names.keys()].join('|')+') ([1-9]\\d{0,2})(?::([1-9]\\d{0,2})(?:[–-]([1-9]\\d{0,2}))?)?\\b(?![:–-]\\d)','g');
export function citationText(value){
 return safe(value).replace(fullRef,(label,name,c,a,z)=>{
  const g=names.get(name),size=g.studies[c-1]?.length;
  if(!size||a&&(+a>size||z&&(+z<+a||+z>size)))return label;
  return '<a class="citation" href="/bible/'+g.id+'/'+c+(a?'#v'+a:'')+'">'+label+'</a>';
 });
}
export const citationTray=`<dialog id="citation" class="margin" aria-labelledby="citation-name" hidden>
 <div class="tray-head"><div class="margin-bar"><h2 id="citation-name"></h2><button type="button" autofocus id="citation-close">Close</button></div></div>
 <div class="tray-scroll" id="citation-page" tabindex="0">
 <p class="eyebrow">King James Version</p>
 <nav class="margin-bar" aria-label="Continue studying"><a id="citation-reader">Open in Bible</a><a id="citation-sermon">Prepare a sermon</a></nav>
 <p class="small" id="citation-status" role="status"></p>
 <div id="citation-lines"></div></div></dialog>`;
export const alphabet=stanzas.map(([letter,name,title,note,ref],i)=>[(i+1)*8,name+' · '+(i*8+1)+'–'+(i+1)*8+' · '+title,note,ref,letter]);
function stanzaIndex(first,last,reader){
 const items=alphabet.filter(([z])=>z>=first&&z-7<=last);
 if(items.length<2)return '';
 return `<details class="stanza-index" id="alphabet"><summary>Eight verses at a time · Psalm 119</summary>
 <p class="small">In Hebrew each verse in a stanza begins with the same letter. The headings below retain the KJV spellings. For example, Taw appears as TAU. Follow a letter below. Choose a verse number to open a question and a related psalm.</p>
 <nav aria-label="Stanzas in this reading">${items.map(([z,name,,,letter])=>{
  const a=Math.max(first,z-7);
  return '<a href="#v'+a+(reader?'-'+z:'')+'"><b lang="he" dir="rtl">'+letter+'</b><span>'+safe(name)+'</span></a>';
 }).join('')}</nav></details>`
}
function lament(ch,first,last,reader){
 const line=lamInitials[ch-1],size=ch===3?3:1;
 const description=ch===5?'These twenty-two verses have the length of an alphabet. Look at the repeated initials. What has changed since the first four poems?':
 ch===3?'Each letter begins three successive verses. Compare the three lines about remembering in verses 19–21 with the next three about hope.':
 ch===1?'Each verse begins with the next Hebrew letter. Compare the sixteenth and seventeenth letters with their order in the next poem.':
 'One letter begins each verse. Notice how Pe comes before Ayin, reversing the order in the first poem.';
 const items=[];
 for(let i=0;i<line.length;i+=size){
  const a=Math.max(first,i+1),z=Math.min(last,i+size);
  if(z<a)continue;
  const name=stanzas.find(([l])=>l===line[i])?.[1];
  const range=a===z?String(a):a+'–'+z;
  items.push('<a href="#v'+a+(reader&&a<z?'-'+z:'')+'" aria-label="'+name+' · '+range+'"><b lang="he" dir="rtl">'+line[i]+'</b><span>'+range+'</span></a>');
 }
 if(items.length<2)return '';
 return `<details class="stanza-index lament-index" id="alphabet"><summary>${ch===5?'The last twenty-two lines':'The Hebrew initials of this poem'}</summary>
 <p class="small">${description} Select a number to go to the passage. Open the verse tools and choose Hebrew to check the first word.</p>
 <nav aria-label="Initials in this reading">${items.join('')}</nav></details>`;
}
export function inReader(index,chapter,first=1,last=176,reader=false){
 const {id,name}=books[index],study=guides[index].studies[chapter-1];
 const isAlphabet=id==='psalms'&&+chapter===119;
 const spans=isAlphabet?alphabet:id==='proverbs'?proverbPairs[chapter]:voices[id]?.[chapter-1];
 const languages=aramaic[id+'/'+chapter];
 const lang=languages?' data-language-map="'+safe(JSON.stringify(languages))+'"':'';
 return `${isAlphabet?stanzaIndex(first,last,reader):id==='lamentations'?lament(+chapter,first,last,reader):''}<p class="reader-help" hidden id="margin-help">Tap a word to study it. Choose a verse number for notes and references.</p>
 <dialog hidden id="margin" class="margin" data-book="${index}" data-chapter="${chapter}" data-name="${name}" data-id="${id}" aria-labelledby="verse-name">
 <div class="tray-head"><div class="margin-bar"><h2 id="verse-name"></h2><button id="mark-verse" type="button" aria-pressed="false">Bookmark</button><button id="close-margin" type="button" autofocus>Close</button></div>
 <nav aria-label="Study tools" class="tray-nav">
 <button type="button" data-pane="study" aria-controls="tray-study">Study</button>
 <button type="button" data-pane="refs" aria-controls="tray-refs">References</button>
 <button type="button" data-pane="language"${lang} aria-controls="tray-language">${index<39?'Hebrew':'Greek'}</button>
 <button type="button" data-pane="note" aria-controls="tray-note">Notes</button></nav></div>
 <div class="tray-scroll">
 <blockquote id="tray-verse"></blockquote>
 ${spans?'<aside id="verse-voice" class="voice-note" data-voices="'+safe(JSON.stringify(spans))+'" hidden></aside>':''}
 <div id="tray-study">
 <p class="small">Choose a word above. Choose a second to include the words between them.</p>
 <section id="tray-term" hidden>
 <h3 id="term-name"></h3><button id="term-clear" type="button">Clear selection</button>
 <div id="term-gloss"></div><div id="term-wordbook"></div><div id="term-uses"></div>
 </section>
 <p class="eyebrow">In this chapter</p><p>${safe(study.note)}</p>
 <p><a href="/courses/${id}/${chapter}">${safe(study.question)}</a></p></div>
 <div id="tray-refs" hidden><details id="verse-places" class="tray-lesson" hidden></details><section id="margin-passages" aria-live="polite"></section></div>
 <div id="tray-language" hidden></div>
 <div id="tray-note" hidden><label for="verse-note">Margin note</label>
 <textarea class="ruled" id="verse-note" rows="5" maxlength="50000" aria-describedby="verse-saved"></textarea>
 <p class="margin-bar"><a id="verse-sermon" href="/sermons">Use in a sermon</a><a href="/notebook#my-verses">My verses</a></p></div>
 <p id="verse-saved" role="status" class="small"></p>
 <div class="margin-bar"><a id="verse-tools" href="/desk-tools#read">Study Desk</a><a href="/courses/${id}/${chapter}">Chapter study</a></div></div>
 </dialog>`;
}
export function verseIndex(){
 return `<section id="my-verses" hidden data-books="${safe(JSON.stringify(books.map(b=>[b.name,b.id,b.chapters])))}" class="work">
 <h2>My verses</h2><p class="small">Verse notes and bookmarks from the <a href="/bible">Bible reader</a> and <a href="/desk-tools#notebook">Study Desk</a> on this site.</p>
 <button class="text-button" type="button" id="verse-practice" hidden>Practise my bookmarked verses</button>
 <dialog id="review-verses" aria-labelledby="recall-heading">
 <p class="eyebrow">From memory</p>
 <h2 id="recall-heading" tabindex="-1"></h2><p id="recall-progress" role="status" class="small"></p>
 <div id="recall-question">
 <p>Try saying the verse before you look. This practice is private and ungraded.</p>
 <blockquote id="recall-answer" aria-live="polite"></blockquote>
 <div id="recall-peek" class="actions"><button type="button" id="recall-show" class="primary">Show verse</button><button type="button" id="recall-hint" class="text-button">First letters</button></div>
 <div id="recall-controls" class="actions" hidden><button type="button" id="recall-again" class="text-button">Try again later</button><button type="button" id="recall-known" class="primary">I remembered it</button></div></div>
 <button id="recall-end" class="text-button" type="button">Close review</button>
 </dialog>
 <div class="note-filters"><input type="search" id="filter-verses" aria-label="Search saved verses" placeholder="Passage, verse text or note"><label><input type="checkbox" id="just-bookmarks"> Bookmarks only</label></div>
 <p class="small" id="verse-count" role="status"></p><div id="verse-entries"></div><button type="button" hidden id="more-verses" class="text-button">Show more verses</button></section>`;
}
// This fragment is requested only when the reader chooses to compare a verse.
export async function margin(path,gb,asset,archiveAllowed=false){
 const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'};
 const fail=(status=404)=>new Response('This reading is unavailable.',{status,headers});
 if(gb)return fail(451);
 const match=path.match(/^\/margin\/([a-z0-9-]+)\/([1-9]\d{0,2})\/([1-9]\d{0,2})$/);
 if(!match)return fail();
 const [,id,c,v]=match,book=books.find(x=>x.id===id);
 if(!book||+c>book.chapters)return fail();
 const row=(await asset('/margins/'+id+'.json'))[c-1]?.[v-1];
 if(!row)return fail();
 const [compare,entries]=row;
 let beside='';
 if(closeReadings[id]){
  const ch=await asset('/companions/'+id+'-'+c+'.json');
  for(const [ix,session] of ch.sessions.entries()){
   const [a,z=a]=session.range.split('-').map(Number);
   if(+v<a||+v>z)continue;
   beside+='<details class="tray-lesson"><summary>'+safe(session.title)+' · '+label(book,c,session.range.replace('-','–'))+'</summary>'+
    session.paragraphs.map(p=>'<p>'+safe(p)+'</p>').join('')+
    (session.context?'<details><summary>Historical evidence · '+safe(session.context.title)+'</summary>'+
     session.context.paragraphs.map(p=>'<p>'+safe(p)+'</p>').join('')+'<p><a rel="noreferrer" href="'+safe(session.context.url)+'">'+safe(session.context.source)+'</a></p></details>':'')+
    '<p><a href="/close-reading/'+id+'/'+c+'/'+(ix+1)+'">Open this reading and exercise</a></p></details>'
  }
  if(ch.discussion){
   const prompts=ch.discussion.sessions.filter(s=>{
    const [a,z=a]=s.range.split('-').map(Number);
    return +v>=a&&+v<=z;
   });
   beside+='<details class="tray-lesson"><summary>For discussion</summary>'+
    prompts.map(s=>'<p><i>'+safe(s.title)+'</i></p><p>'+safe(s.prompt)+'</p>').join('')+
    '<a href="/close-reading/'+id+'/'+c+'#discussion">Open the group study</a></details>'
  }
  beside+='<p class="small"><a href="/close-reading/'+id+'/'+c+'#teaching">Handout and leader’s guide</a></p>'
 }
 const folio=[label(book,c,v),...compare.slice(0,3).map(([i,ch,a,z])=>label(books[i],ch,a)+(z>a?'-'+Math.min(z,a+39):''))].join('; ');
 const cache=new Map();
 const body=await Promise.all(compare.map(async([i,ch,a,z])=>{
  const target=books[i];
  if(!cache.has(i))cache.set(i,asset('/scripture/'+target.id+'.json'));
  const lines=(await cache.get(i))[ch-1];
  const name=label(target,ch,a)+(a===z?'':'–'+z);
  const url='/bible/'+target.id+'/'+ch+'#v'+a;
  const stop=Math.min(z,a+2);
  const segment=(first,last)=>lines.slice(first-1,last).map((s,j)=>`<p><sup>${first+j}</sup> ${words(target.id,ch,first+j,s)}</p>`).join('');
  const more=z>stop?`<details class="passage-rest"><summary>Read ${label(target,ch,stop+1)}${z>stop+1?'–'+z:''} here</summary>${segment(stop+1,z)}</details>`:'';
  return `<div class="quotation"><a href="${url}">${name}</a>${segment(a,stop)}${more}</div>`;
 }));
 const list=entries.map(([pg,paragraph])=>{
  const t=volumes.get(pg);
  const paragraphView=archiveAllowed?`<details class="source-paragraph" data-volume-id="pg-${pg}" data-paragraph="${paragraph}"><summary>Read this paragraph</summary><p></p></details>`:'';
  return `<li><a href="/library/pg-${pg}?paragraph=${paragraph}#${paragraph}">${safe(t.title)}</a> <small>${safe(t.author)}</small>${paragraphView}</li>`;
 }).join('');
 const extra=entries.length?`<h3>In the library</h3><p class="small">These paragraphs mention the reference. Check how each author uses it in context.</p><ul>${list}</ul>`:'';
 return new Response(`${beside}${body.length?'<h3>Related readings</h3>'+body.join('')+'<p class="small">Selections from <a href="https://www.openbible.info/labs/cross-references/">OpenBible.info</a> · CC BY</p>':''}${extra}
 ${compare.length?'<p><a href="/desk-tools#research/'+encodeURIComponent(folio)+'">Compare these passages side by side</a></p>':''}
 <h3>Study the verse</h3><nav class="margin-bar" aria-label="Study ${label(book,c,v)}"><a href="/scripture/${id}/${c}/${v}">Research ${label(book,c,v)}</a><a href="/morphology?q=${encodeURIComponent(book.name+' '+c+':'+v)}">Source words</a><a href="/cross-references?q=${encodeURIComponent(book.name+' '+c+':'+v)}">All cross-references</a></nav>`,{headers});
}
