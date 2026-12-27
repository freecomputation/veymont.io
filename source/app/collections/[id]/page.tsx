import {facsimileCatalogue} from '@/lib/institution/facsimiles';
import {FacsimileReader} from '@/components/institution/facsimile-pages';
import type {Params} from '@/components/institution/research-pages';
export const dynamic='force-dynamic';
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Params>}){return <FacsimileReader id={(await params).id} p={await searchParams}/>;}

export async function generateMetadata({params}:{params:Promise<{id:string}>}){const awaitedId=(await params).id;const r=(await facsimileCatalogue()).find(r=>r.id===(awaitedId));return {title:r?.title||'Collection not found',description:r?'Historical facsimile: '+r.title+'. Inspect original scans, retained OCR, stable image references, and rights.':undefined};}
