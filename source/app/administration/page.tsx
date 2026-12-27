import Link from 'next/link';
import {staffStepUpValid} from '@/lib/school/staff-security';
import { redirect } from 'next/navigation';
import { getSchoolUser } from '@/lib/school/auth';
import { schoolDB } from '@/lib/school/database';
import { reviewerRole } from '@/lib/school/review-access';
import { ReviewDesk } from '@/components/school/review';

export const metadata = { title: 'Administration' };
export const dynamic = 'force-dynamic';

export default async function Administration({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const student = await getSchoolUser();
  if (!student) redirect('/sign-in?return_to=%2Fadministration');
  let role: string | null;
  try { role = await reviewerRole(await schoolDB(), student.userId); }
  catch { return <div className="school-shell school-page"><p className="school-notice" role="alert">Administration is temporarily unavailable. Please refresh this page.</p></div>; }
  if (!role) return <div className="school-shell school-page"><h1>Administration access required.</h1><p>This area is available to the owner and appointed reviewers.</p><Link href="/my-account">Return to my account</Link></div>;
  if(!await staffStepUpValid(await schoolDB(),student.userId))redirect('/my-account/security?return_to=%2Fadministration');
  const allowed = ['Lounge posts', 'Lounge', 'Papers', 'Discussion', 'Reports', 'Rounds', ...(role === 'owner' ? ['Reviewers'] : [])];
  const requested = (await searchParams).tab;
  return <><div className="school-shell editorial-access"><Link className="school-button outline" href="/administration/research">Research collections & errata</Link></div><ReviewDesk administration initialTab={requested && allowed.includes(requested) ? requested : 'Lounge posts'} /></>;
}
