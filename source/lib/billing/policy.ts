import { BillingError, providerId, record } from "./validation.ts";

export type Plan = "monthly" | "annual";
export function priceDetails(value: unknown, plan: Plan, expectedId: string, requireActive = true) {
  const price = record(value);
  const recurring = record(price.recurring);
  if (price.id !== expectedId || price.object !== "price" || price.livemode !== false || typeof price.active !== "boolean" || (requireActive && price.active !== true) || price.currency !== "usd" || price.type !== "recurring" || price.billing_scheme !== "per_unit" || !Number.isSafeInteger(price.unit_amount) || (price.unit_amount as number) < 1 || recurring.interval !== (plan === "monthly" ? "month" : "year") || recurring.interval_count !== 1 || recurring.usage_type !== "licensed" || price.transform_quantity) throw new BillingError(503, "invalid_price", "This membership plan is temporarily unavailable.");
  return { id: providerId(price.id, "price"), plan, amount: price.unit_amount as number, currency: "usd" as const };
}

export type Entitlement = { status: "inactive" | "active" | "past_due" | "canceled"; accessUntil: Date | null; cancelAtPeriodEnd: boolean };
export type SubscriptionBinding = { userId: string; customerId: string; subscriptionId: string; checkoutId: string; priceId: string; plan: Plan };

// Only a fresh retrieval from Stripe may enter this function. Webhook payloads
// are notifications, never the authority for paid access.
export function subscriptionEntitlement(value: unknown, binding: SubscriptionBinding, now = Date.now()): Entitlement {
  const subscription = record(value);
  const denied: Entitlement = { status: subscription.status === "canceled" ? "canceled" : ["past_due", "unpaid"].includes(String(subscription.status)) ? "past_due" : "inactive", accessUntil: null, cancelAtPeriodEnd: subscription.cancel_at_period_end === true };
  try {
    const metadata = record(subscription.metadata);
    const items = record(subscription.items);
    if (subscription.object !== "subscription" || subscription.id !== binding.subscriptionId || subscription.customer !== binding.customerId || subscription.livemode !== false || metadata.veymont_user_id !== binding.userId || metadata.veymont_checkout_id !== binding.checkoutId || subscription.status !== "active" || subscription.pause_collection || subscription.pending_update || subscription.collection_method !== "charge_automatically" || !Array.isArray(items.data) || items.data.length !== 1 || items.has_more !== false) return denied;
    const item = record(items.data[0]);
    const price = priceDetails(item.price, binding.plan, binding.priceId, false);
    if (item.quantity !== 1) return denied;
    const invoice = record(subscription.latest_invoice);
    const charge = record(invoice.charge);
    const lines = record(invoice.lines);
    const periodEnd = subscription.current_period_end;
    const periodStart = subscription.current_period_start;
    if (!Number.isFinite(now) || !Number.isSafeInteger(periodEnd) || !Number.isSafeInteger(periodStart) || (periodStart as number) * 1000 > now || (periodEnd as number) * 1000 <= now || (periodEnd as number) <= (periodStart as number)) return denied;
    if (invoice.object !== "invoice" || invoice.livemode !== false || invoice.customer !== binding.customerId || invoice.subscription !== binding.subscriptionId || invoice.status !== "paid" || invoice.paid !== true || invoice.currency !== "usd" || !Number.isSafeInteger(invoice.amount_paid) || (invoice.amount_paid as number) < price.amount || invoice.amount_remaining !== 0) return denied;
    if (charge.object !== "charge" || charge.livemode !== false || charge.customer !== binding.customerId || charge.invoice !== invoice.id || charge.status !== "succeeded" || charge.paid !== true || charge.captured !== true || charge.refunded !== false || charge.amount_refunded !== 0 || charge.disputed !== false || charge.currency !== "usd") return denied;
    if (!Array.isArray(lines.data) || lines.has_more !== false) return denied;
    const paidLine = lines.data.some((value) => {
      const line = record(value);
      const period = record(line.period);
      return line.type === "subscription" && line.subscription === binding.subscriptionId && record(line.price).id === binding.priceId && line.quantity === 1 && line.proration === false && period.start === periodStart && period.end === periodEnd;
    });
    if (!paidLine) return denied;
    return { status: "active", accessUntil: new Date((periodEnd as number) * 1000), cancelAtPeriodEnd: subscription.cancel_at_period_end === true };
  } catch { return denied; }
}
