import {pageOffset} from './pagination';
import books from '../../public/scripture/index.json';
import {corpus} from './corpus.generated';
import postings from './postings.generated.json';
export {books,corpus};
export type Verse={id:string;ordinal:number;book:string;bookName:string;bookNumber:number;chapter:number;verse:number;text:string;reference:string;url:string};
export const tokens=(s:string)=>s.toLowerCase().replace(/[’]/g,"'").match(/[a-z]+(?:'[a-z]+)*/g)||[];
export const verses:Verse[]=books.flatMap((book,i)=>corpus[book.id].flatMap((chapter,c)=>chapter.map((text,v)=>({id:`KJV.${String(i+1).padStart(2,'0')}.${String(c+1).padStart(3,'0')}.${String(v+1).padStart(3,'0')}`,ordinal:0,book:book.id,bookName:book.name,bookNumber:i+1,chapter:c+1,verse:v+1,text,reference:`${book.name} ${c+1}:${v+1}`,url:`/scripture/${book.id}/${c+1}/${v+1}`}))));
const byId=new Map<string,Verse>();for(const [i,v] of verses.entries()){v.ordinal=i;byId.set(v.id,v);}
export function verseAt(book:string,chapter:number,verse:number){return verses.find(v=>v.book===book&&v.chapter===chapter&&v.verse===verse);}
export function resolveVerse(value:string){return byId.get(value)||parsePassage(value)?.[0];}
export function parsePassage(value:string):Verse[]|null{
 const match=value.trim().replace(/–/g,'-').match(/^(.*?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);if(!match)return null;
 const name=match[1].toLowerCase(),book=books.find(b=>b.name.toLowerCase()===name||b.id===name||(name==='psalm'&&b.id==='psalms'));if(!book)return null;
 const chapter=Number(match[2]),start=Number(match[3]||1),end=Number(match[4]||match[3]||corpus[book.id][chapter-1]?.length);
 if(!Number.isInteger(chapter)||!corpus[book.id][chapter-1]||start<1||end<start||end>corpus[book.id][chapter-1].length)return null;
 return verses.filter(v=>v.book===book.id&&v.chapter===chapter&&v.verse>=start&&v.verse<=end);
}
type Posting={count:number;verses:number[]};const index=postings as Record<string,Posting>;
export function concordance(prefix='',sort='frequency',offset=0,limit=100){const rows=Object.entries(index).filter(([w])=>w.startsWith(prefix.toLowerCase())).map(([word,p])=>({word,count:p.count,verseCount:p.verses.length,first:verses[p.verses[0]].reference,last:verses[p.verses.at(-1)!].reference}));rows.sort(sort==='alphabetical'?(a,b)=>a.word.localeCompare(b.word):(a,b)=>b.count-a.count||a.word.localeCompare(b.word));offset=pageOffset(offset,rows.length,limit);return {total:rows.length,offset,items:rows.slice(offset,offset+limit)};}
export const speakerAnnotations=[{speaker:'Jesus',references:['John 3:3','John 3:5-8','John 3:10-12'],basis:'John explicitly introduces these speeches with “Jesus answered”. Coverage is limited to these indexed passages; John 3:16 is not assigned.'},{speaker:'Nicodemus',references:['John 3:2','John 3:4','John 3:9'],basis:'John explicitly names Nicodemus as the speaker.'}];
type Node={kind:'term';words:string[]}|{kind:'not';child:Node}|{kind:'and'|'or'|'near';left:Node;right:Node;distance?:number};
export class SearchError extends Error{}
function parseQuery(input:string):Node{
 if(input.length>300)throw new SearchError('Use a query of 300 characters or fewer.');
 const s=input.replace(/(?<=[A-Za-z])-(?=[A-Za-z])/g,' ').replace(/\bNEAR\s+("[^"]+"|[\w']+)\s+within\s+(\d+)\s+words\b/gi,'NEAR/$2 $1');
 const parts=s.match(/"[^"]*"|\(|\)|\bNEAR(?:\/\d+)?\b|\bAND\b|\bOR\b|\bNOT\b|-|[^\s()"-]+/g)||[];
 if((s.match(/"/g)||[]).length%2)throw new SearchError('Close the quotation marks around your phrase.');
 if(parts.length>60)throw new SearchError('Use no more than 60 query terms and operators.');let i=0;
 const primary=():Node=>{const t=parts[i++];if(!t)throw new SearchError('A search term is missing.');if(t==='NOT'||t==='-')return {kind:'not',child:primary()};if(t==='('){const n=or();if(parts[i++]!==')')throw new SearchError('Close the parentheses in your query.');return n;}if(['AND','OR',')'].includes(t)||t.startsWith('NEAR'))throw new SearchError(`Unexpected operator: ${t}`);const words=tokens(t);if(!words.length)throw new SearchError('Search for an English word or phrase.');return {kind:'term',words};};
 const near=():Node=>{let n=primary();while(parts[i]?.startsWith('NEAR')){const distance=Number(parts[i++].split('/')[1]||5);if(distance<0||distance>100)throw new SearchError('NEAR distance must be from 0 to 100 intervening words.');const right=primary();if(n.kind!=='term'||right.kind!=='term')throw new SearchError('Use NEAR between two words or quoted phrases.');n={kind:'near',left:n,right,distance};}return n;};
 const and=():Node=>{let n=near();while(i<parts.length&&!['OR',')'].includes(parts[i])){if(parts[i]==='AND')i++;n={kind:'and',left:n,right:near()};}return n;};
 const or=():Node=>{let n=and();while(parts[i]==='OR'){i++;n={kind:'or',left:n,right:and()};}return n;};
 const ast=or();if(i!==parts.length)throw new SearchError('Unexpected closing parenthesis.');return ast;
}
function spans(words:string[],phrase:string[]){const out:[number,number][]=[];for(let i=0;i<=words.length-phrase.length;i++)if(phrase.every((w,j)=>words[i+j]===w))out.push([i,i+phrase.length-1]);return out;}
function evaluate(ast:Node,scope:Set<number>):Set<number>{
 if(ast.kind==='term'){const lists=ast.words.map(w=>index[w]?.verses||[]);if(lists.some(l=>!l.length))return new Set();const candidates=lists.reduce((a,b)=>a.length<b.length?a:b).filter(i=>scope.has(i));return new Set(ast.words.length===1?candidates:candidates.filter(i=>spans(tokens(verses[i].text),ast.words).length));}
 if(ast.kind==='not'){const excluded=evaluate(ast.child,scope);return new Set([...scope].filter(i=>!excluded.has(i)));}
 const left=evaluate(ast.left,scope),right=evaluate(ast.right,scope);
 if(ast.kind==='or')return new Set([...left,...right]);
 const common=[...left].filter(i=>right.has(i));if(ast.kind==='and')return new Set(common);
 return new Set(common.filter(i=>{const words=tokens(verses[i].text);const a=spans(words,(ast.left as Extract<Node,{kind:'term'}>).words),b=spans(words,(ast.right as Extract<Node,{kind:'term'}>).words);return a.some(x=>b.some(y=>(x[1]<y[0]||y[1]<x[0])&&Math.max(y[0]-x[1]-1,x[0]-y[1]-1)<=(ast.distance||0)));}));
}
export type SearchOptions={testament?:string;from?:string;to?:string;speaker?:string;offset?:number;limit?:number;order?:string};
export function searchScripture(query:string,options:SearchOptions={}){
 const start=options.from?books.findIndex(b=>b.id===options.from):0,end=options.to?books.findIndex(b=>b.id===options.to):65;
 if(start<0||end<0||start>end)throw new SearchError('Choose a valid book range in canonical order.');
 if(options.testament&&!['all','ot','nt'].includes(options.testament))throw new SearchError('Unknown testament filter.');
 const annotation=options.speaker?speakerAnnotations.find(s=>s.speaker===options.speaker):null;if(options.speaker&&!annotation)throw new SearchError('No attested speaker index exists for this selection.');
 const speakerIds=annotation?new Set(annotation.references.flatMap(r=>parsePassage(r)!.map(v=>v.ordinal))):null;
 const scope=new Set(verses.filter(v=>v.bookNumber>=start+1&&v.bookNumber<=end+1&&(options.testament!=='ot'||v.bookNumber<=39)&&(options.testament!=='nt'||v.bookNumber>39)&&(!speakerIds||speakerIds.has(v.ordinal))).map(v=>v.ordinal));
 const passage=parsePassage(query);const matches=passage?passage.filter(v=>scope.has(v.ordinal)).map(v=>v.ordinal):query.trim()?[...evaluate(parseQuery(query),scope)].sort((a,b)=>a-b):[];
 const frequencies=books.map(b=>({book:b.id,name:b.name,count:0}));for(const id of matches)frequencies[verses[id].bookNumber-1].count++;
 let occurrences:number|null=null;const ast=!passage&&query.trim()?parseQuery(query):null;if(ast?.kind==='term')occurrences=matches.reduce((n,i)=>n+spans(tokens(verses[i].text),ast.words).length,0);
 const ordered=options.order==='last'?[...matches].reverse():matches;const limit=options.limit||40,offset=pageOffset(options.offset,matches.length,limit);
 return {query,total:matches.length,occurrences,offset,limit,first:matches.length?verses[matches[0]]:null,last:matches.length?verses[matches.at(-1)!]:null,books:frequencies.filter(b=>b.count),speakerCoverage:annotation?.basis||null,items:ordered.slice(offset,offset+limit).map(i=>verses[i])};
}
