import assert from "node:assert/strict";
import test from "node:test";
import { unavailable } from "../lib/security/unavailable.ts";
test("unimplemented writes fail closed, not with fake success", async () => {
  const response = unavailable("applications");
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { error: "not_available", feature: "applications" });
});
