import { createHmac, timingSafeEqual } from "node:crypto";
import { STRIPE_API_VERSION } from "./config.ts";
import { BillingError, providerId, record } from "./validation.ts";

export type BillingEvent = { id: string; type: string; object: Record<string, unknown> };
const invalid = () => new BillingError(400, "invalid_webhook", "Webhook could not be verified.");

export function verifyBillingEvent(raw: Uint8Array, header: string | null, secret: string, now = Date.now()): BillingEvent {
  if (!header || header.length > 4096 || !secret.startsWith("whsec_") || !Number.isFinite(now) || raw.byteLength > 262144) throw invalid();
  const parts = header.split(",").map((part) => part.trim());
  const times = parts.filter((part) => part.startsWith("t="));
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (times.length !== 1 || !/^t=\d{1,12}$/.test(times[0]) || signatures.length < 1 || signatures.length > 10) throw invalid();
  const timestamp = Number(times[0].slice(2));
  if (Math.abs(now / 1000 - timestamp) > 300) throw invalid();
  const expected = createHmac("sha256", secret).update(`${timestamp}.`).update(raw).digest();
  if (!signatures.some((signature) => /^[a-f0-9]{64}$/.test(signature) && timingSafeEqual(Buffer.from(signature, "hex"), expected))) throw invalid();
  try {
    const event = record(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw)));
    if (event.object !== "event" || event.livemode !== false || event.api_version !== STRIPE_API_VERSION || event.account || typeof event.type !== "string" || !/^[a-z_.]{1,100}$/.test(event.type)) throw invalid();
    return { id: providerId(event.id, "evt"), type: event.type, object: record(record(event.data).object) };
  } catch { throw invalid(); }
}
