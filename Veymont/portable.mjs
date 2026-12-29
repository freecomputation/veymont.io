import {readFileSync} from 'node:fs'
import {school,header,footer} from './school/pages.mjs'
import {teachingNotice} from './school/teaching-policy.mjs'
import {stream} from './school/stream.mjs'
import {gunzipSync,brotliDecompressSync} from 'node:zlib'
import {existsSync} from 'node:fs'
import {digest} from './book-format.mjs'
import {installedEdition} from './install-library.mjs'
import {books,red,directory,testament} from './.local/data.mjs'

const read = path=>readFileSync(new URL(path,import.meta.url))
const load = path=>JSON.parse(read(path))
const extras=load('book-manifest.json').extras
function supplement(path) {
  const match=/^\/bibliography\/(?:volume\/([a-z0-9-]+)|treasury\/(\d+|indexes)|(luther)|homiletic\/([a-z0-9-]+)\/\d+)$/.exec(path)
  if(!match)return null
  const name=match[1]?'volumes/'+match[1]:match[4]?'phc/'+match[4]:'treasury/'+(match[2]||match[3])
  const file=name+'.json.'+(match[4]?'br':'gz')
  if(!Object.hasOwn(extras,file))return null
  const url=new URL('recovered-books/'+file,import.meta.url)
  if(!existsSync(url))return null
  const raw=readFileSync(url)
  if(digest(raw)!==extras[file][0])return null
  return async requested=>{
   if(requested!=='/research/'+name+'.json')throw Error('Mismatched supplement')
   return JSON.parse((match[4]?brotliDecompressSync:gunzipSync)(raw))
  }
}
const files = new Set(load('static.json').map(p=>'/'+p))
const types = {webp:'image/webp',woff:'font/woff',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',css:'text/css',
  mp3:'audio/mpeg',webmanifest:'application/manifest+json',js:'text/javascript',json:'application/json',mp4:'video/mp4',txt:'text/plain',md:'text/plain'}
