// In-process smoke tests. No listening port, remote request, or student data.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {respond} from './portable.mjs'
import {testament,institute,books,courses,lectures,films,guides,passes,milestones} from './.local/data.mjs'

const origin='http://127.0.0.1:8080'
const request=(path,opts)=>respond(new Request(origin+path,opts))
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
function checkPortableMarkup(route,html) {
  // Music opens supported local study pages in this initially blank frame.
  // Permit only this exact element on its two routes, never an arbitrary iframe.
  const studyFrame='<iframe id="music-reading" title="Veymont study page" name="veymont-reading" allow="autoplay; fullscreen" referrerpolicy="same-origin"></iframe>'
  if (route==='/music'||route==='/music/study') {
    assert.ok(html.includes(studyFrame),route+' needs the local study frame')
    html=html.replace(studyFrame,'')
  }
  assert.doesNotMatch(html,/<iframe\b|sync\.js|sync-panel|src="undefined"|Audio Bible|Watch JESUS|\/preserve\/Veymont|\/my-account/i,route)
}
const sha=read('kjv-sha256.json')
const furtherRoutes=new Set()
const furtherStart=books.findIndex(b=>b.id==='titus')
let furtherEntries=0
let chapters=0,verses=0
assert.equal(books.length,66)
for (const [i,b] of books.entries()) {
  const text=read('.local/scripture/'+b.id+'.json')
  assert.equal(createHash('sha256').update(JSON.stringify(text)).digest('hex'),sha[b.id])
  chapters+=text.length
  verses+=text.flat().length
  assert.equal(guides[i].studies.length,b.chapters)
  const essays=read('curriculum/companions/'+b.id+'.json')
  assert.equal(essays.length,b.chapters)
  for (const [n,entry] of essays.entries()) {
    assert.equal(entry.chapter,n+1)
    const key=b.id+'/'+(n+1)
    const primary=testament.notes[key]||testament.oldNotes?.[key]
    if (i>=furtherStart) assert.equal(testament.further?.[key],text[n].length,key+' further study')
    for (const [field,count] of [['exposition',primary],['further',testament.further?.[key]]]) {
      assert(!Object.hasOwn(entry,field),key+' should store '+field+' separately')
      if (count===undefined) continue
      const path='curriculum/'+field+'/'+key+'.json'
      const annotations=read(path)
      assert.equal(annotations.length,text[n].length,path)
      assert.equal(annotations.length,count,path)
      assert(annotations.every(a=>Array.isArray(a)&&a.length>=3&&a.every(s=>typeof s==='string'&&s.trim())),path)
      if (field==='further') {
        assert.equal(testament.notes[key],count,key+' needs a matching New Testament exposition')
        furtherRoutes.add('/new-testament/'+key+'/3')
        furtherEntries+=count
      }
    }
    assert(entry.title&&entry.sessions.length)
  }
}
assert.equal(chapters,1189)
assert.equal(verses,31102)
assert.equal(Object.keys(testament.notes).length,260)
assert.equal(Object.values(testament.notes).reduce((a,b)=>a+b,0),7957)
assert.equal(furtherRoutes.size,Object.keys(testament.further).length)
assert.equal(furtherRoutes.size,60)
assert.equal(furtherEntries,1209)
assert.equal(testament.oldNotes['genesis/1'],31)
assert.equal(new Set([...passes,...milestones]).size,1291)
const routes=['/site-map','/declaration-of-liberty','/gospel','/declaration','/daily','/music','/music/study','/my-study/portal','/old-testament','/old-testament/genesis','/old-testament/genesis/12','/old-testament/exodus','/bible/exodus/4','/old-testament/malachi/4','/bible','/bible/matthew/1','/new-testament/matthew/1/1','/new-testament','/new-testament/plan','/new-testament/pauline','/new-testament/method','/new-testament/doctrine/5','/new-testament/romans/1/1','/new-testament/hebrews/6/4','/new-testament/revelation/22/5','/new-testament/jude/paper','/institute','/institute/desk',...new Set(institute.map(r=>'/institute/'+r.section)),...institute.map(r=>'/institute/'+r.section+'/'+r.id),'/','/courses','/courses/genesis/1','/courses/revelation/22','/bible',
  '/bible/genesis/1','/bible/revelation/22','/guided','/guided/plan','/guided/plan/1',
  '/my-study','/my-stats','/notebook','/watch','/watch/riplinger-study','/watch/voyage','/watch/waters','/watch/hall','/watch/pulpit',...lectures.series.map(x=>'/watch/'+x.slug),...lectures.sermons.map(x=>'/watch/sermon-'+x.id),
  '/library','/bibliography','/bibliography/authors','/bibliography/subjects','/bibliography/edition/pg-130','/writing','/topics','/topics/biblical-studies','/topics/homiletics/16','/topics/bibliology/exam','/topics/eschatology/paper','/sermons','/close-reading','/close-reading/genesis/1',
  '/lesson/1','/lesson/36','/about','/help','/questions','/questions/sources','/questions/security','/questions/faith/guide','/privacy','/preserve','/standards',
  '/desk-tools',...films.map(f=>'/watch/'+f.slug),...furtherRoutes]
