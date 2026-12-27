import {CataloguePage,type Params} from '@/components/institution/research-pages';
export const metadata={title:"The KJV English Dictionary."};
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <CataloguePage kind={["dictionary"]} title={"The KJV English Dictionary."} intro={"Contextual reading of older English forms, with the Scripture evidence kept in view."} p={await searchParams}/>;}
