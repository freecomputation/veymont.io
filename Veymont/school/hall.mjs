import {books,lectures,directory,listening} from '../.local/data.mjs';
import {listeningChapter} from './reading.mjs';

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const {series,lessons,sermons}=lectures;
const all=[...series,...lessons];
const paper=s=>'/watch/sermon-'+s.id;
const localAudio=!!listening.recordings.length;
const bar=`<nav class="hall-links" aria-label="Lecture hall"><a href="/watch/hall">Lecture hall</a><a href="/watch/pulpit">Sermon library</a><a href="/watch">Films and services</a></nav>`;
function reference(key){
 const [id,c,verses]=key.split('/');
 return (id==='psalms'?'Psalm':books.find(b=>b.id===id).name)+' '+c+':'+verses.replace('-','–');
}
const sermonLink=s=>`<a href="${paper(s)}">${esc(s.title)}</a>`;
export function companions(key){
 const links=series.filter(l=>l.scenes.some(s=>s.ref.startsWith(key+'/'))).map(l=>`<a href="/watch/${l.slug}">Lecture · ${esc(l.title)}</a>`);
 const written=sermons.find(s=>s.ref.startsWith(key+'/'));
 if(written)links.push(`<a href="${paper(written)}">Sermon · ${esc(written.title)}</a>`);
 return links.join('');
}
export function watchRows(){
 return `<section id="manuscripts"><h2 class="part">Written sermons</h2><p><a href="/watch/pulpit">Browse sermons by topic or book</a></p>
 <details><summary>Old Testament · 39 sermons</summary>${sermons.slice(0,39).map(shortRow).join('')}</details>
 <details><summary>New Testament · 27 sermons</summary>${sermons.slice(39).map(shortRow).join('')}</details></section>`;
}
function shortRow(s){
 return `<a class="screen-row" href="${paper(s)}"><span>${esc(s.title)}<small>${reference(s.ref)} · ${esc(s.topic)}</small></span><span>Read</span></a>`;
}
export function historyRows(){
 return series.map(l=>`<a class="screen-row" href="/watch/${l.slug}"><span>${esc(l.title)}<small>${esc(l.period)} · ${[...new Set(l.scenes.map(s=>s.book+' '+s.chapter))].join(', ')}</small></span><span>6 scenes</span></a>`).join('');
}
export function tools(){
 return `<div class="hall-tools" hidden data-tools><button class="text-button" type="button" data-print>Print or save PDF</button><button class="text-button" type="button" data-copy>Download text</button>
 ${localAudio?'<details class="hall-music"><summary>Study music</summary><label>Instrumental selection <select data-track-list><option value="matins">Matins</option><option value="cloister">The Cloister</option><option value="vespers">Vespers</option></select></label><div data-music></div><small>Music pauses for Scripture. Press play to resume.</small></details>':''}</div>`;
}
export function notes(){
 return `<details data-notes class="hall-notes" hidden><summary>Write a private note</summary>
 <label>My note<textarea autocomplete="off" maxlength="8000" rows="4"></textarea></label>
 <p class="small">Save a copy with the title and passage in your <a href="/notebook#journal">commonplace book</a> on this browser. Notes stay off the printed page.</p>
 <button type="button" class="text-button">Add to my notebook</button><p role="status" class="small"></p></details>`;
}
function clips(key){
 const [id,c,v]=key.split('/'),[a,b=a]=v.split('-').map(Number);
 const book=listeningChapter(id,+c);
 if(!book)return [];
 const rows=[];
 for(const [start,end,ix] of book.verses.slice(a-1,b)){
  const {url,reader}=book.tracks[ix],last=rows.at(-1);
  if(last&&last.url===url&&start-last.end<2)last.end=end;
  else rows.push({url,reader,start,end});
 }
 return rows;
}
export function reading(key,gb){
 const [id,c,v]=key.split('/'),label=reference(key);
 const parts=gb?[]:clips(key);
 return `<div class="hall-reading" data-ref="${label}">
 <div class="hall-choices"><a href="/bible/${id}/${c}#v${v}">${label}</a>
 ${gb?'':`<button hidden type="button" data-verses="${key}" aria-expanded="false">Read here</button>`}
 ${parts.length?`<button hidden type="button" data-listen="${esc(JSON.stringify(parts))}" aria-pressed="false">Listen to KJV</button>`:''}</div>
 <div data-text hidden></div><div class="small" role="status"></div>
 </div>`;
}
export function credit(gb){
 return gb?'<p class="small">Use your own King James Bible for the readings.</p>':localAudio?'<p class="small hall-credits">KJV readings by LibriVox volunteers stream from the Internet Archive when you press Listen. Verse timings are approximate. <a href="/errata">Report a timing error</a>.</p>':'';
}
export function quiz(s,i){
 const q=s.check||s;
 return `<fieldset class="hall-test" data-answer="${q.answer}"><legend>${esc(q.question)}</legend>
 ${q.choices.map((label,j)=>`<label><input type="radio" name="check-${i}" value="${j}" autocomplete="off"> <span>${esc(label)}</span></label>`).join('')}
 <button type="button" hidden class="text-button">Check answer</button><p role="status"></p><p data-reason hidden>${esc(q.explanation)}</p>
 <noscript>Answer · ${esc(q.choices[q.answer])}. ${esc(q.explanation)}</noscript></fieldset>`;
}
export function endStudy(l,gb){
 const next=all[(all.indexOf(l)+1)%all.length];
 const related=sermons.filter(s=>l.scenes.some(c=>c.ref.startsWith(s.id+'/')));
 return `<section class="hall-review"><h2>Review your reading</h2>
 <p data-score role="status" hidden></p><p>Which detail would you use to explain this passage to someone else? What question would you leave open?</p>
 ${notes()}${related.length?'<p>For the pulpit · '+related.map(sermonLink).join(' · ')+'</p>':''}
 ${credit(gb)}<p>Next lecture · <a href="/watch/${next.slug}">${esc(next.title)}</a></p></section>`;
}
function hall(){
 return `${bar}<header class="hall-head"><p class="eyebrow">Veymont · School of Scripture</p><h1>Interactive Lecture Hall</h1>
 <p class="lead">Follow a journey on the map, examine a historical source or listen to the passage. Start with any scene.</p></header>
 <div data-finder hidden><label>Search the transcripts<input type="search" autocomplete="off" placeholder="Try Lachish, Lydia or the ship"></label><p class="small" role="status"></p></div>
 <div class="hall-list">${all.map(l=>`<article data-result class="hall-entry" data-lecture="${l.slug}">
 <p class="eyebrow">${esc(l.period||l.ref)} · Six scenes</p><h2><a href="/watch/${l.slug}">${esc(l.title)}</a></h2><p>${esc(l.summary||l.lead)}</p>
 <a data-resume hidden></a><details><summary>Choose a scene</summary>${l.scenes.map((s,i)=>`<a class="screen-row" href="/watch/${l.slug}#scene-${i+1}" data-search="${esc([s.place,reference(s.ref),s.text,...(s.paragraphs||[]),s.question].join(' '))}"><span>${esc(s.title)}<small>${esc(s.place)}</small></span><span>${reference(s.ref)}</span></a>`).join('')}</details>
 </article>`).join('')}</div>`;
}
function pulpit(talks){
 const anthology="The World's Great Sermons";
 const world=new Set(directory.data.books.filter(([,title])=>title.startsWith(anthology+', Volume ')).map(([id])=>id));
 const historical=directory.data.items.filter(([id])=>world.has(id)||['pg-6047','pg-31090','pg-42518','pg-27316','pg-33015','pg-33340','pg-33520','pg-7351','pg-15836'].includes(id));
 const older=historical.flatMap(([id,ranges])=>{
  const [,book,author]=directory.data.books.find(b=>b[0]===id);
  return ranges.map(([title,start])=>({id,title,start,book,author}));
 });
 const collections=[...new Set(talks.map(t=>t[8]).filter(Boolean))];
 if(world.size)collections.push(anthology);
 for(const [series,id,number,author,title,start] of directory.collectionSermons||[]){
  if(!collections.includes(series))collections.push(series);
  const url=id.startsWith('pg-')?'/bibliography/read/'+id+'?paragraph='+start:'/bibliography/volume/'+id;
  older.push({id,title,author,book:series+' · Volume '+number,start,series,
   href:url+'#'+start});
 }
 const categories=[...new Set(sermons.map(s=>s.topic).concat(talks.map(t=>t[7])))].sort();
 const select=(label,attr,first,values)=>`<label>${label}<select data-filter="${attr}"><option value="">${first}</option>${values.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
 const row=(url,title,subtitle,tag,kind,topic='',book='',extra='',collection='')=>`<a href="${url}" class="screen-row" data-result data-kind="${kind}" data-topic="${esc(topic)}" data-book="${book}" data-series="${esc(collection)}" data-search="${esc(extra)}"><span>${esc(title)}<small>${esc(subtitle)}</small></span><span>${tag}</span></a>`;
 return `${bar}<header class="hall-head"><p class="eyebrow">From Genesis to Revelation</p><h1>Sermon library</h1>
 <p class="lead">Read one short sermon from each book of the Bible${talks.length?', hear a guest preacher':''} or study a historical exposition.</p>
 <nav class="pulpit-jumps">${talks.length?`<a href="#recordings">${talks.length} recordings</a>`:''}<a href="#written">${sermons.length} written sermons</a><a href="#historical">${older.length} historical readings</a></nav></header>
 <div data-finder hidden><label>Find a sermon<input type="search" placeholder="Try forgiveness, worry or John 20" autocomplete="off"></label>
 <div class="hall-filters">${select('Format','kind','All formats',[['paper','Written sermons'],...(talks.length?[['talk','Recordings']]:[]),['history','Historical readings']])}
 ${collections.length?select('Series','series','All series',collections.map(t=>[t,t])):''}
 ${select('Topic','topic','All topics',categories.map(t=>[t,t]))}
 ${select('Book','book','All books',books.map(b=>[b.id,b.name]))}
 <button type="button" class="text-button" data-clear>Reset</button></div>
 <p class="small" role="status"></p></div>
 ${talks.length?`<section data-group id="recordings"><h2>Recorded sermons</h2><p class="small">Guest speakers present their own views and may quote other translations. Listen here using your device’s controls. SermonAudio hosts the recordings. Follow along in the KJV.</p>
 ${talks.map(([slug,title,ref,name,length,,key,topic,collection])=>row('/watch/'+slug,title,name+' · '+ref+' · '+topic,length,'talk',topic,key.split('/')[0],collection,collection)).join('')}</section>`:''}
 <section data-group id="written"><h2>Written sermons</h2><p class="small">Original short messages for reading, printing and sharing. Each ends with a question and a prayer.</p>
 ${sermons.map(s=>row(paper(s),s.title,reference(s.ref)+' · '+s.topic,'Read','paper',s.topic,s.id,[...s.tags,...s.paragraphs,s.question].join(' '))).join('')}</section>
 <section data-group id="historical"><h2>From the historical shelves</h2><p class="small">${older.length} sermons, addresses and expositions indexed by author and title. ${localAudio?'Choose a reading to open the full text here.':'Reading requires a locally installed edition.'} Use the search field to find these readings.</p>
 ${world.size?`<p><a href="/bibliography/sets#world">Browse all ten volumes of <i>The World’s Great Sermons</i></a></p>`:''}
 ${older.map(s=>row(s.href||'/bibliography/read/'+s.id+'?paragraph='+s.start+'#'+s.start,s.title,s.series?s.author+' · '+s.book:world.has(s.id)?s.book:s.author,'Read','history','','',s.book+' '+s.author,s.series||(world.has(s.id)?anthology:''))).join('')}</section><nav class="hall-links"><a href="/sermons">Prepare a sermon</a><a href="/writing">Writing desk</a></nav>`;
}
function manuscript(s,gb,talks){
 const i=sermons.indexOf(s),next=sermons[(i+1)%sermons.length],v=s.ref.split('/')[2];
 const also=sermons.filter(t=>t!==s&&t.topic===s.topic).slice(0,3);
 const related=all.filter(l=>l.scenes.some(c=>c.ref.startsWith(s.id+'/')));
 const hear=talks.filter(t=>t[7]===s.topic).slice(0,2);
 return `${bar}<article class="hall-paper" data-manuscript>
 <p class="eyebrow">${esc(s.topic)} · ${esc(s.book)}</p><h1>${esc(s.title)}</h1>
 ${reading(s.ref,gb)}${tools()}
 <div class="hall-prose">${s.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}</div>
 <h2>For reflection</h2><p>${esc(s.question)}</p>
 <h2>Prayer</h2><p>${esc(s.prayer)}</p></article>
 ${notes()}${credit(gb)}
 <div class="actions hall-further"><a href="/sermons#text-${s.id}-${s.chapter}-v${v}">Prepare a sermon</a><a href="/courses/${s.id}/${s.chapter}">Study the chapter</a></div>
 <section class="hall-review"><h2>Further reading</h2>
 ${related.map(l=>`<p>Lecture · <a href="/watch/${l.slug}">${esc(l.title)}</a></p>`).join('')}
 ${hear.map(t=>`<p>Listen · <a href="/watch/${t[0]}">${esc(t[1])}</a> · ${esc(t[3])}</p>`).join('')}
 ${also.length?'<p>'+esc(s.topic)+' · '+also.map(sermonLink).join(' · ')+'</p>':''}
 <p>Next book · ${esc(next.book)} · ${sermonLink(next)}</p></section>`;
}
export function directoryPage(slug,gb,talks){
 const view=(title,body,description,cls='medium study-hall')=>({section:'Watch',title,body,description,cls});
 if(slug==='hall')return view('Interactive Lecture Hall',hall(),'Illustrated KJV lectures with maps, primary sources, questions and transcripts.');
 if(slug==='pulpit')return view('Sermon library',pulpit(talks),'Search sermons by book, passage, topic or speaker, from Genesis through Revelation.');
 const s=sermons.find(x=>'sermon-'+x.id===slug);
 if(s)return view(s.title,manuscript(s,gb,talks),reference(s.ref)+'. '+s.paragraphs[0],'narrow study-hall');
}
