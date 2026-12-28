/* Explicit offline collection. This worker only controls /music. */
const legacy='veymont-music-v1',indexCache='veymont-music-index-v1',copyPrefix='veymont-music-copy-v1-',marker='/music/.offline-index';
const pieces=['bach-c-major','bach-c-sharp-minor','bach-e-flat-minor','bach-e-major','bach-f-sharp-major','bach-b-minor'].map(id=>'/listen/'+id+'.mp3');
const fixed=['/mark.svg','/brand/veymont-emblem.png','/music.webmanifest','/letter.woff','/hand.woff','/walnut.jpg','/grain.png'];
const staticPath=/^\/(?:school|refinement)\.css$|^\/(?:student|review|resume|reading-position|guest-player|record|room|journal|notebook|music|observatory|sync)\.js$/;
const owns=name=>name===legacy||name==='veymont-music-pending-v1'||name===indexCache||name.startsWith(copyPrefix);
async function activeName(){
 const names=await caches.keys();
 if(names.includes(indexCache)){
  const index=await caches.open(indexCache),response=await index.match(marker);
  if(response){try{const data=await response.json();if(typeof data.cache==='string'&&data.cache.startsWith(copyPrefix)&&names.includes(data.cache))return data.cache}catch{}}
 }
 if(!names.includes(legacy))return null;
 const store=await caches.open(legacy);
 if(await store.match('/music/study')&&(await Promise.all(pieces.map(path=>store.match(path)))).every(Boolean))return legacy;
 return null;
}
async function publicCopy(path){
 const result=await fetch(new Request(new URL(path,location.origin),{credentials:'omit',cache:'reload',redirect:'error'}));
 if(result.status!==200||result.redirected||result.type==='opaque')throw Error('A complete recording or page could not be saved.');
 return result;
}
async function save(){
 const name=copyPrefix+crypto.randomUUID(),temporary=await caches.open(name);
 let committed=false;
 try{
  const page=await publicCopy('/music/study?page=%2Foffline');
  const html=await page.clone().text();
  if(!html.includes('id="music-room"'))throw Error('Listening room unavailable.');
  const assets=[...html.matchAll(/(?:src|href)="([^"<>]+)"/g)].map(m=>new URL(m[1],location.origin)).filter(u=>u.origin===location.origin&&staticPath.test(u.pathname)).map(u=>u.pathname+u.search);
  await temporary.put('/music/study',page);
  for(const path of new Set([...pieces,...fixed,...assets]))await temporary.put(path,await publicCopy(path));
  // Publish only one small pointer after the entire new copy is present. A
  // fetch, quota, or pointer-write failure leaves the previous copy intact.
  const index=await caches.open(indexCache);
  await index.put(marker,new Response(JSON.stringify({cache:name,count:pieces.length}),{headers:{'Content-Type':'application/json'}}));
  committed=true;
  for(const old of (await caches.keys()).filter(key=>owns(key)&&key!==indexCache&&key!==name)){
   try{await caches.delete(old)}catch{/* A stale copy can be removed on a later save or removal. */}
  }
  return {ok:true,count:pieces.length};
 }finally{if(!committed)await caches.delete(name)}
}
async function remove(){
 for(const name of (await caches.keys()).filter(owns))await caches.delete(name);
 return {ok:true};
}
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
let operation=Promise.resolve();
self.addEventListener('message',event=>{
 let source;try{source=event.source?.url&&new URL(event.source.url)}catch{return}
 if(!source||source.origin!==location.origin||!['/music','/music/study'].includes(source.pathname)||!event.ports?.[0])return;
 const task=event.data?.type==='SAVE'?save:event.data?.type==='REMOVE'?remove:null;
 if(!task)return;
 // Multiple tabs cannot delete or publish each other's in-progress copy.
 const result=operation.then(task,task);operation=result.catch(()=>{});
 event.waitUntil(result.then(value=>event.ports[0].postMessage(value)).catch(error=>event.ports[0].postMessage({ok:false,error:error.message})));
});
async function partial(request,stored){
 const header=request.headers.get('range');if(!header)return stored;
 const bytes=await stored.arrayBuffer(),match=/^bytes=(\d*)-(\d*)$/.exec(header);
 const first=match?.[1]?Number(match[1]):null,last=match?.[2]?Number(match[2]):null;
 const start=first===null?Math.max(0,bytes.byteLength-last):first;
 const end=first!==null&&last!==null?Math.min(last,bytes.byteLength-1):bytes.byteLength-1;
 if(!match||(first===null&&last===null)||[first,last].some(n=>n!==null&&!Number.isSafeInteger(n))||start>end||start>=bytes.byteLength)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength,'Accept-Ranges':'bytes'}});
 const headers=new Headers(stored.headers);headers.delete('Content-Encoding');headers.set('Content-Range','bytes '+start+'-'+end+'/'+bytes.byteLength);headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');
 return new Response(bytes.slice(start,end+1),{status:206,headers});
}
async function localResponse(request){
 const url=new URL(request.url);
 if(request.mode==='navigate'&&['/music','/music/study'].includes(url.pathname)){
  try{const online=await fetch(request);if(online.status<500)return online}catch{}
  let stored;try{const name=await activeName();if(name)stored=await(await caches.open(name)).match('/music/study')}catch{}
  return stored||new Response('Open Veymont while connected and choose Save music for offline listening.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
 }
 let stored;try{const name=await activeName();if(name)stored=await(await caches.open(name)).match(request,{ignoreVary:true})}catch{}
 return stored?partial(request,stored):fetch(request);
}
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==location.origin)return;
 if((event.request.mode==='navigate'&&['/music','/music/study'].includes(url.pathname))||pieces.includes(url.pathname)||fixed.includes(url.pathname)||staticPath.test(url.pathname))event.respondWith(localResponse(event.request));
});
