import {brotliDecompressSync} from 'node:zlib';
import {Buffer} from 'node:buffer';
import {createHash} from 'node:crypto';
export const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
// The two original byte streams are preserved, including BOMs, notices and line endings.
export function unpackBook(packed,id){
 const buf=brotliDecompressSync(packed,{maxOutputLength:16000000});
 const n=buf.indexOf(10);
 if(n<1||n>131072)throw Error('Invalid book header');
 const record=JSON.parse(buf.subarray(0,n).toString());
 if(record.id!==id||!Number.isSafeInteger(record.bytes)||record.bytes<1)throw Error('Incorrect edition');
 const text=buf.subarray(n+1,n+1+record.bytes),rdf=buf.subarray(n+1+record.bytes);
 if(digest(text)!==record.textSha256||digest(rdf)!==record.rdfSha256)throw Error('Edition verification failed');
 return {record,text,rdf};
}
export function renderBook(packed,id,extra){
 const {record,text}=unpackBook(packed,id);
 const body=(record.encoding==='iso-8859-1'?text.toString('latin1'):new TextDecoder('utf-8',{fatal:true}).decode(text)).replace(/\r\n?/g,'\n');
 const paragraphs=[];
 body.split(/\n[ \t]*\n+/).forEach((p,i)=>{
  if(p.trim())paragraphs.push(extra?p:{id:'p-'+String(i+1).padStart(5,'0'),text:p});
 });
 if(paragraphs.length!==record.paragraphs||extra!==!!record.issued)throw Error('Edition layout mismatch');
 return Buffer.from(JSON.stringify(extra?paragraphs:{record,paragraphs}));
}
