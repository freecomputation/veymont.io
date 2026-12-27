// Gather only verified source material. Do not copy a reader's working directory.
import {constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, renameSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'

const root = dirname(fileURLToPath(import.meta.url))
const load = path => JSON.parse(readFileSync(join(root,path)))
const stat = path => lstatSync(path,{throwIfNoEntry:false})
const run = (base,name,...args) => execFileSync(process.execPath,[join(base,name),...args],{cwd:base,stdio:'inherit'})
const usage = 'node collect.mjs --outside-uk [--source DIR] [--us]'

function collect() {
  const {values:options} = parseArgs({options:{
    help:{type:'boolean',short:'h'}, 'outside-uk':{type:'boolean'}, source:{type:'string'}, us:{type:'boolean'}
  }})
  if (options.help) return console.log(usage+'\nSee README.md for permission, storage and offline recovery instructions.')
  if (!options['outside-uk'] || (options.source!==undefined && !options.source.trim())) throw Error(usage+'. See README.md.')
  run(root,'preserve.mjs','--verify')
  const target = join(root,'bible-source')
  const existing = stat(target)
  if (existing && !existing.isDirectory()) throw Error('Expected a private bible-source directory.')
  if (existing) {
    const hashes = load('kjv-sha256.json')
    for (const [id,hash] of Object.entries(hashes)) {
      const file = join(target,id+'.json')
      if (!stat(file)?.isFile() || createHash('sha256').update(JSON.stringify(load('bible-source/'+id+'.json'))).digest('hex')!==hash) {
        throw Error('Keep your existing bible-source folder separately and retry with a fresh copy. Check '+id+'.json.')
      }
    }
  }
  const work = mkdtempSync(join(root,'.restore-'))
  try {
    // Setup creates identifiers only in this disposable copy. Archive just the verified books and notices.
    for (const name of Object.keys(load('preservation.json').files)) {
      const path = join(work,name)
      mkdirSync(dirname(path),{recursive:true,mode:0o700})
      copyFileSync(join(root,name),path,constants.COPYFILE_EXCL)
    }
    const source = options.source ? resolve(options.source) : existing ? target : null
    run(work,'setup.mjs','--outside-uk',...(source ? ['--source',source] : []))
    const books = join(work,'.local/scripture')
    for (const name of ['LICENSE.txt','SOURCE.md']) {
      copyFileSync(join(work,'public/scripture',name),join(books,name),constants.COPYFILE_EXCL)
    }
    if (!existing) renameSync(books,target)
    console.log('Keep bible-source with this release and the source notices in public/scripture.')
  } finally {
    rmSync(work,{recursive:true,force:true})
  }
  if (options.us) {
    run(root,'recover-library.mjs','--download')
    console.log('Keep book-parts beside bible-source. Follow the private US reading instructions in README.md.')
  }
  console.log('Collection complete. Test a separate copy offline with node preserve.mjs --restore --outside-uk'+(options.us?' --us':''))
}
try { collect() } catch(error) { console.error('Collection stopped. '+error.message); process.exitCode=1 }
