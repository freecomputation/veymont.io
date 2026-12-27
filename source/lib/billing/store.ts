import { transaction, type SqlClient, type QueryRow } from "../database/sql.ts";
import { normalizeEmail, uuid } from "../admissions/validation.ts";
import type { Actor } from "../admissions/store.ts";
import type { BillingConfiguration } from "./config.ts";
import { priceDetails, subscriptionEntitlement, type Plan } from "./policy.ts";
import { stripeRedirect, type StripeProvider } from "./provider.ts";
import { BillingError, providerId, record } from "./validation.ts";
import type { BillingEvent } from "./webhook.ts";

export type Provider = Pick<StripeProvider, "price" | "customer" | "createCustomer" | "subscriptions" | "subscription" | "checkout" | "createCheckout" | "portal" | "portalConfiguration" | "charge">;
type SubscriptionRow = QueryRow & { id: string; user_id: string; provider_customer_id: string | null; provider_subscription_id: string | null; status: string; access_until: Date | null; reconciled_at: Date | null; cancel_at_period_end: boolean };
type CheckoutRow = QueryRow & { id: string; user_id: string; plan: Plan; price_id: string; terms_version: string; expires_at: Date; provider_session_id: string | null; closed_at: Date | null };
const denied = () => new BillingError(403, "billing_denied", "Billing access is not available.");
const conflict = () => new BillingError(409, "billing_in_progress", "A checkout or subscription already exists. Refresh your billing status or manage the existing subscription.");
const terminal = (status: unknown) => status === "canceled" || status === "incomplete_expired";

async function audit(db: SqlClient, userId: string, action: string, requestId: string) {
  await db.query("INSERT INTO audit_events (action, target_id, request_id) VALUES ($1, $2, $3)", [action, uuid(userId), uuid(requestId)]);
}
async function eligible(db: SqlClient, actor: Actor, admission = true) {
  const result = await db.query(`SELECT u.id, u.email, u.suspended, u.email_verified, a.status, a.accepted_at
    FROM users u LEFT JOIN applications a ON a.user_id=u.id WHERE u.id=$1`, [uuid(actor.id)]);
  const row = result.rows[0];
  if (!row || row.email !== normalizeEmail(actor.email) || (admission && (row.suspended !== false || row.email_verified !== true || row.status !== "approved" || !row.accepted_at))) throw denied();
}
async function lockSubscription(db: SqlClient, userId: string) {
  const result = await db.query<SubscriptionRow>("SELECT * FROM subscriptions WHERE user_id=$1 FOR UPDATE", [uuid(userId)]);
  if (!result.rows[0]) throw denied();
  return result.rows[0];
}
function checkCustomer(customer: Record<string, unknown>, userId: string, expectedId?: string) {
  const id = providerId(customer.id, "cus");
  if (customer.object !== "customer" || customer.livemode !== false || customer.deleted || record(customer.metadata).veymont_user_id !== userId || (expectedId && expectedId !== id)) throw denied();
  return id;
}
export async function billingRateLimit(db: SqlClient, actor: Actor, scope: "checkout" | "portal" | "reconcile") {
  const result = await db.query(`INSERT INTO rate_limits (key, attempts, window_start) VALUES ($1,1,clock_timestamp())
    ON CONFLICT (key) DO UPDATE SET
    attempts=CASE WHEN rate_limits.window_start < clock_timestamp()-interval '1 hour' THEN 1 ELSE rate_limits.attempts+1 END,
    window_start=CASE WHEN rate_limits.window_start < clock_timestamp()-interval '1 hour' THEN clock_timestamp() ELSE rate_limits.window_start END
    WHERE rate_limits.attempts < $2 OR rate_limits.window_start < clock_timestamp()-interval '1 hour' RETURNING key`,
  [`billing-${scope}:${uuid(actor.id)}`, scope === "checkout" ? 10 : 30]);
  if (!result.rows.length) throw new BillingError(429, "rate_limited", "Too many billing attempts. Please try again later.");
}

