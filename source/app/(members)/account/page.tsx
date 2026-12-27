import { requireMember } from "@/lib/auth/guards";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
export default async function Page() {
  await requireMember();
  return <section><p className="eyebrow">Member account</p><h1>Your account.</h1><div className="account-toolbar"><UserButton /><span>Manage sign-in, verified email and account security.</span></div><p><Link href="/billing">Manage billing or cancel your subscription</Link></p><p><Link href="/profile">Manage or erase your directory profile</Link></p><p>Billing management remains available at that address if paid member access ends.</p><p><Link href="/workspace-settings">Export or erase your private workspace</Link></p><p><Link href="/chat-settings">Conversation privacy and mentor visibility</Link></p></section>;
}
