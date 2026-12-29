import {reviewedEditions,reviewedVolumes,heldEditions,heldVolumes,reviewDate} from './curation-data.mjs';
import {lexemeAllowed} from './lexical-curation.mjs';

export {reviewDate,reviewedEditions,reviewedVolumes,heldEditions,heldVolumes};
export const editionAllowed=id=>Object.hasOwn(reviewedEditions,String(id));
export const volumeAllowed=id=>Object.hasOwn(reviewedVolumes,String(id));
export const sourceAllowed=id=>id==='luther'||editionAllowed(id)||volumeAllowed(id);

// Admission is a positive, source-controlled decision. An acquisition request
// or an old object still present in storage cannot publish an unreviewed book.
export function curateDirectory(directory){
 const {data}=directory;
 const sets=directory.sets.map(set=>{
  const volumes=set.volumes.filter(([,id])=>sourceAllowed(id));
  return {...set,volumes,kind:volumes.length===set.volumes.length?set.kind:'partial',note:volumes.length===set.volumes.length?set.note:'The current selection keeps original volume numbers. Other volumes are withheld for editorial review.'};
 }).filter(set=>set.volumes.length);
 return {...directory,
  data:{...data,books:data.books.filter(([id])=>editionAllowed(id)),
   items:data.items.filter(([id])=>editionAllowed(id)),
   editions:Object.fromEntries(Object.entries(data.editions).filter(([id])=>editionAllowed(id)))},
  guides:directory.guides.map(guide=>({...guide,books:guide.books.filter(([id])=>editionAllowed(id))})).filter(guide=>guide.books.length),
  requests:[],legacy:{},sets,
  transcriptions:Object.fromEntries(Object.entries(directory.transcriptions).filter(([id])=>volumeAllowed(id))),
  collectionSermons:directory.collectionSermons.filter(([,id])=>sourceAllowed(id))
 };
}

