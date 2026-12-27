import {getSchoolUser} from '@/lib/school/auth';
import type {SchoolDB} from '@/lib/school/database';
export class InputError extends Error {constructor(message:string,public status=400){super(message);}}
export function response(data:unknown,status=200){return Response.json(data,{status,headers:{'Cache-Control':'no-store'}});}
export function string(value:unknown,min:number,max:number,label:string){if(typeof value!=='string'||value.trim().length<min||value.length>max)throw new InputError(`${label} must contain ${min}–${max} characters.`);return value.trim();}
export function identifier(value:unknown){const id=string(value,36,36,'Identifier');if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw new InputError('Invalid identifier.');return id;}
export function fail(error:unknown){if(error instanceof InputError)return response({error:error.message},error.status);console.error('school_request_failed',error instanceof Error?error.name:'unknown');return response({error:'School records are temporarily unavailable. Keep your work open and try again.'},503);}
export async function user(){const u=await getSchoolUser();if(!u)throw new InputError('Sign in to your free Veymont account.',401);return u;}
export async function json(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)throw new InputError('Please submit from this school.',403);
 if(!req.headers.get('content-type')?.startsWith('application/json'))throw new InputError('Use a JSON request.',415);
 const reader=req.body?.getReader();if(!reader)throw new InputError('A request body is required.');let size=0;const parts:Uint8Array[]=[];
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>131072){await reader.cancel();throw new InputError('This submission is too long.',413);}parts.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
 let result;try{result=JSON.parse(new TextDecoder().decode(bytes));}catch{throw new InputError('The submission could not be read.');}
 if(!result||Array.isArray(result)||typeof result!=='object')throw new InputError('The submission could not be read.');return result as Record<string,unknown>;
}
export async function limit(db:SchoolDB,key:string,maximum:number,interval:number){
 const now=Date.now();const row=await db.prepare('INSERT INTO school_auth_limits (key,attempts,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE attempts+1 END,expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts').bind(key,now+interval,now,now).first<{attempts:number}>();
 if(!row||row.attempts>maximum)throw new InputError('Please wait before submitting more work.',429);
}
