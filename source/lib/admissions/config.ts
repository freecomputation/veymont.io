type Environment = Record<string, string | undefined>;
export function authConfiguration(env: Environment = process.env) {
  if (env.AUTH_ENABLED !== "true" || !env.CLERK_SECRET_KEY || !env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !env.DATABASE_URL) return null;
  // Explicitly isolated testing only; production activation needs a reviewed change.
  if (!["development", "staging"].includes(env.VEYMONT_ENV || "")) return null;
  try {
    const origin = new URL(env.NEXT_PUBLIC_SITE_URL || "");
    const local = env.VEYMONT_ENV === "development" && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
    if ((origin.protocol !== "https:" && !(local && origin.protocol === "http:")) || origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) return null;
    if (!env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.startsWith("pk_test_") || !env.CLERK_SECRET_KEY.startsWith("sk_test_")) return null;
    const database = new URL(env.DATABASE_URL);
    if (!["postgres:", "postgresql:"].includes(database.protocol)) return null;
    const notice = new URL(env.PRIVACY_NOTICE_URL || "", origin);
    if (!env.PRIVACY_NOTICE_VERSION?.match(/^[A-Za-z0-9._-]{1,64}$/) || notice.origin !== origin.origin || notice.username || notice.password || notice.pathname === "/" || notice.search || notice.hash) return null;
    return { origin: origin.origin, publishableKey: env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, privacyUrl: notice.href, privacyVersion: env.PRIVACY_NOTICE_VERSION };
  } catch { return null; }
}
export function admissionsConfiguration(env: Environment = process.env) {
  const auth = authConfiguration(env);
  if (!auth || env.ADMISSIONS_ENABLED !== "true" || !env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY) return null;
  return { ...auth, siteKey: env.NEXT_PUBLIC_TURNSTILE_SITE_KEY, hostname: new URL(auth.origin).hostname };
}
