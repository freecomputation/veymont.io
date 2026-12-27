import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { emailAddress, type EmailConfiguration } from "./config.ts";
export type EmailKind = "application-received" | "invitation-issued" | "invitation-accepted";
export type EmailPayload = { from: string; to: string[]; subject: string; text: string };
export function emailPayload(kind: EmailKind, recipient: string, configuration: EmailConfiguration, token?: string, expiry?: Date): EmailPayload {
  const to = emailAddress(recipient);
  if (!to || !configuration.recipients.includes(to)) throw new Error("email_recipient_not_allowed");
  const intro = "Veymont — private staging test\n\n";
  const account = new URL("/onboarding", configuration.origin).href;
  if (kind === "invitation-issued") {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token || "") || !expiry || !Number.isFinite(expiry.getTime())) throw new Error("invalid_email_invitation");
    return { from: configuration.from, to: [to], subject: "[Veymont staging] Your invitation", text: `${intro}Your application has been approved. Sign in to the same verified account at ${account} and enter this single-use invitation code:\n\n${token}\n\nThe code expires at ${expiry.toISOString()}. Do not forward it. An accepted invitation does not activate paid membership.\n` };
  }
  if (kind === "application-received") return { from: configuration.from, to: [to], subject: "[Veymont staging] Application received", text: `${intro}Your application was received and is awaiting review. This is not an admission or payment confirmation. View your status at ${account}.\n` };
  if (kind === "invitation-accepted") return { from: configuration.from, to: [to], subject: "[Veymont staging] Invitation accepted", text: `${intro}Your invitation was accepted. Paid membership is not active until payment has been independently verified. Review the next step at ${account}.\n` };
  throw new Error("invalid_email_kind");
}
export function encryptPayload(payload: EmailPayload, key: string, id: string) {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", Buffer.from(key, "hex"), iv);
  cipher.setAAD(Buffer.from(`veymont-email-v1:${id}`));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}
export function decryptPayload(value: string, key: string, id: string): EmailPayload {
  if (!/^[A-Za-z0-9_-]{40,16000}$/.test(value)) throw new Error("invalid_email_payload");
  const bytes = Buffer.from(value, "base64url"), decipher = createDecipheriv("aes-256-gcm", Buffer.from(key, "hex"), bytes.subarray(0, 12));
  decipher.setAAD(Buffer.from(`veymont-email-v1:${id}`)); decipher.setAuthTag(bytes.subarray(12, 28));
  const payload = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8"));
  if (!payload || typeof payload !== "object" || Object.keys(payload).sort().join(",") !== "from,subject,text,to" || !emailAddress(payload.from) || !Array.isArray(payload.to) || payload.to.length !== 1 || !emailAddress(payload.to[0]) || typeof payload.subject !== "string" || payload.subject.length > 200 || /[\r\n]/.test(payload.subject) || typeof payload.text !== "string" || payload.text.length > 10000) throw new Error("invalid_email_payload");
  return payload;
}
