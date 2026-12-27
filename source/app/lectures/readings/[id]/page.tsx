import {audioReadings} from '@/lib/institution/audio';
import {RecordingPage} from '@/components/institution/audio-pages';
import type {Params} from '@/components/institution/research-pages';
export const dynamic='force-dynamic';
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Params>}){return <RecordingPage id={(await params).id} p={await searchParams}/>;}

export async function generateMetadata({params}:{params:Promise<{id:string}>}){const id=(await params).id,r=(await audioReadings()).find(r=>r.url.endsWith('/'+id));return {title:r?.title||'Recording not found',description:r?r.reader+' reads '+r.title+'. Exact source playback and KJV passage companion; no invented transcript timings.':undefined};}
