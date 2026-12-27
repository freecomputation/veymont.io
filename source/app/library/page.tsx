import {LibraryPage} from '@/components/institution/library-pages';
import type {Params} from '@/components/institution/research-pages';
export const metadata={title:"The Library"};
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Params>}){return <LibraryPage p={await searchParams}/>;}
