// Restore the public edition bytes only. No credentials, settings or private records.
import {lstatSync,existsSync,readFileSync,writeFileSync,mkdirSync,renameSync,rmSync,mkdtempSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {digest,unpackBook} from './book-format.mjs';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('.',import.meta.url));
const read=path=>JSON.parse(readFileSync(join(root,path)));
const {format,groups,rows,extras,extraGroups}=read('book-manifest.json');
const records=read('curriculum/directory.json').data.editions;
const parts=join(root,'book-parts'),target=join(root,'recovered-books');
const mode=process.argv[2];
if(!['--download','--verify','--extract'].includes(mode))throw Error('Choose --download, --verify or --extract. See README.md.');
assert.equal(format,2);
assert.deepEqual(groups.flatMap(g=>g.ids).sort(),Object.keys(records).sort());
if(mode==='--download')mkdirSync(parts,{recursive:true,mode:0o700});
if(!lstatSync(parts,{throwIfNoEntry:false})?.isDirectory())throw Error('Expected a private book-parts folder.');
if(mode==='--extract'&&existsSync(target))throw Error('Keep your existing recovered-books folder. Extract in a fresh copy.');
const dest=mode==='--extract'?mkdtempSync(join(root,'books-pending-')):null;
let total=0;
try{
 for(const {name,size,ids} of [...groups,...extraGroups]){
  assert.match(name,/^[a-f0-9]{64}\.vmb$/);
  const path=join(parts,name);
  let raw;
  const saved=lstatSync(path,{throwIfNoEntry:false});
  if(saved&&!saved.isFile())throw Error('Expected a regular file at '+name);
  const fresh=!saved;
  if(!fresh)raw=readFileSync(path);
  else if(mode==='--download'){
   const res=await fetch('https://veymont.io/preserve/library/'+name,{redirect:'error',signal:AbortSignal.timeout(90000)});
   if(!res.ok)throw Error('Part unavailable. Retry this command or use your saved book-parts folder. '+name);
   raw=Buffer.from(await res.arrayBuffer());
  }else throw Error('Missing part '+name+'. Restore the saved folder or run --download.');
  assert.equal(raw.length,size,name);
  let offset=0;
  for(const id of ids){
   if(Object.hasOwn(extras,id)){
    assert.match(id,/^(volumes|treasury|phc)\/[a-z0-9-]+\.json\.(gz|br)$/);
    const [hash,length]=extras[id],compressed=raw.subarray(offset,offset+length);
    assert.equal(digest(compressed),hash,id);
    if(dest){
     mkdirSync(join(dest,id.split('/')[0]),{recursive:true});
     writeFileSync(join(dest,id),compressed,{flag:'wx'});
    }
    offset+=length;
    continue;
   }
   assert.match(id,/^pg-[1-9][0-9]*$/);
   const [sha,bytes]=rows[id],content=raw.subarray(offset,offset+bytes);
   assert.equal(digest(content),sha,'Changed book part '+name);
   const {text,rdf}=unpackBook(content,id);
   assert.equal(digest(text),records[id].hash,id);
   assert.equal(digest(rdf),records[id].evidence,id);
   if(dest)for(const [suffix,data] of [['txt',text],['rdf',rdf]])writeFileSync(join(dest,id.slice(3)+'.'+suffix),data,{flag:'wx'});
   offset+=bytes;total++;
  }
  assert.equal(offset,raw.length);
  if(fresh){
   const pending=mkdtempSync(join(parts,'pending-'));
   try{
    writeFileSync(join(pending,name),raw,{flag:'wx',mode:0o600});
    if(lstatSync(path,{throwIfNoEntry:false}))throw Error('Part changed during download. Retry verification.');
    renameSync(join(pending,name),path);
   }finally{rmSync(pending,{recursive:true,force:true})}
  }
  console.log(total+' of '+Object.keys(records).length+' verified.');
 }
 if(dest)renameSync(dest,target);
 console.log('Verified all '+total+' editions, their source records and '+Object.keys(extras).length+' supplemental files.'+(dest?' See recovered-books.':''));
}finally{if(dest&&existsSync(dest))rmSync(dest,{recursive:true,force:true})}
