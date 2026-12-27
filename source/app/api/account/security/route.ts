import {schoolDB} from '@/lib/school/database';
import {json,user,response,fail,InputError,limit} from '@/lib/school/http';
import {digest,secret,verifyPassword,findAccount,hashPassword,clearSessionCookie} from '@/lib/school/auth';
import {reviewerRole} from '@/lib/school/review-access';
import {sessionHash,staffKey,staffStepUpValid,type StaffFactor} from '@/lib/school/staff-security';
import {newFactor,sealFactor,openFactor,matchedStep} from '@/lib/school/mfa-crypto';
export const dynamic='force-dynamic';
export async function GET(){try{
 const u=await user(),db=await schoolDB(),hash=await sessionHash(),role=await reviewerRole(db,u.userId);
 const factor=await db.prepare('SELECT active FROM school_staff_factors WHERE user_id=?').bind(u.userId).first<{active:number}>();
 const sessions=await db.prepare('SELECT token_hash,created_at,expires_at,device_label FROM school_sessions WHERE user_id=? AND expires_at>? ORDER BY created_at DESC LIMIT 100').bind(u.userId,Date.now()).all<{token_hash:string;created_at:number;expires_at:number;device_label:string}>();
 return response({role,enrolled:!!factor?.active,verified:role?await staffStepUpValid(db,u.userId):false,sessions:sessions.results.map(s=>({id:digest('session-id:'+s.token_hash),createdAt:s.created_at,expiresAt:s.expires_at,label:s.device_label,current:s.token_hash===hash}))});
 }catch(e){return fail(e);}}
