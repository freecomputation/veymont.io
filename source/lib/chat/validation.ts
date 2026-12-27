export const CHAT_CONSENT_VERSION = "chat-v1";
export const CHAT_ROOMS = [
  { slug: "lounge", name: "The lounge", description: "Introductions, questions, and conversation across the club." },
  { slug: "research", name: "Research", description: "Discuss sources, ideas, and the work behind the headlines." },
  { slug: "opportunities", name: "Working together", description: "Find collaborators and discuss useful professional opportunities." },
] as const;
export class ChatError extends Error {
  status: number; code: string;
  constructor(status: number, code: string, message: string) { super(message); this.status=status; this.code=code; }
}
export function object(input: unknown, fields: string[]): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((key) => !fields.includes(key))) throw new ChatError(400, "invalid_input", "Review the submitted fields.");
  return input as Record<string, unknown>;
}
export function chatId(input: unknown): string {
  if (typeof input !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input)) throw new ChatError(400, "invalid_input", "Choose a valid conversation or message.");
  return input.toLowerCase();
}
export function chatText(input: unknown, min: number, max: number): string {
  if (typeof input !== "string") throw new ChatError(400, "invalid_input", "Enter valid text.");
  const text = input.trim().normalize("NFC");
  if (text.length < min || text.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(text)) throw new ChatError(400, "invalid_input", `Use between ${min} and ${max} characters without hidden control characters.`);
  return text;
}
export function messageInput(input: unknown) {
  const data = object(input, ["threadId", "clientId", "body"]);
  return { threadId: chatId(data.threadId), clientId: chatId(data.clientId), body: chatText(data.body, 1, 2000) };
}
export function profileInput(input: unknown) {
  const data = object(input, ["displayName", "dmEnabled", "consentAccepted", "consentVersion"]);
  if (Object.keys(data).length === 1 && data.dmEnabled === false) return { dmEnabled: false as const };
  if (typeof data.dmEnabled !== "boolean" || data.consentAccepted !== true || data.consentVersion !== CHAT_CONSENT_VERSION) throw new ChatError(400, "consent_required", "Review and accept the chat participation notice.");
  const displayName = chatText(data.displayName, 2, 80);
  if (/[\r\n\t]/.test(displayName)) throw new ChatError(400, "invalid_input", "Use a single-line display name.");
  return { displayName, dmEnabled: data.dmEnabled, consentVersion: CHAT_CONSENT_VERSION };
}
export function messageCursor(at: unknown, id: unknown) {
  if (at == null && id == null) return null;
  if (typeof at !== "string" || at.length > 30 || !Number.isFinite(Date.parse(at)) || new Date(at).toISOString() !== at) throw new ChatError(400, "invalid_cursor", "Reload the conversation.");
  return { at, id: chatId(id) };
}
export function reportInput(input: unknown) {
  const data = object(input, ["messageId", "reason", "detail"]);
  if (typeof data.reason !== "string" || !["harassment", "spam", "privacy", "other"].includes(data.reason)) throw new ChatError(400, "invalid_input", "Choose a report reason.");
  return { messageId: chatId(data.messageId), reason: data.reason, detail: chatText(data.detail, 10, 1000) };
}
