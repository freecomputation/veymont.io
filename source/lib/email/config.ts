import { authConfiguration } from "../admissions/config.ts";
export function emailAddress(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 254 || !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$/.test(value)) return null;
  return value.toLowerCase();
}
export function emailConfiguration(env: Record<string, string | undefined> = process.env) {
  const auth = authConfiguration(env);
  if (!auth || env.EMAIL_ENABLED !== "true" || env.EMAIL_MODE !== "staging" || !/^re_[A-Za-z0-9_]{8,200}$/.test(env.RESEND_API_KEY || "") || !/^[a-f0-9]{64}$/.test(env.EMAIL_PAYLOAD_KEY || "")) return null;
  const from = emailAddress(env.EMAIL_FROM), recipients = (env.EMAIL_TEST_RECIPIENTS || "").split(",").map((value) => emailAddress(value.trim()));
  if (!from || !recipients.length || recipients.length > 20 || recipients.some((value) => !value)) return null;
  try {
    const url = new URL(env.EMAIL_DATABASE_URL!), app = new URL(env.DATABASE_URL!);
    const otherUsers = [app.username, ...[env.BILLING_DATABASE_URL, env.CONTENT_DATABASE_URL].filter(Boolean).map((value) => new URL(value!).username)];
    if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.username || !url.password || otherUsers.includes(url.username) || url.hash || url.hostname.replace("-pooler.", ".") !== app.hostname.replace("-pooler.", ".") || url.pathname !== app.pathname || (url.port || "5432") !== (app.port || "5432")) return null;
    if (env.VEYMONT_ENV === "staging" && (url.searchParams.getAll("sslmode").length !== 1 || !["require", "verify-full"].includes(url.searchParams.get("sslmode") || ""))) return null;
    return { ...auth, from, recipients: recipients as string[], key: env.EMAIL_PAYLOAD_KEY!, apiKey: env.RESEND_API_KEY!, databaseUrl: url.href };
  } catch { return null; }
}
export type EmailConfiguration = NonNullable<ReturnType<typeof emailConfiguration>>;
