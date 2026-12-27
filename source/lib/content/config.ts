import { billingConfiguration } from "../billing/config.ts";
export function contentConfiguration(env: Record<string, string | undefined> = process.env) {
  const billing = billingConfiguration(env);
  if (!billing || env.CONTENT_ENABLED !== "true" || !env.CONTENT_DATABASE_URL) return null;
  try {
    const content = new URL(env.CONTENT_DATABASE_URL), runtime = new URL(env.DATABASE_URL!), payment = new URL(env.BILLING_DATABASE_URL!);
    if (!["postgres:", "postgresql:"].includes(content.protocol) || !content.username || !content.password || [runtime.username, payment.username].includes(content.username) || content.hash || content.hostname.replace("-pooler.", ".") !== runtime.hostname.replace("-pooler.", ".") || content.pathname !== runtime.pathname || (content.port || "5432") !== (runtime.port || "5432")) return null;
    if (env.VEYMONT_ENV === "staging" && (content.searchParams.getAll("sslmode").length !== 1 || !["require", "verify-full"].includes(content.searchParams.get("sslmode") || ""))) return null;
    return billing;
  } catch { return null; }
}
