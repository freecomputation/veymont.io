import { admissionRequest } from "@/lib/admissions/server";
import { reviewApplication } from "@/lib/admissions/store";
import { parseReview, uuid } from "@/lib/admissions/validation";
export const dynamic = "force-dynamic";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return admissionRequest(request, { staff: true, scope: "admin" }, async ({ db, actor, body, requestId }) =>
    reviewApplication(db, actor, uuid((await context.params).id), parseReview(body), requestId));
}
