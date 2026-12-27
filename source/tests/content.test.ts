import { chatConfiguration } from "../lib/chat/config.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { parseRevision, parseProfile, publicationKind, publicationSlug, publicLink, directoryQuery, reportInput, DIRECTORY_CONSENT_VERSION } from "../lib/content/validation.ts";
import { contentConfiguration } from "../lib/content/config.ts";
import { releaseConfigurationIssues } from "../lib/deployment/configuration.ts";
const now = Date.parse("2026-09-12T12:00:00Z");
const briefing = () => ({ title: "A synthetic technical briefing", summary: "An explicitly synthetic briefing used only in tests.", byline: "Synthetic editor", disclosure: "Test fixture only; no sponsorship claim.", body: "This is a synthetic test paragraph about reviewed technical material. It is not a published research report.", sources: [{ title: "Example source", url: "https://example.com/reference" }], sourcesReviewed: true });
test("publication validation preserves plain text and requires sourced editorial review", () => {
  const data = parseRevision(briefing(), "briefing", now);
  assert.equal(data.sources.length, 1);
  assert.equal(parseRevision({ ...briefing(), body: briefing().body + " <script>alert(1)</script>" }, "briefing", now).body.includes("<script>"), true);
  for (const override of [{ sourcesReviewed: false }, { sources: [] }, { body: "short" }, { disclosure: "" }, { authorId: "forged" }, { publishedAt: "now" }]) assert.throws(() => parseRevision({ ...briefing(), ...override }, "briefing", now));
});
test("editorial links permit public HTTPS without credentials or local destinations", () => {
  assert.equal(publicLink("https://example.com/spec#section"), "https://example.com/spec#section");
  for (const value of ["javascript:alert(1)", "data:text/html,unsafe", "http://example.com", "https://user:password@example.com", "https://127.0.0.1", "https://[::1]", "https://device.local", "https://example.com:444"]) assert.throws(() => publicLink(value));
});
test("opportunities require a bounded review lifetime and future real calendar dates", () => {
  const item = { ...briefing(), category: "job", eligibility: "Synthetic eligibility", location: "Remote", compensation: "Not stated in this test fixture", expiresOn: "2026-10-01", deadline: "2026-10-02" };
  assert.equal(parseRevision(item, "opportunity", now).category, "job");
  for (const override of [{ category: "token-sale" }, { eligibility: "" }, { expiresOn: "2026-09-11" }, { expiresOn: "2027-12-31" }, { expiresOn: "2026-09-31" }, { deadline: "2026-09-11" }]) assert.throws(() => parseRevision({ ...item, ...override }, "opportunity", now));
});
test("directory visibility defaults off and requires independent explicit consent", () => {
  assert.deepEqual(parseProfile({ listed: false }), { listed: false });
  const profile = { displayName: "Synthetic Member", headline: "Protocol engineer", bio: "Synthetic profile", professionalUrl: "https://example.com/profile", contactPreference: "professional-profile", listed: true, consentAccepted: true, consentVersion: DIRECTORY_CONSENT_VERSION };
  assert.equal(parseProfile(profile).listed, true);
  for (const override of [{ consentAccepted: false }, { consentVersion: "old" }, { email: "private@example.com" }, { userId: "other" }, { contactPreference: ["none"] }]) assert.throws(() => parseProfile({ ...profile, ...override }));
});
test("resource routes, directory queries and reports reject ambiguous ownership", () => {
  assert.equal(publicationSlug("reviewed-briefing"), "reviewed-briefing");
  assert.equal(publicationKind("briefing"), "briefing");
  for (const value of ["../admin", "A Slug", "a", "a".repeat(101)]) assert.throws(() => publicationSlug(value));
  assert.throws(() => publicationKind("private-users"));
  assert.throws(() => directoryQuery("x".repeat(81)));
  assert.throws(() => reportInput({ publicationId: "a", profileUserId: "b", reason: "privacy", detail: "Please review this" }));
  assert.throws(() => reportInput({ publicationId: "a", reason: "privacy", detail: "Please review this", reporterId: "other" }));
});

