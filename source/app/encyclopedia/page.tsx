import {EntityCatalogue} from '@/components/institution/entity-pages';
import type {Params} from '@/components/institution/research-pages';
export const metadata={title:'People, places & events'};
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <EntityCatalogue p={await searchParams}/>;}
