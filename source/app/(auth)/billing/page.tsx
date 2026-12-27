import Link from "next/link";
import { redirect } from "next/navigation";
import { billingConfiguration } from "@/lib/billing/config";
import { getCurrentAccount, getPrivacyActor } from "@/lib/auth/session";
import { withDatabase } from "@/lib/database/client";
import { BillingControls } from "@/components/billing/billing-controls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Previous Billing" };

// Preserve management/cancellation for historical accounts, without selling access.
export default async function Billing() {
  const configuration = billingConfiguration();
  if (!configuration) redirect("/courses");
  const account = await getCurrentAccount().catch(() => null);
  const actor = account?.actor || await getPrivacyActor();
  if (!actor) redirect("/login");
  const row = await withDatabase(async (db) => (await db.query<{ provider_customer_id: string | null }>(
    "SELECT provider_customer_id FROM subscriptions WHERE user_id=$1", [actor.id]
  )).rows[0]);
  if (!row?.provider_customer_id) redirect("/courses");
  return <section className="school-shell school-prose">
    <p className="small-caps gold">PREVIOUS BILLING</p><h1>Your school is free.</h1>
    <p>All courses are free. You can manage or cancel a previous subscription below.</p>
    <BillingControls offers={[]} hasCustomer={true} termsUrl={configuration.termsUrl} termsVersion={configuration.termsVersion}/>
    <p><Link href="/study?archive=1">Continue your study</Link></p>
  </section>;
}
