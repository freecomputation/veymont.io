// Veymont's independent archive. Only Node built-ins, no package install or remote requests.
// The manifest covers content integrity. Compare the release checksum with an independent copy as well.
import {
  constants, copyFileSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  rmSync, writeFileSync
} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {dirname, join, parse, resolve, sep} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'

const root = dirname(fileURLToPath(import.meta.url))
const help = `Veymont · Offline verification and recovery (Node.js 22 or later)

  node preserve.mjs [--verify] [--us]
  node preserve.mjs --restore --outside-uk [--source DIR] [--us]

Verification reads the core files listed in preservation.json. Add --us to
check all saved book-parts as well. No files are changed by verification.

Restore reads the 66 KJV books from bible-source beside this script or from
DIR, relative to the current working directory. Use normalized JSON such as
genesis.json or the original Genesis.json files. Use --outside-uk only where
permitted outside the United Kingdom. See README.md and the source notices.

For a permitted private US installation, --us also requires the complete
book-parts folder beside this script. It restores the texts, source records
and supplements. Allow space for a temporary copy. Stop the local server
first. Back up .local/marks.json separately. Existing files are never
replaced. If a file differs, keep that copy and restore into a fresh folder.

These commands never fetch missing files or launch a server. After a
successful restore, use node start.mjs to read on this computer.`

const requireThat = (condition, message) => { if (!condition) throw Error(message) }
const digest = data => createHash('sha256').update(data).digest('hex')
const sha = /^[0-9a-f]{64}$/
const isObject = obj => !!obj && typeof obj==='object' && !Array.isArray(obj)

// Reject alternate separators, drive paths, traversal and Windows device aliases on every OS.
function segments(name) {
  const parts = name.split('/')
  for (const part of parts) {
    requireThat(/^[A-Za-z0-9_.-]+$/.test(part) && !part.endsWith('.') &&
      !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part), 'Unsafe archive path '+JSON.stringify(name))
  }
  return parts
}
function stat(path) {
  const entry = lstatSync(path,{throwIfNoEntry:false})
  requireThat(!entry?.isSymbolicLink(), 'Symbolic link refused at '+path)
  return entry
}
function directory(path) {
  const base = parse(path).root
  let parent = base
  for (const part of path.slice(base.length).split(sep).filter(Boolean)) {
    parent = join(parent,part)
    requireThat(stat(parent)?.isDirectory(),'Missing or invalid directory '+parent)
  }
  return path
}
function file(base,name,optional=false) {
  const parts = segments(name)
  let path = base
  for (const [i,part] of parts.entries()) {
    path = join(path,part)
    const s = stat(path)
    if (!s && optional) return null
    requireThat(s,'Missing '+name)
    requireThat(i===parts.length-1 ? s.isFile() : s.isDirectory(),'Wrong file type for '+name)
  }
  return path
}
function json(base,name) {
  const raw=readFileSync(file(base,name),'utf8')
  try { return JSON.parse(raw.replace(/^\uFEFF/,'')) }
  catch { throw Error('Invalid JSON in '+name) }
}
function checkFile(base,name,bytes,hash) {
  const path = file(base,name)
  requireThat(Number.isSafeInteger(bytes) && bytes>=0 && stat(path).size===bytes,'Wrong byte count for '+name)
  requireThat(sha.test(hash) && digest(readFileSync(path))===hash,'SHA-256 mismatch for '+name)
}
function verifyCore() {
  const manifest = json(root,'preservation.json')
  requireThat(manifest?.format===1 && isObject(manifest.files),'Expected preservation.json format 1')
  const entries = Object.entries(manifest.files)
  const errors = [], names = new Set()
  for (const [name,meta] of entries) {
    try {
      const key=name.toLowerCase()
      requireThat(!names.has(key) && !/^(preservation\.json|\.local|bible-source|recovered-books|book-parts)(\/|$)/.test(key),
        'Duplicate or reserved archive path '+name)
      names.add(key)
      requireThat(isObject(meta),'Missing checksum information for '+name)
      checkFile(root,name,meta.bytes,meta.sha256)
    } catch(error) { errors.push(error.message) }
  }
  for (const required of ['preserve.mjs','collect.mjs','setup.mjs','check.mjs','portable.mjs','start.mjs','install-library.mjs',
    'recover-library.mjs','book-format.mjs','book-manifest.json','kjv-sha256.json','curriculum/books.json',
    'curriculum/directory.json','static.json','LICENSE']) {
    if (!Object.hasOwn(manifest.files,required)) errors.push('Missing manifest entry for '+required)
  }
  requireThat(!errors.length,errors.join('\n'))
  console.log('Verified '+entries.length+' core files by byte count and SHA-256.')
  return entries
}

