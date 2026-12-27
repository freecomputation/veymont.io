import { authConfiguration } from "../admissions/config.ts";

export const STRIPE_API_VERSION = "2024-06-20";
export function billingConfiguration(env: Record<string, string | undefined> = process.env) {
  const auth = authConfiguration(env);
  if (!auth || env.BILLING_ENABLED !== "true" || !env.STRIPE_SECRET_KEY?.startsWith("sk_test_") || !env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_") || !env.BILLING_DATABASE_URL || env.BILLING_DATABASE_URL === env.DATABASE_URL) return null;
  const monthly = env.STRIPE_FOUNDING_MONTHLY_PRICE_ID;
  const annual = env.STRIPE_FOUNDING_ANNUAL_PRICE_ID;
  if (!monthly || !annual || monthly === annual || !/^price_[A-Za-z0-9]{1,249}$/.test(monthly) || !/^price_[A-Za-z0-9]{1,249}$/.test(annual) || !/^bpc_[A-Za-z0-9]{1,251}$/.test(env.STRIPE_PORTAL_CONFIGURATION_ID || "")) return null;
  try {
    const database = new URL(env.BILLING_DATABASE_URL);
    const runtime = new URL(env.DATABASE_URL!);
    if (!["postgres:", "postgresql:"].includes(database.protocol) || !database.username || !database.password || database.pathname.length < 2 || database.hash || database.username === runtime.username || database.hostname.replace("-pooler.", ".") !== runtime.hostname.replace("-pooler.", ".") || database.pathname !== runtime.pathname || (database.port || "5432") !== (runtime.port || "5432")) return null;
    if (env.VEYMONT_ENV === "staging" && (!database.hostname.endsWith(".neon.tech") || database.searchParams.getAll("sslmode").length !== 1 || !["require", "verify-full"].includes(database.searchParams.get("sslmode") || ""))) return null;
    const terms = new URL(env.TERMS_NOTICE_URL || "", auth.origin);
    if (!env.TERMS_NOTICE_VERSION?.match(/^[A-Za-z0-9._-]{1,64}$/) || terms.origin !== auth.origin || terms.pathname === "/" || terms.username || terms.password || terms.search || terms.hash) return null;
    return { ...auth, prices: { monthly, annual }, termsUrl: terms.href, termsVersion: env.TERMS_NOTICE_VERSION, portalConfigurationId: env.STRIPE_PORTAL_CONFIGURATION_ID! };
  } catch { return null; }
}
export type BillingConfiguration = NonNullable<ReturnType<typeof billingConfiguration>>;
