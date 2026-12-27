import {libraryRecord} from '@/lib/institution/library';
import {LibraryReader} from '@/components/institution/library-pages';
import type {Params} from '@/components/institution/research-pages';
export const dynamic='force-dynamic';
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Params>}){return <LibraryReader id={(await params).id} p={await searchParams}/>;}

export async function generateMetadata({params}:{params:Promise<{id:string}>}){const r=await libraryRecord((await params).id);return {title:r?.title||'Work not found',description:r?r.author+'. Historical transcription with stable paragraph citations and an individual rights record.':undefined};}