const contentEnv = { AUTH_ENABLED: "true", BILLING_ENABLED: "true", CONTENT_ENABLED: "true", VEYMONT_ENV: "staging", NEXT_PUBLIC_SITE_URL: "https://staging.example.com", PRIVACY_NOTICE_URL: "/privacy", PRIVACY_NOTICE_VERSION: "test-v1", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_fixture", CLERK_SECRET_KEY: "sk_test_fixture", DATABASE_URL: "postgresql://app:fixture@ep-example.neon.tech/test?sslmode=require", BILLING_DATABASE_URL: "postgresql://billing:fixture@ep-example.neon.tech/test?sslmode=require", CONTENT_DATABASE_URL: "postgresql://content:fixture@ep-example.neon.tech/test?sslmode=require", STRIPE_SECRET_KEY: "sk_test_fixture", STRIPE_WEBHOOK_SECRET: "whsec_fixture", STRIPE_FOUNDING_MONTHLY_PRICE_ID: "price_month", STRIPE_FOUNDING_ANNUAL_PRICE_ID: "price_year", STRIPE_PORTAL_CONFIGURATION_ID: "bpc_fixture", TERMS_NOTICE_URL: "/terms", TERMS_NOTICE_VERSION: "test-v1" };
test("member publishing requires its own login and explicit staging configuration", () => {
  assert.ok(contentConfiguration(contentEnv));
  for (const override of [{ CONTENT_ENABLED: "false" }, { CONTENT_ENABLED: "TRUE" }, { CONTENT_DATABASE_URL: contentEnv.DATABASE_URL }, { CONTENT_DATABASE_URL: contentEnv.BILLING_DATABASE_URL }, { CONTENT_DATABASE_URL: contentEnv.CONTENT_DATABASE_URL.replace("/test?", "/other?") }, { CONTENT_DATABASE_URL: contentEnv.CONTENT_DATABASE_URL.replace("sslmode=require", "sslmode=disable") }, { STRIPE_SECRET_KEY: "sk_live_fixture" }]) assert.equal(contentConfiguration({ ...contentEnv, ...override }), null);
});
test("membership release profile requires all configured boundaries", () => {
  const env = { ...contentEnv, CHAT_ENABLED: "true", CHAT_DATABASE_URL: "postgresql://chat:fixture@ep-example.neon.tech/test?sslmode=require", EMAIL_ENABLED: "true", EMAIL_MODE: "staging", EMAIL_DATABASE_URL: "postgresql://email:fixture@ep-example.neon.tech/test?sslmode=require", RESEND_API_KEY: "re_synthetic_fixture", EMAIL_FROM: "staging@example.invalid", EMAIL_TEST_RECIPIENTS: "delivered@resend.dev", EMAIL_PAYLOAD_KEY: "c".repeat(64), ADMISSIONS_ENABLED: "true", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x_fixture", TURNSTILE_SECRET_KEY: "fixture" };
  assert.deepEqual(releaseConfigurationIssues("staging-membership", env), []);
  assert.ok(releaseConfigurationIssues("staging-billing", env).length);
  assert.ok(releaseConfigurationIssues("staging-membership", { ...env, CHAT_ENABLED: "false" }).length);
  assert.ok(releaseConfigurationIssues("staging-membership", { ...env, CONTENT_ENABLED: "false" }).length);
});

test("community configuration requires a distinct restricted identity on the same TLS database",()=>{const env={...contentEnv,CHAT_ENABLED:"true",CHAT_DATABASE_URL:"postgresql://chat:fixture@ep-example.neon.tech/test?sslmode=require"};assert.ok(chatConfiguration(env));for(const value of [contentEnv.DATABASE_URL,contentEnv.BILLING_DATABASE_URL,contentEnv.CONTENT_DATABASE_URL,env.CHAT_DATABASE_URL.replace("/test?","/other?"),env.CHAT_DATABASE_URL.replace("sslmode=require","sslmode=disable"),env.CHAT_DATABASE_URL+"&sslmode=disable"])assert.equal(chatConfiguration({...env,CHAT_DATABASE_URL:value}),null);assert.equal(chatConfiguration({...env,CHAT_ENABLED:"false"}),null);});
