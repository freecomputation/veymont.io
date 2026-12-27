import { admissionRequest } from "@/lib/admissions/server";
import { object, AdmissionError } from "@/lib/admissions/validation";
import { withEmailDatabase } from "@/lib/database/client";
import { emailConfiguration } from "@/lib/email/config";
import { drainOneEmail, emailStatus, requireEmailAdmin } from "@/lib/email/store";
import { ResendProvider } from "@/lib/email/provider";
async function handle(request: Request) {
  return admissionRequest(request, { staff: true, scope: "admin" }, async ({ actor, body }) => {
    const configuration = emailConfiguration();
    if (!configuration) throw new AdmissionError(503, "email_unavailable", "Staging email delivery is not configured.");
    if (request.method !== "GET") object(body, []);
    return withEmailDatabase(async (db) => {
      await requireEmailAdmin(db, actor);
      if (request.method === "POST") await drainOneEmail(db, configuration, new ResendProvider(configuration));
      return { queue: await emailStatus(db) };
    });
  });
}
export const GET = handle;
export const POST = handle;
