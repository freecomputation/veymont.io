import {ScriptureIndexPage,type Params} from '@/components/institution/research-pages';
export const metadata={title:'Scripture Index'};
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <ScriptureIndexPage p={await searchParams}/>;}
