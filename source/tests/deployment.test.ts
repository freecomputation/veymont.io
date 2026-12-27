import assert from "node:assert/strict";
import test from "node:test";
import { configurationIssues, releaseConfigurationIssues } from "../lib/deployment/configuration.ts";

const staging = {
  AUTH_ENABLED: "true", ADMISSIONS_ENABLED: "true", VEYMONT_ENV: "staging",
  NEXT_PUBLIC_SITE_URL: "https://staging.example.com", PRIVACY_NOTICE_URL: "/privacy", PRIVACY_NOTICE_VERSION: "reviewed-v1",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_fixture", CLERK_SECRET_KEY: "sk_test_fixture",
  DATABASE_URL: "postgresql://runtime:fixture@ep-example.us-east-2.aws.neon.tech/test?sslmode=require",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x_fixture", TURNSTILE_SECRET_KEY: "fixture",
};

test("closed preview is explicit and cannot collect identities or applications", () => {
  assert.deepEqual(releaseConfigurationIssues("closed-preview", {}), []);
  assert.ok(releaseConfigurationIssues("closed-preview", staging).length);
  assert.ok(releaseConfigurationIssues("production", {}).length);
  assert.ok(releaseConfigurationIssues("paid-membership", staging).length);
});

test("activation typos and incomplete enabled configuration fail build validation", () => {
  assert.deepEqual(configurationIssues({}), []);
  for (const env of [{ AUTH_ENABLED: "TRUE" }, { ADMISSIONS_ENABLED: "1" }, { AUTH_ENABLED: "true" }, { ADMISSIONS_ENABLED: "true" }]) assert.ok(configurationIssues(env).length);
  assert.deepEqual(configurationIssues(staging), []);
});

test("staging configuration requires test identity, complete admission and isolated environment", () => {
  assert.deepEqual(releaseConfigurationIssues("staging-admissions", staging), []);
  for (const override of [{ VEYMONT_ENV: "production" }, { VEYMONT_ENV: "development" }, { AUTH_ENABLED: "false" }, { ADMISSIONS_ENABLED: "false" }, { CLERK_SECRET_KEY: "sk_live_fixture" }, { PRIVACY_NOTICE_VERSION: "" }, { TURNSTILE_SECRET_KEY: "" }]) assert.ok(releaseConfigurationIssues("staging-admissions", { ...staging, ...override }).length);
});

test("staging database configuration requires Neon TLS and separate migration identity", () => {
  for (const DATABASE_URL of ["postgresql://u:p@localhost/test?sslmode=require", "postgresql://u:p@neon.tech.evil.example/test?sslmode=require", "postgresql://u:p@ep-test.neon.tech/test", "postgresql://u:p@ep-test.neon.tech/test?sslmode=disable", "postgresql://u:p@ep-test.neon.tech/test?sslmode=require&sslmode=disable", "postgresql://ep-test.neon.tech/test?sslmode=require"]) assert.ok(releaseConfigurationIssues("staging-admissions", { ...staging, DATABASE_URL }).length);
  assert.ok(releaseConfigurationIssues("staging-admissions", { ...staging, MIGRATION_DATABASE_URL: staging.DATABASE_URL }).length);
  assert.ok(releaseConfigurationIssues("staging-admissions", { ...staging, MIGRATION_DATABASE_URL: "https://u:p@ep-test.neon.tech/test?sslmode=require" }).length);
});

test("universal Turnstile testing keys are refused for connected staging", () => {
  for (const NEXT_PUBLIC_TURNSTILE_SITE_KEY of ["1x00000000000000000000AA", "2x00000000000000000000AB", "3x00000000000000000000FF"]) assert.ok(releaseConfigurationIssues("staging-admissions", { ...staging, NEXT_PUBLIC_TURNSTILE_SITE_KEY }).length);
  assert.ok(releaseConfigurationIssues("staging-admissions", { ...staging, TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA" }).length);
});

test("configuration diagnostics never echo credentials or malformed URLs", () => {
  const sensitive = "do-not-echo-this-secret";
  const issues = releaseConfigurationIssues("staging-admissions", { ...staging, DATABASE_URL: sensitive, CLERK_SECRET_KEY: sensitive });
  assert.ok(issues.length);
  assert.ok(!JSON.stringify(issues).includes(sensitive));
});
