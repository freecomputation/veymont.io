import type {MetadataRoute} from 'next';
import {verses} from '@/lib/institution/scripture';
import {lexemeIds} from '@/lib/institution/lexicon';
import {courses} from '@/lib/school/curriculum';
import {entityCatalogue} from '@/lib/institution/entities';
import {libraryCatalogue} from '@/lib/institution/library';
import {audioReadings} from '@/lib/institution/audio';
import {researchData} from '@/lib/institution/reference-data';
import {facsimileCatalogue} from '@/lib/institution/facsimiles';
import {resources} from '@/lib/institution/repository';
import {schoolDB} from '@/lib/school/database';
import {siteOrigin,indexable} from '@/lib/institution/discovery';
export const dynamic='force-dynamic';
export function generateSitemaps(){return [{id:0},{id:1},{id:2}];}
export default async function sitemap({id}:{id:Promise<string>}):Promise<MetadataRoute.Sitemap>{
 const part=await id;let paths:string[]=[];
 if(part==='0')paths=verses.map(v=>v.url);
 if(part==='1')paths=lexemeIds.map(id=>'/language/'+id);
 if(part==='2'){
  paths=['/','/about','/courses','/topics','/watch','/music','/seminars','/questions','/bible','/desk-tools','/research','/scripture','/scripture/index','/concordance','/cross-references','/dictionary','/dictionary/grammar','/dictionary/historical','/encyclopedia','/atlas','/atlas/chronology','/museum','/museum/compare','/museum/verified-comparison','/language','/morphology','/library','/collections','/lectures','/directory','/journal','/errata','/societies','/standards','/developers','/research/milestones','/privacy','/help'];
  const [entities,library,audio,facsimiles,atlas,records,historical]=await Promise.all([entityCatalogue(),libraryCatalogue(),audioReadings(),facsimileCatalogue(),researchData<{id:string}[]>('atlas/compact.json'),resources(),researchData<{id:string}[]>('dictionary/historical-index.json')]);
  paths.push(...entities.map(r=>r.url),...library.map(r=>r.url),...audio.map(r=>r.url),...facsimiles.map(r=>r.url),...atlas.map(r=>'/atlas/'+r.id),...records.map(r=>'/resources/'+r.kind+'/'+r.slug),...historical.map(r=>'/dictionary/historical/'+r.id));
  for(const c of courses)paths.push('/study/'+c.id,...c.lessons.map(l=>'/study/'+c.id+'/'+l.id));
  const papers=await(await schoolDB()).prepare("SELECT DISTINCT paper_id FROM school_paper_audits WHERE status='approved' LIMIT 10000").all<{paper_id:string}>();
  paths.push(...papers.results.map(p=>'/journal/'+p.paper_id));
 }
 return [...new Set(paths)].filter(p=>indexable(p)).map(path=>({url:siteOrigin+path}));
}
