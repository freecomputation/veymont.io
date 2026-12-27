import {cpSync,existsSync,mkdirSync,readFileSync,writeFileSync,rmSync,readdirSync,statSync,renameSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
const root=process.cwd();
await import('./prepare-school.mjs');
const bundle=resolve(root,'.sites-runtime/worker-bundle');
const worker=join(bundle,'worker.js');
if(!existsSync(worker))throw new Error('Run the OpenNext build and Wrangler dry run into .sites-runtime/worker-bundle first.');
const output=resolve(root,'dist');
rmSync(output,{recursive:true,force:true});mkdirSync(join(output,'server'),{recursive:true});mkdirSync(join(output,'.openai'),{recursive:true});
for(const name of readdirSync(bundle)){if(!name.endsWith('.map'))cpSync(join(bundle,name),join(output,'server',name),{recursive:true});}
cpSync(resolve(root,'.open-next/assets'),join(output,'client'),{recursive:true});
cpSync(resolve(root,'.sites-runtime/school'),join(output,'server'),{recursive:true});
cpSync(resolve(root,'.sites-runtime/companions'),join(output,'client/companions'),{recursive:true});
cpSync(resolve(root,'.sites-runtime/margins'),join(output,'client/margins'),{recursive:true});
for(const dir of ['listen','films'])cpSync(resolve(root,'public',dir),join(output,'client',dir),{recursive:true});
for(const file of ['guided.js','study.js','record.js','sermons.js','margins.js','room.js','folio.jpg','books.jpg','anna.jpg','jerome.jpg','walnut.jpg','cole-eden.jpg','jerusalem.jpg','journal.js','school.css','mark.svg','favicon.svg','notebook.js','hand.woff','letter.woff','hand-license.txt','letter-license.txt','galilee.jpg','grain.png'])cpSync(resolve(root,'public',file),join(output,'client',file));
function compressJSON(directory){
 for(const item of readdirSync(directory,{withFileTypes:true})){
  const file=join(directory,item.name);if(item.isDirectory()){compressJSON(file);continue;}if(!item.name.endsWith('.json'))continue;
  const raw=readFileSync(file),compressed=gzipSync(raw,{level:9});
  if(!gunzipSync(compressed).equals(raw))throw new Error('Source compression failed: '+file);
  writeFileSync(file+'.gz.tmp',compressed);renameSync(file+'.gz.tmp',file+'.gz');rmSync(file);
 }
}
compressJSON(join(output,'client/research'));
cpSync(resolve(root,'lib/institution/rights-policy.mjs'),join(output,'server/rights-policy.mjs'));
writeFileSync(join(output,'server/index.js'),`import app from './worker.js';
import {school} from './pages.mjs';
import {archiveMap} from './crawl.mjs';
import desk from './desk.mjs';
import {stream} from './stream.mjs';
import {archiveRestriction} from './rights-policy.mjs';
export default {async fetch(request,env,ctx){
 const url=new URL(request.url),path=url.pathname,country=request.cf?.country||'XX';
 if(path.startsWith('/films/')||path.startsWith('/listen/'))return stream(request,env.ASSETS);
 if(['/guided.js','/study.js','/record.js','/sermons.js','/margins.js','/room.js','/folio.jpg','/books.jpg','/anna.jpg','/jerome.jpg','/walnut.jpg','/cole-eden.jpg','/jerusalem.jpg','/journal.js','/school.css','/notebook.js','/mark.svg','/hand.woff','/letter.woff','/hand-license.txt','/letter-license.txt','/galilee.jpg','/grain.png'].includes(path)){
  const a=await env.ASSETS.fetch(request);const h=new Headers(a.headers);h.set('Access-Control-Allow-Origin','https://study.veymont.io');
  return new Response(a.body,{status:a.status,headers:h})
 }
 if(path==='/desk-tools'||['/api/kjv','/api/audio-index','/api/ambient'].includes(path)||['/api/refs/','/api/volume/','/api/dictionary/'].some(prefix=>path.startsWith(prefix)))return desk.fetch(request);
 const map=archiveMap(path,request.method);
 if(map)return app.fetch(new Request(new URL(map,url),{method:request.method}),env,ctx);
 const main=await school(request,async pathname=>{
  const res=await env.ASSETS.fetch(new Request(new URL(pathname,url)));
  if(!res.ok)throw new Error('Scripture unavailable');
  return res.json()
 });
 if(main)return main;
 if(path==='/api/health/rights'){const response=await app.fetch(request,env,ctx);if(!response.ok)return response;return Response.json({...await response.json(),edgeCountryKnown:country!=='XX'},{headers:{'Cache-Control':'no-store'}});}
 const restriction=archiveRestriction(path,country,url.searchParams.has('q'));
 if(restriction){
  const headers={'Cache-Control':'no-store','CDN-Cache-Control':'no-store','Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"};
  if(path.startsWith('/api/'))return Response.json({error:restriction,rightsUrl:'/standards#rights'},{status:451,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'*'}});
  return new Response('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Veymont — Source access</title><body style="background:#12130f;color:#ede7d7;font:18px/1.6 Georgia,serif;max-width:720px;margin:12vh auto;padding:24px"><p>VEYMONT · SOURCE ACCESS</p><h1>Consult the rights record.</h1><p>'+restriction+'</p><p><a style="color:#d6b67b" href="/">Veymont home</a> · <a style="color:#d6b67b" href="/research">Research desk</a> · <a style="color:#d6b67b" href="/standards#rights">Rights and sources</a></p></body></html>',{status:451,headers});
 }
 if(/^\\/research\\/.+\\.json$/.test(path)){
  const assetUrl=new URL(url);assetUrl.pathname+='.gz';
  const asset=await env.ASSETS.fetch(new Request(assetUrl,{method:request.method,headers:{'Accept-Encoding':'identity'}}));
  if(!asset.ok)return asset;
  const body=request.method==='HEAD'?null:asset.body?.pipeThrough(new DecompressionStream('gzip'));
  return new Response(body,{status:asset.status,headers:{'Content-Type':'application/json; charset=utf-8','X-Robots-Tag':'noindex','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }
 if(path.startsWith('/_next/')||path.startsWith('/brand/')||/^\\/research\\/.+\\.(json|json\\.gz|js|md|tsv|txt)$/.test(path)||path==='/favicon.svg'||/^\\/scripture\\/[^/]+\\.(json|txt|md)$/.test(path)){const asset=await env.ASSETS.fetch(request);if(path.startsWith('/research/')||path.startsWith('/scripture/')){const headers=new Headers(asset.headers);if(path.startsWith('/scripture/'))headers.set('Access-Control-Allow-Origin','https://study.veymont.io');headers.set('X-Robots-Tag','noindex');headers.set('Cache-Control','no-store');headers.set('CDN-Cache-Control','no-store');return new Response(asset.body,{status:asset.status,headers});}return asset;}
 return app.fetch(request,env,ctx);
}};\n`);

const metadata=JSON.parse(readFileSync(resolve(root,'.openai/hosting.json'),'utf8'));
writeFileSync(join(output,'.openai/hosting.json'),JSON.stringify(metadata,null,2)+'\n');
cpSync(resolve(root,'drizzle'),join(output,'.openai/drizzle'),{recursive:true});
function bytes(path){return readdirSync(path,{withFileTypes:true}).reduce((total,item)=>total+(item.isDirectory()?bytes(join(path,item.name)):statSync(join(path,item.name)).size),0);}
const size=bytes(output);if(size>250*1024*1024)throw new Error('Staged output exceeds the publication budget: '+size);
console.log('Staged the OpenNext ESM Worker, losslessly compressed research assets, and school migrations for Sites: '+size+' bytes.');
