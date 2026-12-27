import assert from "node:assert/strict";
import test from "node:test";
import { canAccessAdmin, canAccessMembers, foundingOffer } from "../lib/membership.ts";
import type { Principal } from "../lib/membership.ts";
const now = 1000;
const member: Principal = { id: "test-user", role: "member", emailVerified: true,
  mfaVerified: false, suspended: false, applicationStatus: "approved",
  billingStatus: "active", accessUntil: 2000 };

test("anonymous users are denied", () => assert.equal(canAccessMembers(null, now), false));
test("approved paid members have access before expiry", () => assert.equal(canAccessMembers(member, now), true));
for (const [field, value] of Object.entries({ emailVerified: false, suspended: true,
  applicationStatus: "pending", billingStatus: "past_due", accessUntil: null })) {
  test(`access denied when ${field} is ${value}`, () => assert.equal(canAccessMembers({ ...member, [field]: value }, now), false));
}
test("expired membership is denied at the exact boundary", () => assert.equal(canAccessMembers(member, 2000), false));
test("non-finite dates are denied", () => {
  assert.equal(canAccessMembers({ ...member, accessUntil: Infinity }, now), false);
  assert.equal(canAccessMembers(member, NaN), false);
});
test("canceled billing does not remain active", () => assert.equal(canAccessMembers({ ...member, billingStatus: "canceled" }, now), false));
test("ordinary members are not admins", () => assert.equal(canAccessAdmin(member), false));
test("admin access requires verified MFA", () => {
  assert.equal(canAccessAdmin({ ...member, role: "admin" }), false);
  assert.equal(canAccessAdmin({ ...member, role: "admin", mfaVerified: true }), true);
});
test("suspended admin is denied", () => assert.equal(canAccessAdmin({ ...member, role: "admin", mfaVerified: true, suspended: true }), false));
test("founding pricing remains a proposal", () => assert.equal(foundingOffer.status, "proposed"));
