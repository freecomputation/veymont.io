import 'server-only';
import {researchData} from './specialist';
export type EntitySummary={id:string;kind:'person'|'event'|'group';title:string;url:string;properName?:boolean;ambiguous?:boolean;referenceCount:number;sourceStatus:string};
export type Entity=EntitySummary&{sourceId:string;alternativeNames:string;references:{id:string;reference:string;url:string}[];relationships:(EntitySummary&{relation:string})[];source:string;sourceDates:Record<string,string>;licence:string};
export const entityCatalogue=()=>researchData<EntitySummary[]>('entities/catalogue.json');
export async function entity(id:string){
 if(!/^tg-rec[A-Za-z0-9]{14}$/.test(id))return null;
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
 const shard=new Uint8Array(bytes)[0].toString(16).padStart(2,'0');
 return (await researchData<Record<string,Entity>>('entities/'+shard+'.json'))[id]||null;
}
export async function verseEntities(id:string){
 if(!/^KJV\.\d{2}\.\d{3}\.\d{3}$/.test(id))return [];
 return (await researchData<Record<string,EntitySummary[]>>('entities/verses-'+id.split('.')[1]+'.json'))[id]||[];
}
