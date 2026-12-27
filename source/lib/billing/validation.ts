export class BillingError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message); this.status = status; this.code = code;
  }
}
export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new BillingError(503, "provider_unavailable", "Billing is temporarily unavailable.");
  return value as Record<string, unknown>;
}
export function providerId(value: unknown, prefix: string): string {
  if (typeof value !== "string" || value.length > 255 || !value.startsWith(prefix + "_") || !/^[A-Za-z0-9_]+$/.test(value) || value.length <= prefix.length + 1) throw new BillingError(503, "provider_unavailable", "Billing is temporarily unavailable.");
  return value;
}
export function checkoutInput(value: unknown, termsVersion: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new BillingError(400, "invalid_checkout", "Choose a plan and accept the current terms.");
  const body = value as Record<string, unknown>;
  if (Object.keys(body).some((key) => !["plan", "termsAccepted", "termsVersion"].includes(key)) || typeof body.plan !== "string" || !["monthly", "annual"].includes(body.plan) || body.termsAccepted !== true || body.termsVersion !== termsVersion) throw new BillingError(400, "invalid_checkout", "Choose a plan and accept the current terms.");
  return body.plan as "monthly" | "annual";
}

export async function readBillingBytes(body: ReadableStream<Uint8Array> | null, maxBytes: number): Promise<Uint8Array> {
  if (!body) throw new BillingError(400, "invalid_body", "Request body is required.");
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) { await reader.cancel(); throw new BillingError(413, "body_too_large", "Request is too large."); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}
