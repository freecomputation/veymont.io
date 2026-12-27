'use client';
import {useState,type FormEvent} from 'react';
import {request} from './remote';
export function ReportButton({kind,id}:{kind:'lounge'|'discussion'|'paper';id:string}){
 const [open,setOpen]=useState(false),[reason,setReason]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);try{await request('/api/lounge',{action:'report',targetKind:kind,targetId:id,reason});setMessage('Report sent privately to the review desk.');setOpen(false);}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}
 return <div className="report-control">{!open&&<button className="text-button" onClick={()=>setOpen(true)}>Report</button>}{open&&<form onSubmit={submit}><label>What should a reviewer examine?<textarea value={reason} onChange={e=>setReason(e.target.value)} minLength={15} maxLength={1200} required rows={3}/></label><div className="form-actions"><button className="school-button outline" disabled={busy}>Send private report</button><button type="button" className="text-button" onClick={()=>setOpen(false)}>Cancel</button></div></form>}{message&&<p role="status">{message}</p>}</div>;
}
