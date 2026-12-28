import {dailyCatalogue as catalogue} from '../.local/data.mjs';

const freeze=value=>{
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  for(const item of Object.values(value))freeze(item);
  Object.freeze(value);
 }
 return value;
};
export const dailyCatalogue=freeze(catalogue);
export const DAILY_TIME_ZONE=dailyCatalogue.timezone;
export const DAILY_CYCLE_LENGTH=dailyCatalogue.selections.length;
export const DAILY_ANCHOR_DATE=dailyCatalogue.anchorDate;
export const DAILY_MIN_DATE='1900-01-01';
export const DAILY_MAX_DATE='2199-12-31';
const dayLength=86400000;
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');
const chicagoFormatter=new Intl.DateTimeFormat('en-US',{timeZone:DAILY_TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
const labelFormatter=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'long',year:'numeric',month:'long',day:'numeric'});

export function chicagoDate(now=new Date()){
 const instant=now instanceof Date?now:new Date(now);
 if(!Number.isFinite(instant.getTime()))throw new RangeError('A valid instant is required.');
 const parts=Object.fromEntries(chicagoFormatter.formatToParts(instant).map(part=>[part.type,part.value]));
 return `${parts.year}-${parts.month}-${parts.day}`;
}

export function validDailyDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<DAILY_MIN_DATE||value>DAILY_MAX_DATE)return false;
 const [year,month,day]=value.split('-').map(Number);
 const instant=new Date(Date.UTC(year,month-1,day));
 return instant.toISOString().slice(0,10)===value;
}

function ordinal(date){return Date.parse(date+'T00:00:00Z')/dayLength;}
export function shiftDailyDate(date,days){
 if(!validDailyDate(date)||!Number.isInteger(days))return null;
 const shifted=new Date((ordinal(date)+days)*dayLength);
 if(!Number.isFinite(shifted.getTime()))return null;
 const value=shifted.toISOString().slice(0,10);
 return validDailyDate(value)?value:null;
}
export function dailySelection(date,now=new Date()){
 if(date===undefined)date=chicagoDate(now);
 if(!validDailyDate(date))return null;
 const offset=ordinal(date)-ordinal(DAILY_ANCHOR_DATE);
 const index=((offset%DAILY_CYCLE_LENGTH)+DAILY_CYCLE_LENGTH)%DAILY_CYCLE_LENGTH;
 return {date,today:chicagoDate(now),label:labelFormatter.format(new Date(date+'T12:00:00Z')),index,position:index+1,
  week:Math.floor(index/7)+1,day:index%7+1,previous:shiftDailyDate(date,-1),next:shiftDailyDate(date,1),entry:dailyCatalogue.selections[index]};
}

export function dailyReaderLink(passage){return `/bible/${passage.book}/${passage.chapter}#v${passage.start}`;}
function dateLink(date){return '/daily?date='+date;}
function passageHtml(entry,card=false){
 return `<blockquote class="daily-scripture${card?' daily-scripture-card':''}" cite="${dailyReaderLink(entry.passage)}" aria-label="${esc(entry.passage.label)}, King James Version">${entry.verses.map(v=>`<p>${entry.verses.length>1?`<sup class="daily-verse-number" aria-label="Verse ${v.number}">${v.number}</sup> `:''}${esc(v.text)}</p>`).join('')}</blockquote>`;
}
function dateForm(date){
 return `<form class="daily-date-form" action="/daily" method="get"><label for="daily-date">Choose a date</label><div class="daily-date-fields"><input type="date" id="daily-date" name="date" min="${DAILY_MIN_DATE}" max="${DAILY_MAX_DATE}" value="${date}" required aria-describedby="daily-timezone"><button type="submit">Open reading</button></div><p id="daily-timezone" class="daily-form-note">The daily reading follows America/Chicago time.</p></form>`;
}
function navDate(date,label){return date?`<a href="${dateLink(date)}" rel="${label==='Previous day'?'prev':'next'}">${label==='Previous day'?'<span aria-hidden="true">←</span> ':''}${label}${label==='Next day'?' <span aria-hidden="true">→</span>':''}</a>`:`<span class="daily-date-limit" aria-disabled="true">${label}</span>`;}

