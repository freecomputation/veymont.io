import {CataloguePage,type Params} from '@/components/institution/research-pages';
export const metadata={title:"The KJV History Museum."};
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <CataloguePage kind={["history"]} title={"The KJV History Museum."} intro={"Study translation and printing through documented witnesses, catalogue records, and exact edition comparisons."} p={await searchParams}/>;}
