import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const books=JSON.parse(readFileSync('public/scripture/index.json','utf8'));
const words=new Map(),imports=[],names=[],lengths={};let ordinal=0,wordCount=0;const hash=createHash('sha256');
for(const [i,b] of books.entries()){
 const bytes=readFileSync(`public/scripture/${b.id}.json`);hash.update(b.id+'\n');hash.update(bytes);
 const chapters=JSON.parse(bytes);if(chapters.length!==b.chapters)throw Error(`Chapter count: ${b.name}`);
 imports.push(`import b${i} from '../../public/scripture/${b.id}.json';`);names.push(`${JSON.stringify(b.id)}:b${i}`);lengths[b.id]=chapters.map(c=>c.length);
 for(const chapter of chapters)for(const text of chapter){if(typeof text!=='string'||!text.trim())throw Error('Missing verse');
  const tokens=text.toLowerCase().replace(/[’]/g,"'").match(/[a-z]+(?:'[a-z]+)*/g)||[];
  for(const word of tokens){let p=words.get(word);if(!p)words.set(word,p={count:0,verses:[]});p.count++;wordCount++;if(p.verses.at(-1)!==ordinal)p.verses.push(ordinal);}ordinal++;
 }
}
if(ordinal!==31102||books.length!==66)throw Error(`Unexpected corpus: ${ordinal} verses`);
mkdirSync('lib/institution',{recursive:true});mkdirSync('public/research',{recursive:true});
writeFileSync('lib/institution/corpus.generated.ts',imports.join('\n')+'\nexport const corpus:Record<string,string[][]>={'+names.join(',')+'};\n');
writeFileSync('lib/institution/postings.generated.json',JSON.stringify(Object.fromEntries(words)));
writeFileSync('public/research/corpus-manifest.json',JSON.stringify({schema:'veymont.kjv-corpus/1',edition:'Veymont KJV reference transcription',books:66,chapters:1189,verses:ordinal,words:wordCount,uniqueWords:words.size,sha256:hash.digest('hex'),source:'https://github.com/aruljohn/Bible-kjv',sourceRetrieved:'2026-09-13',normalization:'Lowercase English tokens; apostrophes within words retained; punctuation ignored. Hyphenated words are separate tokens. Verse text is unchanged.',verseLengths:lengths},null,2)+'\n');
console.log(`${ordinal} verses; ${wordCount} tokens; ${words.size} distinct English forms indexed.`);
