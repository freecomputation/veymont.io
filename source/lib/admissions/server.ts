import "server-only";
import { randomUUID } from "node:crypto";
import { reverificationErrorResponse } from "@clerk/nextjs/server";
import { getCurrentAccount } from "@/lib/auth/session";
import { staffAccess } from "@/lib/auth/staff-policy";
import { withDatabase } from "@/lib/database/client";
import type { SqlClient } from "@/lib/database/sql";
import { consumeRateLimit, type Actor } from "./store";
import { admissionsConfiguration } from "./config";
import { jsonResponse, readJson } from "./http";
import { AdmissionError } from "./validation";

type Configuration = NonNullable<ReturnType<typeof admissionsConfiguration>>;
type Context = { db: SqlClient; actor: Actor; body: unknown; requestId: string; configuration: Configuration };
export async function admissionRequest(request: Request, options: { staff?: boolean; scope?: "apply" | "accept" | "admin" }, operation: (context: Context) => Promise<unknown>) {
  const requestId = randomUUID();
  try {
    const configuration = admissionsConfiguration();
    if (!configuration) throw new AdmissionError(503, "not_available", "Admissions are not available yet.");
    const body = request.method === "GET" ? null : await readJson(request, configuration.origin);
    const account = await getCurrentAccount();
    if (!account) throw new AdmissionError(401, "sign_in_required", "Sign in with a verified email address.");
    if (options.staff) {
      const access = staffAccess(account);
      if (access === "denied") throw new AdmissionError(403, "access_denied", "Access is not available.");
      if (access === "enroll") throw new AdmissionError(403, "staff_mfa_enrollment_required", "Enable a second factor in account security before accessing administration.");
      if (access === "reverify") {
        // Return before executing the operation, so the SDK may safely retry after
        // verification. A cancelled prompt or failed factor never runs the action.
        const response = reverificationErrorResponse("strict_mfa");
        response.headers.set("Cache-Control", "no-store");
        response.headers.set("Referrer-Policy", "no-referrer");
        response.headers.set("X-Content-Type-Options", "nosniff");
        return response;
      }
    }
    const result = await withDatabase(async (db) => {
      if (options.scope) await consumeRateLimit(db, account.actor, options.scope);
      return operation({ db, actor: account.actor, body, requestId, configuration });
    });
    return jsonResponse(result);
  } catch (error) {
    if (error instanceof AdmissionError) return jsonResponse({ error: error.code, message: error.message, requestId }, error.status);
    console.error("admissions_request_failed", { requestId });
    return jsonResponse({ error: "temporarily_unavailable", message: "The service is temporarily unavailable. Try again later.", requestId }, 503);
  }
}
