import {SearchPage,type Params} from '@/components/institution/research-pages';
export const metadata={title:'Scripture Search'};
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <SearchPage p={await searchParams}/>;}
