import {ResearchHome} from '@/components/institution/research-pages';
export const metadata={title:'Research Desk'};
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{q?:string}>}){return <ResearchHome query={(await searchParams).q}/>;}
