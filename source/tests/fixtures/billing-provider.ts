import type { Provider } from "../../lib/billing/store.ts";
import { record } from "../../lib/billing/validation.ts";

// Synthetic provider state exists only in tests; no route/config can select it.
export class BillingProviderFixture implements Provider {
  customers = new Map<string, Record<string, unknown>>();
  sessions = new Map<string, Record<string, unknown>>();
  subscriptionRows = new Map<string, Record<string, unknown>>();
  sessionCreates = 0;
  customerCreates = 0;
  subscriptionReads = 0;
  failReads = false;
  async price(id: string) {
    return { id, object: "price", livemode: false, active: true, currency: "usd", type: "recurring", billing_scheme: "per_unit", unit_amount: id === "price_month" ? 4900 : 49000, recurring: { interval: id === "price_month" ? "month" : "year", interval_count: 1, usage_type: "licensed" } };
  }
  async createCustomer(userId: string) {
    const id = `cus_${userId.replaceAll("-", "")}`;
    if (!this.customers.has(id)) { this.customers.set(id, { id, object: "customer", livemode: false, metadata: { veymont_user_id: userId } }); this.customerCreates++; }
    return this.customers.get(id)!;
  }
  async customer(id: string) { return this.customers.get(id)!; }
  async subscriptions(customer: string) {
    if (this.failReads) throw new Error("synthetic-provider-outage");
    this.subscriptionReads++;
    return { object: "list", has_more: false, data: [...this.subscriptionRows.values()].filter((row) => row.customer === customer) };
  }
  async subscription(id: string) { return this.subscriptionRows.get(id)!; }
  async checkout(id: string) { return [...this.sessions.values()].find((session) => session.id === id)!; }
  async createCheckout(fields: URLSearchParams, attemptId: string) {
    if (!this.sessions.has(attemptId)) {
      this.sessionCreates++;
      this.sessions.set(attemptId, { id: `cs_test_${attemptId.replaceAll("-", "")}`, object: "checkout.session", livemode: false, status: "open", mode: "subscription", customer: fields.get("customer"), client_reference_id: fields.get("client_reference_id"), metadata: { veymont_user_id: fields.get("metadata[veymont_user_id]"), veymont_checkout_id: attemptId }, url: `https://checkout.stripe.com/c/pay/test_${attemptId}`, priceId: fields.get("line_items[0][price]") });
    }
    return this.sessions.get(attemptId)!;
  }
  async portalConfiguration(id: string) { return { id, active: true, livemode: false, features: { subscription_cancel: { enabled: true }, subscription_update: { enabled: false } } }; }
  async portal(customer: string, configuration: string, returnUrl: string) { return { customer, configuration, return_url: returnUrl, livemode: false, url: `https://billing.stripe.com/p/session/test_${customer}` }; }
  async charge(id: string) {
    for (const subscription of this.subscriptionRows.values()) {
      const charge = record(record(subscription.latest_invoice).charge);
      if (charge.id === id) return charge;
    }
    throw new Error("synthetic-charge-missing");
  }
  async pay(attemptId: string) {
    const session = this.sessions.get(attemptId)!;
    session.status = "complete";
    const id = `sub_${attemptId.replaceAll("-", "")}`, invoice = `in_${attemptId.replaceAll("-", "")}`;
    const start = Math.floor(Date.now() / 1000) - 60, end = start + 86400;
    const price = await this.price(String(session.priceId));
    const subscription = { id, object: "subscription", customer: session.customer, livemode: false, status: "active", collection_method: "charge_automatically", metadata: { ...record(session.metadata) }, current_period_start: start, current_period_end: end, cancel_at_period_end: false,
      items: { data: [{ quantity: 1, price }], has_more: false }, latest_invoice: { id: invoice, object: "invoice", livemode: false, customer: session.customer, subscription: id, status: "paid", paid: true, currency: "usd", amount_paid: price.unit_amount, amount_remaining: 0,
        charge: { id: `ch_${attemptId.replaceAll("-", "")}`, object: "charge", livemode: false, customer: session.customer, invoice, status: "succeeded", paid: true, captured: true, refunded: false, amount_refunded: 0, disputed: false, currency: "usd" },
        lines: { has_more: false, data: [{ type: "subscription", subscription: id, price: { id: price.id }, quantity: 1, proration: false, period: { start, end } }] } } };
    this.subscriptionRows.set(id, subscription);
    return subscription;
  }
}
