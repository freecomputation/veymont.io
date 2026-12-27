import 'server-only';
import {cookies} from 'next/headers';
import {getCloudflareContext} from '@opennextjs/cloudflare';
import {digest,sessionCookie} from './auth';
import type {SchoolDB} from './database';
export const stepUpMilliseconds=10*60*1000;
export type StaffFactor={user_id:string;secret:string|null;pending_secret:string|null;pending_expires:number;version:number;last_step:number;recovery_hash:string|null;active:number};
export async function staffKey(){const {env}=await getCloudflareContext({async:true});const key=(env as unknown as {VEYMONT_STAFF_MFA_KEY?:string}).VEYMONT_STAFF_MFA_KEY;if(!key||!/^[a-f0-9]{64}$/i.test(key))throw new Error('Staff security configuration unavailable');return key;}
export async function sessionHash(){const token=(await cookies()).get(sessionCookie)?.value;return token&&/^[a-f0-9]{64}$/.test(token)?digest(token):null;}
export async function staffStepUpValid(db:SchoolDB,userId:string){
 const hash=await sessionHash();if(!hash)return false;const now=Date.now();
 const r=await db.prepare('SELECT s.token_hash FROM school_sessions s JOIN school_accounts a ON a.user_id=s.user_id AND a.credential_version=s.credential_version JOIN school_staff_factors f ON f.user_id=a.user_id AND f.active=1 AND f.version=s.mfa_version JOIN school_reviewers r ON r.user_id=a.user_id WHERE s.token_hash=? AND s.user_id=? AND s.expires_at>? AND s.password_verified_at>? AND s.password_verified_at<=? AND s.mfa_verified_at>? AND s.mfa_verified_at<=?').bind(hash,userId,now,now-stepUpMilliseconds,now,now-stepUpMilliseconds,now).first();
 return !!r;
}
/** A consumed operational grant binds to an already-verified account, never a new username. */
export async function applyConfiguredOwnerGrant(db:SchoolDB){
 const {env}=await getCloudflareContext({async:true}),value=(env as unknown as {VEYMONT_OWNER_GRANT?:string}).VEYMONT_OWNER_GRANT;if(!value)return;
 let grant:{id:string;userId:string;createdAt:number};try{grant=JSON.parse(value);}catch{throw new Error('Invalid owner grant');}
 if(!/^[a-zA-Z0-9-]{8,100}$/.test(grant.id)||!/^.{1,100}$/.test(grant.userId)||!Number.isSafeInteger(grant.createdAt))throw new Error('Invalid owner grant');
 if(await db.prepare('SELECT grant_id FROM school_owner_grants WHERE grant_id=?').bind(grant.id).first())return;
 await db.batch([
  db.prepare("INSERT INTO school_reviewers(user_id,role,created_at) SELECT user_id,'owner',? FROM school_accounts WHERE user_id=? AND created_at=? AND NOT EXISTS(SELECT 1 FROM school_owner_grants WHERE grant_id=?) ON CONFLICT(user_id) DO UPDATE SET role='owner'").bind(Date.now(),grant.userId,grant.createdAt,grant.id),
  db.prepare("INSERT INTO school_owner_grants(grant_id,user_id,applied_at) SELECT ?,a.user_id,? FROM school_accounts a JOIN school_reviewers r ON r.user_id=a.user_id AND r.role='owner' WHERE a.user_id=? AND a.created_at=? ON CONFLICT DO NOTHING").bind(grant.id,Date.now(),grant.userId,grant.createdAt),
 ]);
}
