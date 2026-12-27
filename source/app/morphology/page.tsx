import {MorphologyPage} from '@/components/institution/morphology';
export const metadata={title:'Passage Morphology & Lemma Occurrences'};
export default async function Page({searchParams}:{searchParams:Promise<{q?:string;source?:string;lemma?:string;offset?:string}>}){return <MorphologyPage p={await searchParams}/>;}
