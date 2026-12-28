import {musicPage} from './music.mjs'
import {riplingerGuide} from './riplinger.mjs'
import {films,lectures} from '../.local/data.mjs'
import {directoryPage,watchRows,historyRows,companions} from './hall.mjs';
import {lecturePage} from './lectures.mjs'

const chapters={'first-blessing':'genesis/1',valley:'psalms/23',hands:'john/10',neighbour:'luke/10',
  manger:'luke/2',stillness:'mark/4',paradise:'luke/23',mary:'john/20',gleaning:'ruth/2','one-body':'1-corinthians/12'}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function watchBeside(key) {
  const film=films.find(f=>chapters[f.slug]===key)
  const lesson=lectures.lessons.find(l=>l.scenes.some(s=>[s.ref,s.also].some(r=>r?.startsWith(key+'/'))))
  return companions(key)+[film,lesson].filter(Boolean).map(f=>`<a href="/watch/${f.slug}">${f.silent?'Watch':'Study'} · ${esc(f.title)}</a>`).join('')
}
export function theatre(path,gb=false) {
  if(path==='/music'||path==='/music/study')return musicPage(path)
  const view=(title,body,cls='medium theatre')=>({title,body,cls,section:'Watch'})
  const rows=(items,label)=>items.map(f=>`<a class="screen-row" href="/watch/${f.slug}"><span>${esc(f.title)}<small>${esc(f.ref)}</small></span><span>${label}</span></a>`).join('')
  if(path==='/watch/riplinger-study') return view('G. A. Riplinger · New Age Bible Versions',`<p class="crumb"><a href="/library">Library</a> · Independent edition</p><h1>G. A. Riplinger</h1>${riplingerGuide(gb,true)}`)
  if(path==='/watch') return view('Lecture Hall',`<h1>Lecture Hall</h1><p><a href="/watch/hall">Interactive Lecture Hall</a> · <a href="/watch/pulpit">Sermon library</a></p>
    <p>Keep the passage open as you watch. Each silent film includes a reading copy below the player.</p>
    <p><a href="/watch/riplinger-study#study">G. A. Riplinger · New Age Bible Versions study guide</a></p>
    <h2 class="part" id="films">Silent films</h2>${rows(films.filter(f=>f.silent),'Watch')}
    <h2 class="part" id="lectures">Illustrated lectures</h2>${historyRows()}${rows(lectures.lessons,'Explore')}${watchRows()}
    <h2 class="part">More short studies</h2>${rows(films.filter(f=>!f.silent),'Read')}`)
  const slug=path.slice(7), lesson=[...lectures.lessons,...lectures.series].find(x=>x.slug===slug)
  const extra=directoryPage(slug,gb,[]);if(extra)return extra
  if(lesson) return view(lesson.title,lecturePage(lesson,gb),'narrow lecture')
  const f=films.find(x=>x.slug===slug)
  if(!f)return
  return view(f.title,`<p class="crumb"><a href="/watch">Lecture Hall</a> · <a href="/bible/${chapters[slug]}">${esc(f.ref)}</a></p>
    <h1>${esc(f.title)}</h1><p>${esc(f.desc)}</p>
    ${f.silent?`<video class="player" controls playsinline muted preload="none" id="film-player" data-film="${slug}" poster="/films/${slug}.jpg" src="/films/${slug}.mp4" aria-label="${esc(f.title)}">Read the study below.</video>
    <div id="film-places" class="small" hidden><button class="text-button" id="film-resume" type="button" hidden></button>
    <label><input id="film-remember" type="checkbox"> Remember my place on this browser</label>
    <span id="film-status" role="status"></span></div>`:''}
    <section class="unit"><h2>Study text</h2>${f.slides.map(([ref,title,p])=>`<h3>${esc(title)}</h3><p><i>${esc(ref)}.</i> ${esc(p)}</p>`).join('')}</section>
    <a href="/watch">All films and readings</a>`)
}