const lessons = new Map()
const margins = load('curriculum/margins.json')
const assets = new Map()
const volumes = books.map(({id,name})=>{
  const chapters=load('.local/scripture/'+id+'.json')
  assets.set('/scripture/'+id+'.json',chapters)
  assets.set('/margins/'+id+'.json',margins[id])
  lessons.set(id,'curriculum/companions/'+id+'.json')
  return {id,name,chapters,red:red[id]||{}}
})
assets.set('/margins/ot.json',volumes.slice(0,39))
assets.set('/margins/nt.json',volumes.slice(39))
async function asset(path) {
  if (assets.has(path)) return assets.get(path)
  const match=/^\/companions\/([a-z0-9-]+)-(\d+)\.json$/.exec(path)
  if (match && lessons.has(match[1])) {
    const id=match[1]
    load(lessons.get(id)).forEach((chapter,i)=>{
      const key=id+'/'+(i+1)
      if ((testament.notes[key]||testament.oldNotes?.[key])) chapter.exposition=load('curriculum/exposition/'+key+'.json')
      if (testament.further?.[key]) chapter.further=load('curriculum/further/'+key+'.json')
      assets.set('/companions/'+id+'-'+(i+1)+'.json',chapter)
    })
    if (assets.has(path)) return assets.get(path)
  }
  throw Error('Missing curriculum file '+path)
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function search(url) {
  const q=(url.searchParams.get('q')||'').trim().slice(0,120).toLowerCase()
  const matches=[]
  let count=0
  if(q) for (const {id,name,chapters} of volumes) {
    chapters.forEach((chapter,c)=>chapter.forEach((line,v)=>{
      if(!line.toLowerCase().includes(q))return
      if(++count<=100)matches.push(`<li><a href="/bible/${id}/${c+1}#v${v+1}">${esc(name)} ${c+1}:${v+1}</a> ${esc(line)}</li>`)
    }))
  }
  return `<h1>Study desk</h1><form action="/desk-tools" method="get">
    <label for="query">Find a word or phrase in the KJV</label>
    <input type="search" id="query" name="q" maxlength="120" required><button type="submit">Search</button></form>
    ${q?`<p>${count} matches for “${esc(q)}”. ${count>100?'Showing the first 100. Try a longer phrase.':''}</p><ol>${matches.join('')}</ol>`:''}
    <div class="actions"><a href="/bible">Read Scripture</a><a href="/guided/plan">Daily reading</a><a href="/notebook">Notebook</a><a href="/bibliography">Search the catalogue</a></div>`
}
function localPage(url) {
  const path=url.pathname
  if(path==='/desk-tools'||path==='/concordance')return search(url)
  const work=/^\/library\/pg-(\d+)$/.exec(path)
  const book=work&&directory.data.books.find(([id])=>id==='pg-'+work[1])
  if(book){
    const anchor=url.searchParams.get('paragraph')
    const jump=/^p-\d{5,6}$/.test(anchor)?'?paragraph='+anchor+'#'+anchor:''
    return `<h1>${esc(book[1])}</h1><p>${esc(book[2])}</p><p><a href="/bibliography/read/${book[0]}${jump}">Open this edition in the library</a></p>`
  }
  if(path==='/library'&&url.searchParams.has('catalogue'))return '<h1>Historical catalogue</h1><p><a href="/bibliography">Find a reading</a></p><ol>'+directory.data.books.map(([id,title,author])=>`<li><a href="/bibliography/read/${id}">${esc(title)}</a> · ${esc(author)}</li>`).join('')+'</ol>'
  if(path==='/declaration-of-liberty')return '<h1>Declaration of Academic and Spiritual Liberty</h1><p>Veymont believes the King James Bible to be the perfect, inerrant Word of God. Our own teaching and reading use the King James Bible exclusively. Guests may choose their own translations. We acknowledge that people may come to know Jesus Christ and be saved through other translations. Students are free to examine any matter and to disagree charitably.</p>'
  if(path==='/privacy')return '<h1>Your privacy</h1><p>Study records and notebook entries stay in this browser. This copy has no accounts or automatic synchronization. Clearing site data can erase your work. Keep a private backup from your <a href="/notebook">notebook</a>.</p>'
  if(path==='/standards')return '<h1>Sources</h1><section id="guest-teaching"><h2>Guest teaching and other authors</h2><p>'+esc(teachingNotice)+'</p></section><p id="rights">Only the King James Version is used for Scripture. See the <a href="/scripture/SOURCE.md">source</a>, <a href="/scripture/LICENSE.txt">transcription licence</a>, <a href="/research/crossrefs-manifest.json">cross references</a>, <a href="/research/atlas/README.md">atlas</a> and <a href="/about#art">art credits</a>.</p><p>The portable edition includes reference records. For private reading in the United States, the operator can install verified local copies of individual books as described in README.md. This release includes the Institute plates and omits the separate bulk scan archive, book texts and third-party sermon recordings. The public-domain piano collection is included with its source and rights record.</p>'
  if(path==='/preserve')return '<h1>Preserve Veymont</h1><p>To check a saved copy, open its Veymont folder and run <code>node preserve.mjs --verify</code>. Read README.md for offline restoration. Keep permitted Bible and book files separately on a private drive.</p><p>Share the original release with its README and <a href="/LICENSE">licence</a>. Omit the .local directory and all personal data. Keep the name Veymont, use the KJV alone and keep access free. No profit, ads, donations or fundraising.</p>'
  if(/^\/(?:research|journal|atlas|library|errata|terms|study|archive|language|dictionary|collections|cross-references|encyclopedia|morphology|museum)(?:\/|$)/.test(path)&&!path.endsWith('.json'))return '<h1>Study desk</h1><p>This independent copy includes the KJV, guided lessons and a private notebook. Some research and account tools are unavailable here.</p><nav class="actions"><a href="/desk-tools">Search Scripture</a><a href="/guided/plan">Daily reading</a><a href="/notebook">Notebook</a><a href="/bibliography">Search the catalogue</a><a href="/standards">Sources</a></nav>'
}
// Only the bundled local server passes a socket address. Public adapters
// use respond(request), even when their upstream connection is local.
function directReader(request,url,peer) {
  if (peer!=='127.0.0.1' || url.protocol!=='http:' || url.hostname!=='127.0.0.1') return false
  const headers=request.headers
  if (headers.has('host') && headers.get('host')!==url.host) return false
  if (headers.has('origin') && headers.get('origin')!==url.origin) return false
  if (headers.has('sec-fetch-site') && !['none','same-origin'].includes(headers.get('sec-fetch-site'))) return false
  return ![...headers.keys()].some(h=>/^(?:via$|forwarded$|x-forwarded-|x-real-ip$|cf-)/.test(h))
}
export async function respond(request,peer) {
  const url=new URL(request.url)
  const p=url.pathname
  const get=['GET','HEAD'].includes(request.method)
  const head=request.method==='HEAD'
  if(get && files.has(p)) {
    const body=read('public'+p)
    const response=new Response(head?null:body,{headers:{'Content-Type':types[p.split('.').at(-1)],
      'Content-Length':String(body.length),'X-Content-Type-Options':'nosniff'}})
    return /\.(mp4|mp3)$/.test(p)?stream(request,{fetch:async()=>response}):response
  }
  if(get && p==='/LICENSE') return new Response(head?null:read('LICENSE'),{headers:{'Content-Type':'text/plain; charset=utf-8'}})
  if(get && p.startsWith('/scripture/') && assets.has(p))return new Response(head?null:JSON.stringify(assets.get(p)),{headers:{'Content-Type':'application/json'}})
  // Only a directly connected local reader may open an installed edition.
  // Public adapters receive no private book loader, regardless of request metadata.
  const id=get && /^\/bibliography\/read\/(pg-[1-9]\d{0,6})\/?$/.exec(p)?.[1]
  const bookAsset=get && directReader(request,url,peer) ? (id?installedEdition(id):supplement(p)) : null
  let response = await school(request,asset,null,bookAsset || null)
  if(!response && get) {
    const body=localPage(url)
    if(body) response=new Response(head?null:`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Veymont</title><link rel="stylesheet" href="/school.css"><body class="vm">${header('')}<main id="main" class="vm-wrap narrow">${body}</main>${footer}</body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'"}})
  }
  if(!response)return new Response('Page not found',{status:404})
  if(!head && response.headers.get('content-type')?.startsWith('text/html')) {
    // Guest recordings remain with their publishers and are offered online.
    const html=(await response.text()).replace(/https:\/\/veymont\.io\/(?!watch\/teachers(?:[/?#"'\s]|$))/g,url.origin+'/')
    response.headers.set('Cache-Control','private, no-store')
    response.headers.set('Referrer-Policy','no-referrer')
    return new Response(html,{headers:response.headers,status:response.status})
  }
  return response
}
