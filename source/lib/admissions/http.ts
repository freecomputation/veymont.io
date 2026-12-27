import { AdmissionError } from "./validation.ts";

export async function readJson(request: Request, origin: string, maxBytes = 16384): Promise<unknown> {
  if (request.headers.get("origin") !== origin || ["cross-site", "same-site"].includes(request.headers.get("sec-fetch-site") || "")) throw new AdmissionError(403, "origin_denied", "Request origin is not allowed.");
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") throw new AdmissionError(415, "json_required", "Use application/json.");
  const length = request.headers.get("content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > maxBytes)) throw new AdmissionError(413, "body_too_large", "Request is too large.");
  if (!request.body) throw new AdmissionError(400, "invalid_json", "Request body is required.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) { await reader.cancel(); throw new AdmissionError(413, "body_too_large", "Request is too large."); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
  catch { throw new AdmissionError(400, "invalid_json", "Invalid JSON."); }
}
export function jsonResponse(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" } });
}
async function boundedProviderJson(response: Response): Promise<unknown> {
  const limit = 16384;
  const length = response.headers.get("content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > limit)) {
    await response.body?.cancel();
    throw new Error("invalid_verification_response");
  }
  if (!response.body) throw new Error("empty_verification_response");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) { await reader.cancel(); throw new Error("invalid_verification_response"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}
export async function verifyChallenge(token: string, secret: string, hostname: string, fetcher: typeof fetch = fetch): Promise<void> {
  let result: { success?: boolean; hostname?: string; action?: string };
  try {
    const response = await fetcher("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(8000), cache: "no-store", redirect: "error",
    });
    if (!response.ok) throw new Error("verification_unavailable");
    const data = await boundedProviderJson(response);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("invalid_verification_response");
    result = data;
  } catch { throw new AdmissionError(503, "verification_unavailable", "Verification is temporarily unavailable. Try again."); }
  if (result.success !== true || result.hostname !== hostname || result.action !== "apply") throw new AdmissionError(400, "verification_failed", "Complete verification again.");
}
