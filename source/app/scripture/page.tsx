import {books} from "@/lib/school/references";
import {ScriptureReader} from "@/components/school/scripture";
export const metadata={title:"Scripture Archive · The Authorized King James Version"};
export default async function Page({searchParams}:{searchParams:Promise<{book?:string;chapter?:string;verse?:string}>}){const p=await searchParams;const book=books.find(b=>b.id===p.book)||books[0];const chapter=Math.min(book.chapters,Math.max(1,Number(p.chapter)||1));return <ScriptureReader key={`${book.id}-${chapter}-${p.verse}`} initialBook={book.id} initialChapter={chapter} initialVerse={Number(p.verse)||0}/>;}
