import {LanguagePage} from '@/components/institution/language-pages';
import type {Params} from '@/components/institution/research-pages';
export const metadata={title:'Hebrew & Greek Reference Laboratory'};
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <LanguagePage p={await searchParams}/>;}