export function dailyPlainText(selection,{notes=true}={}){
 const {entry,date}=selection;
 const lines=verses=>verses.map(v=>(verses.length>1?v.number+'. ':'')+v.text).join('\n\n');
 const parts=[`Veymont · Verse of the Day · ${date}`,`${entry.passage.label} · King James Version`,lines(entry.verses)];
 if(notes)parts.push('Context\n'+entry.context,'Reflection\n'+entry.reflection,'Consider\n'+entry.question,
  `Read alongside · ${entry.crossReference.label}\n${entry.crossReference.verses?lines(entry.crossReference.verses)+'\n\n':''}${entry.crossReference.note}`);
 parts.push('https://veymont.io'+dateLink(date));
 return parts.join('\n\n')+'\n';
}

const chapterAudio=false;
const dateStamp=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric'});
function themeIndex(selection){
 const groups=new Map();
 for(const [i,item] of dailyCatalogue.selections.entries()){
  const offset=i-selection.index;
  // An incomplete cycle at either calendar boundary still offers every reading.
  const day=shiftDailyDate(selection.date,offset)||
   shiftDailyDate(selection.date,offset+(offset<0?1:-1)*DAILY_CYCLE_LENGTH);
  if(!groups.has(item.theme))groups.set(item.theme,[]);
  groups.get(item.theme).push(`<li><a href="${dateLink(day)}"${i===selection.index?' aria-current="page"':''}><time datetime="${day}">${dateStamp.format(new Date(day+'T12:00:00Z'))}</time><span>${esc(item.title)}</span><strong>${esc(item.passage.label)}</strong></a></li>`);
 }
 return `<details class="daily-browse daily-index" id="daily-themes"><summary>Browse by theme</summary>
 <p>Choose a theme to see its seven readings. The dates follow the cycle for the reading you opened.</p>
 ${Array.from(groups,([theme,rows],i)=>`<details name="reading-theme" class="daily-theme"${theme===selection.entry.theme?' open':''}><summary><span aria-hidden="true">${String(i+1).padStart(2,'0')}</span> ${esc(theme)}</summary><ol>${rows.join('')}</ol></details>`).join('')}</details>`;
}

