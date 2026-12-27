// Some ASSETS bindings send the entire file even on a range request.
// Native media players need bounded responses for seeking, especially on iOS.
export async function stream(request,assets){
 const asset=await assets.fetch(request);
 const range=request.headers.get('Range');
 if(asset.status!==200||request.method!=='GET')return asset;
 const headers=new Headers(asset.headers);
 headers.set('Accept-Ranges','bytes');
 headers.set('Cache-Control','public, max-age=86400');
 const m=range?.match(/^bytes=(\d*)-(\d*)$/);
 const validator=request.headers.get('If-Range');
 if(!m||(!m[1]&&!m[2])||validator&&validator!==headers.get('ETag')&&validator!==headers.get('Last-Modified')){
  return new Response(asset.body,{headers});
 }
 // Only the school's own short films and MP3s are served by this endpoint.
 const bytes=await asset.arrayBuffer(),size=bytes.byteLength;
 const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
 const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
 if(start>end||start>=size){
  return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 }
 headers.set('Content-Length',String(end-start+1));
 headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);
 return new Response(bytes.slice(start,end+1),{status:206,headers});
}
