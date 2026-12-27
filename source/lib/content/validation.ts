export type PublicationKind = "briefing" | "opportunity";
export type Source = { title: string; url: string };
export type Revision = { title: string; summary: string; byline: string; disclosure: string; sources: Source[]; body: string; category: string | null; eligibility: string | null; location: string | null; compensation: string | null; deadline: string | null; expiresOn: string | null };
export const DIRECTORY_CONSENT_VERSION = "directory-v1";
export class ContentError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) { super(message); this.status = status; this.code = code; }
}
const invalid = () => new ContentError(400, "invalid_input", "Review the required fields and their length limits.");
function object(value: unknown, allowed: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some((key) => !allowed.includes(key))) throw invalid();
  return value as Record<string, unknown>;
}
function text(value: unknown, min: number, max: number) {
  if (typeof value !== "string" || value.trim().length < min || value.trim().length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) throw invalid();
  return value.trim();
}
export function publicLink(value: unknown) {
  const raw = text(value, 8, 2048);
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password || url.port || !url.hostname.includes(".") || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname) || url.hostname.startsWith("[") || url.hostname.endsWith(".local") || url.hostname.endsWith(".localhost")) throw invalid();
    return url.href;
  } catch { throw invalid(); }
}
export function publicationKind(value: unknown): PublicationKind {
  if (value !== "briefing" && value !== "opportunity") throw invalid();
  return value;
}
export function publicationSlug(value: unknown) {
  if (typeof value !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || value.length < 3 || value.length > 100) throw invalid();
  return value;
}
function date(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw invalid();
  const parsed = Date.parse(value + "T00:00:00.000Z");
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== value) throw invalid();
  return value;
}
export function parseRevision(value: unknown, kind: PublicationKind, now = Date.now()): Revision {
  const data = object(value, ["title", "summary", "byline", "disclosure", "sources", "body", "category", "eligibility", "location", "compensation", "deadline", "expiresOn", "sourcesReviewed"]);
  if (data.sourcesReviewed !== true || !Array.isArray(data.sources) || data.sources.length < 1 || data.sources.length > 12) throw invalid();
  const sources = data.sources.map((value) => { const source = object(value, ["title", "url"]); return { title: text(source.title, 2, 200), url: publicLink(source.url) }; });
  const common = { title: text(data.title, 5, 180), summary: text(data.summary, 10, 500), byline: text(data.byline, 2, 100), disclosure: text(data.disclosure, 3, 1000), sources, body: text(data.body, kind === "briefing" ? 80 : 20, 40000) };
  if (kind === "briefing") {
    for (const key of ["category", "eligibility", "location", "compensation", "deadline", "expiresOn"]) if (data[key] !== undefined && data[key] !== null && data[key] !== "") throw invalid();
    return { ...common, category: null, eligibility: null, location: null, compensation: null, deadline: null, expiresOn: null };
  }
  if (typeof data.category !== "string" || !["job", "grant", "bounty", "collaboration"].includes(data.category)) throw invalid();
  const expiresOn = date(data.expiresOn);
  const expiresAt = Date.parse(expiresOn + "T23:59:59.999Z");
  if (!Number.isFinite(now) || expiresAt <= now || expiresAt > now + 90 * 86400000) throw invalid();
  const deadline = data.deadline ? date(data.deadline) : null;
  if (deadline && Date.parse(deadline + "T23:59:59.999Z") <= now) throw invalid();
  return { ...common, category: data.category, eligibility: text(data.eligibility, 3, 2000), location: text(data.location, 2, 200), compensation: text(data.compensation, 3, 1000), deadline, expiresOn };
}
export function parseProfile(value: unknown) {
  const data = object(value, ["displayName", "headline", "bio", "professionalUrl", "contactPreference", "listed", "consentAccepted", "consentVersion"]);
  if (data.listed === false && Object.keys(data).length === 1) return { listed: false as const };
  if (typeof data.listed !== "boolean" || !["none", "professional-profile"].includes(String(data.contactPreference)) || typeof data.contactPreference !== "string") throw invalid();
  if (data.listed && (data.consentAccepted !== true || data.consentVersion !== DIRECTORY_CONSENT_VERSION)) throw new ContentError(400, "consent_required", "Confirm the current directory visibility consent before listing your profile.");
  const professionalUrl = data.professionalUrl ? publicLink(data.professionalUrl) : null;
  if (data.contactPreference === "professional-profile" && !professionalUrl) throw invalid();
  return { displayName: text(data.displayName, 2, 100), headline: text(data.headline, 2, 160), bio: text(data.bio, 0, 1000), professionalUrl, contactPreference: data.contactPreference, listed: data.listed };
}
export function directoryQuery(value: string | null) {
  const query = value?.trim() || "";
  if (query.length > 80 || /[\u0000-\u001f\u007f]/.test(query)) throw invalid();
  return query;
}
export function reportInput(value: unknown) {
  const data = object(value, ["publicationId", "profileUserId", "reason", "detail"]);
  if (Boolean(data.publicationId) === Boolean(data.profileUserId) || typeof data.reason !== "string" || !["outdated", "inappropriate", "privacy", "other"].includes(data.reason)) throw invalid();
  return { publicationId: data.publicationId, profileUserId: data.profileUserId, reason: data.reason, detail: text(data.detail, 10, 2000) };
}
