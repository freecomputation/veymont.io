"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import {usePathname} from "next/navigation";
import {SchoolTools} from "./webmcp";
export type Progress={lesson_id:string;completed_at:number|null;note:string;review_due:number|null;review_count:number};
export type Attempt={id:string;course_id:string;score:number;created_at:number;version:string};
type RecordState={progress:Progress[];attempts:Attempt[];loading:boolean;error:string;refresh:()=>Promise<void>;signedIn:boolean};
const Context=createContext<RecordState>({progress:[],attempts:[],loading:true,error:"",refresh:async()=>{},signedIn:false});
export async function schoolRequest(data:Record<string,unknown>){const response=await fetch("/api/school",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const result=await response.json();if(!response.ok)throw new Error(result.error||"Your work could not be saved. Please try again.");return result;}
export function SchoolProvider({children,signedIn}:{children:ReactNode;signedIn:boolean}){
 const [record,setRecord]=useState<{progress:Progress[];attempts:Attempt[]}>({progress:[],attempts:[]});const [loading,setLoading]=useState(signedIn);const [error,setError]=useState("");
 const refresh=useCallback(async()=>{if(!signedIn)return;try{const r=await fetch("/api/school?kind=record");const value=await r.json();if(!r.ok)throw new Error(value.error);setRecord(value);setError("");}catch(e){setError((e as Error).message);}finally{setLoading(false);}},[signedIn]);
 useEffect(()=>{if(!signedIn)return;const controller=new AbortController();void(async()=>{try{const r=await fetch('/api/school?kind=record',{signal:controller.signal}),value=await r.json();if(!r.ok)throw new Error(value.error);if(!controller.signal.aborted){setRecord(value);setError('');}}catch(e){if(!controller.signal.aborted)setError((e as Error).message);}finally{if(!controller.signal.aborted)setLoading(false);}})();return()=>controller.abort();},[signedIn]);
 return <Context.Provider value={{...record,loading,error,refresh,signedIn}}><SchoolTools/>{children}</Context.Provider>;
}
export function useSchool(){return useContext(Context);}
export function RecordNotice(){const pathname=usePathname();const {error,signedIn,refresh}=useSchool();return !signedIn?<p className="school-notice"><a href={`/sign-in?return_to=${encodeURIComponent(pathname === "/study" ? "/study?archive=1" : pathname)}`}>Sign in</a> to update your previous study record. For notes without an account, use <a href="/notebook">My Notebook</a>.</p>:error?<div className="school-notice" role="alert">{error} <button className="text-button" onClick={()=>void refresh()}>Try again</button></div>:null;}
