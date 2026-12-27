import {LexemePage} from '@/components/institution/language-pages';
import {lexeme} from '@/lib/institution/lexicon';
type Context={params:Promise<{id:string}>};
export async function generateMetadata({params}:Context){const e=lexeme((await params).id);return {title:e?`${e.id} ${e.lemma} · Historical Lexicon`:'Entry not found',description:e?.strongs_def};}
export default async function Page({params}:Context){return <LexemePage id={(await params).id}/>;}
