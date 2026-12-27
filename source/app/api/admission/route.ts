import { admissionRequest } from "@/lib/admissions/server";
import { ownAdmission } from "@/lib/admissions/store";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  return admissionRequest(request, {}, async ({ db, actor }) => ({ application: await ownAdmission(db, actor) }));
}
