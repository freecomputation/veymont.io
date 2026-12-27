import {CataloguePage,type Params} from '@/components/institution/research-pages';
export const metadata={title:"Churches & study groups."};
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <CataloguePage kind={["church"]} title={"Churches & study groups."} intro={"Reported facts, sources, and dates checked. Search by name or region."} p={await searchParams}/>;}
