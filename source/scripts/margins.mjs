// A small per-book index. It contains only references and catalogue numbers.
// The browser receives three comparisons and up to three books for one verse.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>JSON.parse(readFileSync('public/research/'+f,'utf8'));
export function indexMargins(books,canon,shelves){
 const all=canon.flatMap((chapters,i)=>chapters.flatMap((verses,c)=>verses.map((_,v)=>[i,c+1,v+1])));
 const selected=new Map(shelves.flatMap(s=>s[2]).map(([id])=>['pg-'+id,read('library/chunks/pg-'+id+'/index.json')]));
 const clean=s=>s.toLowerCase().replace(/\s+/g,'');
 const sources=new Map(),out='.sites-runtime/margins/';
 mkdirSync(out,{recursive:true});
 let paired=0,found=0;
 for(const [i,book] of books.entries()){
  const n=String(i+1).padStart(2,'0');
  const parallel=read('crossrefs/'+book.id+'.json'),citations=read('library/citations-'+n+'.json');
  const result=canon[i].map((chapter,c)=>chapter.map((_,v)=>{
   const key='KJV.'+n+'.'+String(c+1).padStart(3,'0')+'.'+String(v+1).padStart(3,'0');
   const matches=[],links=[],taken=new Set();
   for(const [a,b] of parallel[(c+1)+':'+(v+1)]||[]){
    const [bk,ch,vs]=all[a],end=all[b];
    if(bk===i&&ch===c+1&&vs===v+1||taken.has(bk+':'+ch))continue;
    assert(end&&b>=a);
    links.push([bk,ch,vs,end[0]===bk&&end[1]===ch?end[2]:vs]);
    taken.add(bk+':'+ch);
    if(links.length===3)break;
   }
   if(links.length)paired++;
   for(const {id,paragraph,matchedReference} of citations[key]||[]){
    if(!selected.has(id)||matches.some(x=>x[0]===+id.slice(3)))continue;
    const index=selected.get(id),pos=index.anchors[paragraph];
    if(pos===undefined||!/^p-\d+$/.test(paragraph))continue;
    const file=index.chunks[Math.floor(pos/index.pageSize)];
    if(!sources.has(file))sources.set(file,read(file));
    const row=sources.get(file)[pos%index.pageSize];
    if(row?.id!==paragraph||!clean(row.text).includes(clean(matchedReference)))continue;
    matches.push([+id.slice(3),paragraph]);
    if(matches.length===3)break;
   }
   if(matches.length)found++;
   return [links,matches];
  }));
  writeFileSync(out+book.id+'.json',JSON.stringify(result));
 }
 console.log('Indexed '+paired+' verses with related readings and '+found+' with library references.');
}
