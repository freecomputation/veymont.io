import Link from "next/link";
import { redirect } from "next/navigation";
import { getPrivacyActor } from "@/lib/auth/session";
import { contentConfiguration } from "@/lib/content/config";
import { WorkspacePrivacy } from "@/components/workspace/workspace-privacy";
export const dynamic="force-dynamic";
export default async function Page(){if(!contentConfiguration())return <section className="prose wrap"><h1>Member workspaces are not open yet.</h1><Link href="/onboarding">Return to your account</Link></section>;if(!await getPrivacyActor())redirect("/login");return <section className="prose wrap"><p className="eyebrow">Your work belongs to you</p><h1>Workspace privacy.</h1><WorkspacePrivacy/><Link href="/workspace">Return to workspace</Link></section>;}
