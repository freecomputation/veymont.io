import {tools,notes,endStudy,reading,quiz} from './hall.mjs';
import {lectures} from '../.local/data.mjs';

const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const locations={
 a58735e:'Caesarea',aae626a:'Fair Havens',aca2b0a:'Cauda',a57835d:'Malta',afc8e7a:'Rome',
 a9ee958:'Phoenix · disputed',ae686c9:'Jordan',a341fe8:'Mount Hermon',a597123:'Mount Mizar · disputed'
};
function passage(key,preach=false){
 const [id,c,v]=key.split('/'),label=(id==='acts'?'Acts':'Psalm')+' '+c+':'+v.replace('-','–');
 return preach?`<a href="/sermons#text-${id}-${c}-v${v}">Prepare a sermon</a>`:`<a href="/bible/${id}/${c}#v${v}">${label}</a>`;
}
function voyage(){
 return `<figure class="voyage" id="chart">
 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 430" role="img" aria-labelledby="chart-title chart-detail">
 <title id="chart-title">Five places on Paul’s voyage</title>
 <desc id="chart-detail">From Caesarea in the east to Fair Havens on Crete, past Cauda and on to Malta. Rome lies northwest of Malta. North is up.</desc>
 <rect width="720" height="430" fill="#bfd1c8"/>
 <path d="${lectures.coast}" fill="#eee1bf" fill-rule="evenodd" stroke="#886d42" stroke-width="1.3"/>
 <path d="M24 0V430M264 0V430M504 0V430M0 120H720M0 270H720M0 420H720" stroke="#755829" stroke-width=".6" stroke-opacity=".4" stroke-dasharray="3 5"/>
 <g fill="#36594b" font-style="italic" font-family="Georgia, serif" font-size="20" letter-spacing="2"><text x="160" y="367">Mediterranean Sea</text></g>
 <g transform="translate(675,38)" fill="#532b18"><text y="0" text-anchor="middle" font-size="19">N</text><path d="M0 7L-8 37L0 32L8 37Z"/></g>
 ${lectures.pins.map(({id,x,y,tx,ty,name})=>`<g class="pin" id="pin-${id}">
 <path d="M${x} ${y} L${tx+(tx<x?6:-6)} ${ty-6}" stroke="#562914" stroke-width="1.6"/>
 <circle cx="${x}" cy="${y}" r="6" fill="#882d1d" stroke="#fff5db" stroke-width="2"/>
 <text x="${tx}" y="${ty}" text-anchor="${tx<x?'end':'start'}" stroke="#f5ebd1" stroke-width="5" stroke-linejoin="round" paint-order="stroke" fill="#42200f" font-size="27" font-family="Georgia, serif">${name}</text></g>`).join('')}
 </svg>
 <figcaption class="small">Places in the account, east to west. Malta marks the island. The landing place is uncertain. The two proposed locations of <a href="/atlas/a9ee958">Phenice</a> were destinations the ship never reached.</figcaption>
 </figure>`;
}
function waters(){
 return `<figure id="chart" class="refrain"><figcaption class="eyebrow">Three returns to the question</figcaption>
 ${[['42',1,5,'The crowd in memory'],['42',6,11,'The sound of water'],['43',1,5,'The altar in prospect']].map(([ch,a,b,label],i)=>`<div class="refrain-line"><a href="#scene-${2*i+2}">${label}</a>
 <span aria-label="Psalm ${ch}">Ps. ${ch}</span><div>${Array.from({length:b-a+1},(_,j)=>`<a aria-label="Psalm ${ch} verse ${a+j}" href="/bible/psalms/${ch}#v${a+j}">${a+j}</a>`).join('')}</div></div>`).join('')}
 <p class="small">Each row ends with the singer speaking to the soul. Read the three marked verses in sequence. What changes when the singer speaks about a face?</p></figure>`;
}
function chart(l){
 const [first]=l.scenes;
 const markers=l.scenes.map(({place,point:[x,y]},i)=>{
  const side=x>320?-1:1;
  return `<g data-pin="${i}"${i?' visibility="hidden"':''}><path stroke="#692619" stroke-width="1.5" d="M${x},${y}l${side*27},-12"/><circle cx="${x}" cy="${y}" fill="#8b291b" r="7" stroke="#fff7dc" stroke-width="3"/><text x="${x+side*30}" y="${y-5}" text-anchor="${side===1?'start':'end'}" font-size="23" fill="#442413" stroke="#ffefd0" stroke-width="5" paint-order="stroke">${esc(place)}</text></g>`
 }).join('');
 return `<section id="chart" class="hall-chart"><h2>Places and sequence</h2>
 <figure><svg viewBox="0 0 640 320" aria-labelledby="locator" role="img">
 <rect width="640" height="320" fill="#adcbcb"/><path fill="#e9dab5" stroke="#897041" stroke-width="1.3" fill-rule="evenodd" d="${l.chart}"/>
 <path d="M80 0V320M240 0V320M400 0V320M560 0V320M0 80H640M0 160H640M0 240H640" stroke="#755829" stroke-opacity=".45" stroke-dasharray="3 7"/>
 <g transform="translate(611,26)" fill="#512918"><text text-anchor="middle" font-size="16">N</text><path d="M0 4L-6 28L0 23L6 28Z"/></g>${markers}</svg>
 <figcaption id="locator" aria-live="polite">${esc(first.place)} · ${esc(first.when)}</figcaption></figure>
 <p class="small">Choose a moment to locate a place in the reading. Pins show approximate locations, including proposed identifications. North is up. Coastlines are modern.</p>
 <ol class="hall-dates" id="timeline">${l.scenes.map((s,i)=>`<li><button type="button" hidden data-locate="${i}" aria-pressed="${!i}"><span>${esc(s.place)}</span>${esc(s.when)}</button><a href="#scene-${i+1}">${esc(s.title)}</a></li>`).join('')}</ol></section>`;
}
function plate(p){
 return `<figure class="hall-plate"><a href="/${p.name}.jpg" target="_blank" rel="noopener"><img src="/${p.name}.jpg" alt="${esc(p.alt)}"></a>
 <figcaption><b>Look closely</b><p>${esc(p.prompt)}</p>
 <small><a href="${esc(p.url)}" rel="noreferrer">${esc(p.credit)}</a>${p.name==='harvest'?' <a href="https://creativecommons.org/licenses/by/3.0/" rel="noreferrer">CC BY 3.0</a> · Web size.':''} A later artist’s interpretation.</small></figcaption></figure>`;
}
export function lecturePage(l,gb=false){
 const journey=l.slug==='voyage',original=!!l.plate;
 const contents=l.scenes.map((s,i)=>`<li><a href="#scene-${i+1}">${esc(s.title)}</a></li>`).join('');
 return `<p class="crumb"><a href="/watch">Lecture Hall</a> &nbsp; / &nbsp; <a href="/watch/hall">Illustrated studies</a></p>
 <p class="eyebrow">${esc(l.period||l.ref)} &nbsp; · &nbsp; Six scenes</p>
 <h1>${esc(l.title)}</h1><p class="lead">${esc(l.summary||l.lead)}</p>
 <nav class="actions"><a class="primary" href="#lecture">Begin the lecture</a><a href="#chart">${l.slug==='waters'?'Refrain':'Map'}</a><a href="${original?'#timeline':'#scenes'}">Scenes</a><a href="#sources">Sources</a></nav>
 ${original?plate(l.plate)+chart(l):journey?voyage():waters()}
 <nav id="scenes" aria-label="Lecture scenes">${original?'':`<ol>${contents}</ol>`}</nav>
 ${tools()}
 <section id="lecture" data-slug="${l.slug}" aria-label="Lecture and transcript">

 <div id="lecture-controls" hidden role="group" aria-label="Lecture player">
  <div class="actions">
    <button type="button" class="text-button" id="lecture-view">Show one scene</button>
    <label for="lecture-scene">Scene</label>
    <select id="lecture-scene" autocomplete="off"></select>
    <button type="button" class="text-button" id="lecture-prev">Previous</button>
    <button type="button" class="text-button" id="lecture-next">Next</button>
  </div>
  <p class="small" id="lecture-help">Follow one scene at a time. Stop keeps the current scene open. Start again to repeat it.</p>
  <div class="actions">
    <label for="lecture-pace">Silent pace</label>
    <select id="lecture-pace" autocomplete="off">
      <option value="100">100 words a minute</option>
      <option value="140" selected>140 words a minute</option>
      <option value="180">180 words a minute</option>
    </select>
    <button type="button" class="primary" id="lecture-follow" aria-describedby="lecture-help">Follow silently</button>
    <button type="button" class="text-button" id="lecture-stop" disabled>Stop</button>
  </div>
  <p class="small" id="lecture-status" role="status" aria-atomic="true"></p>
  <div class="actions">
    <label for="lecture-remember"><input type="checkbox" id="lecture-remember" autocomplete="off"> Remember my scene</label>
    <button type="button" class="text-button" id="lecture-forget" disabled>Forget scene</button>
  </div>
  <p class="small" id="lecture-memory" role="status" aria-atomic="true"></p>
</div>
 <div id="transcript">
 ${l.scenes.map((s,i)=>`<article class="lecture-scene" id="scene-${i+1}" tabindex="-1">
 <p class="eyebrow">Scene ${i+1} of 6 &nbsp; · &nbsp; ${esc(s.when||s.place)}${s.also?' &nbsp; · &nbsp; '+passage(s.also):''}</p>
 <h2>${esc(s.title)}</h2>${reading(s.ref,gb)}
 ${(s.paragraphs||[s.text]).map(p=>`<p class="narration">${esc(p)}</p>`).join('')}
 ${s.check?`<p class="lecture-question">${esc(s.question)}</p>`:''}
 ${quiz(s,i)}${notes()}
 <nav class="actions" aria-label="Further study for scene ${i+1}">${(s.atlas||[]).map(id=>`<a href="/atlas/${id}">${locations[id]}</a>`).join('')}${passage(s.ref,true)}<a href="#chart" data-return="${i}">${l.slug==='waters'?'The refrain':'Map'}</a>
 ${i<5?`<a href="#scene-${i+2}">Next scene</a>`:'<a href="#sources">Sources</a>'}</nav>
 </article>`).join('')}
 </div></section>
 ${endStudy(l,gb)}
 <section id="sources"><h2>Sources and further reading</h2>
 <p>These scenes are Veymont’s commentary. Read each passage in the King James Bible and distinguish what the text says from what an object or document can establish.</p>
 <ol>${l.sources.map(source=>{const [name,url,note]=original?[source.label,source.url,source.note]:source;return `<li><a href="${esc(url)}" rel="noreferrer">${esc(name)}</a><p>${esc(note)}</p></li>`}).join('')}</ol>
 ${journey||original?`<p class="small">Map adapted from <a href="https://www.naturalearthdata.com/" rel="noreferrer">Natural Earth</a> land outlines at 1 ∶ 110 million. See <a href="https://github.com/openbibleinfo/Bible-Geocoding-Data" rel="noreferrer">OpenBible.info</a> for ancient places, <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer">CC BY 4.0</a>. We selected the region, projected the coordinates and added labels. Small islands may be represented only by a dot.</p>`:''}
 <div class="actions"><a href="/watch/hall">Lecture hall</a><a href="/watch/pulpit">Sermon library</a></div></section>`;
}
