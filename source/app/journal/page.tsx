import {JournalPage} from '@/components/institution/publication-pages';
export const metadata={title:'Journal and Press'};
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{issue?:string}>}){return <JournalPage issue={(await searchParams).issue}/>;}
