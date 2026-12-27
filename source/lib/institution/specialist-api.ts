import {facsimileCatalogue,facsimile} from './facsimiles';
import 'server-only';
import {pageOffset} from './pagination';
import {atlasPlace,passageMorphology,sourceMorphology,lemmaOccurrences,researchData} from './specialist';
import {entity,entityCatalogue} from './entities';
import {libraryCatalogue,libraryText,libraryRecord,verseLibrary,type BookIndex} from './library';
import {audioReadings} from './audio';
import type {Citation} from './citations';

export async function specialistEndpoint(path:string[],p:URLSearchParams,offset:number,limit:number):Promise<{data:unknown;status?:number}|null>{
 const q=(p.get('q')||'').toLowerCase();
 if(path[0]==='atlas'){
  if(path[1]){const place=await atlasPlace(path[1]);return place?{data:{place,source:'OpenBible.info',licence:'CC BY 4.0'}}:{data:{error:'Place not found.'},status:404};}
  const all=await researchData<{id:string;name:string}[]>('atlas/compact.json');const found=all.filter(x=>!q||x.name.toLowerCase().includes(q));offset=pageOffset(offset,found.length,limit);return {data:{total:found.length,offset,limit,items:await Promise.all(found.slice(offset,offset+limit).map(x=>atlasPlace(x.id))),licence:'CC BY 4.0'}};
 }
 if(path[0]==='entities'){
  if(path[1]){const r=await entity(path[1]);return r?{data:r}:{data:{error:'Entity not found.'},status:404};}
  const found=(await entityCatalogue()).filter(x=>(!q||x.title.toLowerCase().includes(q))&&(!p.get('kind')||x.kind===p.get('kind')));offset=pageOffset(offset,found.length,limit);return {data:{total:found.length,offset,limit,items:found.slice(offset,offset+limit),classification:'Imported Reference Assertion',licence:'CC BY-SA 4.0'}};
 }
 if(path[0]==='morphology'){
  const lemma=p.get('lemma'),source=p.get('source'),data=lemma?await lemmaOccurrences(lemma,offset,limit):source?await sourceMorphology(source):await passageMorphology(p.get('reference')||p.get('q')||'John 3:16');
  return data?{data}:{data:{error:'Source or passage not found.'},status:404};
 }
 if(path[0]==='library-citations'){const rows=await verseLibrary(path[1]||'');offset=pageOffset(offset,rows.length,limit);return {data:{total:rows.length,offset,limit,items:rows.slice(offset,offset+limit),method:'Detected references, not independently verified quotations or endorsements.'}};}
 if(path[0]==='library'){
  if(path[1]){
   if(path[2]==='text'){const r=await libraryText(path[1],{offset,limit});if(!r)return {data:{error:'Work not found.'},status:404};if(!r.permitted)return {data:{error:'The source text is restricted to trusted U.S. requests.',record:r.record},status:451};return {data:{record:r.record,total:r.total,offset:r.offset,limit,items:r.paragraphs}};}
   const r=await libraryRecord(path[1]);return r?{data:r}:{data:{error:'Work not found.'},status:404};
  }
  const found=(await libraryCatalogue()).filter(x=>!q||(x.title+' '+x.author+' '+x.subjects.join(' ')).toLowerCase().includes(q));offset=pageOffset(offset,found.length,limit);return {data:{total:found.length,offset,limit,items:found.slice(offset,offset+limit)}};
 }
 if(path[0]==='facsimiles'){if(path[1]){const r=await facsimile(path[1]);if(!r)return {data:{error:'Facsimile not found.'},status:404};if(path[2]==='pages'){offset=pageOffset(offset,r.pages.length,limit);return r.permitted?{data:{record:r.record,total:r.pages.length,offset,limit,items:r.pages.slice(offset,offset+limit)}}:{data:{error:'OCR payload restricted to trusted U.S. requests.',record:r.record},status:451};}return {data:r.record};}return {data:{items:await facsimileCatalogue()}};}
 if(path[0]==='audio'){const all=await audioReadings(),found=all.filter(x=>!q||(x.title+' '+x.reader).toLowerCase().includes(q));if(path[1]){const r=all.find(x=>x.id===path[1]);return r?{data:r}:{data:{error:'Recording not found.'},status:404};}offset=pageOffset(offset,found.length,limit);return {data:{total:found.length,offset,limit,items:found.slice(offset,offset+limit)}};}
 return null;
}

export async function specialistCitation(id:string,anchor:string|null):Promise<Citation|null>{
 const [kind,key]=id.split(':');
 if(kind==='facsimile'){const r=(await facsimileCatalogue()).find(x=>x.id===key);if(!r)return null;let url='https://veymont.io'+r.url;if(anchor){if(!/^leaf-\d{4}$/.test(anchor)||Number(anchor.slice(5))>=r.pageCount)return null;url+='?leaf='+Number(anchor.slice(5))+'#'+anchor;}return {id,title:r.title,author:Array.isArray(r.author)?r.author.join('; '):r.author,url,date:r.date,locator:anchor||undefined,edition:'Identified historical scan; source OCR SHA-256 '+r.ocrSha256};}
 if(kind==='atlas'){const r=await atlasPlace(key);return r?{id,title:r.name,author:'OpenBible.info; Veymont atlas transformation',url:'https://veymont.io/atlas/'+r.id,edition:'Source identifications, CC BY 4.0; imported 2026-09-14'}:null;}
 if(kind==='entity'){const r=await entity(key);return r?{id,title:r.title,author:'Robert Rouse and Theographic contributors',url:'https://veymont.io'+r.url,edition:'Attributed source index; CC BY-SA 4.0; imported 2026-09-14'}:null;}
 if(kind==='audio'){const r=(await audioReadings()).find(x=>x.id===key);return r?{id,title:r.title,author:r.reader,url:'https://veymont.io'+r.url,date:r.year,edition:'LibriVox KJV audio recording; original provider linked'}:null;}
 if(kind==='library'){
  const r=await libraryRecord(key);if(!r)return null;let url='https://veymont.io'+r.url;
  if(anchor){if(!/^p-\d{5,}$/.test(anchor))return null;const text=await researchData<BookIndex>('library/chunks/'+r.id+'/index.json');if(text.anchors[anchor]===undefined)return null;url+='?paragraph='+anchor+'#'+anchor;}
  return {id,title:r.title,author:r.author,url,edition:r.edition,locator:anchor||undefined};
 }
 return null;
}
