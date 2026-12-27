import {ResourcePage} from '@/components/institution/resource-page';
import {resource} from '@/lib/institution/repository';
type Context={params:Promise<{kind:string;slug:string}>;searchParams:Promise<{revision?:string}>};
export const dynamic='force-dynamic';
export async function generateMetadata({params}:Context){const p=await params;const r=await resource(`${p.kind}:${p.slug}`);return {title:r?.title||'Resource not found',description:r?.summary,alternates:r?{canonical:`/resources/${r.kind}/${r.slug}`}:undefined};}
export default async function Page({params,searchParams}:Context){const p=await params;return <ResourcePage id={`${p.kind}:${p.slug}`} revision={(await searchParams).revision}/>;}
