import 'server-only';
import {getCloudflareContext} from '@opennextjs/cloudflare';
import {sourceVersion} from './source-version';
// Only source-controlled assets enter this bounded isolate cache. Never responses or identity.
const cache=new Map<string,{value:unknown;weight:number}>();
let used=0;
const budget=8*1024*1024;
export async function researchData<T>(path:string):Promise<T>{
 if(!/^[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..'))throw new Error('Invalid research asset');
 const key=sourceVersion+':'+path,hit=cache.get(key);
 if(hit){cache.delete(key);cache.set(key,hit);return hit.value as T;}
 const {env}=await getCloudflareContext({async:true});
 const assets=(env as unknown as {ASSETS:{fetch:(r:Request)=>Promise<Response>}}).ASSETS;
 let response:Response|undefined;
 if(path.endsWith('.json')){
  const zipped=await assets.fetch(new Request('https://veymont.io/research/'+path+'.gz',{headers:{'Accept-Encoding':'identity'}}));
  if(zipped.ok&&zipped.body)response=new Response(zipped.body.pipeThrough(new DecompressionStream('gzip')));
 }
 response??=await assets.fetch(new Request('https://veymont.io/research/'+path));
 if(!response.ok)throw new Error('Research source unavailable');
 const text=await response.text(),value=JSON.parse(text) as T,weight=text.length*5;
 if(weight<budget/2){const existing=cache.get(key);if(existing){used-=existing.weight;cache.delete(key);}while(used+weight>budget&&cache.size){const oldest=cache.keys().next().value!;used-=cache.get(oldest)!.weight;cache.delete(oldest);}cache.set(key,{value,weight});used+=weight;}
 return value;
}
