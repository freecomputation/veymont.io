// Optional private installation. No downloads or network listeners.
// Use raw files, including all Project Gutenberg notices, with exact release hashes.
import {createHash} from 'node:crypto'
import {lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {join, resolve} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {directory} from './.local/data.mjs'

const editions = directory.data.editions
const folder = fileURLToPath(new URL('./.local/library/', import.meta.url))
const regular = path => {
  const s = lstatSync(path)
  if (!s.isFile() || s.size > 7_000_000) throw Error('Expected a regular edition file up to 7 MB.')
  return readFileSync(path)
}
function verify(id, raw) {
  const meta = editions[id]
  if (!meta || createHash('sha256').update(raw).digest('hex') !== meta.hash)
    throw Error(id+' differs from the verified source. Keep its original encoding, notices and line endings.')
  // No other reviewed transcription uses ISO 8859-1. Node's Buffer latin1
  // maps bytes one-to-one, unlike the web TextDecoder alias for Windows-1252.
  const text = (id === 'pg-1039' ? raw.toString('latin1') : new TextDecoder('utf-8',{fatal:true}).decode(raw))
    .replace(/\r\n?/g,'\n')
  if (!/PROJECT GUTENBERG.{0,10}LICENSE/i.test(text)) throw Error(id+' missing license.')
  const paragraphs = []
  const anchors = {}
  // In the original series the index is assigned before dropping empty
  // splits. The supplementary series numbers the retained strings directly.
  text.split(/\n[ \t]*\n+/).forEach((line,i)=>{
    if (!line.trim()) return
    if (meta.extra) paragraphs.push(line)
    else {
      const key = 'p-'+String(i+1).padStart(5,'0')
      anchors[key] = paragraphs.length
      paragraphs.push({id:key,text:line})
    }
  })
  const first = meta.extra ? 'p-00001' : paragraphs[0]?.id
  const last = meta.extra ? 'p-'+String(paragraphs.length).padStart(5,'0') : paragraphs.at(-1)?.id
  if (paragraphs.length !== meta.total || first!==meta.first || last!==meta.last)
    throw Error(id+' paragraph numbering differs from the catalogue.')
  return {paragraphs,anchors,extra:meta.extra}
}

// Only the server can call this loader. Recheck the raw file on every opening.
// The resulting accessor is private to one reader request and one edition.
export function installedEdition(id) {
  if (!/^pg-[1-9]\d{0,6}$/.test(id) || !editions[id]) return
  let verified
  try {
    verified = verify(id,regular(join(folder,id+'.us.txt')))
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('Cannot verify '+id+'. Reinstall the original edition to read it.')
    return
  }
  const {paragraphs,anchors,extra} = verified
  const size = extra ? 320 : 40
  const chunks = Array.from({length:Math.ceil(paragraphs.length/size)},(_,i)=>
    'library/'+(extra?'editions':'chunks')+'/'+id+'/'+i+'.json')
  return async path=>{
    if (!extra && path === '/research/library/chunks/'+id+'/index.json') return {anchors,chunks}
    const page = chunks.findIndex(c=>path==='/research/'+c)
    if (page < 0) throw Error('Unknown page of '+id)
    return paragraphs.slice(page*size,(page+1)*size)
  }
}

function install(args) {
  if (args.length!==3 || args[0]!=='--us' || args[1]!=='--source' || !args[2] || args[2].startsWith('--')) {
    throw Error('Only for authorized private use in the United States. See README.md before running node install-library.mjs --us --source "/path/to/texts".')
  }
  const source = resolve(args[2])
  const names = readdirSync(source).filter(n=>/^\d+\.txt$/.test(n))
  if (!names.length) throw Error('No edition files found. Name each original by its catalogue number, for example 11935.txt.')
  mkdirSync(folder,{recursive:true,mode:0o700})
  const pending = mkdtempSync(join(folder,'pending-'))
  try {
    const ids = []
    for (const name of names) {
      const id = 'pg-'+name.slice(0,-4)
      if (!editions[id]) throw Error(name+' is outside this edition of the catalogue. Remove it from the import folder.')
      const raw = regular(join(source,name))
      verify(id,raw)
      writeFileSync(join(pending,id),raw,{mode:0o600,flag:'wx'})
      ids.push(id)
    }
    // Leave installed copies alone if any of the proposed sources fails validation.
    for (const id of ids) renameSync(join(pending,id),join(folder,id+'.us.txt'))
    console.log('Verified and installed '+ids.length+' US edition(s) for private loopback reading. Keep .local private.')
  } finally {
    rmSync(pending,{recursive:true,force:true})
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try { install(process.argv.slice(2)) }
  catch (error) { console.error(error.message); process.exitCode = 1 }
}
