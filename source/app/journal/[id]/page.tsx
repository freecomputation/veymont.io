import {JournalPaperPage} from '@/components/institution/publication-pages';
import {schoolDB} from '@/lib/school/database';
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const {id}=await params;const paper=await(await schoolDB()).prepare("SELECT r.title,r.abstract FROM school_revisions r JOIN school_paper_audits a ON a.paper_id=r.paper_id AND a.revision=r.revision WHERE r.paper_id=? AND a.status='approved' ORDER BY r.revision DESC LIMIT 1").bind(id).first<{title:string;abstract:string}>();return {title:paper?.title||'Journal paper not found',description:paper?.abstract.slice(0,180)};}
export const dynamic='force-dynamic';
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{revision?:string}>}){return <JournalPaperPage id={(await params).id} revision={(await searchParams).revision}/>;}
