import { getSchoolUser } from "@/lib/school/auth";
import { findCourse, findLesson, lessonKey } from "@/lib/school/curriculum";
import { exams, grade, assessmentVersion } from "@/lib/school/assessment";
import { schoolDB } from "@/lib/school/database";
export const dynamic="force-dynamic";
import {lessonChecks} from "@/lib/school/lesson-assessment";
import {lessonAssessmentVersion} from "@/lib/school/standards";
import {InputError,response,string,fail,user,json} from "@/lib/school/http";
import {getPapers,postPaperAction} from "@/lib/school/scholarship";
const day=86400000;
export async function GET(req:Request){try{
  const params=new URL(req.url).searchParams;const kind=params.get("kind");
  if(kind==="lab"){const bank=lessonChecks[params.get("course")||""]?.[params.get("lesson")||""];if(!bank)throw new InputError("Lesson not found.",404);return response({version:lessonAssessmentVersion,questions:bank.map(q=>Object.fromEntries(Object.entries(q).filter(([key])=>key!=="answer")))});}
  if(kind==="exam"){const exam=exams[params.get("course")||""];if(!exam)throw new InputError("Study not found.",404);return response({version:assessmentVersion,questions:exam.map(q=>Object.fromEntries(Object.entries(q).filter(([key])=>key!=="answer")))});}
  const visitor=await getSchoolUser();const db=await schoolDB();const viewerId=visitor?.userId||null;
  if(kind==="paper"||kind==="papers")return response(await getPapers(db,params,viewerId));
  if(!visitor)throw new InputError("Sign in to Veymont to open your study record.",401);const u=visitor;
  const progress=await db.prepare("SELECT lesson_id,completed_at,note,review_due,review_count FROM school_progress WHERE user_id=?").bind(u.userId).all();
  const attempts=await db.prepare("SELECT id,course_id,score,created_at,version FROM school_exams WHERE user_id=? ORDER BY created_at DESC LIMIT 200").bind(u.userId).all();
  return response({progress:progress.results,attempts:attempts.results});
}catch(error){return fail(error);}}
export async function POST(req:Request){try{
  const data=await json(req);const u=await user();const db=await schoolDB();const now=Date.now();const action=data.action;
  if(action==="note"||action==="lab"||action==="review"){
    const course=typeof data.course==="string"?findCourse(data.course):undefined;const lesson=course&&typeof data.lesson==="string"?findLesson(course.id,data.lesson):undefined;
    if(!course||!lesson)throw new InputError("Lesson not found.",404);const key=lessonKey(course.id,lesson.id);
    if(action==="note"){const note=string(data.note,0,6000,"Study note");await db.prepare("INSERT INTO school_progress (user_id,lesson_id,note) VALUES (?,?,?) ON CONFLICT(user_id,lesson_id) DO UPDATE SET note=excluded.note").bind(u.userId,key,note).run();return response({saved:true});}
    if(action==="lab"&&data.physicalReadingConfirmed!==true)throw new InputError("Read the assigned passage in your physical King James Bible and confirm before completing the lesson.");
    if(data.version!==lessonAssessmentVersion)throw new InputError("These questions have changed. Reload before submitting.",409);
    let result;try{result=grade(lessonChecks[course.id][lesson.id],data.answers);}catch(error){throw new InputError((error as Error).message);}
    const correct=result.passed;
    if(action==="review"){
      const row=await db.prepare("SELECT completed_at,review_due,review_count FROM school_progress WHERE user_id=? AND lesson_id=?").bind(u.userId,key).first<{completed_at:number;review_due:number;review_count:number}>();
      if(!row?.completed_at||row.review_due>now)throw new InputError("This retention review is not due yet.",409);
      if(correct){const next=now+(row.review_count===0?7:30)*day;const result=await db.prepare("UPDATE school_progress SET review_count=review_count+1,review_due=? WHERE user_id=? AND lesson_id=? AND review_count=? AND review_due<=?").bind(next,u.userId,key,row.review_count,now).run();if(!result.meta.changes)throw new InputError("This review was already recorded. Refresh your record.",409);}
    }else if(correct){await db.prepare("INSERT INTO school_progress (user_id,lesson_id,completed_at,review_due) VALUES (?,?,?,?) ON CONFLICT(user_id,lesson_id) DO UPDATE SET completed_at=coalesce(school_progress.completed_at,excluded.completed_at),review_due=coalesce(school_progress.review_due,excluded.review_due)").bind(u.userId,key,now,now+day).run();}
    return response(result);
  }
  if(action==="exam"){
    const id=typeof data.course==="string"?data.course:"";const course=findCourse(id);if(!course)throw new InputError("Study not found.",404);
    if(data.version!==assessmentVersion)throw new InputError("This examination has changed. Reload it before submitting.",409);
    const rows=await db.prepare("SELECT lesson_id FROM school_progress WHERE user_id=? AND completed_at IS NOT NULL").bind(u.userId).all<{lesson_id:string}>();
    if(!course.lessons.every(l=>rows.results.some(r=>r.lesson_id===lessonKey(id,l.id))))throw new InputError("Complete each Scripture lab before taking the examination.",409);
    let result;try{result=grade(exams[id],data.answers);}catch(error){throw new InputError((error as Error).message);}
    const attemptId=string(data.attemptId,36,36,"Attempt identifier");if(!/^[0-9a-f-]{36}$/i.test(attemptId))throw new InputError("Invalid attempt identifier.");
    const existing=await db.prepare("SELECT user_id,course_id,score FROM school_exams WHERE id=?").bind(attemptId).first<{user_id:string;course_id:string;score:number}>();
    if(existing&&(existing.user_id!==u.userId||existing.course_id!==id||existing.score!==result.score))throw new InputError("This attempt was already recorded.",409);
    await db.prepare("INSERT INTO school_exams (id,user_id,course_id,score,version,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING").bind(attemptId,u.userId,id,result.score,assessmentVersion,now).run();return response(result);
  }
  return response(await postPaperAction(db,u,data));
}catch(error){return fail(error);}}
