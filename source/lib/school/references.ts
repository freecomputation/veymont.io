import books from "@/public/scripture/index.json";
export {books};
export function parseReference(reference:string){
 const match=reference.replace(/–/g,"-").match(/^(.*?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);
 if(!match)return null;const name=match[1].toLowerCase()==="psalm"?"psalms":match[1].toLowerCase();const book=books.find(b=>b.name.toLowerCase()===name);if(!book)return null;
 const chapter=Number(match[2]),start=Number(match[3]||1),end=match[4]?Number(match[4]):match[3]?start:undefined;
 if(chapter<1||chapter>book.chapters)return null;return {book,chapter,start,end};
}
export function referenceHref(reference:string){const r=parseReference(reference);return r?`/scripture?book=${r.book.id}&chapter=${r.chapter}&verse=${r.start}`:"/scripture";}
