import "server-only";
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { reverificationErrorResponse } from "@clerk/nextjs/server";
import { getCurrentAccount, getPrivacyActor } from "../auth/session";
import { withContentDatabase } from "../database/client";
import type { SqlClient } from "../database/sql";
import type { Actor } from "../admissions/store";
import { jsonResponse, readJson } from "../admissions/http";
import { AdmissionError } from "../admissions/validation";
import { ContentError } from "./validation";
import { contentConfiguration } from "./config";
import { contentRateLimit, requireContentAccess } from "./store";
type Context = { db: SqlClient; actor: Actor; body: unknown; requestId: string };
export async function contentRequest(request: Request, mode: "member" | "staff" | "admin" | "privacy", scope: string, operation: (context: Context) => Promise<unknown>) {
  const requestId = randomUUID();
  try {
    const configuration = contentConfiguration();
    if (!configuration) throw new ContentError(503, "not_available", "Member publishing is not open yet.");
    const body = request.method === "GET" ? null : await readJson(request, configuration.origin, 262144);
    const account = mode === "privacy" ? null : await getCurrentAccount();
    const actor = mode === "privacy" ? await getPrivacyActor() : account?.actor;
    if (!actor) throw new ContentError(401, "sign_in_required", "Sign in with your verified account.");
    if ((mode === "staff" || mode === "admin") && account && !account.principal.suspended && ["editor", "admin"].includes(account.principal.role)) {
      if (!account.mfaEnrolled) throw new ContentError(403, "staff_mfa_enrollment_required", "Enable a second factor in account security.");
      if (!actor.mfaVerified) { const response = reverificationErrorResponse("strict_mfa"); response.headers.set("Cache-Control", "no-store"); return response; }
    }
    const result = await withContentDatabase(async (db) => {
      if (mode !== "privacy") await requireContentAccess(db, actor, mode);
      if (request.method !== "GET") await contentRateLimit(db, actor, scope, scope === "report" ? 10 : 60);
      return operation({ db, actor, body, requestId });
    });
    return jsonResponse(result);
  } catch (error) {
    if (error instanceof ContentError || error instanceof AdmissionError) return jsonResponse({ error: error.code, message: error.message, requestId }, error.status);
    console.error("content_request_failed", { requestId });
    return jsonResponse({ error: "temporarily_unavailable", message: "This service is temporarily unavailable. Try again later.", requestId }, 503);
  }
}
export async function memberContent<T>(operation: (db: SqlClient, actor: Actor) => Promise<T>) {
  if (!contentConfiguration()) return null;
  const account = await getCurrentAccount();
  if (!account) notFound();
  try { return await withContentDatabase((db) => operation(db, account.actor)); }
  catch (error) { if (error instanceof ContentError && [403, 404].includes(error.status)) notFound(); throw error; }
}
export function inputObject(input: unknown, fields: string[]) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((key) => !fields.includes(key))) throw new ContentError(400, "invalid_input", "Review the submitted fields.");
  return input as Record<string, unknown>;
}
