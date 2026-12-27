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
export function lecturePage(l){
 const journey=l.slug==='voyage',other=lectures.lessons.find(t=>t!==l);
 const contents=l.scenes.map((s,i)=>`<li><a href="#scene-${i+1}">${esc(s.title)}</a></li>`).join('');
 return `<p class="crumb"><a href="/watch">Watch</a> &nbsp; / &nbsp; <a href="/watch#lectures">Illustrated lectures</a></p>
 <p class="eyebrow">${journey?'A voyage in Acts':'Poetry and place'} &nbsp; · &nbsp; ${l.ref}</p>
 <h1>${esc(l.title)}</h1><p class="lead">${esc(l.lead)}</p>
 <nav class="actions"><a href="#lecture">Begin the lecture</a><a href="#scenes">Choose a scene</a><a href="#sources">Sources</a></nav>
 ${journey?voyage():waters()}
 <nav id="scenes" aria-label="Lecture scenes"><ol>${contents}</ol></nav>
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
    <button type="button" class="text-button" id="lecture-read" aria-describedby="lecture-voice" disabled>Read aloud</button>
    <button type="button" class="text-button" id="lecture-stop" disabled>Stop</button>
  </div>
  <p class="small" id="lecture-voice">Read aloud uses a computer voice on this device when available.</p>
  <p class="small" id="lecture-status" role="status" aria-atomic="true"></p>
  <div class="actions">
    <label for="lecture-remember"><input type="checkbox" id="lecture-remember" autocomplete="off"> Remember my scene</label>
    <button type="button" class="text-button" id="lecture-forget" disabled>Forget scene</button>
  </div>
  <p class="small" id="lecture-memory" role="status" aria-atomic="true"></p>
</div>
 <div id="transcript">
 ${l.scenes.map((s,i)=>`<article class="lecture-scene" id="scene-${i+1}" tabindex="-1">
 <p class="eyebrow">Scene ${i+1} of 6 &nbsp; · &nbsp; ${passage(s.ref)}${s.also?' &nbsp; · &nbsp; '+passage(s.also):''}</p>
 <h2>${esc(s.title)}</h2><p class="narration">${esc(s.text)}</p>
 <p class="lecture-question">${esc(s.question)}</p>
 <nav class="actions" aria-label="Further study for scene ${i+1}">${s.atlas.map(id=>`<a href="/atlas/${id}">${locations[id]}</a>`).join('')}${passage(s.ref,true)}<a href="#chart">${journey?'Voyage map':'The refrain'}</a></nav>
 </article>`).join('')}
 </div></section>
 <section id="sources"><h2>Sources and further reading</h2>
 <p>These scenes are Veymont’s commentary. Open the references to read the passages in the King James Bible.</p>
 <ol>${l.sources.map(([name,url,note])=>`<li><a href="${esc(url)}" rel="noreferrer">${esc(name)}</a><p>${esc(note)}</p></li>`).join('')}</ol>
 ${journey?`<p class="small">Map adapted from <a href="https://www.naturalearthdata.com/" rel="noreferrer">Natural Earth</a> land outlines at 1 ∶ 110 million, with representative locations from <a href="https://github.com/openbibleinfo/Bible-Geocoding-Data" rel="noreferrer">OpenBible.info</a>, <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer">CC BY 4.0</a>. We selected the region, projected the coordinates and added labels. Small islands may be represented only by a dot.</p>`:''}
 <div class="actions"><a href="/watch/${other.slug}">${esc(other.title)}</a><a href="/watch">All lectures and films</a></div></section>`;
}
