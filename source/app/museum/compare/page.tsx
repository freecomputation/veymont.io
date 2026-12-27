import {FacsimileComparison} from '@/components/institution/facsimile-pages';
import type {Params} from '@/components/institution/research-pages';
export const metadata={title:'Historical witness comparison'};
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <FacsimileComparison p={await searchParams}/>;}
