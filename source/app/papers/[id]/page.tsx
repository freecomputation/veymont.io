import {PaperDetail} from "@/components/school/papers";
import {notFound} from "next/navigation";
export const metadata={title:"Scholarship"};
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{public?:string}>}){const {id}=await params;const query=await searchParams;if(!/^[0-9a-f-]{36}$/i.test(id))notFound();return <PaperDetail key={id+query.public} id={id} publicView={query.public==="1"}/>;}
