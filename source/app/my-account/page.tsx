import Link from "next/link";
import { redirect } from "next/navigation";
import { getSchoolUser } from "@/lib/school/auth";
import { SignOutButton } from "@/components/school/account";
import { schoolDB } from "@/lib/school/database";
import { reviewerRole } from "@/lib/school/review-access";
export const metadata = { title: "My account" };
export const dynamic = "force-dynamic";
export default async function MyAccount() {
  const user = await getSchoolUser();
  if (!user) redirect("/sign-in");
  let role: 'owner' | 'reviewer' | null = null, accessUnavailable = false;
  try { role = await reviewerRole(await schoolDB(), user.userId); } catch { accessUnavailable = true; }
  return <div className="school-shell school-page account-page"><section className="account-card"><p className="small-caps gold">MY ACCOUNT</p><h1>{user.displayName}</h1><p>Username: <strong>{user.username}</strong></p>
    {role && <section className="account-administration" aria-labelledby="account-administration-heading">
      <p className="small-caps gold">{role === 'owner' ? 'OWNER ACCESS' : 'REVIEWER ACCESS'}</p>
      <h2 id="account-administration-heading">Administration</h2>
      <Link className="school-button" href="/administration">Open administration</Link>
      <nav className="account-links" aria-label="Administration shortcuts">
        <Link href="/administration?tab=Lounge%20posts">Manage and remove lounge posts</Link>
        <Link href="/administration?tab=Lounge">Review pending lounge posts</Link>
        <Link href="/administration?tab=Papers">Review papers and monthly approvals</Link>
        <Link href="/administration?tab=Reports">Resolve reported content</Link>
        {role === 'owner' && <Link href="/administration?tab=Reviewers">Manage appointed reviewers</Link>}
      </nav>
    </section>}
    {accessUnavailable && <p className="school-notice" role="alert">Administration access could not be loaded. Please refresh this page.</p>}
    <p>Your notes, examinations, and private drafts belong to this account. Released papers and published revision histories are public. Approved discussions follow their room and publication visibility.</p><div className="account-links"><Link href="/awards">Open my study record</Link><Link href="/papers">Return to my writing</Link><Link href="/my-account/security">Account security, export and deletion</Link><a href="/help">Account help</a></div><SignOutButton /></section></div>;
}
