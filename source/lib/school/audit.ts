import 'server-only';
import {getCloudflareContext} from '@opennextjs/cloudflare';
import {parseReference} from './references';
import {findMilestone,manuscriptHeadings} from './standards';
import {InputError,string} from './http';
export type Evidence={reference:string;quotation:string;explanation:string};
export function readEvidence(value:unknown):Evidence[]{
 if(!Array.isArray(value)||value.length>20)throw new InputError('Use up to twenty evidence entries.');
 return value.map((e)=>{if(!e||typeof e!=='object')throw new InputError('Check the evidence entries.');return {reference:string(e.reference,0,100,'Reference'),quotation:string(e.quotation,0,10000,'Quotation'),explanation:string(e.explanation,0,2500,'Evidence explanation')};});
}
export function safetyFindings(text:string){const findings:string[]=[];
 if(/<\/?[a-z!][^>]*>|javascript\s*:|data\s*:\s*text\/html/i.test(text))findings.push('Remove markup, embedded code, and active content. Submissions use plain text.');
 if(/https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(text))findings.push('Remove external links and email addresses. Cite sources by title and locator, and keep personal contact details private.');
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069\u200b\ufeff]/u.test(text))findings.push('Remove hidden control characters.');
 return findings;
}
export function safeText(text:string){const findings=safetyFindings(text);if(findings.length)throw new InputError(findings.join(' '));return text;}
export async function loadKJVBook(id:string):Promise<string[][]>{
 const {env}=await getCloudflareContext({async:true});const assets=(env as unknown as {ASSETS?:{fetch:(request:Request)=>Promise<Response>}}).ASSETS;
 if(!assets)throw Error('Canonical text unavailable');
 // IDs originate only in the bundled canonical index, never in a user-supplied URL.
 const result=await assets.fetch(new Request(`https://canonical.internal/scripture/${id}.json`));if(!result.ok)throw Error('Canonical text unavailable');return result.json();
}
const normalized=(s:string)=>s.replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').trim();
export async function auditPaper(input:{title:string;abstract:string;body:string;author:string;milestoneId:string;evidence:Evidence[]},loader=loadKJVBook){
 const findings=safetyFindings([input.title,input.abstract,input.body,input.author,...input.evidence.flatMap(e=>[e.reference,e.quotation,e.explanation])].join('\n'));
 const words=input.body.trim().split(/\s+/u).filter(Boolean).length;
 const minimum=findMilestone(input.milestoneId)?.minimumWords||1800;
 if(input.abstract.trim().split(/\s+/).length<30)findings.push("Provide an abstract of at least 30 words stating the question, method, and conclusion.");
 if(words<minimum)findings.push(`Develop the manuscript to at least ${minimum.toLocaleString('en-US')} words; the present draft has ${words.toLocaleString('en-US')}. Length alone never demonstrates quality.`);
 for(const heading of manuscriptHeadings)if(!input.body.split('\n').some(l=>l.trim().toLowerCase().replace(/^#+\s*/,'').replace(/:$/,'')===heading.toLowerCase()))findings.push(`Include a separate “${heading}” section.`);
 if(input.evidence.length<6)findings.push('Supply at least six distinct KJV evidence entries, with exact complete verses and a contextual explanation.');
 if(input.milestoneId==="synthesis")for(const book of ["genesis","john","romans"])if(!input.evidence.some(e=>parseReference(e.reference)?.book.id===book))findings.push(`The synthesis evidence ledger must include a passage from ${book[0].toUpperCase()+book.slice(1)}.`);
 const seen=new Set<string>(),cache=new Map<string,Promise<string[][]>>();
 for(const [i,e]of input.evidence.entries()){
  const label=`Evidence ${i+1}`;const r=parseReference(e.reference);
  if(!r||r.end===undefined||r.start<1||r.end<r.start||r.end-r.start>14){findings.push(`${label}: use a real book, chapter, and explicit verse or span of up to fifteen verses.`);continue;}
  const key=`${r.book.id}:${r.chapter}:${r.start}-${r.end}`;if(seen.has(key))findings.push(`${label}: repeated reference; use distinct evidence.`);seen.add(key);
  if(!cache.has(r.book.id))cache.set(r.book.id,loader(r.book.id));const book=await cache.get(r.book.id)!;const chapter=book[r.chapter-1];
  if(!chapter||!chapter[r.end-1]){findings.push(`${label}: the stated verse range does not exist.`);continue;}
  const expected=chapter.slice(r.start-1,r.end).join(' ');
  if(normalized(e.quotation)!==normalized(expected))findings.push(`${label}: the quotation does not exactly match the complete KJV verse range. Keep paraphrase and explanation in the explanation field.`);
  if(e.explanation.trim().split(/\s+/).length<25)findings.push(`${label}: explain the passage’s context and relevance in at least 25 words.`);
 }
 return {passed:findings.length===0,findings,words,verifiedEntries:findings.length?undefined:input.evidence.length};
}
