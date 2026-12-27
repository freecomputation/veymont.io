import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

test("provider secret placeholders and activation flags are empty", () => {
  const example = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
  for (const line of example.split("\n")) {
    if (!line || line.startsWith("#") || line.startsWith("NEXT_PUBLIC_SITE_URL=")) continue;
    assert.match(line, /^[A-Z0-9_]+=$/);
  }
});
test("session adapter uses provider verification and server-only boundaries", () => {
  const session = readFileSync(new URL("../lib/auth/session.ts", import.meta.url), "utf8");
  assert.match(session, /import "server-only"/);
  assert.match(session, /@clerk\/nextjs\/server/);
  assert.match(session, /acceptsToken: "session_token"/);
  assert.match(session, /strict_mfa/);
  assert.match(session, /authConfiguration\(\)/);
  assert.doesNotMatch(session, /localStorage|x-role|publicMetadata|unsafeMetadata/);
});
test("worker config has no production routes or public URLs", () => {
  const config = JSON.parse(readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  assert.equal(config.routes, undefined);
  assert.equal(config.account_id, undefined);
});
