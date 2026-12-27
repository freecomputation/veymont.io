import 'server-only';
import {researchData} from './specialist';
import {researchCountry,territoryPermits} from './territory';
import {pageOffset,pageSize} from './pagination';
export type LibraryRecord={id:string;gutenbergId:string;title:string;author:string;subjects:string[];sourceUrl:string;catalogueUrl:string;rights:string;retrieved:string;textSha256:string;rdfSha256:string;paragraphs:number;territories:string[];label:string;url:string;edition:string};
export type BookText={record:LibraryRecord;paragraphs:{id:string;text:string}[]};
export const libraryCatalogue=()=>researchData<LibraryRecord[]>('library/catalogue.json');
export async function libraryRecord(id:string){return (await libraryCatalogue()).find(r=>r.id===id)||null;}
export type BookIndex={record:LibraryRecord;sourceSha256:string;total:number;pageSize:number;chunks:string[];anchors:Record<string,number>};
export async function libraryText(id:string,options:{offset?:unknown;limit?:unknown;q?:string;paragraph?:string}={}){
 const r=await libraryRecord(id);if(!r)return null;
 if(!territoryPermits(r.territories,await researchCountry()))return {record:r,permitted:false as const,paragraphs:[],total:0,offset:0};
 const index=await researchData<BookIndex>('library/chunks/'+r.id+'/index.json'),limit=pageSize(options.limit),q=(options.q||'').slice(0,200).toLowerCase();
 let positions:number[]|null=null;
 if(q){positions=[];for(let i=0;i<index.chunks.length;i++){const rows=await researchData<BookText['paragraphs']>(index.chunks[i]);for(let j=0;j<rows.length;j++)if(rows[j].text.toLowerCase().includes(q))positions.push(i*index.pageSize+j);}}
 const total=positions?.length??index.total,located=options.paragraph?index.anchors[options.paragraph]:undefined;
 const matched=located===undefined?undefined:positions?positions.indexOf(located):located;
 const offset=pageOffset(matched!==undefined&&matched>=0?Math.floor(matched/limit)*limit:options.offset,total,limit);
 const chosen=positions?positions.slice(offset,offset+limit):Array.from({length:Math.min(limit,total-offset)},(_,i)=>offset+i);
 const paragraphs:BookText['paragraphs']=[];let last=-1,rows:BookText['paragraphs']=[];
 for(const position of chosen){const chunk=Math.floor(position/index.pageSize);if(chunk!==last){rows=await researchData<BookText['paragraphs']>(index.chunks[chunk]);last=chunk;}paragraphs.push(rows[position%index.pageSize]);}
 return {record:r,permitted:true as const,paragraphs,total,offset};
}

export type LibraryCitation={id:string;title:string;author:string;paragraph:string;url:string;matchedReference:string;classification:string};
export async function verseLibrary(id:string){if(!/^KJV\.\d{2}\.\d{3}\.\d{3}$/.test(id))return [];return (await researchData<Record<string,LibraryCitation[]>>('library/citations-'+id.split('.')[1]+'.json'))[id]||[];}