export async function startCheckout(db: SqlClient, actor: Actor, plan: Plan, configuration: BillingConfiguration, provider: Provider, requestId: string) {
  // Persist the customer binding before any checkout can be created. Retrying a
  // failed customer write uses a deterministic provider idempotency key.
  await transaction(db, async () => {
    await eligible(db, actor);
    await db.query("INSERT INTO subscriptions(user_id) VALUES($1) ON CONFLICT(user_id) DO NOTHING", [actor.id]);
    const row = await lockSubscription(db, actor.id);
    if (row.status === "active" || row.status === "past_due") throw conflict();
    if (row.provider_customer_id) checkCustomer(await provider.customer(row.provider_customer_id), actor.id, row.provider_customer_id);
    else {
      const customerId = checkCustomer(await provider.createCustomer(actor.id), actor.id);
      await db.query("UPDATE subscriptions SET provider_customer_id=$1 WHERE user_id=$2", [customerId, actor.id]);
      await audit(db, actor.id, "billing.customer_bound", requestId);
    }
  });
  // Commit the immutable attempt/consent before the external side effect. A
  // provider success followed by a DB failure retries with the same attempt ID.
  const attempt = await transaction(db, async () => {
    await eligible(db, actor);
    await lockSubscription(db, actor.id);
    await db.query("UPDATE billing_checkouts SET closed_at=now() WHERE user_id=$1 AND closed_at IS NULL AND expires_at<=clock_timestamp()", [actor.id]);
    const open = await db.query<CheckoutRow>("SELECT * FROM billing_checkouts WHERE user_id=$1 AND closed_at IS NULL", [actor.id]);
    if (open.rows[0]) {
      if (open.rows[0].plan !== plan || open.rows[0].price_id !== configuration.prices[plan] || open.rows[0].terms_version !== configuration.termsVersion) throw conflict();
      return open.rows[0];
    }
    const result = await db.query<CheckoutRow>(`INSERT INTO billing_checkouts(user_id,plan,price_id,terms_version,expires_at)
      VALUES($1,$2,$3,$4,clock_timestamp()+interval '1 hour') RETURNING *`, [actor.id, plan, configuration.prices[plan], configuration.termsVersion]);
    await audit(db, actor.id, "billing.checkout_consent", requestId);
    return result.rows[0];
  });
  return transaction(db, async () => {
    await eligible(db, actor);
    const row = await lockSubscription(db, actor.id);
    const result = await db.query<CheckoutRow>("SELECT * FROM billing_checkouts WHERE id=$1 AND user_id=$2 AND closed_at IS NULL AND expires_at>clock_timestamp()", [attempt.id, actor.id]);
    const current = result.rows[0];
    if (!current || !row.provider_customer_id || row.status === "active" || row.status === "past_due") throw conflict();
    let session: Record<string, unknown>;
    if (current.provider_session_id) session = await provider.checkout(current.provider_session_id);
    else {
      const [listed, price] = await Promise.all([provider.subscriptions(row.provider_customer_id), provider.price(current.price_id)]);
      priceDetails(price, current.plan, current.price_id);
      if (listed.object !== "list" || listed.has_more !== false || !Array.isArray(listed.data) || listed.data.some((item) => !terminal(record(item).status))) throw conflict();
      const fields = new URLSearchParams({ mode: "subscription", customer: row.provider_customer_id,
        "payment_method_types[0]": "card", "line_items[0][price]": current.price_id, "line_items[0][quantity]": "1",
        client_reference_id: actor.id, "metadata[veymont_user_id]": actor.id, "metadata[veymont_checkout_id]": current.id,
        "subscription_data[metadata][veymont_user_id]": actor.id, "subscription_data[metadata][veymont_checkout_id]": current.id,
        success_url: `${configuration.origin}/billing?checkout=returned`, cancel_url: `${configuration.origin}/billing`,
        expires_at: String(Math.floor(current.expires_at.getTime() / 1000)),
      });
      session = await provider.createCheckout(fields, current.id);
    }
    const sessionId = providerId(session.id, "cs");
    if (session.object !== "checkout.session" || session.livemode !== false || session.customer !== row.provider_customer_id || session.client_reference_id !== actor.id || record(session.metadata).veymont_checkout_id !== current.id || session.mode !== "subscription" || session.status !== "open" || (current.provider_session_id && sessionId !== current.provider_session_id)) throw conflict();
    const url = stripeRedirect(session.url, "checkout");
    if (!current.provider_session_id) {
      await db.query("UPDATE billing_checkouts SET provider_session_id=$1 WHERE id=$2", [sessionId, current.id]);
      await audit(db, actor.id, "billing.checkout_created", requestId);
    }
    return { url, testMode: true };
  });
}

export async function openBillingPortal(db: SqlClient, actor: Actor, configuration: BillingConfiguration, provider: Provider, requestId: string) {
  await eligible(db, actor, false);
  const result = await db.query<SubscriptionRow>("SELECT * FROM subscriptions WHERE user_id=$1", [actor.id]);
  const customerId = result.rows[0]?.provider_customer_id;
  if (!customerId) throw new BillingError(409, "no_billing_account", "No billing account has been created yet.");
  const [customer, portalConfiguration] = await Promise.all([provider.customer(customerId), provider.portalConfiguration(configuration.portalConfigurationId)]);
  checkCustomer(customer, actor.id, customerId);
  const features = record(portalConfiguration.features);
  if (portalConfiguration.id !== configuration.portalConfigurationId || portalConfiguration.livemode !== false || portalConfiguration.active !== true || record(features.subscription_cancel).enabled !== true || record(features.subscription_update).enabled !== false) throw new BillingError(503, "portal_unavailable", "Billing management is temporarily unavailable.");
  const session = await provider.portal(customerId, configuration.portalConfigurationId, `${configuration.origin}/billing`, requestId);
  if (session.livemode !== false || session.customer !== customerId || session.configuration !== configuration.portalConfigurationId) throw denied();
  return { url: stripeRedirect(session.url, "portal"), testMode: true };
}

