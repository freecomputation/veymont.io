import {AudioCatalogue} from '@/components/institution/audio-pages';
import type {Params} from '@/components/institution/research-pages';
export const metadata={title:'Lectures & audio archive'};
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <AudioCatalogue p={await searchParams}/>;}
