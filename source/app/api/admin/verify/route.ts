import { admissionRequest } from "@/lib/admissions/server";
import { object } from "@/lib/admissions/validation";
export const dynamic = "force-dynamic";

// No application records or new authorization token are returned. Every later
// staff request still verifies identity, fresh MFA and database authorization.
export async function POST(request: Request) {
  return admissionRequest(request, { staff: true, scope: "admin" }, async ({ body }) => {
    object(body, []);
    return { verified: true };
  });
}
