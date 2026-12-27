import { admissionRequest } from "@/lib/admissions/server";
import { acceptInvitation } from "@/lib/admissions/store";
import { invitationToken, object } from "@/lib/admissions/validation";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  return admissionRequest(request, { scope: "accept" }, async ({ db, actor, body, requestId }) => {
    const input = object(body, ["token"]);
    return acceptInvitation(db, actor, invitationToken(input.token), requestId);
  });
}
