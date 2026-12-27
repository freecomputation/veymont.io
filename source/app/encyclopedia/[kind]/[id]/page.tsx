import {entity} from '@/lib/institution/entities';
import {EntityPage} from '@/components/institution/entity-pages';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{kind:string;id:string}>}){return <EntityPage {...await params}/>;}

export async function generateMetadata({params}:{params:Promise<{id:string}>}){const r=await entity((await params).id);return {title:r?.title||'Record not found',description:r?'Imported '+r.kind+' reference assertions for '+r.title+', with source relationships, passage links, and uncertainty labels.':undefined};}
