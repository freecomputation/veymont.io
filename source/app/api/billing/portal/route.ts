import { billingRequest, emptyBillingInput } from "@/lib/billing/server";
import { openBillingPortal } from "@/lib/billing/store";
export const runtime = "nodejs";
export function POST(request: Request) {
  return billingRequest(request, "portal", ({ db, actor, body, configuration, provider, requestId }) => {
    emptyBillingInput(body);
    return openBillingPortal(db, actor, configuration, provider, requestId);
  });
}
