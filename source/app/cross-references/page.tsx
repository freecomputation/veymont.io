import {CrossReferencePage,type Params} from '@/components/institution/research-pages';
export const metadata={title:'Passage Cross-References'};
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <CrossReferencePage p={await searchParams}/>;}
