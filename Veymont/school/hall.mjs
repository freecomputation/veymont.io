import {books,guides,lectures,listening,pulpitIndex,viewingGuide} from '../.local/data.mjs';
import {listeningChapter} from './reading.mjs';
import {musicTracks} from './music-tracks.mjs';
import {guestTeachingNotice} from './teaching-policy.mjs';

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const {series,lessons,sermons}=lectures;
const all=[...series,...lessons];
const paper=s=>'/watch/sermon-'+s.id;
const localAudio=!!listening.recordings.length;
const bar=`<nav class="hall-links" aria-label="Teaching collections"><a href="/watch">Lecture Hall</a><a href="/watch/hall">Illustrated studies</a><a href="/watch/pulpit">Sermon library</a><a href="https://veymont.io/watch/teachers">Preachers and teachers</a></nav>`;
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
export function watchRows({nested=false}={}){
 const h=nested?'h3':'h2';
 return `<section id="manuscripts"${nested?' class="lecture-manuscripts"':''}><${h} class="part">Written sermons</${h}><p>${sermons.length} original readings, one for every book of the Bible. <a href="/watch/pulpit#written">Browse the sermon catalogue</a>.</p>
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
 ${localAudio?`<details class="hall-music"><summary>Study music</summary><label>Bach · piano <select data-track-list>${musicTracks.map(t=>`<option value="${esc(t.id)}">${esc(t.title)} · ${esc(t.work)}</option>`).join('')}</select></label><div data-music></div><small>Kimiko Ishizaka, piano. Music pauses for Scripture. Press play to resume. <a href="/music#music-collection">Recordings and credits</a>.</small></details>`:''}</div>`;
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
 return `${bar}<header class="hall-head"><p class="eyebrow">Lecture Hall · ${all.length} studies · ${all.reduce((sum,l)=>sum+l.scenes.length,0)} scenes</p><h1>Illustrated studies</h1>
 <p class="lead">Follow a journey on the map, examine a historical source or listen to the passage. Each study has six scenes, questions and a complete transcript. Start with any scene.</p></header>
 <div data-finder hidden><label>Search the transcripts<input type="search" autocomplete="off" placeholder="Try Lachish, Lydia or the ship"></label><p class="small" role="status"></p></div>
 <div class="hall-list">${all.map(l=>`<article data-result class="hall-entry" data-lecture="${l.slug}">
 <p class="eyebrow">${esc(l.period||l.ref)} · Six scenes</p><h2><a href="/watch/${l.slug}">${esc(l.title)}</a></h2><p>${esc(l.summary||l.lead)}</p>
 <a data-resume hidden></a><details><summary>Choose a scene</summary>${l.scenes.map((s,i)=>`<a class="screen-row" href="/watch/${l.slug}#scene-${i+1}" data-search="${esc([s.place,reference(s.ref),s.text,...(s.paragraphs||[]),s.question].join(' '))}"><span>${esc(s.title)}<small>${esc(s.place)}</small></span><span>${reference(s.ref)}</span></a>`).join('')}</details>
 </article>`).join('')}</div>`;
}
// The assignment of subjects is an index for discovery. It does not rate
// an author's agreement with a doctrine. Keep separate sources visible.
const topicKeys={'Faith and doubt':'Faith','The church':'The church','Christ and eternity':'Christ','Grace and salvation':'Salvation','Temptation and repentance':'Sin','Prayer and worship':'Christian living','Scripture and teaching':'Scripture','Creation and providence':'God and creation'};
function pulpit(talks){
 const sorted=values=>[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en'));
 const options=values=>sorted(values).map(v=>[v,v]);
 const index=pulpitIndex;
 const select=(label,attr,first,values)=>`<label>${label}<select data-filter="${attr}"><option value="">${first}</option>${values.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
 const present=(url,title,subtitle,tag,kind,topic,author,refs,extra,collection='',doctrine=[],type='',readings=[])=>{
  const tags=doctrine.length?doctrine:kind==='history'?[]:[topicKeys[topic]||'Christian living'];
  return `<a href="${esc(url)}" class="screen-row" data-result data-kind="${kind}" data-topic="${esc(topic)}" data-author="${esc(author)}" data-refs="${esc(refs.join(' '))}" data-series="${esc(collection)}" data-doctrine="${esc(tags.join('|'))}" data-type="${esc(type)}" data-search="${esc(extra)}"${readings.length?' data-readings="'+esc(readings.join(' '))+'"':''}><span>${esc(title)}<small>${esc(subtitle)}</small></span><span>${esc(tag)}</span></a>`;
 };
 const studyRefs=new Map(viewingGuide.rows.map(row=>[row.slug,row]));
 const recordings=talks.map(([slug,title,ref,name,length,,key,topic,collection])=>{
  const [,chapter]=key.split('/');
  const verses=chapter?ref.match(new RegExp('\\b'+chapter+':(\\d+(?:[-–]\\d+)?)\\b')):null;
  const citation=ref==='Hebrews 4 · Psalm 23:2'?key:verses?key+'/'+verses[1].replace('–','-'):key;
  const related=studyRefs.get(slug);
  const companion=related?.relation==='Companion'&&!key;
  const label=companion?'KJV companion · '+related.passages.join(', '):related?.scope?related.passages.join(', '):ref;
  // Only lessons with confirmed full chapters receive the actual KJV bounds.
  // Keep a chapter-only sermon reference searchable at chapter level.
  const ranges=companion?[]:(related?.refs||[]).map(key=>{
   const [id,c,span]=key.split('/');
   if(span||!related.scope)return key;
   return key+'/1-'+guides.find(g=>g.id===id).studies[+c-1].length;
  });
  const original=ref==='Hebrews 4 · Psalm 23:2'?[citation,'psalms/23/2']:citation?[citation]:[];
  return present('/watch/'+slug,title,name+' · '+label+' · '+topic,length,'talk',topic,name,original,collection||'',collection,/king-james/.test(slug)?['Scripture']:[],'',ranges);
 });
 const modern=sermons.map(s=>present(paper(s),s.title,reference(s.ref)+' · '+s.topic,'Read','paper',s.topic,'Veymont',[s.ref],[...s.tags,...s.paragraphs,s.question].join(' ')));
 const historic=index.map(([id,start,title,author,series,volume,refs,subject,topic,tags,type,explicit])=>{
  const href=(id.startsWith('pg-')?'/bibliography/read/'+id+'?paragraph='+start:'/bibliography/volume/'+id)+'#'+start;
  const where=volume?' · Vol. '+volume:'';
  const text=refs.length?' · '+(explicit?'':'Opening match · ')+refs.map(reference).join(', '):'';
  return present(href,title,author+' · '+series+where+text,type,'history',topic,author,refs,subject,series,tags,type);
 });
 const total=index.length+talks.length+sermons.length;
 const sermonTotal=index.filter(r=>r[10]==='Sermon').length+talks.length+sermons.length;
 return `${bar}<header class="hall-head"><p class="eyebrow">The pulpit · ${total.toLocaleString('en-US')} entries</p><h1>Sermon library</h1>
 <p class="lead">Choose a preacher, follow a passage or compare messages on a doctrine. Open the text at its heading or play a recording here.</p>
 <nav class="pulpit-jumps">${talks.length?`<a href="#recordings">${talks.length} recordings</a>`:''}<a href="#written">${sermons.length} written sermons</a><a href="#historical">${index.length} historical readings</a></nav></header>
 <div data-finder data-pulpit hidden>
 <label>Find a sermon<input type="search" placeholder="Try John 3:16, forgiveness or Why We Use the KJV" autocomplete="off"></label>
 <nav class="pulpit-choices" aria-label="Quick sermon searches"><strong>Explore</strong>
 <a href="#find?kind=sermons">${sermonTotal.toLocaleString('en-US')} sermons</a>
 <a href="#find?topic=Grief+and+hope">Grief and hope</a>
 <a href="#find?topic=Prayer+and+worship">Prayer and worship</a>
 <a href="#find?topic=Family+and+friendship">Family and friendship</a>
 <a href="#find?topic=Faith+and+doubt">Faith and doubt</a></nav>
 <div class="hall-filters">${select('Format','kind','All formats',[['sermons','All sermons'],['paper','Written sermons'],...(talks.length?[['talk','Recordings']]:[]),['history','Historical readings'],...sorted(index.map(s=>s[10])).map(type=>['type-'+type,'Historical · '+type])])}
 ${select('Preacher or author','author','All names',options([...index.map(r=>r[3]),...talks.map(r=>r[3]),'Veymont']))}
 ${select('Bible book','book','All books',books.map(b=>[b.id,b.name]))}
 ${select('Doctrine','doctrine','All doctrines',options([...index.flatMap(r=>r[9]),...Object.values(topicKeys)]))}
 ${select('Subject','topic','All subjects',options([...index.map(r=>r[8]),...sermons.map(s=>s.topic),...talks.map(t=>t[7])]))}
 ${select('Series','series','All series',options([...talks.map(t=>t[8]),...index.map(r=>r[4])]))}
 <button type="button" class="text-button" data-clear>Reset</button></div>
 <div class="pulpit-line"><span role="status"></span><a data-results-link hidden>Link to these results</a></div>
 <details><summary>How to use the index</summary><p>Use a full book name with a chapter or verse, such as Psalm 23 or John 3:16. A verse search includes passages that span that verse. A chapter-only entry appears when searching the chapter. Omit the passage to include readings without a verified reference.</p>
 <p>Subjects and doctrines are suggested search terms based on titles, descriptions and opening paragraphs. An opening match identifies wording shared with a KJV verse. It may be a supporting quotation. The “All sermons” filter includes recordings, written sermons and historical preaching, including homilies. Expositions, addresses and alternate printings have separate filters. Use “Link to these results” to open a bookmarkable search. The search terms stay in the part of the link after the # sign. Historical authors sometimes quote other translations. Check their conclusions in the KJV.</p></details></div>
 ${talks.length?`<section data-group id="recordings"><h2>Recorded sermons</h2>${guestTeachingNotice()}<p class="small">Recordings use their publishers’ SermonAudio or YouTube players. Source and review details accompany each selection. <a href="https://veymont.io/watch/teachers">Explore preachers and teachers</a>.</p>${recordings.join('')}</section>`:''}
 <section data-group id="written"><h2>Written sermons</h2><p class="small">One original sermon from each book of the Bible. Each closes with a question and a prayer.</p>${modern.join('')}</section>
 <section data-group id="historical"><h2>From the historical shelves</h2>
 <p>${sorted(index.map(s=>s[10])).map(type=>index.filter(s=>s[10]===type).length.toLocaleString('en-US')+' '+(index.filter(s=>s[10]===type).length===1?type.toLowerCase():{Sermon:'sermons',Exposition:'expositions',Address:'addresses','Alternate printing':'alternate printings','Historical item':'historical items'}[type]||type.toLowerCase())).join(' · ')}</p>
 <p class="small">${localAudio?'Choose a reading to open the complete book at the indexed paragraph.':'For books, install the corresponding local edition first.'} <a href="/bibliography/sets#earlyjohn">Chrysostom on John</a> · <a href="/bibliography/sets#world"><i>The World’s Great Sermons</i></a> · <a href="/bibliography/sets#park"><i>The New Park Street Pulpit</i></a> · <a href="/bibliography/sets">Browse available volumes</a></p>
 ${historic.join('')}</section><nav class="actions"><a href="/watch/hall">Illustrated studies</a><a href="/sermons">Prepare a sermon</a></nav>`;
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
 const view=(title,body,description,cls='medium study-hall')=>({section:'Lecture Hall',title,body,description,cls});
 if(slug==='hall')return view('Illustrated studies',hall(),'Illustrated KJV studies with maps, primary sources, questions and complete transcripts.','medium study-hall illustrated-studies');
 if(slug==='pulpit')return view('Sermon library',pulpit(talks),'Search sermons by book, passage, topic or speaker, from Genesis through Revelation.');
 const s=sermons.find(x=>'sermon-'+x.id===slug);
 if(s)return view(s.title,manuscript(s,gb,talks),reference(s.ref)+'. '+s.paragraphs[0],'narrow study-hall');
}
