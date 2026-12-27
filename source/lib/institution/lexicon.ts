import {pageOffset} from './pagination';
import greek from '../../public/research/strongs-greek.json';
import hebrew from '../../public/research/strongs-hebrew.json';
export type Lexeme={lemma:string;translit?:string;xlit?:string;pron?:string;derivation?:string;strongs_def?:string;kjv_def?:string};
const entries:Record<string,Lexeme>={...greek,...hebrew};
export function lexeme(id:string){const key=id.toUpperCase().replace(/^([GH])0+(\d)/,'$1$2');return entries[key]?{id:key,...entries[key]}:null;}
export function lexiconSearch(q:string,language:string,offset=0,limit=50,namesOnly=false){const term=q.toLowerCase();const rows=Object.entries(entries).filter(([id,e])=>(language!=='greek'||id[0]==='G')&&(language!=='hebrew'||id[0]==='H')&&(!namesOnly||/^[A-Z][a-z]+/.test(e.kjv_def||'')&&/\b(son|daughter|king|Israelite|city|town|place|mountain|river|wife|father|mother|Levite|priest|man|woman)\b/i.test(e.strongs_def||''))&&(!term||id.toLowerCase()===term||[e.lemma,e.translit,e.xlit,e.kjv_def,e.strongs_def].some(v=>v?.toLowerCase().includes(term))));rows.sort((a,b)=>a[0][0].localeCompare(b[0][0])||Number(a[0].slice(1))-Number(b[0].slice(1)));offset=pageOffset(offset,rows.length,limit);return {total:rows.length,offset,items:rows.slice(offset,offset+limit).map(([id,e])=>({id,...e}))};}

export const lexemeIds=Object.keys(entries);