/** Page descriptor for the shared school wrapper. Null means another route. */
export function dailyView(input,now=new Date(),annotated={},decoration=''){
 const url=input instanceof URL?input:new URL(input||'/daily','https://veymont.io');
 if(!['/daily','/daily/'].includes(url.pathname))return null;
 const today=chicagoDate(now);
 const values=url.searchParams.getAll('date');
 const date=values.length?values[0]:today;
 if(values.length>1||!validDailyDate(date))return {section:'Scripture',cls:'medium daily-page',title:'Verse of the Day',status:400,
  description:'Choose a date for a carefully selected King James Version reading.',body:`<header class="daily-heading"><p class="eyebrow">Veymont · School of Scripture</p><h1>Verse of the Day</h1></header><section class="daily-date-error" aria-labelledby="daily-date-error-title"><h2 id="daily-date-error-title">Choose a valid date</h2><p>Please use a real date between January 1, 1900 and December 31, 2199. Each date opens a reading from the same carefully selected cycle.</p>${dateForm(today)}<p><a href="/daily">Return to today’s reading</a></p></section>`};
 const selection=dailySelection(date,now),{entry}=selection;
 const {book,chapter,start}=entry.passage;
 const notes=annotated[book+'/'+chapter]>=start?`<a href="/bible/${book}/${chapter}#comment-${start}">Verse commentary</a>`:'';
 const paired=entry.crossReference.verses?passageHtml({verses:entry.crossReference.verses,passage:entry.crossReference}):'';
 const permanent=dateLink(date),reader=dailyReaderLink(entry.passage),alongside=dailyReaderLink(entry.crossReference);
 const payload={schemaVersion:1,date,today,title:entry.title,reference:entry.passage.label,path:permanent,timeZone:DAILY_TIME_ZONE,
  copyText:entry.verses.map(v=>v.text).join('\n\n')+'\n\n'+entry.passage.label+' · King James Version',downloadText:dailyPlainText(selection)};
 return {section:'Scripture',cls:'medium daily-page',title:'Verse of the Day',status:200,
  description:`${entry.passage.label} · A carefully selected KJV passage with context and reflection.`,
  body:`<article class="daily-reading" data-daily-reading="${esc(entry.id)}">
 <header class="daily-heading"><p class="eyebrow">Veymont · School of Scripture</p><h1>Verse of the Day</h1><p class="daily-date-line"><time datetime="${date}">${esc(selection.label)}</time>${date===today?'<span class="daily-today">Today</span>':''}</p></header>
 <section class="daily-leaf" aria-labelledby="daily-passage-heading"><div class="daily-leaf-meta"><span>${esc(entry.theme)} · Day ${selection.day} of 7</span><span>King James Version</span></div>${decoration}<p class="daily-reading-title">${esc(entry.title)}</p><h2 id="daily-passage-heading" class="daily-reference"><a href="${reader}">${esc(entry.passage.label)}</a></h2>${passageHtml(entry)}<div class="daily-leaf-footer"><a href="${reader}">Read the full chapter <span aria-hidden="true">→</span></a>${notes}${chapterAudio?`<a href="/bible/${book}/${chapter}#reading-actions">Listen to the chapter</a>`:''}</div></section>
 <div class="daily-actions" data-daily-actions hidden aria-label="Keep or share this reading"><button type="button" data-daily-action="copy">Copy KJV text</button><button type="button" data-daily-action="share">Share reading</button><button type="button" data-daily-action="download">Save text file</button><button type="button" data-daily-action="print">Print</button><a href="${permanent}">Permanent link</a></div><p class="daily-status" id="daily-status" role="status" aria-live="polite" aria-atomic="true"></p>
 <section class="daily-copy-panel" id="daily-copy-panel" hidden aria-labelledby="daily-copy-label"><label for="daily-copy-text" id="daily-copy-label">Text to copy</label><textarea id="daily-copy-text" readonly rows="6"></textarea><p>Use your device’s copy command on the selected text.</p><button type="button" id="daily-copy-close">Close copy panel</button></section>
 <aside class="daily-new-day" id="daily-new-day" hidden><p>A new day’s reading is ready. <a href="/daily">Open today’s reading</a>.</p></aside>
 <details class="daily-notes" data-daily-notes><summary><span>Context &amp; reflection</span><span class="daily-summary-note">Read thoughtfully</span></summary><div class="daily-notes-body"><section aria-labelledby="daily-context-title"><h3 id="daily-context-title">In context</h3><p>${esc(entry.context)}</p></section><section aria-labelledby="daily-reflection-title"><h3 id="daily-reflection-title">For reflection</h3><p>${esc(entry.reflection)}</p></section><section class="daily-question" aria-labelledby="daily-question-title"><h3 id="daily-question-title">Consider</h3><p>${esc(entry.question)}</p></section><section class="daily-cross-reference" aria-labelledby="daily-cross-title"><h3 id="daily-cross-title">Read alongside</h3><p><a href="${alongside}">${esc(entry.crossReference.label)}</a></p>${paired}<p>${esc(entry.crossReference.note)}</p></section></div></details>
 <nav class="daily-day-nav" aria-label="Browse daily readings">${navDate(selection.previous,'Previous day')}<a class="daily-today-link" href="/daily"${date===today?' aria-current="date"':''}>Today</a>${navDate(selection.next,'Next day')}</nav>
 <div class="daily-archive">${themeIndex(selection)}<details class="daily-browse"><summary>Browse by date</summary>${dateForm(date)}</details></div>
 <footer class="daily-editorial"><p>A little Scripture, read with care.</p><p>Each selection is a complete verse or a short passage from the King James Version, chosen with its context in mind. These 84 readings form a repeating cycle in twelve themes. This is reading ${selection.position} of 84. The reflections are study helps; Scripture remains the authority.</p><p><a href="/standards">Our standards</a><span aria-hidden="true"> · </span><a href="/errata">Suggest a correction</a></p></footer>
 </article><script type="application/json" id="daily-data">${json(payload)}</script>`};
}

/** Homepage section. The caller must apply the site's Scripture-delivery policy. */
export function dailyCard(date,now=new Date()){
 if(date===undefined)date=chicagoDate(now);
 const selected=dailySelection(date,now);
 if(!selected)return '';
 const {entry}=selected;
 return `<section class="daily-card" aria-labelledby="daily-card-title"><div class="daily-card-heading"><div><p class="eyebrow">A daily reading · King James Version</p><h2 id="daily-card-title"><a href="${dateLink(date)}">Verse of the Day</a></h2></div><time datetime="${date}">${esc(new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'long',day:'numeric'}).format(new Date(date+'T12:00:00Z')))}</time></div><p class="daily-card-reference"><a href="${dailyReaderLink(entry.passage)}">${esc(entry.passage.label)}</a><span>${esc(entry.title)}</span></p>${passageHtml(entry,true)}<a class="daily-card-link" href="${dateLink(date)}">Read with context &amp; reflection <span aria-hidden="true">→</span></a></section>`;
}
