import { randomUUID } from "node:crypto";
import { billingConfiguration } from "@/lib/billing/config";
import { BillingError, readBillingBytes } from "@/lib/billing/validation";
import { verifyBillingEvent } from "@/lib/billing/webhook";
import { StripeProvider } from "@/lib/billing/provider";
import { processBillingEvent } from "@/lib/billing/store";
import { billingFailure } from "@/lib/billing/server";
import { withBillingDatabase } from "@/lib/database/client";
import { jsonResponse } from "@/lib/admissions/http";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const requestId = randomUUID();
  try {
    const configuration = billingConfiguration();
    if (!configuration) throw new BillingError(503, "billing_unavailable", "Billing is not open yet.");
    const signature = request.headers.get("stripe-signature");
    if (!signature || signature.length > 4096) throw new BillingError(400, "invalid_webhook", "Webhook could not be verified.");
    const raw = await readBillingBytes(request.body, 262144);
    const event = verifyBillingEvent(raw, signature, process.env.STRIPE_WEBHOOK_SECRET!);
    return jsonResponse(await withBillingDatabase((db) => processBillingEvent(db, event, configuration, new StripeProvider(process.env.STRIPE_SECRET_KEY!), requestId)));
  } catch (error) { return billingFailure(error, requestId); }
}