// Caller holds the subscription row lock. Fetch current provider state while
// holding it so concurrently delivered old notifications cannot restore old state.
async function reconcileLocked(db: SqlClient, row: SubscriptionRow, configuration: BillingConfiguration, provider: Provider, requestId: string) {
  if (!row.provider_customer_id) return;
  checkCustomer(await provider.customer(row.provider_customer_id), row.user_id, row.provider_customer_id);
  const list = await provider.subscriptions(row.provider_customer_id);
  if (list.object !== "list" || list.has_more !== false || !Array.isArray(list.data)) throw new BillingError(503, "reconciliation_required", "Billing status needs review.");
  const current = list.data.map(record).filter((item) => !terminal(item.status));
  let subscriptionId = row.provider_subscription_id;
  let status = "inactive", accessUntil: Date | null = null, cancelAtPeriodEnd = false;
  if (current.length <= 1) {
    const candidateId = current[0]?.id || row.provider_subscription_id;
    if (candidateId) {
      const subscription = await provider.subscription(providerId(candidateId, "sub"));
      const metadata = record(subscription.metadata);
      const checkoutId = typeof metadata.veymont_checkout_id === "string" && /^[a-f0-9-]{36}$/.test(metadata.veymont_checkout_id) ? metadata.veymont_checkout_id : null;
      const checkout = checkoutId ? (await db.query<CheckoutRow>("SELECT * FROM billing_checkouts WHERE id=$1 AND user_id=$2", [checkoutId, row.user_id])).rows[0] : null;
      if (checkout && checkout.price_id === configuration.prices[checkout.plan]) {
        const entitlement = subscriptionEntitlement(subscription, { userId: row.user_id, customerId: row.provider_customer_id, subscriptionId: candidateId as string, checkoutId: checkout.id, priceId: checkout.price_id, plan: checkout.plan });
        subscriptionId = providerId(candidateId, "sub");
        status = entitlement.status; accessUntil = entitlement.accessUntil; cancelAtPeriodEnd = entitlement.cancelAtPeriodEnd;
        if (status === "active" || status === "canceled") await db.query("UPDATE billing_checkouts SET closed_at=coalesce(closed_at,now()) WHERE id=$1", [checkout.id]);
      }
    }
  }
  await db.query(`UPDATE subscriptions SET provider_subscription_id=$1,status=$2,access_until=$3,
    cancel_at_period_end=$4,reconciled_at=clock_timestamp() WHERE user_id=$5`, [subscriptionId, status, accessUntil, cancelAtPeriodEnd, row.user_id]);
  await audit(db, row.user_id, current.length > 1 ? "billing.multiple_subscriptions" : "billing.reconciled", requestId);
}

export async function reconcileBilling(db: SqlClient, userId: string, configuration: BillingConfiguration, provider: Provider, requestId: string, onlyIfStale = false) {
  return transaction(db, async () => {
    const found = await db.query<SubscriptionRow>("SELECT * FROM subscriptions WHERE user_id=$1 FOR UPDATE", [uuid(userId)]);
    const row = found.rows[0];
    if (!row?.provider_customer_id) return;
    if (onlyIfStale && row.reconciled_at && row.reconciled_at.getTime() > Date.now() - 300000 && row.reconciled_at.getTime() <= Date.now() + 5000) return;
    await reconcileLocked(db, row, configuration, provider, requestId);
  });
}

export async function processBillingEvent(db: SqlClient, event: BillingEvent, configuration: BillingConfiguration, provider: Provider, requestId: string) {
  return transaction(db, async () => {
    const seen = await db.query("INSERT INTO billing_events(id,type) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id", [event.id, event.type]);
    if (!seen.rows.length) return { received: true, duplicate: true };
    const direct = ["customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "invoice.paid", "invoice.payment_failed", "invoice.payment_action_required", "checkout.session.completed", "checkout.session.expired", "charge.refunded", "charge.updated"];
    const viaCharge = ["charge.dispute.created", "charge.dispute.updated", "charge.dispute.closed", "refund.updated", "refund.created"];
    let customer: unknown;
    if (direct.includes(event.type)) customer = event.object.customer;
    else if (viaCharge.includes(event.type)) customer = (await provider.charge(providerId(event.object.charge, "ch"))).customer;
    else return { received: true, ignored: true };
    if (typeof customer !== "string") throw new BillingError(503, "reconciliation_required", "Billing status needs review.");
    const result = await db.query<SubscriptionRow>("SELECT * FROM subscriptions WHERE provider_customer_id=$1 FOR UPDATE", [providerId(customer, "cus")]);
    if (!result.rows[0]) return { received: true, ignored: true };
    await reconcileLocked(db, result.rows[0], configuration, provider, requestId);
    return { received: true, duplicate: false };
  });
}
