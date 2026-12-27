import Link from "next/link";
import { redirect } from "next/navigation";
import { getPrivacyActor } from "@/lib/auth/session";
import { chatConfiguration } from "@/lib/chat/config";
import { ChatSettingsPanel } from "@/components/community/chat-settings";
export const dynamic="force-dynamic";
export default async function Page(){if(!chatConfiguration())return <section className="prose wrap"><h1>Conversations are not open yet.</h1><Link href="/onboarding">Return to your account</Link></section>;if(!await getPrivacyActor())redirect("/login");return <section className="prose wrap"><p className="eyebrow">Your community presence</p><h1>Privacy & participation.</h1><p>These controls remain available with your verified account after membership ends.</p><p><Link href="/chat">Conversations</Link> · <Link href="/profile">Directory privacy</Link> · <Link href="/billing">Billing and cancellation</Link></p><ChatSettingsPanel/></section>;}
