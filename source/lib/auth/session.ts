import "server-only";
import { cache } from "react";
import { auth, clerkClient } from "@clerk/nextjs/server";
import type { Principal } from "@/lib/membership";
import { authConfiguration } from "@/lib/admissions/config";
import { syncIdentity, type Actor } from "@/lib/admissions/store";
import { withDatabase } from "@/lib/database/client";
import { staffMfaVerified } from "./staff-policy";
import { randomUUID } from "node:crypto";
import { billingConfiguration } from "../billing/config";
import { withBillingDatabase } from "../database/client";
import { reconcileBilling } from "../billing/store";
import { StripeProvider } from "../billing/provider";

export type Account = { actor: Actor; principal: Principal; mfaEnrolled: boolean };
const getVerifiedIdentity = cache(async () => {
  if (!authConfiguration()) return null;
  const state = await auth({ acceptsToken: "session_token" });
  if (!state.userId || !state.sessionId || state.sessionClaims?.act) return null;
  const client = await clerkClient();
  const [session, user] = await Promise.all([
    client.sessions.getSession(state.sessionId), client.users.getUser(state.userId),
  ]);
  if (session.status !== "active" || session.userId !== state.userId || user.id !== state.userId || user.banned || user.locked) return null;
  const primaryEmail = user.emailAddresses.find((email) => email.id === user.primaryEmailAddressId);
  if (primaryEmail?.verification?.status !== "verified") return null;
  // Enrollment alone is not a recent second-factor verification. Require both.
  const mfaEnrolled = user.twoFactorEnabled === true;
  const mfaVerified = staffMfaVerified(mfaEnrolled, state.factorVerificationAge, state.has({ reverification: "strict_mfa" }));
  return { subject: state.userId, email: primaryEmail.emailAddress, mfaVerified, mfaEnrolled };
});

// Cancellation and privacy controls need identity, not an active membership or
// an unsuspended directory listing. This never changes identity or entitlements.
export const getPrivacyActor = cache(async (): Promise<Actor | null> => {
  const identity = await getVerifiedIdentity();
  if (!identity) return null;
  return withDatabase(async (db) => {
    const found = await db.query<{ id: string; email: string }>("SELECT id,email FROM users WHERE clerk_subject=$1", [identity.subject]);
    const user = found.rows[0];
    return user ? { id: user.id, email: user.email, mfaVerified: identity.mfaVerified } : null;
  });
});

export const getCurrentAccount = cache(async (): Promise<Account | null> => {
  const identity = await getVerifiedIdentity();
  if (!identity) return null;
  const { mfaVerified, mfaEnrolled } = identity;
  return withDatabase(async (db) => {
    const record = await syncIdentity(db, identity);
    const billing = billingConfiguration();
    const readAdmission = () => db.query<{ status: string | null; accepted: boolean; billing_status: string | null; access_until_ms: string | null; reconciled_at: Date | null; provider_customer_id: string | null }>(`SELECT a.status,
      (a.accepted_at IS NOT NULL) AS accepted, s.status AS billing_status,
      (extract(epoch FROM s.access_until) * 1000)::text AS access_until_ms,
      s.reconciled_at, s.provider_customer_id
      FROM users u LEFT JOIN applications a ON a.user_id = u.id
      LEFT JOIN subscriptions s ON s.user_id = u.id WHERE u.id = $1`, [record.id]);
    let admission = (await readAdmission()).rows[0];
    let reconciliationFailed = false;
    if (billing && admission?.provider_customer_id && (!admission.reconciled_at || admission.reconciled_at.getTime() <= Date.now() - 300000 || admission.reconciled_at.getTime() > Date.now() + 5000)) {
      const requestId = randomUUID();
      try {
        await withBillingDatabase((client) => reconcileBilling(client, record.id, billing, new StripeProvider(process.env.STRIPE_SECRET_KEY!), requestId, true));
        admission = (await readAdmission()).rows[0];
      } catch {
        // Deny paid content, but preserve verified account/staff access so the
        // member can reach cancellation and staff can handle an outage.
        reconciliationFailed = true;
        console.error("billing_verification_failed", { requestId });
      }
    }
    const verifiedUntil = admission?.reconciled_at ? admission.reconciled_at.getTime() + 300000 : 0;
    const billingFresh = Boolean(billing && !reconciliationFailed && verifiedUntil > Date.now() && admission?.reconciled_at && admission.reconciled_at.getTime() <= Date.now() + 5000);
    const principal: Principal = {
      id: record.id, role: record.role, emailVerified: true, mfaVerified,
      suspended: record.suspended,
      applicationStatus: admission?.status === "approved" && admission.accepted === true ? "approved" : admission?.status === "rejected" || admission?.status === "withdrawn" ? "rejected" : "pending",
      billingStatus: !billingFresh ? "inactive" : admission?.billing_status === "active" ? "active" : admission?.billing_status === "past_due" ? "past_due" : admission?.billing_status === "canceled" ? "canceled" : "inactive",
      accessUntil: billingFresh && admission?.access_until_ms ? Math.min(Number(admission.access_until_ms), verifiedUntil) : null,
    };
    return { actor: { id: record.id, email: record.email, mfaVerified }, principal, mfaEnrolled };
  });
});
export async function getCurrentPrincipal(): Promise<Principal | null> {
  try { return (await getCurrentAccount())?.principal || null; }
  catch { return null; }
}
