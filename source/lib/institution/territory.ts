import 'server-only';
import {getCloudflareContext} from '@opennextjs/cloudflare';

/** Use platform request metadata, never a user-controlled country header or query. */
export async function researchCountry():Promise<string>{
 const {cf}=await getCloudflareContext({async:true});
 const value=cf?.country;
 return typeof value==='string'&&/^[A-Z]{2}$/.test(value)?value:'XX';
}
export function territoryPermits(territories:string[],country:string){
 return territories.includes('WORLD')||(country!=='XX'&&territories.includes(country));
}
