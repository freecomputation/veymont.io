import 'server-only';
import {researchData} from './specialist';
import {researchCountry} from './territory';
export type FacsimileRecord={id:string;archiveId:string;title:string;catalogueTitle:string;date:string;author:string|string[];publisher:string;source:string;ocrUrl:string;ocrSha256:string;metadataSha256:string;pageCount:number;territories:string[];url:string;method:string;rights:string};
export type FacsimilePage={id:string;leaf:number;text:string;sourceUrl:string;imageUrl:string};
export type Facsimile={record:FacsimileRecord;pages:FacsimilePage[]};
export const facsimileCatalogue=()=>researchData<FacsimileRecord[]>('facsimiles/catalogue.json');
export async function facsimile(id:string){
 const r=(await facsimileCatalogue()).find(x=>x.id===id);if(!r)return null;
 if(await researchCountry()!=='US')return {record:r,permitted:false as const,pages:[]};
 return {...await researchData<Facsimile>('facsimiles/'+r.id+'.json'),permitted:true as const};
}
