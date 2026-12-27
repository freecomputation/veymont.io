import {notFound} from "next/navigation";
import {findCourse} from "@/lib/school/curriculum";
import {CourseOverview} from "@/components/school/study";
export async function generateMetadata({params}:{params:Promise<{course:string}>}){const {course}=await params;const c=findCourse(course);return {title:c?.title||"Study not found",description:c?.description};}
export default async function Page({params}:{params:Promise<{course:string}>}){const {course}=await params;const c=findCourse(course);if(!c)notFound();return <CourseOverview course={c}/>;}
