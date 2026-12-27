import { ChatModeration } from "@/components/community/moderation";
import { EmailConsole } from "@/components/admissions/email-console";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentAccount } from "@/lib/auth/session";
import { staffAccess } from "@/lib/auth/staff-policy";
import { AdminAdmissions } from "@/components/admissions/admin-admissions";
import { AdminVerification } from "@/components/admissions/admin-verification";
export const dynamic = "force-dynamic";
export default async function Admin() {
  const account = await getCurrentAccount().catch(() => null);
  const access = staffAccess(account);
  if (access === "denied") notFound();
  // Only a verified, unsuspended database-admin identity may reach this shell.
  // The pre-verification screen contains no applicant data or action controls.
  if (access !== "allowed") return <section className="prose wrap"><p className="eyebrow">Private administration</p><h1>Verify your access.</h1><AdminVerification needsEnrollment={access === "enroll"} /></section>;
  return <section className="prose wrap"><p className="eyebrow">Private administration</p><h1>Admissions.</h1><p>Review introductions, issue invitations, and revoke unused codes. Admission never grants paid access by itself.</p><p><Link href="/editor">Editorial workspace and member reports</Link></p><AdminAdmissions /><EmailConsole /><ChatModeration/></section>;
}