// In format 2, each group name hashes its ordered list of descriptors, not the concatenated payload.
function bookPlan() {
  const plan = json(root,'book-manifest.json')
  requireThat(plan?.format===2,'Expected book-manifest.json format 2')
  const paths=[]
  for (const [groups,rows,valid] of [
    [plan.groups,plan.rows,/^pg-[1-9]\d{0,6}$/],
    [plan.extraGroups,plan.extras,/^(volumes|treasury|phc)\/[a-z0-9-]+\.json\.(br|gz)$/]
  ]) {
    const seen=new Set()
    requireThat(Array.isArray(groups) && groups.length && isObject(rows),'Incomplete book-manifest.json')
    for (const {ids,name,size} of groups) {
      requireThat(Array.isArray(ids) && ids.length && /^[a-f0-9]{64}\.vmb$/.test(name),'Invalid book group '+name)
      const entries=ids.map(id=>{
        const row=rows[id]
        requireThat(valid.test(id) && !seen.has(id) && Array.isArray(row) &&
          sha.test(row[0]) && Number.isSafeInteger(row[1]) && row[1]>0,'Invalid edition entry '+id)
        seen.add(id)
        return [id,...row]
      })
      requireThat(digest(JSON.stringify(entries))+'.vmb'===name &&
        entries.reduce((n,row)=>n+row[2],0)===size,'Incorrect group description '+name)
      const path='book-parts/'+name
      requireThat(stat(file(root,path)).size===size,'Wrong byte count for '+path)
      paths.push(path)
    }
    requireThat(seen.size===Object.keys(rows).length,'Missing book groups in book-manifest.json')
  }
  return {paths,extras:plan.extras}
}
function run(base,script,...args) {
  const child=spawnSync(process.execPath,[file(base,script),...args],{
    cwd:base,encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,NODE_OPTIONS:''}
  })
  if (child.error) throw child.error
  requireThat(child.status===0,script+' failed. '+(child.stderr||child.stdout||'Process interrupted.').trim())
  console.log(child.stdout.trim().split('\n').at(-1))
}
function stageBible(base,source) {
  directory(source)
  const hashes=json(base,'kjv-sha256.json')
  const books=json(base,'curriculum/books.json')
  const ids=new Set()
  let chapterCount=0, verseCount=0
  mkdirSync(join(base,'bible-source'),{mode:0o700})
  for (const {name,id,chapters} of books) {
    requireThat(/^[a-z0-9-]+$/.test(id) && !ids.has(id),'Invalid or duplicate book identifier '+id)
    ids.add(id)
    const raw=name.replaceAll(' ','')+'.json', normalized=id+'.json'
    const input=file(source,raw,true) ? raw : normalized
    const doc=json(source,input)
    const lines=Array.isArray(doc) ? doc : doc?.chapters?.map(c=>c.verses?.map(v=>v.text))
    requireThat(Array.isArray(lines) && lines.length===chapters &&
      lines.every(c=>Array.isArray(c) && c.length && c.every(v=>typeof v==='string' && v.trim())) &&
      digest(JSON.stringify(lines))===hashes[id],'KJV verification failed for '+input)
    chapterCount+=lines.length
    for (const chapter of lines) verseCount+=chapter.length
    writeFileSync(join(base,'bible-source',normalized),JSON.stringify(lines),{mode:0o600,flag:'wx'})
  }
  requireThat(ids.size===66 && chapterCount===1189 && verseCount===31102,'Incomplete KJV passage inventory')
  return [...ids].map(id=>'.local/scripture/'+id+'.json')
}
async function checkLibrary(base,extras) {
  const records=json(base,'curriculum/directory.json').data.editions
  const {installedEdition}=await import(pathToFileURL(join(base,'install-library.mjs')).href)
  const output=[]
  let total=0
  for (const [id,meta] of Object.entries(records)) {
    const stem='recovered-books/'+id.slice(3)
    const book='.local/library/'+id+'.us.txt'
    const bytes=readFileSync(file(base,stem+'.txt'))
    requireThat(digest(bytes)===meta.hash && digest(readFileSync(file(base,stem+'.rdf')))===meta.evidence,
      'Source verification failed for '+id)
    const reader=installedEdition(id)
    requireThat(reader,'Cannot read installed edition '+id)
    const size=meta.extra?320:40
    const path='/research/library/'+(meta.extra?'editions':'chunks')+'/'+id+'/'
    const text=(id==='pg-1039'?bytes.toString('latin1'):new TextDecoder().decode(bytes)).replace(/\r\n?/g,'\n')
    const paragraphs=text.split(/\n[ \t]*\n+/).filter(p=>p.trim())
    requireThat(paragraphs.length===meta.total && meta.total>0,'Incorrect paragraph count for '+id)
    for (const [n,anchor] of [[0,meta.first],[meta.total-1,meta.last]]) {
      const page=await reader(path+Math.floor(n/size)+'.json')
      const item=page[n%size]
      const key=meta.extra ? 'p-'+String(n+1).padStart(5,'0') : item?.id
      requireThat(key===anchor && (meta.extra?item:item?.text)===paragraphs[n],
        'Incorrect paragraph '+id+' '+anchor)
    }
    output.push(book,stem+'.txt',stem+'.rdf')
    total+=meta.total
  }
  for (const [name,[hash,bytes]] of Object.entries(extras)) {
    const path='recovered-books/'+name
    checkFile(base,path,bytes,hash)
    output.push(path)
  }
  console.log('Verified first and last paragraphs of '+Object.keys(records).length+' installed editions ('+
    total+' paragraphs), all source records and '+Object.keys(extras).length+' supplemental files.')
  return output
}
function copy(base,name,from) {
  const target=join(base,name)
  mkdirSync(dirname(target),{recursive:true,mode:0o700})
  copyFileSync(from,target,constants.COPYFILE_EXCL)
}
function finish(base,files) {
  // Complete the conflict check before installing anything. Never write through an existing path.
  const missing=[]
  for (const name of files) {
    const path=file(root,name,true)
    if (!path) missing.push(name)
    else requireThat(readFileSync(path).equals(readFileSync(file(base,name))),
      'Existing file differs at '+name+'. It was left untouched. Use a fresh release folder.')
  }
  for (const name of missing) {
    let parent=root
    for (const part of segments(name).slice(0,-1)) {
      parent=join(parent,part)
      if (!stat(parent)) mkdirSync(parent,{mode:0o700})
      requireThat(stat(parent).isDirectory(),'Expected directory '+parent)
    }
    const src=file(base,name), target=join(root,name)
    // A hard link publishes a complete file atomically. Use exclusive copy on non-linking volumes.
    try { linkSync(src,target) }
    catch(error) {
      if (!['ENOTSUP','EOPNOTSUPP','EPERM','EXDEV','ENOSYS','EMLINK'].includes(error.code)) throw error
      copyFileSync(src,target,constants.COPYFILE_EXCL)
    }
  }
  console.log('Restored '+missing.length+' files. Kept '+(files.length-missing.length)+' matching files unchanged.')
}
async function restore(entries,source,library) {
  // Keep rehearsal private. Only generated outputs can move into the live reading copy.
  const base=mkdtempSync(join(root,'.restore-'))
  try {
    for (const [name,meta] of entries) {
      copy(base,name,file(root,name))
      checkFile(base,name,meta.bytes,meta.sha256)
    }
    const scripture=stageBible(base,source)
    const marks='.local/marks.json'
    const prior=file(root,marks,true)
    if (prior) {
      const data=json(root,marks)
      for (const key of ['passes','milestones']) {
        requireThat(Array.isArray(data?.[key]) && data[key].every(x=>/^[a-f0-9]{32}$/.test(x)),
          'Invalid completion identifiers in '+marks)
      }
      copy(base,marks,prior)
    }
    run(base,'setup.mjs','--outside-uk','--source',join(base,'bible-source'))
    const files=[marks,...scripture,'.local/data.mjs']
    if (library) {
      for (const name of library.paths) copy(base,name,file(root,name))
      run(base,'recover-library.mjs','--verify')
      run(base,'recover-library.mjs','--extract')
      run(base,'install-library.mjs','--us','--source',join(base,'recovered-books'))
      files.push(...await checkLibrary(base,library.extras))
    }
    run(base,'check.mjs')
    finish(base,files)
    console.log('Offline recovery passed. Run node start.mjs to read locally. Keep the working folder private.')
  } finally {
    rmSync(base,{recursive:true,force:true})
  }
}

async function main() {
  const {values:v}=parseArgs({options:{
    help:{type:'boolean',short:'h'},verify:{type:'boolean'},restore:{type:'boolean'},
    'outside-uk':{type:'boolean'},source:{type:'string'},us:{type:'boolean'}
  }})
  if (v.help) return console.log(help)
  requireThat(Number(process.versions.node.split('.')[0])>=22,'Use Node.js 22 or later.')
  requireThat(!(v.verify && v.restore),'Choose either --verify or --restore.')
  requireThat(v.restore || (v.source===undefined && !v['outside-uk']),'Use --source and --outside-uk only with --restore.')
  requireThat(v.source===undefined || v.source.trim(),'Provide a directory after --source.')
  requireThat(!v.restore || v['outside-uk'],'Restore requires --outside-uk. See README.md.')
  const entries=verifyCore()
  const library=v.us ? bookPlan() : null
  if (v.restore) await restore(entries,v.source ? resolve(v.source) : join(root,'bible-source'),library)
  else if (library) run(root,'recover-library.mjs','--verify')
}
main().catch(error=>{
  console.error('Veymont archive check stopped. '+error.message+'\nRun node preserve.mjs --help for instructions.')
  process.exitCode=1
})
