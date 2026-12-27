import 'server-only';
import {researchData} from './reference-data';
import {pageOffset} from './pagination';
import {verses,type Verse} from './scripture';
export async function archivalCrossReferences(v:Verse,offset=0,limit=40){const data=await researchData<Record<string,[number,number,number][]>>('crossrefs/'+v.book+'.json');const rows=data[`${v.chapter}:${v.verse}`]||[];offset=pageOffset(offset,rows.length,limit);return {total:rows.length,offset,limit,items:rows.slice(offset,offset+limit).map(([start,end,votes])=>({from:v.id,start:verses[start],end:verses[end],reference:start===end?verses[start].reference:verses[start].book===verses[end].book&&verses[start].chapter===verses[end].chapter?`${verses[start].reference}-${verses[end].verse}`:`${verses[start].reference} – ${verses[end].reference}`,votes,classification:'Archived for Research',source:'OpenBible.info CC-BY cross-reference dataset, 2024-11-04'}))};}
