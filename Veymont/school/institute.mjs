// The archive, timeline and individual studies render without client storage.
import {institute as records} from '../.local/data.mjs';
const portable=true;
const root='/institute';
const sections={
 manuscripts:['Manuscripts','Study the hands, materials and page layouts of surviving copies. A date for a copy is different from the date of its text.'],
 timeline:['Church history','Follow churches from the first century to the present. Compare eyewitness accounts, official decisions and later recollections.'],
 atlas:['Biblical atlas','Trace a journey or examine an ancient site. Select a stop for its evidence, location and KJV passage.'],
 documents:['Primary documents','Read a short extract in its historical setting. Ask who wrote it, whom it addressed and what the author hoped to change.'],
 kjv:['KJV history','Follow the English Bible from manuscripts to the printing house. Meet the translators, examine their sources and compare the work of successive printers.']
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attrs=x=>esc(JSON.stringify(x));
const url=r=>root+'/'+r.section+'/'+r.id;
const byId=new Map(records.map(r=>[r.id,r]));
const ordered=[...records].sort((a,b)=>a.year-b.year);
const category=k=>sections[k][0];
export const institutePaths=()=>[root,...Object.keys(sections).map(k=>root+'/'+k),...records.map(url)];
const page=(title,description,body)=>({section:'Library',title,description,cls:'institute',body:`<div id="institute"${portable?' data-portable':''}>${body}</div>`});
const deskLink=`<a class="hi-desk" href="/institute/desk">Research desk<span data-saved-count></span></a>`;
function nav(tab){
 const link=(key,label)=>`<a href="${key?root+'/'+key:root}"${key===tab?' aria-current="page"':''}>${label}</a>`;
 return `<nav class="hi-nav" aria-label="Historical Research Institute">${link('','All studies')}${Object.keys(sections).map(k=>link(k,category(k))).join('')}${tab==='desk'?'<a href="/institute/desk" class="hi-desk" aria-current="page">Research desk</a>':deskLink}</nav>`;
}
function banner(){
 const r=byId.get('kjv-title')||records.find(r=>r.image&&r.year===1611)||records.find(r=>r.image);
 return `<div class="hi-cover"><div><p class="eyebrow"><a href="/library">Library</a> &nbsp; / &nbsp; Historical studies</p>
 <h1>Historical Research Institute</h1>
 <p class="lead">How did a Bible reach the hands of an English reader in 1611? Examine the pages, follow the people and test a claim against its sources.</p>
 <div class="hi-actions"><a href="${r?url(r):root+'/kjv'}" class="primary">${r&&r.year===1611?'Examine the 1611 edition':'Explore KJV history'}</a><a href="/institute/timeline">Follow church history</a></div></div>
 ${r?`<a class="hi-front" href="${url(r)}"><img src="/institute-plates/${r.image}" alt="${esc(r.alt)}"><span>${esc(r.title)} · Engraved title page</span></a>`:''}</div>`;
}
const era=y=>y<1?'Before AD 1':y<500?'AD 1–499':y<1500?'500–1499':y<1700?'1500–1699':y<1900?'1700–1899':'1900 onwards';
function index(section){
 const all=!section;
 const rows=all?ordered:ordered.filter(r=>r.section===section);
 const title=all?'Historical Research Institute':category(section);
 const desc=all?'Study the history of the church and the King James Bible through manuscripts, printed sources and maps.':sections[section][1];
 const eras=[...new Set(rows.map(r=>era(r.year)))];
 const list=rows.map(r=>`<li data-era="${era(r.year)}" data-record="${r.id}" data-search="${esc([r.source,r.quote,...r.body,r.question,r.passage,...(r.stops||[]).map(s=>s.name+' '+s.passage+' '+s.note)].join(' '))}">
 <a href="${url(r)}"><span class="hi-date">${esc(r.date)}</span><span class="hi-caption"><small>${all?category(r.section)+' · ':''}${esc(r.place)}</small><strong>${esc(r.title)}</strong><span>${esc(r.summary)}</span></span>${r.image?`<img loading="lazy" src="/institute-plates/${r.image}" alt="">`:''}</a></li>`).join('');
 return page(title,desc,(all?banner()+nav(''):`<p class="eyebrow"><a href="/institute">Historical Research Institute</a></p>${nav(section)}<h1>${title}</h1><p class="lead">${desc}</p>`)+`
 <section class="hi-find" aria-label="Find a study" hidden>
 <label>${all?'Search all studies':'Search this collection'}<input type="search" id="hi-search" maxlength="140" placeholder="${section==='atlas'?'Place, journey or passage':'Name, place, passage or phrase'}" autocomplete="off"></label>
 <label>Period<select id="hi-era"><option value="">All periods</option>${eras.map(x=>'<option>'+x+'</option>').join('')}</select></label>
 <label>Order<select id="hi-order"><option value="early">Earliest first</option><option value="late">Latest first</option><option value="title">Title</option></select></label>
 <button id="hi-reset">Reset</button>
 </section><div class="hi-tally"><p role="status" id="hi-total">${rows.length} studies</p><a href="#hi-method">How to use the sources</a></div>
 <ol class="hi-catalog${section==='timeline'||section==='kjv'?' hi-line':''}" id="hi-catalog">${list}</ol>
 <details id="hi-method"><summary>How to use the sources</summary><p>Each study distinguishes a surviving object or historical account from our reading of it. Approximate dates are ordered by a representative year. A short extract may leave out the author’s qualifications. Use the edition and locator to check the context.</p>
 <p>Save a study to your research desk to compare it with another. Record a claim, cite its evidence, then test the claim against a different witness. Scripture links use the King James Version. Historical quotations are labelled separately.</p>
 ${!portable?'<p><a href="/museum">Early editions</a> · <a href="/museum/compare">Compare scans</a> · <a href="/atlas">Place index</a> · <a href="/bibliography">Research library</a></p>':''}</details>`);
}
function plate(r){
 if(!r.image)return '';
 return `<figure class="hi-plate"><a href="/institute-plates/${r.image}" class="hi-image" aria-label="Enlarge this facsimile"><img src="/institute-plates/${r.image}" alt="${esc(r.alt)}"></a>
 <figcaption><a href="/institute-plates/${r.image}" class="hi-image">Enlarge facsimile</a><p>${esc(r.alt)}</p><a href="${esc(r.imageUrl)}" rel="noreferrer">${esc(r.credit)}</a></figcaption></figure>
 <dialog id="hi-zoom" aria-label="Facsimile viewer"><div class="hi-actions"><button id="hi-less" aria-label="Zoom out">−</button><button id="hi-fit">Fit page</button><button id="hi-more" aria-label="Zoom in">+</button><button id="hi-close" autofocus>Close</button></div><div id="hi-canvas" tabindex="0" aria-label="Scroll to inspect the page"><img src="/institute-plates/${r.image}" alt="${esc(r.alt)}"></div></dialog>`;
}
function mapBlock(r){
 if(!r.stops)return '';
 return `<div data-map-record="${attrs(r)}"><p>${esc(r.mapNote||'Locations are approximate.')}</p><ol>${r.stops.map(s=>`<li><a href="${esc(s.href)}">${esc(s.name)} · ${esc(s.passage)}</a> ${esc(s.note)}</li>`).join('')}</ol></div>`;
}
function citation(r){return r.source+' — '+r.url}
const credit=r=>`<p class="hi-cite" id="hi-citation">${esc(r.source)} <a rel="noreferrer" href="${esc(r.url)}">Source record</a></p>`;
async function article(r,asset,gb){
 const same=ordered.filter(x=>x.section===r.section),i=same.indexOf(r);
 const neighbors=[same[i-1],same[i+1]];
 const related=(r.related||[]).map(k=>byId.get(k)).filter(Boolean);
 const ref=r.href.match(/^\/bible\/([\w-]+)\/(\d+)#v(\d+)(?:-(\d+))?$/);
 const chapter=!gb&&(await asset('/scripture/'+ref[1]+'.json'))[+ref[2]-1];
 const quote=chapter?chapter.slice(+ref[3]-1,+(ref[4]||ref[3])).join(' '):'';
 const link=x=>`<a href="${url(x)}">${esc(x.title)}</a>`;
 return page(r.title,r.summary,`<p class="eyebrow"><a href="/institute">Historical Research Institute</a> &nbsp; / &nbsp; <a href="/institute/${r.section}">${category(r.section)}</a></p>${nav(r.section)}
 <article data-study="${r.id}"><header class="hi-heading"><p>${esc(r.date)} &nbsp; · &nbsp; ${esc(r.place)}</p><h1>${esc(r.title)}</h1><p class="lead">${esc(r.summary)}</p></header>
 ${mapBlock(r)}<div class="hi-spread"><div class="hi-reading">
 ${r.quote?`<p class="eyebrow">Historical extract</p><blockquote>${esc(r.quote)}</blockquote><p class="small">${esc(r.source)}</p>`:''}
 ${r.body.map(p=>'<p>'+esc(p)+'</p>').join('')}
 ${r.local?`<p><a href="${esc(r.local)}">${portable?'Find this work in the local library':'Read the library edition at Veymont'}</a></p>`:''}
 <section class="hi-bible"><h2><a href="${r.href}">${esc(r.passage)}</a> <small>KJV</small></h2>${quote?'<p>'+esc(quote)+'</p>':''}</section>
 <h2>Read the evidence</h2><p>${esc(r.question)}</p>
 <section class="hi-note" hidden><label for="hi-note">Private annotation</label><textarea id="hi-note" rows="5" maxlength="8000" placeholder="What can you establish from this source?"></textarea>
 <p class="small">Writing a note saves the study here. Your notes stay in this browser and your notebook backup.</p></section>
 <div class="hi-actions hi-live" hidden><button id="hi-save" class="primary">Save to desk</button><a href="/institute/desk">Compare &amp; write</a></div>
 <p class="small" id="hi-status" role="status"></p></div>
 <aside>${plate(r)}<section class="hi-source"><h2>Source</h2>${credit(r)}
 <div class="hi-actions hi-live" hidden><button data-copy="${esc(citation(r))}">Copy citation</button></div>
 ${related.length?'<h2>Read alongside</h2>'+related.map(x=>'<p>'+link(x)+'</p>').join(''):''}</section></aside></div>
 <nav class="hi-pages" aria-label="Adjacent studies">${neighbors.map((x,j)=>x?`<div><small>${j?'Next':'Previous'}</small>${link(x)}</div>`:'<div></div>').join('')}</nav></article>`);
}
function desk(){
 const choices=ordered.map(r=>`<option value="${r.id}">${esc(r.title)} · ${esc(r.date)}</option>`).join('');
 const data=ordered.map(r=>({...r,urlPath:url(r),citation:citation(r)}));
 return page('Historical research desk','Compare two historical sources and prepare a paper with references.',`<p class="eyebrow"><a href="/institute">Historical Research Institute</a></p>${nav('desk')}
 <h1>Research desk</h1><p class="lead">Compare two studies, take private notes and cite the evidence in your paper.</p>
 <p id="hi-status" role="status" class="small"></p><noscript>Turn on JavaScript to write and compare. The collection remains open without it.</noscript>
 <div id="hi-desk" data-studies="${attrs(data)}" hidden>
 <section class="hi-saved"><h2>Saved studies</h2><div id="hi-saved"></div></section>
 <h2>Compare sources</h2><div class="hi-columns">${['First','Second'].map((label,i)=>`<section class="hi-compare"><label>${label} study<select id="hi-select-${i}">${choices}</select></label><div class="hi-preview"></div></section>`).join('')}</div>
 <section class="hi-paper"><h2>My paper</h2><p>Select “Cite in paper” to insert a source at the cursor. The preview numbers citations in order and builds your bibliography. Annotations stay off the reader’s copy.</p>
 <label>Paper title<input id="hi-title" maxlength="180" placeholder="Untitled research paper"></label>
 <label>Argument<textarea id="hi-body" rows="12" maxlength="80000" placeholder="State a claim. Weigh the evidence for it and consider a different explanation."></textarea></label>
 <p id="hi-count" class="small"></p><div id="hi-references"></div>
 <div class="hi-actions"><button class="primary" id="hi-print">Print / PDF</button><button id="hi-download">Download text</button><button id="hi-write">Copy to writing desk</button></div>
 <p class="small" id="hi-paper-status" role="status"></p>
 <p class="small">This draft saves in this browser. Keep a <a href="/notebook">notebook backup</a> before changing devices. Copy the finished paper to the writing desk before starting another.</p></section>
 <article class="hi-print" id="hi-print-copy"></article></div>`);
}
export async function institutePage(path,asset,gb){
 if(path===root)return index('');
 if(path===root+'/desk')return desk();
 const [,base,key,id,...extra]=path.split('/');
 if(base!=='institute'||!Object.hasOwn(sections,key)||extra.length)return null;
 if(id===undefined)return index(key);
 const r=byId.get(id);
 return r?.section===key?article(r,asset,gb):null;
}
