import {ConcordancePage,type Params} from '@/components/institution/research-pages';
export const metadata={title:'KJV Concordance'};
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <ConcordancePage p={await searchParams}/>;}
