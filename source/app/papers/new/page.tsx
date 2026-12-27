import {PaperEditor} from '@/components/school/papers';
export const metadata={title:'The Writing Desk'};
export default async function Page({searchParams}:{searchParams:Promise<{milestone?:string}>}){const params=await searchParams;return <PaperEditor initialMilestone={params.milestone}/>;}