for (const route of routes) {
  const r=await request(route)
  assert.equal(r.status,200,route)
  const html=await r.text()
  assert.match(html,/<h1[ >]/,route)
  checkPortableMarkup(route,html)
  if (route==='/gospel'||route==='/declaration') {
    assert.doesNotMatch(html,/faith\.js|faith-form|faith-total|api\/declaration|observatory\.js/)
    assert.match(html,/faith\.css/)
    assert.match(html,route==='/gospel'?/Believe on the Lord Jesus Christ/:/For with the heart man believeth/)
  }
  if (route==='/bible/matthew/1') assert.match(html,/id="comment-25"/)
  if (route==='/new-testament/matthew/1/1') assert.match(html,/class="nt-exposition"/)
  if (furtherRoutes.has(route)) assert.match(html,/<details class="further-study">/,route)
  if (route==='/bible/genesis/1') {
    assert.match(html,/In the beginning God created/)
    assert.match(html,/id="comment-31"/)
  }
  if (route==='/bible/revelation/22') assert.match(html,/id="comment-21"/)
  if (route==='/my-study') {
    assert.match(html,/id="today-form"/)
    assert.doesNotMatch(html,/href="\/fellowship"/)
  }
  if (route==='/my-stats') assert.match(html,/id="transcript"/)
  if(route==='/site-map'){
    assert.match(html,/id="map-query"/)
    assert.match(html,/class="vm-index"/)
    assert.doesNotMatch(html,/href="\/(?:fellowship|my-account|observatory|reading-room|watch\/teachers)"/)
  }
  if (route==='/standards') {
    const guestTeaching=html.match(/<section\b[^>]*\bid="guest-teaching"[^>]*>([\s\S]*?)<\/section>/)?.[1]
    assert.ok(guestTeaching,'Sources must contain the guest-teaching notice destination')
    assert.match(guestTeaching,/Inclusion does not mean that Veymont adopts every interpretation or opinion expressed/)
    assert.match(guestTeaching,/Guest teachers may use any Bible translation/)
    assert.match(guestTeaching,/Veymont uses the King James Bible exclusively for its own Scripture text/)
  }
  if (route==='/watch/hall'||route==='/watch/pulpit') {
    const teacherLinks=[...html.matchAll(/href="([^"]*\/watch\/teachers)"/g)].map(([,href])=>href)
    assert.ok(teacherLinks.length,route+' must retain the online teacher-directory link')
    assert.deepEqual([...new Set(teacherLinks)],['https://veymont.io/watch/teachers'],route+' must keep guest recordings on the online school')
  }
  if (route==='/watch/riplinger-study') {
    assert.match(html,/New Age Bible Versions/)
    assert.doesNotMatch(html,/youtube|guest-load|data-video/)
    assert.equal((html.match(/href="https:\/\/avpublications.com\/wp-content\//g)||[]).length,4)
  }
  if (route.startsWith('/watch/')) assert.equal(html.includes('<video '),!!films.find(f=>f.slug===route.slice(7))?.silent)
}
const daily=await request('/daily')
assert.match(await daily.text(),/id="daily-data"/)
const dated=await (await request('/daily?date=2026-12-28')).text()
assert.equal(dated.match(/name="reading-theme"/g).length,12)
assert.equal(dated.match(/<li><a href="\/daily\?date=/g).length,84)
assert.match(dated,/For the commandment is a lamp/)
assert.doesNotMatch(dated,/Listen to the chapter|#reading-actions/)
assert.equal(testament.oldNotes['exodus/4'],31)
assert.ok((await (await request('/old-testament/exodus')).text()).includes('/bible/exodus/4#comment-31'))
assert.equal((await request('/daily?date=2026-02-30')).status,400)
const music=await request('/music')
assert.match(await music.text(),/Kimiko Ishizaka/)
assert.doesNotMatch(await(await request('/bibliography/read/pg-53884')).text(),/class="ed-prose"/)
const files=read('static.json')
assert.equal(files.filter(f=>f.endsWith('.mp4')).length,6)
for (const f of files) assert.equal((await request('/'+f,{method:'HEAD'})).status,200,f)
for (const path of ['/bible-source/genesis.json','/preserve.mjs','/collect.mjs','/preservation.json','/recovered-books/130.txt','/.local/library/pg-130.us.txt','/school/pages.mjs','/.local/marks.json','/.local/data.mjs','/start.mjs','/sync.js','/films/hands.mp4']) {
  assert.equal((await request(path)).status,404,path)
}
const clip=await request('/films/mary.mp4',{headers:{Range:'bytes=0-15'}})
assert.equal(clip.status,206)
assert.equal((await clip.arrayBuffer()).byteLength,16)
const post={method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
  body:JSON.stringify({lesson:1,choice:courses[0].lessons[0].correct})}
for(const path of ['/curriculum','/curriculum/4/3','/curriculum/record','/curriculum/1/exam','/curriculum/final','/curriculum/awards','/curriculum/level/1','/curriculum/level/2','/curriculum/level/3','/curriculum/study/case-6','/curriculum/check/final-2','/curriculum/check/final-3']){
 const study=await request(path)
 assert.equal(study.status,200,path)
 const markup=await study.text();assert.match(markup,/four-years\.js/);assert.match(markup,/awards\.js/)
}
for(const [study,total] of [['dept-1',10],['case-6',10],['seminar-2',20],['research-1',20],['final-2',30],['final-3',30]]){
 const result=await request('/school/examination',{...post,body:JSON.stringify({study,form:2,answers:Array(total).fill(0)})})
 assert.equal(result.status,200,study)
 const data=await result.json()
 assert.equal(data.review.length,total)
 assert.equal(data.passed,data.score*10>=total*9)
}
const finalPaper=await request('/school/examination',{...post,body:JSON.stringify({year:5,form:5,answers:Array(24).fill(0)})})
assert.equal(finalPaper.status,200)
assert.equal((await finalPaper.json()).review.length,24)
const progress=await request('/school/check',post)
assert.equal(progress.status,200)
assert.equal((await progress.json()).done,1)
const resumed=await request('/lesson/1',{headers:{Cookie:progress.headers.get('Set-Cookie').split(';')[0]}})
assert.match(await resumed.text(),/data-done="1"/)
assert.equal((await request('/school/check',{...post,headers:{...post.headers,Origin:'https://example.org'}})).status,403)
console.log('Veymont checks passed. 66 KJV books, 1,189 chapters, 31,102 verses, '+routes.length+' pages, six silent films, seeking, local progress and private paths.')
