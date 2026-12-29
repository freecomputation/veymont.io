import {viewingGuide} from '../.local/data.mjs';
import {books,red,shelves,guides,closeReadings,aramaic,lamInitials,voices,stanzas,proverbPairs} from '../.local/data.mjs';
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
export function furtherStudy(row){
 if(!row)return '';
 const [heading,...paragraphs]=row;
 return '<details class="further-study"><summary>Further study <span>'+safe(heading)+'</span></summary>'+
  paragraphs.map(t=>'<p>'+citationText(t)+'</p>').join('')+'</details>';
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
// Only the chapter lookup travels with a page. Load the catalogue on request.
const viewingSpans=new Map();
for(const row of viewingGuide.rows)for(const key of row.refs){
 const [id,c,range]=key.split('/'),chapter=id+'/'+c;
 const [first,last=first]=(range||'1-176').split('-').map(Number);
 if(!viewingSpans.has(chapter))viewingSpans.set(chapter,[]);
 const spans=viewingSpans.get(chapter);
 if(!spans.some(([a,z])=>a===first&&z===last))spans.push([first,last]);
}
export function hasViewing(id,ch,v){
 return viewingSpans.get(id+'/'+ch)?.some(([a,z])=>a<=v&&v<=z);
}
export function inReader(index,chapter,first=1,last=176,reader=false){
 const {id,name}=books[index],study=guides[index].studies[chapter-1];
 const isAlphabet=id==='psalms'&&+chapter===119;
 const spans=isAlphabet?alphabet:id==='proverbs'?proverbPairs[chapter]:voices[id]?.[chapter-1];
 const languages=aramaic[id+'/'+chapter];
 const lang=languages?' data-language-map="'+safe(JSON.stringify(languages))+'"':'';
 return `${isAlphabet?stanzaIndex(first,last,reader):id==='lamentations'?lament(+chapter,first,last,reader):''}<p class="reader-help" hidden id="margin-help">Tap a word to study it. Choose a verse number for notes and references.<span id="listen-hint" hidden> You can also listen there.</span></p>
 <dialog hidden id="margin" class="margin" data-book="${index}" data-chapter="${chapter}" data-name="${name}" data-id="${id}" aria-labelledby="verse-name">
 <div class="tray-head"><div class="margin-bar"><h2 id="verse-name" aria-live="polite" aria-atomic="true"></h2><button id="mark-verse" type="button" aria-pressed="false">Bookmark</button><button id="close-margin" type="button" autofocus>Close</button></div>
 <nav aria-label="Study tools" class="tray-nav">
 <button type="button" data-pane="study" aria-controls="tray-study">Study</button>
 <button type="button" data-pane="refs" aria-controls="tray-refs">References</button>
 <button type="button" data-pane="language"${lang} aria-controls="tray-language">${index<39?'Hebrew':'Greek'}</button>
 <button type="button" data-pane="note" aria-controls="tray-note">Notes</button>
 <button type="button" data-pane="watch" aria-controls="tray-watch">Watch</button></nav></div>
 <div class="tray-scroll">
 <nav aria-label="Read nearby verses" class="verse-step" hidden>
 <button id="verse-before" type="button">Previous verse</button>
 <button id="verse-after" type="button">Next verse</button></nav>
 <blockquote id="tray-verse"></blockquote>
 <button type="button" id="watch-verse" class="tray-viewing" data-spans="${safe(JSON.stringify(viewingSpans.get(id+'/'+chapter)||[]))}" hidden>Watch with this passage</button>
 <div id="tray-watch" hidden>
 <div class="watch-browse"><label for="watch-topic">Browse by subject</label><select id="watch-topic"></select></div>
 <p class="small" id="watch-status" role="status"></p><div id="watch-selections"></div>
 <p class="small">Guest speakers and films may use other translations. Veymont uses the King James Bible. Companion readings are connections selected by the school.</p>
 ${viewingGuide.people&&Object.keys(viewingGuide.people).length?'<a id="watch-compare" href="/watch/passages">Compare recordings</a> · ':''}<a href="/watch">Explore the Lecture Hall</a></div>
 <div id="hear-verse" class="verse-sound" hidden></div>
 ${spans?'<aside id="verse-voice" class="voice-note" data-voices="'+safe(JSON.stringify(spans))+'" hidden></aside>':''}
 <div id="tray-study">
 <p class="small">Choose a word above. Choose a second to include the words between them. Use left and right arrows to move between words.</p>
 <section id="tray-term" hidden>
 <h3 id="term-name"></h3>
 <div class="quote-actions"><button id="term-quote" type="button">Quote in note</button><button id="term-clear" type="button">Clear selection</button></div>
 <div id="watch-word" hidden></div><div id="term-gloss"></div><div id="term-wordbook"></div>
 </section>
 <div id="term-uses">
 <label for="phrase-input">Find a word or phrase</label>
 <input id="phrase-input" type="search" autocomplete="off" maxlength="350" spellcheck="false" placeholder="God is love">
 <div class="phrase-actions"><select id="phrase-scope" aria-label="Search within"><option value="chapter">This chapter</option><option value="book" selected>${safe(name)}</option><option value="ot">Old Testament</option><option value="nt">New Testament</option><option value="all">Whole Bible</option></select><button type="button" id="phrase-go">Find</button></div>
 <p class="small">Whole words in order within one verse. Capitalization and punctuation are ignored.</p>
 <div id="phrase-summary" role="status"></div><div id="phrase-list"></div></div>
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
 return `<section id="my-verses" data-books="${safe(JSON.stringify(books.map((b,i)=>[b.name,b.id,b.chapters,guides[i].studies.map(s=>s.length)])))}" class="work">
 <h2>My verses</h2>
 <p class="small" id="verse-empty"><a href="/bible">Open the Bible</a>, choose a verse number and select Bookmark. Return here to practise or download memory cards.</p>
 <div id="verse-saved-list" hidden>
 <p class="small">Verse notes and bookmarks from the <a href="/bible">Bible reader</a> and <a href="/desk-tools#notebook">Study Desk</a> on this site.</p>
 <div class="note-filters"><input type="search" id="filter-verses" aria-label="Search saved verses" placeholder="Passage, verse text or note"><label><input type="checkbox" id="just-bookmarks"> Bookmarks only</label></div>
 <p class="small" id="verse-count" role="status"></p>
 <div id="verse-practice-tools" hidden>
 <p class="small">Practise all matching bookmarks, including those below “Show more verses”, or tick “Use for practice” beside just the ones you want. Changing the filters clears your picks.</p>
 <p id="verse-practice-count" role="status" aria-atomic="true"></p>
 <div class="actions">
 <button class="primary" type="button" id="verse-practice" aria-haspopup="dialog" aria-controls="review-verses" hidden>Practise my bookmarked verses</button>
 <button class="text-button" type="button" id="verse-cards">Download memory cards</button>
 <button class="text-button" type="button" id="verse-clear" hidden>Clear picks</button></div>
 <p class="small">Open the HTML file offline or print it with answers. Anyone with the file can read the saved KJV verses and references. Your notes, searches and practice results stay out of it.</p>
 <p class="small" id="verse-practice-status" role="status" tabindex="-1"></p></div>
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
 <div id="verse-entries"></div><button type="button" hidden id="more-verses" class="text-button">Show more verses</button></div></section>`;
}
// The same regional gate applies to a single book and both larger search scopes.
export async function marginText(path,gb,asset,method){
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'};
 const id=path.slice('/margin-text/'.length),book=books.find(b=>b.id===id);
 const pack=id==='ot'||id==='nt';
 if(gb||(!book&&!pack))return new Response(null,{status:gb?451:404,headers});
 if(method==='HEAD')return new Response(null,{headers});
 const data=pack?await asset('/margins/'+id+'.json'):
  [{id,name:book.name,chapters:await asset('/scripture/'+id+'.json'),red:red[id]||{}}];
 return Response.json(data,{headers});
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
 const cache=new Map();
 async function textFor(target,ch){
  if(!cache.has(target.id))cache.set(target.id,asset('/scripture/'+target.id+'.json'));
  return (await cache.get(target.id))[ch-1]
 }
 // Use the two passages chosen for this session, separate from the ranked parallels.
 async function companionText(key){
  const [id,ch,span]=key.split('/'),target=books.find(b=>b.id===id);
  const [a,z=a]=span.split('-').map(Number),name=label(target,ch,span.replace('-','–'));
  const lines=await textFor(target,ch);
  const block=lines.slice(a-1,z).map((line,i)=>'<p><sup>'+(a+i)+'</sup> '+words(id,ch,a+i,line)+'</p>').join('');
  return '<details class="quotation paired"><summary>Read '+name+'</summary>'+block+
    '<nav class="margin-bar" aria-label="Continue with '+name+'"><a href="/bible/'+id+'/'+ch+'#v'+span+'">Open chapter</a>'+
    '<a href="/sermons#text-'+id+'-'+ch+'-v'+span+'">Prepare a sermon</a></nav></details>';
 }
 let beside='';
 if(closeReadings[id]){
  const ch=await asset('/companions/'+id+'-'+c+'.json');
  for(const [ix,session] of ch.sessions.entries()){
   const [a,z=a]=session.range.split('-').map(Number);
   if(+v<a||+v>z)continue;
   const parallels=await Promise.all([...new Set([session.paired,session.further].filter(Boolean))].map(companionText));
   beside+='<details class="tray-lesson"><summary>'+safe(session.title)+' · '+label(book,c,session.range.replace('-','–'))+'</summary>'+
    session.paragraphs.map(p=>'<p>'+safe(p)+'</p>').join('')+parallels.join('')+
    (session.context?'<details><summary>Historical evidence · '+safe(session.context.title)+'</summary>'+
     session.context.paragraphs.map(p=>'<p>'+safe(p)+'</p>').join('')+'<p><a class="cite-context" rel="noreferrer" href="'+safe(session.context.url)+'">'+safe(session.context.source)+'</a></p></details>':'')+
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
 const body=await Promise.all(compare.map(async([i,ch,a,z])=>{
  const target=books[i],lines=await textFor(target,ch);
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
  return `<li class="cite-volume"><a href="/library/pg-${pg}?paragraph=${paragraph}#${paragraph}">${safe(t.title)}</a> <small>${safe(t.author)}</small>${paragraphView}</li>`;
 }).join('');
 const extra=entries.length?`<h3>In the library</h3><p class="small">These paragraphs mention the reference. Check how each author uses it in context.</p><ul>${list}</ul>`:'';
 return new Response(`${beside}${body.length?'<h3>Related readings</h3>'+body.join('')+'<p class="small">Selections from <a href="https://www.openbible.info/labs/cross-references/">OpenBible.info</a> · CC BY</p>':''}${extra}
 ${compare.length?'<p><a href="/desk-tools#research/'+encodeURIComponent(folio)+'">Compare these passages side by side</a></p>':''}
 <h3>Study the verse</h3><nav class="margin-bar" aria-label="Study ${label(book,c,v)}"><a href="/scripture/${id}/${c}/${v}">Research ${label(book,c,v)}</a><a href="/morphology?q=${encodeURIComponent(book.name+' '+c+':'+v)}">Source words</a><a href="/cross-references?q=${encodeURIComponent(book.name+' '+c+':'+v)}">All cross-references</a></nav>`,{headers});
}
