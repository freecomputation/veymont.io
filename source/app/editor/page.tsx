import { notFound } from "next/navigation";
import { getCurrentAccount } from "@/lib/auth/session";
import { contentConfiguration } from "@/lib/content/config";
import { Editor } from "@/components/content/editor";
export const dynamic = "force-dynamic";
export default async function Page() {
  if (!contentConfiguration()) notFound();
  const account = await getCurrentAccount().catch(() => null);
  if (!account || account.principal.suspended || !account.principal.emailVerified || !["admin", "editor"].includes(account.principal.role)) notFound();
  return <section className="prose wrap"><p className="eyebrow">Editorial workspace</p><h1>Publish with provenance.</h1><Editor admin={account.principal.role === "admin"} /></section>;
}