// Apply the publication decision before a router can decode or rewrite a path.
// The bound rejects ambiguous residual escapes instead of decoding forever.
export function canonicalPath(path){
 if(typeof path!=='string'||path.length>8192||!path.startsWith('/'))return null;
 let p=path;const variants=[p];
 try{
  for(let n=0;n<4&&p.includes('%');n++){p=decodeURIComponent(p);variants.push(p)}
 }catch{return null}
 if(/[%\\\u0000-\u0020\u007f?#]/.test(p))return null;
 const normalize=value=>new URL('https://veymont.invalid'+value).pathname.replace(/\/+$/,'')||'/';
 const paths=new Set();let fragment=false;
 // A segment selector can contain encoded dot segments or another alias marker.
 // Next extracts its page prefix before interpreting that selector. Inspect each
 // bounded decoding stage, both before and after dot-segment normalization.
 for(const variant of variants){
  const value=variant.replace(/\/{2,}/g,'/').replace(/\/+$/,'')||'/';
  for(const page of [pageAlias(value),pageAlias(normalize(value))]){
   paths.add(normalize(page.path));fragment||=page.fragment;
  }
 }
 return {paths:[...paths],fragment};
}

function pageAlias(p){
 // Next can address a page as a data response, a full RSC response, or an
 // individual RSC segment. Match the installed framework's public aliases.
 let fragment=false;
 const data=/^\/_next\/data\/[^/]+(\/.*)\.json$/.exec(p);
 if(data){
  p=data[1]==='/index'?'/':data[1].replace(/^\/index\//,'/');
  fragment=true;
 }
 const segment=/^(\/.*)\.segments\/.*\.segment\.rsc$/.exec(p);
 if(segment){p=segment[1];fragment=true}
 else if(/(?:\.prefetch)?\.rsc$/.test(p)){
  p=p.replace(/(?:\.prefetch)?\.rsc$/,'');fragment=true;
 }
 return {path:p.replace(/\/+$/,'')||'/',fragment};
}

function restrictedPath(p){
 if(/^\/(?:bibliography\/homiletic|bibliography\/treasury|research\/phc)(?:\/|$)/.test(p))return true;
 if(/^\/research\/treasury\//.test(p)&&!/^\/research\/treasury\/luther\.json(?:\.(?:gz|br))?$/.test(p))return true;
 if(/^\/(?:collections\/bible-wordbook-1884|dictionary\/historical|research\/dictionary)(?:\/|$)/.test(p))return true;
 if(/^\/research\/facsimiles\/bible-wordbook-1884\.json(?:\.(?:gz|br))?$/.test(p)||/^\/api\/v1\/facsimiles\/bible-wordbook-1884(?:\/|$)/.test(p))return true;
 if(/^\/api\/dictionary(?:\/|$)/.test(p)||/^\/resources\/lecture(?:\/|$)/.test(p)||/^\/api\/v1\/resources\/lecture:/.test(p))return true;
 const lexeme=/^\/(?:language|api\/v1\/lexicon)\/([GH]\d+)(?:\/|$)/i.exec(p);
 if(lexeme&&!lexemeAllowed(lexeme[1]))return true;
 const volume=/^\/(?:bibliography\/volume\/|research\/volumes\/)([a-z0-9-]+)(?:\.|\/|$)/.exec(p);
 if(volume&&!volumeAllowed(volume[1]))return true;
 const book=/(?:^|\/)(pg-[1-9]\d*)(?:\/|\.|$)/.exec(p);
 if(book&&/^\/(?:bibliography|library|api\/(?:v1\/)?library|research\/library|vault|preserve\/library)\//.test(p)&&!editionAllowed(book[1]))return true;
 const desk=/^\/api\/volume\/0*([1-9]\d*)$/.exec(p);
 return !!(desk&&!editionAllowed('pg-'+desk[1]));
}

export function editorialRestriction(path){
 const canonical=canonicalPath(path);
 return !canonical||canonical.paths.some(restrictedPath);
}

export const editorialNotice=`<p class="eyebrow">Veymont · KJV school</p><h1>This source is under review</h1>
 <p class="lead">Veymont teaches from the King James Bible. This historical source is not currently offered in the school’s collection.</p>
 <p>The review identified wording about Bible translation or textual reliability that needs closer examination. Some sources are held with a related collection. This notice does not assign the same opinion to every author.</p>
 <p>Historical texts are preserved unchanged in the editorial archive. They return to the reading collection only after review.</p>
 <nav class="actions"><a href="/bible">Read the KJV</a><a href="/bibliography">Browse the current library</a><a href="/standards#kjv">Our teaching standard</a></nav>`;

export function editorialResponse(request){
 const url=new URL(request.url);
 const canonical=canonicalPath(url.pathname);
 if(canonical&&!canonical.paths.some(restrictedPath))return null;
 const headers={'Cache-Control':'no-store','CDN-Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'};
 const fragment=canonical?.fragment||request.headers.has('RSC')||request.headers.has('X-Nextjs-Data')||
  request.headers.has('Next-Router-Prefetch')||request.headers.has('Next-Router-Segment-Prefetch')||
  request.headers.get('Accept')?.includes('text/x-component')||url.searchParams.has('_rsc');
 if(!canonical||fragment||canonical.paths.some(path=>/^\/(?:api|research|vault|preserve)(?:\/|$)/.test(path))||url.searchParams.get('reader')==='passages'||!['GET','HEAD'].includes(request.method))
  return new Response(request.method==='HEAD'?null:JSON.stringify({error:'This source is withheld for KJV editorial review.',standards:'/standards#kjv'}),{status:403,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
 headers['Content-Type']='text/html; charset=utf-8';
 headers['Content-Security-Policy']="default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'self'";
 return new Response(request.method==='HEAD'?null:`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Source review · Veymont</title><link rel="stylesheet" href="/school.css"><body><main class="narrow" style="max-width:750px;margin:8vh auto;padding:24px">${editorialNotice}</main></body></html>`,{status:200,headers});
}
