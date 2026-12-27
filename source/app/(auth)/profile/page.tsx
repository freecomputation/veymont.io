import Link from "next/link";
import { redirect } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { getPrivacyActor } from "@/lib/auth/session";
import { contentConfiguration } from "@/lib/content/config";
import { withContentDatabase } from "@/lib/database/client";
import { ownProfile } from "@/lib/content/store";
import { Profile } from "@/components/content/profile";
export const dynamic = "force-dynamic";
export default async function Page() {
  if (!contentConfiguration()) return <section className="prose wrap"><h1>The directory is not open yet.</h1><Link href="/onboarding">Return to your account</Link></section>;
  const actor = await getPrivacyActor(); if (!actor) redirect("/login");
  const profile = await withContentDatabase((db) => ownProfile(db, actor));
  return <section className="prose wrap"><p className="eyebrow">Profile privacy</p><h1>Your directory presence.</h1><div className="account-toolbar"><UserButton /><Link href="/billing">Billing and cancellation</Link><Link href="/network">Member directory</Link></div><Profile initial={profile} /></section>;
}
