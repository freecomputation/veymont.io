import { STRIPE_API_VERSION } from "./config.ts";
import { BillingError, providerId, readBillingBytes, record } from "./validation.ts";

// The REST contract is deliberately versioned. No SDK or account-default version
// may silently change invoice/subscription fields used for entitlement decisions.
export class StripeProvider {
  private secret: string;
  private fetcher: typeof fetch;
  constructor(secret: string, fetcher: typeof fetch = fetch) {
    if (!secret.startsWith("sk_test_")) throw new BillingError(503, "billing_unavailable", "Test billing is not configured.");
    this.secret = secret; this.fetcher = fetcher;
  }
  private async request(path: string, method = "GET", fields?: URLSearchParams, idempotencyKey?: string) {
    try {
      const response = await this.fetcher(`https://api.stripe.com/v1/${path}`, {
        method, headers: { Authorization: `Bearer ${this.secret}`, "Stripe-Version": STRIPE_API_VERSION,
          ...(fields ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
          ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) },
        body: fields, signal: AbortSignal.timeout(10000), redirect: "error", cache: "no-store",
      });
      if (!response.ok) { await response.body?.cancel(); throw new Error("provider_request_failed"); }
      const bytes = await readBillingBytes(response.body, 262144);
      return record(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)));
    } catch { throw new BillingError(503, "provider_unavailable", "Billing is temporarily unavailable. Check your billing status before retrying."); }
  }
  price(id: string) { return this.request(`prices/${providerId(id, "price")}`); }
  customer(id: string) { return this.request(`customers/${providerId(id, "cus")}`); }
  charge(id: string) { return this.request(`charges/${providerId(id, "ch")}`); }
  portalConfiguration(id: string) { return this.request(`billing_portal/configurations/${providerId(id, "bpc")}`); }
  createCustomer(userId: string) { return this.request("customers", "POST", new URLSearchParams({ "metadata[veymont_user_id]": userId }), `veymont-customer-${userId}`); }
  subscriptions(customer: string) { return this.request(`subscriptions?${new URLSearchParams({ customer: providerId(customer, "cus"), status: "all", limit: "100" })}`); }
  subscription(id: string) { return this.request(`subscriptions/${providerId(id, "sub")}?${new URLSearchParams({ "expand[]": "latest_invoice.charge" })}`); }
  checkout(id: string) { return this.request(`checkout/sessions/${providerId(id, "cs")}`); }
  createCheckout(fields: URLSearchParams, attemptId: string) { return this.request("checkout/sessions", "POST", fields, `veymont-checkout-${attemptId}`); }
  portal(customer: string, configuration: string, returnUrl: string, requestId: string) {
    return this.request("billing_portal/sessions", "POST", new URLSearchParams({ customer: providerId(customer, "cus"), configuration: providerId(configuration, "bpc"), return_url: returnUrl }), `veymont-portal-${requestId}`);
  }
}

export function stripeRedirect(value: unknown, purpose: "checkout" | "portal") {
  if (typeof value !== "string" || value.length > 4096) throw new BillingError(503, "provider_unavailable", "Billing is temporarily unavailable.");
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== (purpose === "checkout" ? "checkout.stripe.com" : "billing.stripe.com") || url.port || url.username || url.password) throw new BillingError(503, "provider_unavailable", "Billing is temporarily unavailable.");
  return url.href;
}
