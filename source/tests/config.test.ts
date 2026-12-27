import assert from "node:assert/strict";
import test from "node:test";
import { authConfiguration } from "../lib/admissions/config.ts";
const env = { AUTH_ENABLED: "true", VEYMONT_ENV: "staging", NEXT_PUBLIC_SITE_URL: "https://veymont.example", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_fixture", CLERK_SECRET_KEY: "sk_test_fixture", DATABASE_URL: "postgresql://fixture:fixture@127.0.0.1/veymont_test", PRIVACY_NOTICE_URL: "/privacy", PRIVACY_NOTICE_VERSION: "test-v1" };
test("mixed test/live identity keys are rejected", () => { assert.equal(authConfiguration({ ...env, CLERK_SECRET_KEY: "sk_live_fixture" }), null); });
test("privacy notice URLs cannot contain credentials", () => { assert.equal(authConfiguration({ ...env, PRIVACY_NOTICE_URL: "https://user:fixture@veymont.example/privacy" }), null); });
test("activation is explicit and case-sensitive", () => { assert.ok(authConfiguration(env)); assert.equal(authConfiguration({ ...env, AUTH_ENABLED: "TRUE" }), null); });
test("only explicit development or staging environments can enable identity", () => {
  for (const value of [undefined, "", "production", "preview", "Staging"]) assert.equal(authConfiguration({ ...env, VEYMONT_ENV: value }), null);
  for (const value of ["development", "staging"]) assert.ok(authConfiguration({ ...env, VEYMONT_ENV: value }));
});
test("matching live keys are rejected even in a staging environment", () => {
  assert.equal(authConfiguration({ ...env, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_live_fixture", CLERK_SECRET_KEY: "sk_live_fixture" }), null);
});
test("HTTP is allowed only for development loopback origins", () => {
  for (const origin of ["http://localhost:3000", "http://127.0.0.1:3000", "http://[::1]:3000"]) {
    assert.ok(authConfiguration({ ...env, VEYMONT_ENV: "development", NEXT_PUBLIC_SITE_URL: origin }));
    assert.equal(authConfiguration({ ...env, NEXT_PUBLIC_SITE_URL: origin }), null);
  }
  assert.equal(authConfiguration({ ...env, VEYMONT_ENV: "development", NEXT_PUBLIC_SITE_URL: "http://veymont.example" }), null);
});
test("database configuration requires a PostgreSQL URL", () => {
  for (const url of ["fixture", "https://database.example", "file:///tmp/database", ""]) assert.equal(authConfiguration({ ...env, DATABASE_URL: url }), null);
  assert.ok(authConfiguration({ ...env, DATABASE_URL: "postgres://fixture:fixture@127.0.0.1/veymont_test" }));
});
