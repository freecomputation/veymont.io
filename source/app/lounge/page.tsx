import {Lounge} from '@/components/school/lounge';
import {resolveVerse} from '@/lib/institution/scripture';
export const metadata={title:'The Student Lounge'};
export default async function Page({searchParams}:{searchParams:Promise<{room?:string;reference?:string}>}){const p=await searchParams,v=p.reference?resolveVerse(p.reference):null;return <Lounge initialRoom={p.room} initialVerse={v?{id:v.id,reference:v.reference,url:v.url}:undefined}/>;}
