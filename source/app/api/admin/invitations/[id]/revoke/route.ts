import { admissionRequest } from "@/lib/admissions/server";
import { revokeInvitation } from "@/lib/admissions/store";
import { object, uuid } from "@/lib/admissions/validation";
export const dynamic = "force-dynamic";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return admissionRequest(request, { staff: true, scope: "admin" }, async ({ db, actor, body, requestId }) => {
    object(body, []);
    return revokeInvitation(db, actor, uuid((await context.params).id), requestId);
  });
}
