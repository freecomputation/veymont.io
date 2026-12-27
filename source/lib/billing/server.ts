import "server-only";
import { randomUUID } from "node:crypto";
import { getCurrentAccount, getPrivacyActor } from "../auth/session";
import { withBillingDatabase } from "../database/client";
import { readJson, jsonResponse } from "../admissions/http";
import { AdmissionError } from "../admissions/validation";
import { billingConfiguration, type BillingConfiguration } from "./config";
import { StripeProvider } from "./provider";
import { BillingError } from "./validation";
import { billingRateLimit } from "./store";
import type { SqlClient } from "../database/sql";
import type { Actor } from "../admissions/store";

type Context = { db: SqlClient; actor: Actor; body: unknown; provider: StripeProvider; configuration: BillingConfiguration; requestId: string };
export function billingFailure(error: unknown, requestId: string) {
  if (error instanceof BillingError || error instanceof AdmissionError) return jsonResponse({ error: error.code, message: error.message, requestId }, error.status);
  console.error("billing_request_failed", { requestId });
  return jsonResponse({ error: "temporarily_unavailable", message: "Billing is temporarily unavailable. Check your billing status before retrying.", requestId }, 503);
}
export async function billingRequest(request: Request, scope: "checkout" | "portal" | "reconcile", operation: (context: Context) => Promise<unknown>) {
  const requestId = randomUUID();
  try {
    const configuration = billingConfiguration();
    if (!configuration) throw new BillingError(503, "billing_unavailable", "Billing is not open yet.");
    const body = await readJson(request, configuration.origin);
    const actor = scope === "portal" ? await getPrivacyActor() : (await getCurrentAccount())?.actor;
    if (!actor) throw new BillingError(401, "sign_in_required", "Sign in with your verified account.");
    const result = await withBillingDatabase(async (db) => {
      await billingRateLimit(db, actor, scope);
      return operation({ db, actor, body, provider: new StripeProvider(process.env.STRIPE_SECRET_KEY!), configuration, requestId });
    });
    return jsonResponse(result);
  } catch (error) { return billingFailure(error, requestId); }
}

export function emptyBillingInput(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length) throw new BillingError(400, "invalid_input", "No account or subscription identifiers may be supplied.");
}
