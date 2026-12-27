"use client";
import {useCallback,useEffect,useRef,useState} from 'react';
export async function request(url:string,data:Record<string,unknown>){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const value=await r.json();if(!r.ok)throw Error(value.error||'Please try again.');return value;}
export function useSchoolRemote<T>(url:string,interval=0){
 const [state,setState]=useState<{url:string;data:T|null;error:string;loading:boolean}>({url:'',data:null,error:'',loading:true}),sequence=useRef(0);
 const reload=useCallback(async()=>{const id=++sequence.current,r=await fetch(url,{cache:'no-store'}),value=await r.json();if(!r.ok)throw Error(value.error||'Please try again.');if(id===sequence.current)setState({url,data:value,error:'',loading:false});},[url]);
 useEffect(()=>{const counter=sequence;const controller=new AbortController();const run=async()=>{const id=++sequence.current;try{const r=await fetch(url,{signal:controller.signal,cache:'no-store'}),value=await r.json();if(!r.ok)throw Error(value.error||'Please try again.');if(!controller.signal.aborted&&id===sequence.current)setState({url,data:value,error:'',loading:false});}catch(e){if(!controller.signal.aborted&&id===sequence.current)setState({url,data:null,error:(e as Error).message,loading:false});}};void run();const timer=interval?setInterval(()=>{if(document.visibilityState==='visible')void run();},interval):null;return()=>{controller.abort();counter.current++;if(timer)clearInterval(timer);};},[url,interval]);
 return {...(state.url===url?state:{data:null,error:'',loading:true}),reload};
}
