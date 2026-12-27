import "server-only";
import { randomUUID } from "node:crypto";
import { reverificationErrorResponse } from "@clerk/nextjs/server";
import { getCurrentAccount, getPrivacyActor } from "../auth/session";
import { withChatDatabase } from "../database/client";
import type { SqlClient } from "../database/sql";
import type { Actor } from "../admissions/store";
import { jsonResponse, readJson } from "../admissions/http";
import { AdmissionError } from "../admissions/validation";
import { ContentError } from "../content/validation";
import { requireContentAccess } from "../content/store";
import { ChatError } from "./validation";
import { chatConfiguration } from "./config";
import { chatRateLimit } from "./store";
type Context = { db: SqlClient; actor: Actor; body: unknown; requestId: string };
export async function chatRequest(request: Request, mode: "member" | "admin" | "privacy", scope: string, operation: (context: Context) => Promise<unknown>) {
  const requestId = randomUUID();
  try {
    const configuration = chatConfiguration();
    if (!configuration) throw new ChatError(503, "not_available", "Member conversations and mentorship are not open yet.");
    const body = request.method === "GET" ? null : await readJson(request, configuration.origin, 16384);
    const account = mode === "privacy" ? null : await getCurrentAccount();
    const actor = mode === "privacy" ? await getPrivacyActor() : account?.actor;
    if (!actor) throw new ChatError(401, "sign_in_required", "Sign in with your verified account.");
    if (mode === "admin" && account?.principal.role === "admin" && !account.principal.suspended) {
      if (!account.mfaEnrolled) throw new ChatError(403, "staff_mfa_enrollment_required", "Enable a second factor in account security.");
      if (!actor.mfaVerified) { const response = reverificationErrorResponse("strict_mfa"); response.headers.set("Cache-Control", "no-store"); return response; }
    }
    const result = await withChatDatabase(async (db) => {
      if (mode !== "privacy") await requireContentAccess(db, actor, mode);
      const limit = scope === "messages-read" ? 600 : scope === "send" ? 200 : scope === "report" || scope === "open-direct" ? 10 : scope === "mentor-request" ? 5 : scope === "threads-read" ? 180 : 60;
      // Counters commit before the operation transaction, including rejected attempts.
      await chatRateLimit(db, actor, scope, limit, scope === "mentor-request" ? 86400 : 3600);
      if (scope === "send") await chatRateLimit(db, actor, "send-burst", 30, 60);
      return operation({ db, actor, body, requestId });
    });
    return jsonResponse(result);
  } catch (error) {
    if (error instanceof ChatError || error instanceof ContentError || error instanceof AdmissionError) return jsonResponse({ error: error.code, message: error.message, requestId }, error.status);
    console.error("chat_request_failed", { requestId });
    return jsonResponse({ error: "temporarily_unavailable", message: "Conversations are temporarily unavailable. Try again later.", requestId }, 503);
  }
}