export async function POST(req:Request){try{
 const data=await json(req),u=await user(),db=await schoolDB(),hash=await sessionHash(),now=Date.now();
 if(!hash)throw new InputError('Sign in again.',401);
 await limit(db,'account-security:'+u.userId,20,900000);
 const account=await findAccount(db,u.username);
 if(!account||typeof data.password!=='string'||data.password.length>256||!await verifyPassword(data.password,account.password_hash))throw new InputError('Check your current password.',401);
 const role=await reviewerRole(db,u.userId),factor=await db.prepare('SELECT * FROM school_staff_factors WHERE user_id=?').bind(u.userId).first<StaffFactor>();
 const sessionCondition='token_hash=? AND user_id=? AND credential_version=(SELECT credential_version FROM school_accounts WHERE user_id=?) AND expires_at>?';
 const current=await db.prepare('SELECT token_hash FROM school_sessions WHERE '+sessionCondition).bind(hash,u.userId,u.userId,now).first();if(!current)throw new InputError('Your session changed. Sign in again.',401);
 if(data.action==='enroll'){
  if(!role)throw new InputError('Authenticator enrollment is for appointed staff.',403);
  if(factor?.active)throw new InputError('An authenticator is already enrolled. Verify it or use your staff recovery code.',409);
  const version=(factor?.version||0)+1,key=await staffKey(),shared=newFactor(),sealed=sealFactor(shared,key,u.userId,version);
  const result=await db.prepare('INSERT INTO school_staff_factors(user_id,pending_secret,pending_expires,version) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET pending_secret=excluded.pending_secret,pending_expires=excluded.pending_expires,version=excluded.version WHERE active=0').bind(u.userId,sealed,now+600000,version).run();
  if(!result.meta.changes)throw new InputError('Enrollment changed. Refresh and try again.',409);
  return response({secret:shared,uri:'otpauth://totp/'+encodeURIComponent('Veymont:'+u.username)+'?secret='+shared+'&issuer=Veymont&algorithm=SHA1&digits=6&period=30',expiresAt:now+600000});
 }
 if(data.action==='confirm'){
  if(!role||!factor||factor.active||!factor.pending_secret||factor.pending_expires<=now)throw new InputError('Start a new authenticator enrollment.',409);
  const shared=openFactor(factor.pending_secret,await staffKey(),u.userId,factor.version),step=matchedStep(shared,data.code,now,-1);if(step===null)throw new InputError('Check the six-digit authenticator code.',401);
  const recoveryCode=secret(),result=await db.prepare('UPDATE school_staff_factors SET secret=pending_secret,pending_secret=NULL,pending_expires=0,active=1,last_step=?,recovery_hash=? WHERE user_id=? AND version=? AND pending_secret=? AND active=0 AND pending_expires>?').bind(step,digest(recoveryCode),u.userId,factor.version,factor.pending_secret,now).run();
  if(!result.meta.changes)throw new InputError('Enrollment changed. Refresh and try again.',409);
  await db.prepare('UPDATE school_sessions SET password_verified_at=?,mfa_verified_at=?,mfa_version=? WHERE '+sessionCondition).bind(now,now,factor.version,hash,u.userId,u.userId,now).run();
  return response({enrolled:true,recoveryCode});
 }
 if(data.action==='verify'){
  if(!role||!factor?.active||!factor.secret)throw new InputError('Enroll your authenticator first.',403);
  const step=matchedStep(openFactor(factor.secret,await staffKey(),u.userId,factor.version),data.code,now,factor.last_step);if(step===null)throw new InputError('Check your code. A code already used cannot be replayed; wait for the next one.',401);
  const result=await db.prepare('UPDATE school_staff_factors SET last_step=? WHERE user_id=? AND version=? AND active=1 AND last_step<?').bind(step,u.userId,factor.version,step).run();if(!result.meta.changes)throw new InputError('That authenticator code was already used.',409);
  const session=await db.prepare('UPDATE school_sessions SET password_verified_at=?,mfa_verified_at=?,mfa_version=? WHERE '+sessionCondition+' AND EXISTS(SELECT 1 FROM school_staff_factors WHERE user_id=? AND active=1 AND version=? AND last_step=?)').bind(now,now,factor.version,hash,u.userId,u.userId,now,u.userId,factor.version,step).run();if(!session.meta.changes)throw new InputError('Your session changed. Sign in again.',401);
  return response({verified:true,expiresAt:now+600000});
 }
 if(data.action==='recover-factor'){
  const code=typeof data.recoveryCode==='string'?data.recoveryCode.replace(/[\s-]/g,'').toLowerCase():'';
  if(!factor?.active||!/^[a-f0-9]{64}$/.test(code)||digest(code)!==factor.recovery_hash)throw new InputError('Check your staff recovery code.',401);
  const result=await db.prepare('UPDATE school_staff_factors SET secret=NULL,pending_secret=NULL,pending_expires=0,active=0,recovery_hash=NULL,version=version+1,last_step=-1 WHERE user_id=? AND recovery_hash=? AND version=?').bind(u.userId,digest(code),factor.version).run();if(!result.meta.changes)throw new InputError('That recovery code has already been used.',409);
  await db.prepare('DELETE FROM school_sessions WHERE user_id=?').bind(u.userId).run();await clearSessionCookie();return response({signedOut:true,reenrollmentRequired:true});
 }
 if(role&&factor?.active&&!await staffStepUpValid(db,u.userId))throw new InputError('Verify your authenticator before changing account security.',403);
 if(data.action==='revoke-session'){
  const rows=await db.prepare('SELECT token_hash FROM school_sessions WHERE user_id=?').bind(u.userId).all<{token_hash:string}>();const target=rows.results.find(s=>digest('session-id:'+s.token_hash)===data.sessionId);if(!target)throw new InputError('Session not found.',404);
  await db.prepare('DELETE FROM school_sessions WHERE token_hash=? AND user_id=?').bind(target.token_hash,u.userId).run();if(target.token_hash===hash)await clearSessionCookie();return response({revoked:true,signedOut:target.token_hash===hash});
 }
 if(data.action==='revoke-others'){await db.prepare('DELETE FROM school_sessions WHERE user_id=? AND token_hash<>?').bind(u.userId,hash).run();return response({revoked:true});}
 if(data.action==='change-password'){
  const pass=data.newPassword;if(typeof pass!=='string'||[...pass].length<15||[...pass].length>128||pass.length>256)throw new InputError('Choose a new password of 15–128 characters.');
  const encoded=await hashPassword(pass),result=await db.prepare('UPDATE school_accounts SET password_hash=?,credential_version=credential_version+1 WHERE user_id=? AND credential_version=? AND password_hash=?').bind(encoded,u.userId,account.credential_version,account.password_hash).run();if(!result.meta.changes)throw new InputError('Your password changed. Sign in again.',409);
  await db.prepare('DELETE FROM school_sessions WHERE user_id=?').bind(u.userId).run();await clearSessionCookie();return response({signedOut:true,changed:true});
 }
 if(data.action==='export'){
  // Pull one bounded page at a time; the Worker never holds the full account export.
  const tables=['research_desk','school_progress','school_exams','school_papers','school_discussion','school_lounge_messages','school_appreciations','school_reports'];
  async function* chunks(){
   yield JSON.stringify({schema:'veymont.account-export/1',exportedAt:new Date(now).toISOString(),account:{username:u.username,displayName:u.displayName}}).slice(0,-1)+',"records":{';
   for(const [i,table] of [...tables,'revisions'].entries()){
    yield (i?',':'')+JSON.stringify(table)+':[';let cursor=0,first=true;
    for(;;){
     const query=table==='revisions'?'SELECT r.rowid AS _cursor,r.* FROM school_revisions r JOIN school_papers p ON p.id=r.paper_id WHERE p.user_id=? AND r.rowid>? ORDER BY r.rowid LIMIT 25':'SELECT rowid AS _cursor,* FROM '+table+' WHERE user_id=? AND rowid>? ORDER BY rowid LIMIT 25';
     const rows=(await db.prepare(query).bind(u.userId,cursor).all<Record<string,unknown>&{_cursor:number}>()).results;if(!rows.length)break;
     for(const row of rows){cursor=row._cursor;const value:Record<string,unknown>={...row};delete value._cursor;yield (first?'':',')+JSON.stringify(value);first=false;}
    }
    yield ']';
   }
   yield '}}';
  }
  const iterator=chunks(),encoder=new TextEncoder();
  return new Response(new ReadableStream({async pull(controller){try{const next=await iterator.next();if(next.done)controller.close();else controller.enqueue(encoder.encode(next.value));}catch(e){controller.error(e);}},async cancel(){await iterator.return();}}),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Content-Disposition':'attachment; filename="veymont-account-export.json"'}});
 }
 if(data.action==='delete-account'){
  if(data.confirmUsername!==u.username)throw new InputError('Enter your exact username to confirm deletion.');
  if(role==='owner'){const count=await db.prepare("SELECT count(*) AS count FROM school_reviewers WHERE role='owner'").first<{count:number}>();if((count?.count||0)<=1)throw new InputError('Appoint another owner before deleting the last owner account.',409);}
  // Public attribution and editorial history remain; erase private writing and account credentials.
  const tombstone='deleted:'+crypto.randomUUID();
  const statements=[db.prepare("UPDATE school_accounts SET credential_version=CASE WHEN credential_version=? AND EXISTS(SELECT 1 FROM school_sessions WHERE token_hash=? AND user_id=school_accounts.user_id AND expires_at>?) AND (NOT EXISTS(SELECT 1 FROM school_reviewers WHERE user_id=school_accounts.user_id AND role='owner') OR (SELECT count(*) FROM school_reviewers WHERE role='owner')>1) THEN credential_version ELSE NULL END WHERE user_id=?").bind(account.credential_version,hash,now,u.userId)];
  for(const table of ['research_desk','school_progress','school_exams','school_appreciations','school_reports','school_sessions','school_staff_factors','school_reviewers'])statements.push(db.prepare('DELETE FROM '+table+' WHERE user_id=?').bind(u.userId));
  statements.push(db.prepare("DELETE FROM school_discussion WHERE paper_id IN(SELECT id FROM school_papers WHERE user_id=? AND NOT EXISTS(SELECT 1 FROM school_paper_audits WHERE paper_id=school_papers.id AND status='approved'))").bind(u.userId));
  statements.push(db.prepare("DELETE FROM school_appreciations WHERE paper_id IN(SELECT id FROM school_papers WHERE user_id=? AND NOT EXISTS(SELECT 1 FROM school_paper_audits WHERE paper_id=school_papers.id AND status='approved'))").bind(u.userId));
  statements.push(db.prepare("DELETE FROM school_revisions WHERE paper_id IN(SELECT id FROM school_papers WHERE user_id=?) AND NOT EXISTS(SELECT 1 FROM school_paper_audits a WHERE a.paper_id=school_revisions.paper_id AND a.revision=school_revisions.revision AND a.status='approved')").bind(u.userId));
  statements.push(db.prepare("DELETE FROM school_paper_audits WHERE paper_id IN(SELECT id FROM school_papers WHERE user_id=?) AND status<>'approved'").bind(u.userId));
  statements.push(db.prepare("DELETE FROM school_papers WHERE user_id=? AND NOT EXISTS(SELECT 1 FROM school_paper_audits WHERE paper_id=school_papers.id AND status='approved')").bind(u.userId));
  statements.push(db.prepare("UPDATE school_papers SET title=(SELECT title FROM school_revisions WHERE paper_id=school_papers.id ORDER BY revision DESC LIMIT 1),abstract=(SELECT abstract FROM school_revisions WHERE paper_id=school_papers.id ORDER BY revision DESC LIMIT 1),body=(SELECT body FROM school_revisions WHERE paper_id=school_papers.id ORDER BY revision DESC LIMIT 1),evidence=(SELECT evidence FROM school_revisions WHERE paper_id=school_papers.id ORDER BY revision DESC LIMIT 1),revision=(SELECT max(revision) FROM school_revisions WHERE paper_id=school_papers.id),user_id=? WHERE user_id=?").bind(tombstone,u.userId));
  for(const table of ['school_discussion','school_lounge_messages']){
   statements.push(db.prepare('DELETE FROM '+table+" WHERE user_id=? AND status<>'approved'").bind(u.userId));
   statements.push(db.prepare('UPDATE '+table+' SET user_id=? WHERE user_id=?').bind(tombstone,u.userId));
  }
  for(const [table,column] of [['school_discussion','reviewer_id'],['school_lounge_messages','reviewer_id'],['school_paper_audits','reviewer_id'],['school_release_rounds','reviewer_id'],['research_versions','reviewer_id'],['research_errata','reviewer_id'],['research_records','author_id'],['school_reports','resolved_by'],['school_owner_grants','user_id']])statements.push(db.prepare('UPDATE '+table+' SET '+column+'=? WHERE '+column+'=?').bind(tombstone,u.userId));
  statements.push(db.prepare('DELETE FROM school_accounts WHERE user_id=? AND credential_version=?').bind(u.userId,account.credential_version));
  await db.batch(statements);await clearSessionCookie();return response({deleted:true,signedOut:true});
 }
 throw new InputError('Unknown security action.');
 }catch(e){return fail(e);}}
