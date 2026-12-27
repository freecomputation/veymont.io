export class AdmissionError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AdmissionError";
    this.status = status;
    this.code = code;
  }
}
export function object(value: unknown, allowed: string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new AdmissionError(400, "invalid_input", "Expected an object.");
  const result = value as Record<string, unknown>;
  if (Object.keys(result).some((key) => !allowed.includes(key))) throw new AdmissionError(400, "invalid_input", "Unexpected field.");
  return result;
}
function text(value: unknown, field: string, min: number, max: number): string {
  if (typeof value !== "string") throw new AdmissionError(400, "invalid_input", `Check ${field}.`);
  const clean = value.trim();
  if (clean.length < min || clean.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(clean)) throw new AdmissionError(400, "invalid_input", `Check ${field}.`);
  return clean;
}
export function normalizeEmail(value: string): string {
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AdmissionError(400, "invalid_email", "A verified email address is required.");
  return email;
}
export function uuid(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new AdmissionError(400, "invalid_input", "Invalid identifier.");
  return value;
}
export function invitationToken(value: unknown): string {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(value)) throw new AdmissionError(400, "invalid_invitation", "Invitation is unavailable or invalid.");
  return value;
}
export function parseApplication(value: unknown) {
  const input = object(value, ["fullName", "background", "interests", "contribution", "privacyAccepted", "privacyVersion", "turnstileToken"]);
  if (input.privacyAccepted !== true) throw new AdmissionError(400, "privacy_required", "Read and accept the application privacy notice.");
  return {
    fullName: text(input.fullName, "full name", 2, 100),
    background: text(input.background, "background", 20, 3000),
    interests: text(input.interests, "interests", 10, 1000),
    contribution: text(input.contribution, "contribution", 20, 3000),
    privacyVersion: text(input.privacyVersion, "privacy notice version", 1, 64),
    turnstileToken: text(input.turnstileToken, "verification", 1, 2048),
  };
}
export type ApplicationInput = ReturnType<typeof parseApplication>;
export function parseReview(value: unknown) {
  const input = object(value, ["decision", "reason"]);
  if (input.decision !== "approved" && input.decision !== "rejected") throw new AdmissionError(400, "invalid_input", "Choose an admission decision.");
  const reasons = ["aligned", "incomplete", "not_aligned", "conduct"] as const;
  if (!reasons.includes(input.reason as typeof reasons[number])) throw new AdmissionError(400, "invalid_input", "Choose a review reason.");
  if (input.decision === "approved" && input.reason !== "aligned") throw new AdmissionError(400, "invalid_input", "Approval requires an aligned review.");
  if (input.decision === "rejected" && input.reason === "aligned") throw new AdmissionError(400, "invalid_input", "Choose a reason for rejection.");
  return { decision: input.decision, reason: input.reason as typeof reasons[number] };
}
export function pageNumber(value: string | null): number {
  if (value === null) return 0;
  if (!/^\d{1,4}$/.test(value) || Number(value) > 1000) throw new AdmissionError(400, "invalid_input", "Invalid page.");
  return Number(value);
}
