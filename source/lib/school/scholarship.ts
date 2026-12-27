import 'server-only';
import type {SchoolDB} from '@/lib/school/database';
import {findCourse,lessonKey} from './curriculum';
import {assessmentVersion,findMilestone,paperAuditVersion} from './standards';
import {auditPaper,readEvidence,safeText,type Evidence} from './audit';
import {reviewerRole} from './review-access';
import {staffStepUpValid} from './staff-security';
import {InputError,identifier,string,limit} from './http';
type Student={userId:string;displayName:string;username:string};
export type PaperRow={id:string;user_id:string;author:string;course_id:string;milestone_id:string;evidence:string;title:string;abstract:string;body:string;revision:number;published:number;created_at:number;updated_at:number};
type AuditRow={status:string;findings:string;review_month:string;review_note:string;rubric:string;released_at:number|null};
export async function approvedPaper(db:SchoolDB,id:string){return db.prepare("SELECT p.id,p.user_id,r.author,r.course_id,r.milestone_id,r.evidence,r.title,r.abstract,r.body,r.revision,1 AS published,p.created_at,r.created_at AS updated_at FROM school_papers p JOIN school_revisions r ON r.paper_id=p.id JOIN school_paper_audits a ON a.paper_id=r.paper_id AND a.revision=r.revision WHERE p.id=? AND a.status='approved' ORDER BY r.revision DESC LIMIT 1").bind(id).first<PaperRow>();}
async function publicStanding(db:SchoolDB,p:PaperRow){
 const rows=await db.prepare("SELECT user_id,kind,resolved FROM school_discussion WHERE paper_id=? AND revision=? AND status='approved'").bind(p.id,p.revision).all<{user_id:string;kind:string;resolved:number}>();
 const support=new Set(rows.results.filter(r=>r.kind==='review'&&r.user_id!==p.user_id).map(r=>r.user_id)).size;
 const challenged=rows.results.some(r=>r.kind==='challenge'&&!r.resolved);
 return challenged?'Under disputation':support>=2?'Defended':support?'Peer reviewed':'Open for review';
}
async function presentPaper(db:SchoolDB,current:PaperRow,viewerId:string|null,forcePublic=false,reviewer=false){
 const approved=await approvedPaper(db,current.id);const owner=current.user_id===viewerId;
 const p=(owner||reviewer)&&!forcePublic?current:approved;if(!p)throw new InputError('This paper could not be found.',404);
 const audit=await db.prepare('SELECT status,findings,review_month,review_note,rubric,released_at FROM school_paper_audits WHERE paper_id=? AND revision=?').bind(p.id,p.revision).first<AuditRow>();
 const published=audit?.status==='approved';const privateView=(owner||reviewer)&&!forcePublic;
 const reviews=await db.prepare("SELECT id,author,kind,body,revision,resolved,created_at,user_id,status FROM school_discussion WHERE paper_id=? AND revision=? AND (status='approved' OR user_id=? OR ?=1) ORDER BY created_at LIMIT 300").bind(p.id,p.revision,viewerId,reviewer?1:0).all<{id:string;author:string;kind:string;body:string;revision:number;resolved:number;created_at:number;user_id:string;status:string}>();
 const revisions=await db.prepare("SELECT r.revision,r.title,r.abstract,r.body,r.created_at FROM school_revisions r LEFT JOIN school_paper_audits a ON a.paper_id=r.paper_id AND a.revision=r.revision WHERE r.paper_id=? AND (a.status='approved' OR ?=1) ORDER BY r.revision DESC LIMIT 100").bind(p.id,privateView?1:0).all();
 const appreciation=await db.prepare('SELECT count(*) AS count FROM school_appreciations WHERE paper_id=?').bind(p.id).first<{count:number}>();
 return {id:p.id,author:p.author,courseId:p.course_id,milestoneId:p.milestone_id,evidence:JSON.parse(p.evidence) as Evidence[],title:p.title,abstract:p.abstract,body:p.body,revision:p.revision,published,isOwner:owner,createdAt:p.created_at,updatedAt:p.updated_at,status:published?await publicStanding(db,p):audit?.status||'draft',approvedRevision:approved?.revision||null,approvedMilestoneId:approved?.milestone_id||null,approvedStatus:approved?await publicStanding(db,approved):null,appreciations:appreciation?.count||0,audit:audit?{status:audit.status,reviewMonth:audit.review_month,findings:privateView?JSON.parse(audit.findings):[],reviewNote:privateView?audit.review_note:'',rubric:privateView?JSON.parse(audit.rubric):{},releasedAt:audit.released_at}:null,discussion:reviews.results.map(({user_id,...r})=>({...r,isOwner:user_id===viewerId})),revisions:revisions.results};
}
export async function getPapers(db:SchoolDB,params:URLSearchParams,viewerId:string|null){
 if(params.get('kind')==='paper'){
  const p=await db.prepare('SELECT * FROM school_papers WHERE id=?').bind(params.get('id')||'').first<PaperRow>();if(!p)throw new InputError('This paper could not be found.',404);
  const reviewer=viewerId?!!await reviewerRole(db,viewerId)&&await staffStepUpValid(db,viewerId):false;return presentPaper(db,p,viewerId,params.get('public')==='1',reviewer);
 }
 const rows=await db.prepare("SELECT p.* FROM school_papers p WHERE user_id=? OR EXISTS (SELECT 1 FROM school_paper_audits a WHERE a.paper_id=p.id AND a.status='approved') ORDER BY updated_at DESC LIMIT 100").bind(viewerId).all<PaperRow>();
 return {papers:await Promise.all(rows.results.map(p=>presentPaper(db,p,viewerId)))};
}
async function prerequisites(db:SchoolDB,userId:string,milestoneId:string){
 const milestone=findMilestone(milestoneId);if(!milestone)return;
 const progress=await db.prepare('SELECT lesson_id FROM school_progress WHERE user_id=? AND completed_at IS NOT NULL').bind(userId).all<{lesson_id:string}>();
 const exams=await db.prepare('SELECT course_id FROM school_exams WHERE user_id=? AND score>=80 AND version=?').bind(userId,assessmentVersion).all<{course_id:string}>();
 for(const id of milestone.courseIds){const course=findCourse(id)!;if(!exams.results.some(e=>e.course_id===id)||!course.lessons.every(l=>progress.results.some(p=>p.lesson_id===lessonKey(id,l.id))))throw new InputError('Complete the milestone’s three subjects and their expanded examinations before submitting this paper. You can save a draft now.',409);}
}
export async function postPaperAction(db:SchoolDB,u:Student,data:Record<string,unknown>){
 const now=Date.now(),action=data.action;
 if(action==='paper'){
  const id=identifier(data.id),title=string(data.title,5,160,'Title'),abstract=string(data.abstract,0,1500,'Abstract'),body=string(data.body,0,50000,'Manuscript');
  const course=typeof data.course==='string'?findCourse(data.course):null;if(!course)throw new InputError('Select a subject.');
  const milestoneId=string(data.milestoneId,1,30,'Milestone');if(milestoneId!=='independent'&&!findMilestone(milestoneId))throw new InputError('Select a research milestone or optional independent scholarship.');
  const evidence=readEvidence(data.evidence??[]),author=`${u.displayName} (@${u.username})`;
  const existing=await db.prepare('SELECT * FROM school_papers WHERE id=?').bind(id).first<PaperRow>();
  if(existing&&existing.user_id!==u.userId)throw new InputError('This paper belongs to another account.',403);
  if(existing&&data.revision!==existing.revision)throw new InputError('A newer revision exists. Reload before editing.',409);
  if(data.publish===true)throw new InputError('Papers must be submitted for audit and monthly review; immediate publication is unavailable.');
  const submit=data.submit===true;if(submit&&data.consent!==true)throw new InputError('Confirm that the reviewed revision and your author name may become public after approval.');
  if(submit){const milestone=findMilestone(milestoneId);if(milestone&&!milestone.courseIds.some(id=>id===course.id))throw new InputError("Choose a primary subject within this milestone’s three-course block.");await prerequisites(db,u.userId,milestoneId);}
  await limit(db,`paper:${u.userId}`,40,86400000);
  const audit=submit?await auditPaper({title,abstract,body,author,milestoneId,evidence}):{passed:false,findings:[]};
  const status=submit?(audit.passed?'queued':'changes_requested'):'draft';const revision=(existing?.revision||0)+1;const month=new Date(now).toISOString().slice(0,7);const evidenceJSON=JSON.stringify(evidence);
  const statements=existing?[
   db.prepare('INSERT INTO school_revisions (paper_id,revision,title,abstract,body,author,course_id,milestone_id,evidence,created_at) SELECT id,revision+1,?,?,?,?,?,?,?,? FROM school_papers WHERE id=? AND user_id=? AND revision=?').bind(title,abstract,body,author,course.id,milestoneId,evidenceJSON,now,id,u.userId,existing.revision),
   db.prepare('UPDATE school_papers SET title=?,abstract=?,body=?,author=?,course_id=?,milestone_id=?,evidence=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND revision=?').bind(title,abstract,body,author,course.id,milestoneId,evidenceJSON,now,id,u.userId,existing.revision)
  ]:[db.prepare('INSERT INTO school_papers (id,user_id,author,course_id,milestone_id,evidence,title,abstract,body,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(id,u.userId,author,course.id,milestoneId,evidenceJSON,title,abstract,body,now,now),db.prepare('INSERT INTO school_revisions (paper_id,revision,title,abstract,body,author,course_id,milestone_id,evidence,created_at) VALUES (?,1,?,?,?,?,?,?,?,?)').bind(id,title,abstract,body,author,course.id,milestoneId,evidenceJSON,now)];
  // A stale concurrent save collides on the revision/audit primary key and rolls back the entire batch.
  statements.push(db.prepare("UPDATE school_paper_audits SET status='superseded' WHERE paper_id=? AND revision<? AND status IN ('queued','approved_pending_release')").bind(id,revision));
  statements.push(db.prepare('INSERT INTO school_paper_audits (paper_id,revision,version,status,findings,review_month) VALUES (?,?,?,?,?,?)').bind(id,revision,paperAuditVersion,status,JSON.stringify(audit.findings),month));
  const results=await db.batch(statements);if(existing&&!results[1].meta.changes)throw new InputError('A newer revision exists. Reload before editing.',409);
  return {saved:true,id,revision,status,findings:audit.findings,reviewMonth:month};
 }
 const id=identifier(data.paperId);const p=await approvedPaper(db,id);if(!p)throw new InputError('An approved public paper is required for this action.',404);
 if(action==='appreciate'){if(p.user_id===u.userId)throw new InputError('Appreciations are for another scholar’s work.');await db.prepare('INSERT INTO school_appreciations (paper_id,user_id) VALUES (?,?) ON CONFLICT DO NOTHING').bind(id,u.userId).run();return {saved:true};}
 if(action==='discuss'){
  const kind=string(data.kind,1,20,'Contribution type');if(!['review','challenge','response','discussion'].includes(kind))throw new InputError('Select a contribution type.');
  if(['review','challenge'].includes(kind)&&p.user_id===u.userId)throw new InputError('An independent review or challenge must come from another scholar.');
  if(kind==='response'&&p.user_id!==u.userId)throw new InputError('Use discussion to respond as a reader.');
  if(data.revision!==p.revision)throw new InputError('Read the current approved revision before contributing.',409);
  const body=safeText(string(data.body,30,5000,'Contribution')),author=safeText(`${u.displayName} (@${u.username})`);await limit(db,`discussion:${u.userId}`,20,86400000);
  const result=await db.prepare("INSERT INTO school_discussion (id,paper_id,user_id,author,kind,body,revision,created_at,status) VALUES (?,?,?,?,?,?,?,?,'queued') ON CONFLICT(paper_id,user_id,revision,kind) DO NOTHING").bind(crypto.randomUUID(),id,u.userId,author,kind,body,p.revision,now).run();
  if(!result.meta.changes)throw new InputError('You have already submitted this contribution type for this revision.',409);return {saved:true,status:'queued'};
 }
 if(action==='resolve'){const discussionId=identifier(data.discussionId);const result=await db.prepare("UPDATE school_discussion SET resolved=1 WHERE id=? AND paper_id=? AND user_id=? AND kind='challenge' AND status='approved'").bind(discussionId,id,u.userId).run();if(!result.meta.changes)throw new InputError('Only the scholar who raised this approved challenge can resolve it.',403);return {saved:true};}
 throw new InputError('Unknown scholarship action.');
}
