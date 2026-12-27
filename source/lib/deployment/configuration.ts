import { admissionsConfiguration, authConfiguration } from "../admissions/config.ts";
import { billingConfiguration } from "../billing/config.ts";

import { contentConfiguration } from "../content/config.ts";

import { emailConfiguration } from "../email/config.ts";
import { chatConfiguration } from "../chat/config.ts";

type Environment = Record<string, string | undefined>;
export type ReleaseProfile = "closed-preview" | "staging-admissions" | "staging-billing" | "staging-membership";

// Messages contain setting names only. Never interpolate values or provider errors.
export function configurationIssues(env: Environment): string[] {
  const issues: string[] = [];
  for (const flag of ["AUTH_ENABLED", "ADMISSIONS_ENABLED", "BILLING_ENABLED", "CONTENT_ENABLED", "EMAIL_ENABLED", "CHAT_ENABLED"]) {
    if (env[flag] && !["true", "false"].includes(env[flag]!)) issues.push(`${flag} must be empty, true or false.`);
  }
  if (env.AUTH_ENABLED === "true" && !authConfiguration(env)) issues.push("AUTH_ENABLED requires valid isolated Clerk test keys, DATABASE_URL, VEYMONT_ENV, site origin and privacy notice settings.");
  if (env.ADMISSIONS_ENABLED === "true" && !admissionsConfiguration(env)) issues.push("ADMISSIONS_ENABLED requires configured authentication and Turnstile keys.");
  if (env.BILLING_ENABLED === "true" && !billingConfiguration(env)) issues.push("BILLING_ENABLED requires complete test-mode Stripe, separate billing database, price, portal and terms settings.");
  if (env.CONTENT_ENABLED === "true" && !contentConfiguration(env)) issues.push("CONTENT_ENABLED requires complete test billing and a separate content database login.");
  if (env.EMAIL_ENABLED === "true" && !emailConfiguration(env)) issues.push("EMAIL_ENABLED requires staging mode, a separate email login, verified sender settings, an encryption key and explicit test recipients.");
  if (env.CHAT_ENABLED === "true" && !chatConfiguration(env)) issues.push("CHAT_ENABLED requires configured test membership and a separate restricted community database login.");
  return issues;
}

export function releaseConfigurationIssues(profile: string, env: Environment): string[] {
  const issues = configurationIssues(env);
  if (profile === "closed-preview") {
    if (env.AUTH_ENABLED === "true" || env.ADMISSIONS_ENABLED === "true" || env.BILLING_ENABLED === "true" || env.CONTENT_ENABLED === "true" || env.EMAIL_ENABLED === "true" || env.CHAT_ENABLED === "true") issues.push("Closed preview requires identity, data collection and billing to be disabled.");
  } else if (profile === "staging-admissions" || profile === "staging-billing" || profile === "staging-membership") {
    if (env.VEYMONT_ENV !== "staging") issues.push("Staging admissions requires VEYMONT_ENV=staging.");
    if (!admissionsConfiguration(env)) issues.push("Staging admissions requires complete, enabled admissions configuration.");
    if (profile === "staging-admissions" && env.BILLING_ENABLED === "true") issues.push("Select staging-billing to prepare test billing.");
    if ((profile === "staging-billing" || profile === "staging-membership") && !billingConfiguration(env)) issues.push("Staging billing requires complete, enabled test-mode billing configuration.");
    if (profile === "staging-membership" && !emailConfiguration(env)) issues.push("Staging membership requires configured transactional email and explicit test recipients.");
    if (profile === "staging-membership" && !contentConfiguration(env)) issues.push("Staging membership requires enabled content and the separate content login.");
    if (profile === "staging-membership" && !chatConfiguration(env)) issues.push("Staging membership requires enabled conversations, mentorship and the separate community login.");
    if (profile !== "staging-membership" && env.CHAT_ENABLED === "true") issues.push("Select staging-membership to prepare conversations and mentorship.");
    if (profile !== "staging-membership" && env.CONTENT_ENABLED === "true") issues.push("Select staging-membership to prepare member publishing.");
    for (const key of ["DATABASE_URL", "MIGRATION_DATABASE_URL"]) {
      if (env[key]) {
        try {
          const url = new URL(env[key]);
          if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname.endsWith(".neon.tech") || !url.username || !url.password || url.pathname.length < 2 || url.hash || url.searchParams.getAll("sslmode").length !== 1 || !["require", "verify-full"].includes(url.searchParams.get("sslmode") || "")) issues.push(`${key} must use the dedicated Neon staging branch with TLS required.`);
        } catch { issues.push(`${key} is invalid.`); }
      }
    }
    if (env.MIGRATION_DATABASE_URL && env.MIGRATION_DATABASE_URL === env.DATABASE_URL) issues.push("Runtime and migration credentials must be separate.");
    const testSiteKeys = ["1x00000000000000000000AA", "2x00000000000000000000AB", "1x00000000000000000000BB", "2x00000000000000000000BB", "3x00000000000000000000FF"];
    const testSecretKeys = ["1x0000000000000000000000000000000AA", "2x0000000000000000000000000000000AA", "3x0000000000000000000000000000000AA"];
    if (testSiteKeys.includes(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "") || testSecretKeys.includes(env.TURNSTILE_SECRET_KEY || "")) issues.push("Staging admissions requires a hostname-restricted Turnstile widget; universal testing keys are not accepted.");
  } else issues.push("Choose an implemented release profile: closed-preview, staging-admissions, staging-billing or staging-membership. Live billing is not implemented.");
  return issues;
}
