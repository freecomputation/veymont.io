import Link from 'next/link';
import {staffStepUpValid} from '@/lib/school/staff-security';
import {redirect} from 'next/navigation';
import {getSchoolUser} from '@/lib/school/auth';
import {schoolDB} from '@/lib/school/database';
import {reviewerRole} from '@/lib/school/review-access';
import {EditorialDesk} from '@/components/institution/editor';
export const dynamic='force-dynamic';
export const metadata={title:'Research Collection Administration',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string}>}){const u=await getSchoolUser();if(!u)redirect('/sign-in?return_to=%2Fadministration%2Fresearch');if(!await reviewerRole(await schoolDB(),u.userId))return <div className="school-shell institution"><h1>Editorial access required.</h1><p>This area is restricted to the owner and appointed reviewers.</p><Link href="/research">Return to research</Link></div>;if(!await staffStepUpValid(await schoolDB(),u.userId))redirect('/my-account/security?return_to=%2Fadministration%2Fresearch');return <EditorialDesk initialTab={(await searchParams).tab}/>;}
