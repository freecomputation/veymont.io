import { billingRequest, emptyBillingInput } from "@/lib/billing/server";
import { reconcileBilling } from "@/lib/billing/store";
export const runtime = "nodejs";
export function POST(request: Request) {
  return billingRequest(request, "reconcile", async ({ db, actor, body, configuration, provider, requestId }) => {
    emptyBillingInput(body);
    await reconcileBilling(db, actor.id, configuration, provider, requestId);
    return { refreshed: true };
  });
}
