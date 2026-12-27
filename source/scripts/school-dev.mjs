import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import './prepare-school.mjs';
import {archiveRestriction} from '../lib/institution/rights-policy.mjs';
const {archiveMap}=await import('../.sites-runtime/school/crawl.mjs');
const {school}=await import('../.sites-runtime/school/pages.mjs');
const {default:desk}=await import('../.sites-runtime/school/desk.mjs');
function arg(key,fallback){
 const i=process.argv.indexOf(key);
 return i>=0?process.argv[i+1]:process.argv.find(s=>s.startsWith(key+'='))?.slice(key.length+1)||fallback;
}
const port=Number(arg('--port',process.env.PORT||3000)),hostname=arg('--host','localhost');
let archive;
const types={mp3:'audio/mpeg',mp4:'video/mp4',css:'text/css',svg:'image/svg+xml',jpg:'image/jpeg',woff:'font/woff',png:'image/png',js:'text/javascript',json:'application/json',txt:'text/plain',md:'text/plain'};
createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://'+req.headers.host), path=url.pathname;
  if(archiveRestriction(path,'XX')){res.writeHead(451);res.end('See source access details.');return}
  if(/^\/research\/(?:dictionary\/historical-index|atlas\/(?:verse-map|compact|land-compact)|strongs-(?:greek|hebrew)|morphology\/(?:maps\/KJV\.\d{2}\.\d{3}|chapters\/[a-z0-9-]+\/\d+))\.json$/.test(path)||/^\/(?:(?:films\/[a-z-]+\.(?:mp4|jpg)|listen\/[a-z-]+\.mp3|guided\.js|study\.js|record\.js|sermons\.js|margins\.js|room\.js|anna\.jpg|jerome\.jpg|books\.jpg|folio\.jpg|school\.css|jerusalem\.jpg|cole-eden\.jpg|walnut\.jpg|journal\.js|mark\.svg|favicon\.svg|notebook\.js|hand\.woff|letter\.woff|galilee\.jpg|grain\.png)|scripture\/[\w.-]+\.(?:json|md|txt))$/.test(path)){
   const file=await readFile('public'+path);
   const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
   const a=Number(range?.[1]||0),b=Math.min(file.length-1,Number(range?.[2]||file.length-1));
   if(a>b){res.writeHead(416);res.end();return}
   res.writeHead(range?206:200,{'Accept-Ranges':'bytes','Content-Type':types[path.split('.').pop()],'Content-Length':b-a+1,...(range?{'Content-Range':'bytes '+a+'-'+b+'/'+file.length}:{})});
   res.end(file.subarray(a,b+1));return
  }
  const reqInit={method:req.method,headers:req.headers};
  if(!['HEAD','GET'].includes(req.method)){reqInit.body=req;reqInit.duplex='half'}
  const request=new Request(url,reqInit);
  if(path.startsWith('/school/')&&request.headers.get('sec-fetch-site')==='same-origin')request.headers.set('origin',url.origin);
  let reply=path==='/desk-tools'||/^\/api\/(kjv|audio-index|ambient|refs|volume|dictionary)\b/.test(path)?await desk.fetch(request):await school(request,async p=>JSON.parse(await readFile((p.startsWith('/margins/')||p.startsWith('/companions/')?'.sites-runtime':'public')+p,'utf8')));
  if(!reply){
   archive??=(async()=>{const {default:next}=await import('next');const app=next({dev:true,webpack:true,hostname,port});await app.prepare();return app.getRequestHandler()})();
   req.url=archiveMap(path,req.method)??req.url;
   return (await archive)(req,res)
  }
  res.writeHead(reply.status,Object.fromEntries(reply.headers));res.end(Buffer.from(await reply.arrayBuffer()));
 }catch(error){console.error(error);res.writeHead(500);res.end('Page unavailable')}
}).listen(port,hostname,()=>console.log('Veymont school ready on port '+port));
