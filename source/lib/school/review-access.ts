import 'server-only';
import {getCloudflareContext} from '@opennextjs/cloudflare';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import type {SchoolDB} from '@/lib/school/database';
import {InputError} from './http';
import {applyConfiguredOwnerGrant,staffStepUpValid} from './staff-security';
export async function reviewerRole(db:SchoolDB,userId:string){await applyConfiguredOwnerGrant(db);const role=(await db.prepare('SELECT role FROM school_reviewers WHERE user_id=?').bind(userId).first<{role:string}>())?.role;return role==='owner'||role==='reviewer'?role:null;}
export async function requireReviewer(db:SchoolDB,userId:string){const role=await reviewerRole(db,userId);if(!role)throw new InputError('This desk is restricted to appointed reviewers.',403);if(!await staffStepUpValid(db,userId))throw new InputError('Open My account → Account security to enroll or verify your authenticator. Staff access requires your password and a fresh code every ten minutes.',403);return role;}
export async function claimReviewOwner(db:SchoolDB,userId:string){
 const {env}=await getCloudflareContext({async:true});const owner=(env as unknown as {VEYMONT_REVIEW_OWNER_EMAIL?:string}).VEYMONT_REVIEW_OWNER_EMAIL;
 const trusted=await getChatGPTUser();
 if(!owner||!trusted||trusted.email.toLowerCase()!==owner.toLowerCase())throw new InputError('Verify the site owner identity using the owner access link, then return here while signed in to your Veymont account.',403);
 const result=await db.prepare("INSERT INTO school_reviewers (user_id,role,created_at) SELECT ?,'owner',? WHERE NOT EXISTS (SELECT 1 FROM school_reviewers WHERE role='owner')").bind(userId,Date.now()).run();
 if(!result.meta.changes&&(await reviewerRole(db,userId))!=='owner')throw new InputError('Owner review access has already been connected to a Veymont account.',409);
}
