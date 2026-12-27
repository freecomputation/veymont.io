import {notFound} from "next/navigation";
import {findCourse,findLesson} from "@/lib/school/curriculum";
import {LessonReader} from "@/components/school/lesson";
import {findDeepStudy} from "@/lib/school/deep-study";
import {StudyArticle} from "@/components/school/study-article";
export async function generateMetadata({params}:{params:Promise<{course:string;lesson:string}>}){const p=await params;const l=findLesson(p.course,p.lesson);return {title:l?.title||"Lesson not found",description:l?l.aim+" Study "+l.reading+" in your physical KJV.":undefined};}
export default async function Page({params}:{params:Promise<{course:string;lesson:string}>}){const p=await params;const course=findCourse(p.course),lesson=findLesson(p.course,p.lesson),study=findDeepStudy(p.course,p.lesson);if(!course||!lesson||!study)notFound();return <LessonReader key={lesson.id} course={course} lesson={lesson}><StudyArticle course={course} lesson={lesson} study={study}/></LessonReader>;}
