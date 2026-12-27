import {schoolDB} from '@/lib/school/database';
import {paperAuditVersion,paperRubric} from '@/lib/school/standards';
import {claimReviewOwner,reviewerRole,requireReviewer} from '@/lib/school/review-access';
import {approvedPaper} from '@/lib/school/scholarship';
import {safeText} from '@/lib/school/audit';
import {InputError,response,string,identifier,fail,user,json} from '@/lib/school/http';
export const dynamic='force-dynamic';
export async function GET(){try{
 const u=await user(),db=await schoolDB(),role=await reviewerRole(db,u.userId);if(!role)return response({role:null});await requireReviewer(db,u.userId);
 const papers=await db.prepare("SELECT p.id,p.title,p.author,p.revision,p.milestone_id,p.user_id,a.status,a.review_month,a.review_note,a.rubric FROM school_papers p JOIN school_paper_audits a ON a.paper_id=p.id AND a.revision=p.revision WHERE a.status IN ('queued','approved_pending_release') ORDER BY a.review_month,p.updated_at LIMIT 100").all<{user_id:string;[key:string]:unknown}>();
 const lounge=await db.prepare("SELECT m.id,m.author,m.room,m.body,m.created_at,m.user_id,p.body AS parent_body,p.author AS parent_author FROM school_lounge_messages m LEFT JOIN school_lounge_messages p ON p.id=m.parent_id AND p.status='approved' WHERE m.status='queued' ORDER BY m.created_at LIMIT 100").all<{user_id:string;[key:string]:unknown}>();
 const discussion=await db.prepare("SELECT d.id,d.author,d.kind,d.body,d.paper_id,d.revision,d.user_id,p.title FROM school_discussion d JOIN school_papers p ON p.id=d.paper_id WHERE d.status='queued' ORDER BY d.created_at LIMIT 100").all<{user_id:string;[key:string]:unknown}>();
 const reports=await db.prepare("SELECT r.id,r.target_kind,r.target_id,r.reason,r.created_at,CASE WHEN r.target_kind='lounge' THEN (SELECT body FROM school_lounge_messages WHERE id=r.target_id) WHEN r.target_kind='discussion' THEN (SELECT body FROM school_discussion WHERE id=r.target_id) ELSE (SELECT title FROM school_papers WHERE id=r.target_id) END AS content FROM school_reports r WHERE r.status='open' ORDER BY r.created_at LIMIT 100").all();
 const rounds=await db.prepare('SELECT month,reason,created_at FROM school_release_rounds ORDER BY created_at DESC LIMIT 12').all();
 const reviewers=role==='owner'?(await db.prepare('SELECT a.username,a.display_name,r.role FROM school_reviewers r JOIN school_accounts a ON a.user_id=r.user_id ORDER BY r.created_at').all()).results:[];
 const withOwner=(rows:{user_id:string;[key:string]:unknown}[])=>rows.map(({user_id,...r})=>({...r,isOwner:user_id===u.userId}));
 return response({role,papers:withOwner(papers.results),lounge:withOwner(lounge.results),discussion:withOwner(discussion.results),reports:reports.results,rounds:rounds.results,reviewers,month:new Date().toISOString().slice(0,7)});
}catch(e){return fail(e);}}
export async function POST(req:Request){try{
 const data=await json(req),u=await user(),db=await schoolDB(),now=Date.now();
 if(data.action==='claim'){await claimReviewOwner(db,u.userId);return response({saved:true});}
 const role=await requireReviewer(db,u.userId);
 if(data.action==='reviewer'){
  if(role!=='owner')throw new InputError('Only the review owner can appoint reviewers.',403);
  const username=string(data.username,3,30,'Veymont username').toLowerCase();const account=await db.prepare('SELECT user_id FROM school_accounts WHERE username=?').bind(username).first<{user_id:string}>();if(!account)throw new InputError('No Veymont account has that username.',404);
  if(data.remove===true){await db.prepare("DELETE FROM school_reviewers WHERE user_id=? AND role='reviewer'").bind(account.user_id).run();}
  else await db.prepare("INSERT INTO school_reviewers (user_id,role,created_at) VALUES (?,'reviewer',?) ON CONFLICT DO NOTHING").bind(account.user_id,now).run();return response({saved:true});
 }
 if(data.action==='paper-review'){
  const id=identifier(data.id),decision=string(data.decision,1,30,'Decision');if(!['approved_pending_release','changes_requested','rejected'].includes(decision))throw new InputError('Choose a review decision.');
  const p=await db.prepare("SELECT p.user_id,p.revision,a.status,a.version FROM school_papers p JOIN school_paper_audits a ON a.paper_id=p.id AND a.revision=p.revision WHERE p.id=?").bind(id).first<{user_id:string;revision:number;status:string;version:string}>();
  if(!p||p.revision!==data.revision||p.status!=='queued'||p.version!==paperAuditVersion)throw new InputError('This revision is not awaiting review. Refresh the queue.',409);
  if(p.user_id===u.userId)throw new InputError('A separate appointed reviewer must examine your own paper.',403);
  const note=safeText(string(data.note,80,8000,'Review explanation'));const scores:Record<string,number>={};
  if(decision==='approved_pending_release'){
   if(data.readEntirePaper!==true)throw new InputError('Confirm that you read the whole manuscript, checked quotations and context, and reviewed its conduct.');
   if(note.split(/\s+/).length<80)throw new InputError('Explain the substantive decision in at least 80 words, including the argument’s limits.');
   if(!data.rubric||typeof data.rubric!=='object'||Array.isArray(data.rubric))throw new InputError('Complete the review rubric.');
   for(const r of paperRubric){const score=(data.rubric as Record<string,unknown>)[r.key];if(typeof score!=='number'||!Number.isInteger(score)||score<Math.ceil(r.maximum*.7)||score>r.maximum)throw new InputError(`${r.title} needs a justified score of ${Math.ceil(r.maximum*.7)}–${r.maximum} for approval.`);scores[r.key]=score;}
   if(Object.values(scores).reduce((a,b)=>a+b,0)<85)throw new InputError('Approval requires at least 85/100 and the minimum in every category.');
  }
  const result=await db.prepare("UPDATE school_paper_audits SET status=?,reviewer_id=?,review_note=?,rubric=?,reviewed_at=? WHERE paper_id=? AND revision=? AND status='queued' AND revision=(SELECT revision FROM school_papers WHERE id=?)").bind(decision,u.userId,note,JSON.stringify(scores),now,id,p.revision,id).run();if(!result.meta.changes)throw new InputError('The paper changed during review. Refresh the queue.',409);return response({saved:true});
 }
 if(data.action==='release'){
  const month=new Date(now).toISOString().slice(0,7),date=new Date(now);const lastDay=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
  const prior=await db.prepare('SELECT id FROM school_release_rounds WHERE month=? LIMIT 1').bind(month).first();const normal=date.getUTCDate()>=lastDay-6&&!prior;
  const reason=normal?string(data.reason??'Monthly approval round.',0,1500,'Release note'):safeText(string(data.reason,40,1500,'Reason for an exceptional release'));
  const eligible=await db.prepare("SELECT count(*) AS count FROM school_paper_audits a JOIN school_papers p ON p.id=a.paper_id AND p.revision=a.revision WHERE a.status='approved_pending_release' AND a.review_month<=? AND a.version=? AND a.reviewer_id IS NOT NULL AND a.reviewer_id<>p.user_id").bind(month,paperAuditVersion).first<{count:number}>();
  if(!eligible?.count)throw new InputError('No independently approved papers are ready for release.',409);
  const result=await db.batch([
   db.prepare('INSERT INTO school_release_rounds (id,month,reviewer_id,reason,created_at) VALUES (?,?,?,?,?)').bind(normal?month:crypto.randomUUID(),month,u.userId,reason,now),
   db.prepare("UPDATE school_paper_audits SET status='approved',released_at=? WHERE status='approved_pending_release' AND review_month<=? AND version=? AND reviewer_id IS NOT NULL AND reviewer_id<>(SELECT user_id FROM school_papers WHERE id=paper_id) AND revision=(SELECT revision FROM school_papers WHERE id=paper_id)").bind(now,month,paperAuditVersion),
   db.prepare("UPDATE school_papers SET published=1 WHERE EXISTS (SELECT 1 FROM school_paper_audits a WHERE a.paper_id=school_papers.id AND a.status='approved')")
  ]);return response({saved:true,released:result[1].meta.changes});
 }
 if(data.action==='moderate'){
  const kind=string(data.kind,1,20,'Content type'),id=identifier(data.id),decision=string(data.decision,1,20,'Decision');if(!['lounge','discussion'].includes(kind)||!['approved','rejected'].includes(decision))throw new InputError('Choose a moderation decision.');
  const table=kind==='lounge'?'school_lounge_messages':'school_discussion';const item=await db.prepare(`SELECT user_id,status FROM ${table} WHERE id=?`).bind(id).first<{user_id:string;status:string}>();if(!item||item.status!=='queued')throw new InputError('This item is no longer awaiting review.',409);
  if(item.user_id===u.userId)throw new InputError('Another reviewer must moderate your contribution.',403);
  if(data.readContent!==true)throw new InputError('Read the full contribution and confirm its suitability before deciding.');
  if(kind==='discussion'&&decision==='approved'){
   const contribution=await db.prepare('SELECT paper_id,revision FROM school_discussion WHERE id=?').bind(id).first<{paper_id:string;revision:number}>();
   const approved=contribution?await approvedPaper(db,contribution.paper_id):null;
   if(!approved||approved.revision!==contribution?.revision)throw new InputError('The referenced paper revision is no longer current. Decline this contribution and ask the student to examine the new approved version.',409);
  }
  const note=safeText(string(data.note,15,1500,'Moderation explanation'));
  const result=await db.prepare(`UPDATE ${table} SET status=?,reviewer_id=?,review_note=? WHERE id=? AND status='queued'`).bind(decision,u.userId,note,id).run();if(!result.meta.changes)throw new InputError('Another reviewer already decided this item.',409);return response({saved:true});
 }
 if(data.action==='resolve-report'){
  const id=identifier(data.id),resolution=safeText(string(data.resolution,20,1500,'Resolution'));
  const report=await db.prepare("SELECT target_kind,target_id FROM school_reports WHERE id=? AND status='open'").bind(id).first<{target_kind:string;target_id:string}>();if(!report)throw new InputError('This report is no longer open.',409);
  const statements=[];if(data.remove===true){
   if(report.target_kind==='paper')statements.push(db.prepare("UPDATE school_paper_audits SET status='withdrawn' WHERE paper_id=? AND status IN ('approved','approved_pending_release')").bind(report.target_id),db.prepare('UPDATE school_papers SET published=0 WHERE id=?').bind(report.target_id));
   else statements.push(db.prepare(`UPDATE ${report.target_kind==='lounge'?'school_lounge_messages':'school_discussion'} SET status='removed',reviewer_id=?,review_note=? WHERE id=?`).bind(u.userId,resolution,report.target_id));
  }
  statements.push(db.prepare("UPDATE school_reports SET status='resolved',resolved_by=?,resolution=? WHERE id=? AND status='open'").bind(u.userId,resolution,id));await db.batch(statements);return response({saved:true});
 }
 throw new InputError('Unknown review action.');
}catch(e){return fail(e);}}
