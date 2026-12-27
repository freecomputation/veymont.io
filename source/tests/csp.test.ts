import assert from "node:assert/strict";
import test from "node:test";
import { createNonce, publicContentSecurityPolicy, publicRequestHeaders } from "../lib/security/csp.ts";

test("production policy authorizes only nonced scripts and excludes eval", () => {
  const nonce = createNonce();
  const policy = publicContentSecurityPolicy(nonce);
  const scripts = policy.split("; ").find((directive) => directive.startsWith("script-src"))!;
  assert.match(scripts, /'strict-dynamic'/);
  assert.ok(scripts.includes(`'nonce-${nonce}'`));
  assert.doesNotMatch(scripts, /unsafe-inline|unsafe-eval|https:|http:/);
  for (const directive of ["base-uri 'none'", "frame-ancestors 'none'", "object-src 'none'", "form-action 'self'"]) assert.ok(policy.includes(directive));
  assert.match(publicContentSecurityPolicy(nonce, true), /'unsafe-eval'/);
});

test("nonce generation produces distinct 128-bit values and rejects policy injection", () => {
  const nonces = Array.from({ length: 100 }, createNonce);
  assert.equal(new Set(nonces).size, 100);
  for (const nonce of nonces) assert.equal(Buffer.from(nonce, "base64").length, 16);
  for (const invalid of ["", "client-nonce", "x'; script-src *", "a".repeat(24)]) assert.throws(() => publicContentSecurityPolicy(invalid));
});

test("incoming nonce and CSP are overwritten without dropping session headers", () => {
  const original = new Headers({ "x-nonce": "forged", "Content-Security-Policy": "script-src *", cookie: "session=opaque" });
  const nonce = createNonce();
  const policy = publicContentSecurityPolicy(nonce);
  const forwarded = publicRequestHeaders(original, nonce, policy);
  assert.equal(forwarded.get("x-nonce"), nonce);
  assert.equal(forwarded.get("Content-Security-Policy"), policy);
  assert.equal(forwarded.get("cookie"), "session=opaque");
  assert.equal(original.get("x-nonce"), "forged");
});
