import {schoolDB} from '@/lib/school/database';
import {reviewerRole} from '@/lib/school/review-access';
import {approvedPaper} from '@/lib/school/scholarship';
import {loungeRooms} from '@/lib/school/community';
import {safeText} from '@/lib/school/audit';
import {resolveVerse} from '@/lib/institution/scripture';
import {InputError,response,string,identifier,fail,user,json,limit} from '@/lib/school/http';
export const dynamic='force-dynamic';
export async function GET(req:Request){try{
 const u=await user(),db=await schoolDB(),room=new URL(req.url).searchParams.get('room')||'common-room';if(!loungeRooms.some(r=>r.id===room))throw new InputError('Room not found.',404);
 const verseInput=new URL(req.url).searchParams.get('verse'),verse=verseInput?resolveVerse(verseInput):null;if(verseInput&&!verse)throw new InputError('Verse not found.',400);
 const rows=await db.prepare("SELECT m.id,m.user_id,m.author,m.room,m.parent_id,m.verse_id,m.body,m.status,m.created_at,m.review_note,p.body AS parent_body,p.author AS parent_author FROM school_lounge_messages m LEFT JOIN school_lounge_messages p ON p.id=m.parent_id AND p.status='approved' WHERE m.room=? AND m.status<>'removed' AND (m.status='approved' OR m.user_id=?) AND (? IS NULL OR m.verse_id=?) ORDER BY m.created_at DESC LIMIT 80").bind(room,u.userId,verse?.id||null,verse?.id||null).all<{user_id:string;review_note:string;verse_id:string|null;[key:string]:unknown}>();
 return response({canModerate:!!await reviewerRole(db,u.userId),messages:rows.results.reverse().map(({user_id,review_note,verse_id,...m})=>{const v=verse_id?resolveVerse(verse_id):null;return {...m,verse:v?{id:v.id,reference:v.reference,url:v.url}:null,isOwner:user_id===u.userId,review_note:user_id===u.userId?review_note:''};})});
}catch(e){return fail(e);}}
export async function POST(req:Request){try{
 const data=await json(req),u=await user(),db=await schoolDB(),now=Date.now();
 if(data.action==='message'){
  const room=string(data.room,1,30,'Room');if(!loungeRooms.some(r=>r.id===room))throw new InputError('Room not found.',404);
  const body=safeText(string(data.body,2,2000,'Message')),author=safeText(`${u.displayName} (@${u.username})`);const parentId=data.parentId?identifier(data.parentId):null;
  const parent=parentId?await db.prepare("SELECT id,verse_id FROM school_lounge_messages WHERE id=? AND room=? AND status='approved'").bind(parentId,room).first<{id:string;verse_id:string|null}>():null;
  if(parentId&&!parent)throw new InputError('Reply to an approved message in this room.',409);
  const verseInput=data.verseId?string(data.verseId,1,100,'Verse'):null,verse=verseInput?resolveVerse(verseInput):null;if(verseInput&&!verse)throw new InputError('Verse not found.');
  if(parent?.verse_id&&verse&&parent.verse_id!==verse.id)throw new InputError('Keep a reply attached to its original passage.',409);
  await limit(db,`lounge-minute:${u.userId}`,6,60000);await limit(db,`lounge-day:${u.userId}`,100,86400000);
  const id=crypto.randomUUID();await db.prepare("INSERT INTO school_lounge_messages (id,user_id,author,room,parent_id,verse_id,body,status,created_at) VALUES (?,?,?,?,?,?,?,'queued',?)").bind(id,u.userId,author,room,parentId,parent?.verse_id||verse?.id||null,body,now).run();return response({saved:true,id,status:'queued'});
 }
 if(data.action==='report'){
  const targetKind=string(data.targetKind,1,20,'Content type'),targetId=identifier(data.targetId),reason=safeText(string(data.reason,15,1200,'Report reason'));
  if(!['lounge','discussion','paper'].includes(targetKind))throw new InputError('Unknown content type.');
  const visible=targetKind==='paper'?await approvedPaper(db,targetId):await db.prepare(`SELECT id FROM ${targetKind==='lounge'?'school_lounge_messages':'school_discussion'} WHERE id=? AND status='approved'`).bind(targetId).first();if(!visible)throw new InputError('This content is no longer available.',404);
  await limit(db,`reports:${u.userId}`,20,86400000);
  const result=await db.prepare('INSERT INTO school_reports (id,user_id,target_kind,target_id,reason,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(user_id,target_kind,target_id) DO NOTHING').bind(crypto.randomUUID(),u.userId,targetKind,targetId,reason,now).run();if(!result.meta.changes)throw new InputError('You have already reported this item.',409);return response({saved:true});
 }
 throw new InputError('Unknown lounge action.');
}catch(e){return fail(e);}}
