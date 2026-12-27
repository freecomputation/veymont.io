import {notFound} from 'next/navigation';
import {verseAt} from '@/lib/institution/scripture';
import {VersePage} from '@/components/institution/research-pages';
type Context={params:Promise<{book:string;chapter:string;verse:string}>};
function get(p:{book:string;chapter:string;verse:string}){return /^\d+$/.test(p.chapter)&&/^\d+$/.test(p.verse)?verseAt(p.book,Number(p.chapter),Number(p.verse)):undefined;}
export async function generateMetadata({params}:Context){const v=get(await params);return {title:v?`${v.reference} · Scripture Index`:'Verse not found',description:v?.text,alternates:v?{canonical:v.url}:undefined};}
export default async function Page({params}:Context){const v=get(await params);if(!v)notFound();return <VersePage v={v}/>;}
