import { billingConfiguration } from "../billing/config.ts";
export function chatConfiguration(env: Record<string, string | undefined> = process.env) {
  const billing = billingConfiguration(env);
  if (!billing || env.CHAT_ENABLED !== "true" || !env.CHAT_DATABASE_URL) return null;
  try {
    const chat = new URL(env.CHAT_DATABASE_URL), runtime = new URL(env.DATABASE_URL!);
    const otherUsers = ["DATABASE_URL", "BILLING_DATABASE_URL", "CONTENT_DATABASE_URL", "EMAIL_DATABASE_URL"].filter((key) => env[key]).map((key) => new URL(env[key]!).username);
    if (!["postgres:", "postgresql:"].includes(chat.protocol) || !chat.username || !chat.password || otherUsers.includes(chat.username) || chat.hash || chat.hostname.replace("-pooler.", ".") !== runtime.hostname.replace("-pooler.", ".") || chat.pathname !== runtime.pathname || (chat.port || "5432") !== (runtime.port || "5432")) return null;
    if (env.VEYMONT_ENV === "staging" && (chat.searchParams.getAll("sslmode").length !== 1 || !["require", "verify-full"].includes(chat.searchParams.get("sslmode") || ""))) return null;
    return billing;
  } catch { return null; }
}
