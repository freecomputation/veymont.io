import { ChatError, chatText, object } from "./validation.ts";
export const MENTOR_FOCUS = { engineering: "Engineering", research: "Research", product: "Product & strategy", career: "Career development", founders: "Founder operations" } as const;
export function mentorProfileInput(input: unknown) {
  const data = object(input, ["focus", "headline", "experience", "helpsWith", "capacity", "consentAccepted"]);
  if (typeof data.focus !== "string" || !Object.hasOwn(MENTOR_FOCUS, data.focus) || typeof data.capacity !== "number" || !Number.isInteger(data.capacity) || data.capacity < 1 || data.capacity > 5 || data.consentAccepted !== true) throw new ChatError(400, "invalid_input", "Choose your focus, capacity and participation consent.");
  return { focus: data.focus, headline: chatText(data.headline, 5, 120), experience: chatText(data.experience, 30, 1200), helpsWith: chatText(data.helpsWith, 10, 600), capacity: data.capacity };
}
