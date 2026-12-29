// Run locally with Node 22+. This script never starts a server or sends private data.
import {readFileSync, existsSync, mkdirSync, writeFileSync, renameSync} from 'node:fs'
import {createHash, randomBytes} from 'node:crypto'
import {resolve, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const args = process.argv.slice(2)
if (!args.includes('--outside-uk')) {
  console.error('Read README.md before setup. Only where permitted outside the UK, use node setup.mjs --outside-uk')
  process.exit(1)
}
const i = args.indexOf('--source')
if (i!==-1 && (!args[i+1]||args[i+1].startsWith('--'))) throw Error('Provide a directory after --source')
const source = i===-1 ? null : resolve(args[i+1])
const root = fileURLToPath(new URL('.', import.meta.url))
const load = f => JSON.parse(readFileSync(join(root, f),'utf8'))
const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const sha = load('kjv-sha256.json')
const keys = ['viewingGuide','aramaic','books','closeReadings','courses','directory','films','guided',
  'guides','lamInitials','lectures','proverbPairs','psalter','red','shelves','stanzas',
  'testament','institute','themes','seminary','languageCourses','pulpitIndex','tutorials','voices']
const data = Object.fromEntries(keys.map(k=>[k,load('curriculum/'+k+'.json')]))
data.dailyCatalogue=load('curriculum/daily-readings.json')
const {books, guides, courses} = data
const ref = 'a9aa4e55afbb3e095f57e4b14cd1f22c5ee8d7c9'
assert.equal(books.length,66)
assert.equal(guides.length,66)
assert.deepEqual(books,load('public/scripture/index.json'))
const local = join(root,'.local')
mkdirSync(join(local,'scripture'),{recursive:true,mode:0o700})
function save(name, text) {
  const path = join(local,name)
  writeFileSync(path+'.tmp',text,{mode:0o600})
  renameSync(path+'.tmp',path)
}
async function acquire({name,id,chapters}) {
  assert.match(id,/^[a-z0-9-]+$/)
  const raw = name.replaceAll(' ','')+'.json'
  const normalized = id+'.json'
  const cache = join(local,'scripture',normalized)
  let doc
  if (source || existsSync(cache)) {
    const path = source ? [raw, normalized].map(f=>join(source,f)).find(f=>existsSync(f)) : cache
    if (!path) throw Error('Missing '+raw+' in '+source)
    doc = JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
  } else {
    const r = await fetch('https://raw.githubusercontent.com/aruljohn/Bible-kjv/'+ref+'/'+raw,
      {signal:AbortSignal.timeout(30000)})
    if (!r.ok) throw Error('Cannot obtain '+raw+' ('+r.status+'). Try --source with a local copy.')
    doc = await r.json()
  }
  const lines = Array.isArray(doc) ? doc : doc.chapters.map(c=>c.verses.map(v=>v.text))
  assert.equal(lines.length,chapters)
  assert.equal(hash(lines),sha[id],name+' differs from the verified KJV. See README.md for recovery.')
  save('scripture/'+normalized, JSON.stringify(lines))
  return lines
}
console.log('Verifying 66 KJV books. A first run without --source retrieves the pinned public transcription.')
const canon=[]
for(let n=0;n<books.length;n+=4) canon.push(...await Promise.all(books.slice(n,n+4).map(acquire)))
assert.equal(canon.flat().length,1189)
assert.equal(canon.flat(2).length,31102)
for(const entry of data.dailyCatalogue.selections){
 for(const p of [entry.passage,entry.crossReference]){
  const lines=canon[books.findIndex(b=>b.id===p.book)]?.[p.chapter-1]
  assert(lines&&p.start>=1&&p.end>=p.start&&p.end<=lines.length,'Invalid daily passage')
  const target=p===entry.passage?entry:p
  target.verses=lines.slice(p.start-1,p.end).map((text,i)=>({number:p.start+i,text}))
 }
}
for(const g of guides) for(const study of g.studies) {
  study.parallel = study.refs.map(([,book,c,k,last])=>canon[book][c-1].slice(k-1,last))
}
const lessons = courses.flatMap(course=>course.lessons)
for(const l of lessons) {
  const [,name,c,first,last] = /^(.+) (\d+):(\d+)(?:[-–](\d+))?$/.exec(l.ref)
  const line = canon[books.findIndex(b=>b.name===(name==='Psalm'?'Psalms':name))][c-1]
  l.passage = line.slice(first-1,Number(last||first))
  l.quote = line[l.verse-1]
  assert(l.quote && l.passage.includes(l.quote))
}
const marks = existsSync(join(local,'marks.json')) ? load('.local/marks.json') : {passes:[],milestones:[]}
for (const [key,count] of Object.entries({passes:lessons.length,milestones:guides.length+canon.flat().length})) {
  while(marks[key].length<count) marks[key].push(randomBytes(16).toString('hex'))
  assert.equal(marks[key].length,count)
  data[key]=marks[key]
}
save('marks.json',JSON.stringify(marks))
data.assets = Object.fromEntries(load('static.json').filter(x=>/\.(js|css)$/.test(x)).map(x=>[x,'/'+x]))
data.listening = {programs:{},recordings:[]}
save('data.mjs', Object.entries(data).map(([key,v])=>'export const '+key+' = '+JSON.stringify(v)+';').join('\n'))
console.log('KJV verified, 1,189 chapters and 31,102 verses. Next run node check.mjs and then node start.mjs.')
