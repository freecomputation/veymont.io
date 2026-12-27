import assert from "node:assert/strict";
import test from "node:test";
import { createHmac } from "node:crypto";
import { billingConfiguration, STRIPE_API_VERSION } from "../lib/billing/config.ts";
import { verifyBillingEvent } from "../lib/billing/webhook.ts";
import { checkoutInput, readBillingBytes } from "../lib/billing/validation.ts";
import { StripeProvider, stripeRedirect } from "../lib/billing/provider.ts";
import { priceDetails, subscriptionEntitlement } from "../lib/billing/policy.ts";

const now = 1800000000000;
const webhookSecret = "whsec_synthetic";
const sign = (raw: Uint8Array, at = now / 1000) => `t=${at},v1=${createHmac("sha256", webhookSecret).update(`${at}.`).update(raw).digest("hex")}`;
const event = () => ({ id: "evt_synthetic", object: "event", api_version: STRIPE_API_VERSION, livemode: false, type: "invoice.paid", data: { object: { id: "in_synthetic" } } });
const encode = (data: unknown) => new TextEncoder().encode(JSON.stringify(data));
const config = () => ({ AUTH_ENABLED: "true", BILLING_ENABLED: "true", VEYMONT_ENV: "staging", NEXT_PUBLIC_SITE_URL: "https://staging.example.com", PRIVACY_NOTICE_URL: "/privacy", PRIVACY_NOTICE_VERSION: "test-v1", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_fixture", CLERK_SECRET_KEY: "sk_test_fixture", DATABASE_URL: "postgresql://app:fixture@ep-example.neon.tech/test?sslmode=require", BILLING_DATABASE_URL: "postgresql://billing:fixture@ep-example.neon.tech/test?sslmode=require", STRIPE_SECRET_KEY: "sk_test_fixture", STRIPE_WEBHOOK_SECRET: webhookSecret, STRIPE_FOUNDING_MONTHLY_PRICE_ID: "price_month", STRIPE_FOUNDING_ANNUAL_PRICE_ID: "price_year", STRIPE_PORTAL_CONFIGURATION_ID: "bpc_fixture", TERMS_NOTICE_URL: "/terms", TERMS_NOTICE_VERSION: "test-v1" });
const price = () => ({ id: "price_month", object: "price", livemode: false, active: true, currency: "usd", type: "recurring", billing_scheme: "per_unit", unit_amount: 4900, recurring: { interval: "month", interval_count: 1, usage_type: "licensed" } });
const binding = { userId: "internal-user", customerId: "cus_fixture", subscriptionId: "sub_fixture", checkoutId: "internal-checkout", priceId: "price_month", plan: "monthly" as const };
function paidSubscription() {
  const start = now / 1000 - 86400, end = now / 1000 + 86400;
  return { id: binding.subscriptionId, object: "subscription", customer: binding.customerId, livemode: false, status: "active", collection_method: "charge_automatically", metadata: { veymont_user_id: binding.userId, veymont_checkout_id: binding.checkoutId }, current_period_start: start, current_period_end: end, cancel_at_period_end: false,
    items: { data: [{ quantity: 1, price: price() }], has_more: false },
    latest_invoice: { id: "in_fixture", object: "invoice", livemode: false, customer: binding.customerId, subscription: binding.subscriptionId, status: "paid", paid: true, currency: "usd", amount_paid: 4900, amount_remaining: 0,
      charge: { object: "charge", livemode: false, customer: binding.customerId, invoice: "in_fixture", status: "succeeded", paid: true, captured: true, refunded: false, amount_refunded: 0, disputed: false, currency: "usd" },
      lines: { has_more: false, data: [{ type: "subscription", subscription: binding.subscriptionId, price: { id: "price_month" }, quantity: 1, proration: false, period: { start, end } }] } } };
}

test("billing requires explicit isolated configuration and separate database credentials", () => {
  assert.equal(billingConfiguration({}), null);
  assert.ok(billingConfiguration(config()));
  for (const override of [{ BILLING_ENABLED: "false" }, { STRIPE_SECRET_KEY: "sk_live_fixture" }, { STRIPE_WEBHOOK_SECRET: "" }, { TERMS_NOTICE_URL: "https://elsewhere.example/terms" }, { TERMS_NOTICE_VERSION: "" }, { STRIPE_PORTAL_CONFIGURATION_ID: "" }, { STRIPE_FOUNDING_ANNUAL_PRICE_ID: "price_month" }, { BILLING_DATABASE_URL: config().DATABASE_URL }, { BILLING_DATABASE_URL: "postgresql://b:p@ep-example.neon.tech/test?sslmode=disable" }]) assert.equal(billingConfiguration({ ...config(), ...override }), null);
});
test("checkout accepts only a plan and current explicit terms consent", () => {
  const input = { plan: "monthly", termsAccepted: true, termsVersion: "test-v1" };
  assert.equal(checkoutInput(input, "test-v1"), "monthly");
  for (const key of ["userId", "customer", "price", "subscriptionId", "status", "success_url"]) assert.throws(() => checkoutInput({ ...input, [key]: "forged" }, "test-v1"));
  for (const value of [null, [], { ...input, plan: ["monthly"] }, { ...input, termsAccepted: false }, { ...input, termsVersion: "old" }]) assert.throws(() => checkoutInput(value, "test-v1"));
});
test("webhook verification authenticates exact raw bytes before accepting test events", () => {
  const raw = encode(event());
  assert.equal(verifyBillingEvent(raw, sign(raw), webhookSecret, now).id, "evt_synthetic");
  for (const header of [null, "", sign(raw) + ",t=1800000000", sign(raw).replace(/v1=./, "v1=x"), sign(raw, now / 1000 - 301), sign(raw, now / 1000 + 301)]) assert.throws(() => verifyBillingEvent(raw, header, webhookSecret, now));
  assert.throws(() => verifyBillingEvent(encode({ ...event(), id: "evt_changed" }), sign(raw), webhookSecret, now));
  assert.equal(verifyBillingEvent(raw, sign(raw) + ",v1=" + "0".repeat(64), webhookSecret, now).id, "evt_synthetic");
});
test("valid signatures do not authorize live, connected-account or different-version events", () => {
  for (const override of [{ livemode: true }, { account: "acct_other" }, { api_version: "2026-08-26.dahlia" }, { data: null }, { id: "invalid" }]) {
    const raw = encode({ ...event(), ...override });
    assert.throws(() => verifyBillingEvent(raw, sign(raw), webhookSecret, now));
  }
});
test("billing body size is checked from bytes, even without a content length", async () => {
  await assert.rejects(readBillingBytes(new Response("x".repeat(33)).body, 32));
  assert.deepEqual(await readBillingBytes(new Response("abc").body, 3), new Uint8Array([97, 98, 99]));
});
test("Stripe transport is test-only, versioned, bounded and never follows redirects", async () => {
  assert.throws(() => new StripeProvider("sk_live_fixture"));
  const provider = new StripeProvider("sk_test_fixture", (async (url, options) => {
    assert.equal(url, "https://api.stripe.com/v1/prices/price_month");
    assert.equal(new Headers(options?.headers).get("Stripe-Version"), STRIPE_API_VERSION);
    assert.equal(options?.redirect, "error"); assert.equal(options?.cache, "no-store"); assert.ok(options?.signal);
    return Response.json(price());
  }) as typeof fetch);
  assert.equal((await provider.price("price_month")).id, "price_month");
  assert.throws(() => provider.price("price_evil/../../customers"));
  const failed = new StripeProvider("sk_test_fixture", (async () => new Response("private-diagnostic", { status: 500 })) as typeof fetch);
  await assert.rejects(failed.price("price_month"), (error: unknown) => error instanceof Error && !error.message.includes("private-diagnostic"));
});
test("billing redirects are restricted to the intended Stripe hosted products", () => {
  assert.ok(stripeRedirect("https://checkout.stripe.com/c/pay/test_fixture#opaque", "checkout"));
  assert.ok(stripeRedirect("https://billing.stripe.com/p/session/test_fixture", "portal"));
  for (const value of ["http://checkout.stripe.com/x", "https://checkout.stripe.com.evil.example/x", "https://secret@checkout.stripe.com/x", "https://billing.stripe.com/x", "https://checkout.stripe.com:444/x"]) assert.throws(() => stripeRedirect(value, "checkout"));
});
test("server prices must match the configured plan, mode, currency and recurrence", () => {
  assert.equal(priceDetails(price(), "monthly", "price_month").amount, 4900);
  for (const override of [{ id: "price_other" }, { livemode: true }, { active: false }, { currency: "eur" }, { unit_amount: 0 }, { recurring: { interval: "year", interval_count: 1, usage_type: "licensed" } }]) assert.throws(() => priceDetails({ ...price(), ...override }, "monthly", "price_month"));
});
test("only a paid bound subscription grants access until the verified period end", () => {
  assert.equal(subscriptionEntitlement(paidSubscription(), binding, now).status, "active");
  assert.equal(subscriptionEntitlement(paidSubscription(), binding, now).accessUntil?.getTime(), now + 86400000);
  for (const override of [{ userId: "other" }, { customerId: "cus_other" }, { subscriptionId: "sub_other" }, { checkoutId: "other" }, { priceId: "price_other" }]) assert.equal(subscriptionEntitlement(paidSubscription(), { ...binding, ...override }, now).status, "inactive");
});
test("redirect-only success, trials, incomplete payments, pauses and expired periods do not grant access", () => {
  for (const override of [{ status: "trialing" }, { status: "incomplete" }, { latest_invoice: null }, { pause_collection: { behavior: "void" } }, { current_period_end: now / 1000 }, { current_period_start: now / 1000 + 1 }, { livemode: true }]) assert.equal(subscriptionEntitlement({ ...paidSubscription(), ...override }, binding, now).accessUntil, null);
});
test("failed, refunded, disputed and partially refunded current invoices revoke access", () => {
  const subscription = paidSubscription();
  for (const override of [{ status: "open" }, { paid: false }, { amount_paid: 100 }, { amount_remaining: 1 }]) assert.equal(subscriptionEntitlement({ ...subscription, latest_invoice: { ...subscription.latest_invoice, ...override } }, binding, now).accessUntil, null);
  for (const override of [{ refunded: true }, { amount_refunded: 1 }, { disputed: true }, { captured: false }, { customer: "cus_other" }, { invoice: "in_other" }]) assert.equal(subscriptionEntitlement({ ...subscription, latest_invoice: { ...subscription.latest_invoice, charge: { ...subscription.latest_invoice.charge, ...override } } }, binding, now).accessUntil, null);
});
test("immediate cancellation revokes access while paid period-end cancellation retains it", () => {
  assert.equal(subscriptionEntitlement({ ...paidSubscription(), status: "canceled" }, binding, now).status, "canceled");
  const ending = subscriptionEntitlement({ ...paidSubscription(), cancel_at_period_end: true }, binding, now);
  assert.equal(ending.status, "active"); assert.equal(ending.cancelAtPeriodEnd, true);
});
test("archiving a price stops new checkout without revoking a verified paid period", () => {
  const subscription = paidSubscription();
  subscription.items.data[0].price.active = false;
  assert.throws(() => priceDetails(subscription.items.data[0].price, "monthly", "price_month"));
  assert.equal(subscriptionEntitlement(subscription, binding, now).status, "active");
});
test("mismatched invoice periods and extra subscription items never grant access", () => {
  const subscription = paidSubscription();
  subscription.latest_invoice.lines.data[0].period.end++;
  assert.equal(subscriptionEntitlement(subscription, binding, now).accessUntil, null);
  const extra = paidSubscription(); extra.items.data.push(extra.items.data[0]);
  assert.equal(subscriptionEntitlement(extra, binding, now).accessUntil, null);
});
