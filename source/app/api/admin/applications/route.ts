import { admissionRequest } from "@/lib/admissions/server";
import { listApplications } from "@/lib/admissions/store";
import { pageNumber } from "@/lib/admissions/validation";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  return admissionRequest(request, { staff: true, scope: "admin" }, async ({ db, actor }) => {
    const page = pageNumber(new URL(request.url).searchParams.get("page"));
    return { applications: await listApplications(db, actor, page), page };
  });
}
