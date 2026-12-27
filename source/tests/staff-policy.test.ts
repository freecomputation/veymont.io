import assert from "node:assert/strict";
import { test } from "node:test";
import { staffAccess, staffMfaVerified } from "../lib/auth/staff-policy.ts";
import type { Principal } from "../lib/membership.ts";

const principal: Principal = {
  id: "synthetic-staff", role: "admin", emailVerified: true, mfaVerified: false,
  suspended: false, applicationStatus: "pending", billingStatus: "inactive", accessUntil: null,
};
const account = (changes: Partial<Principal> = {}, enrolled = true) => ({ principal: { ...principal, ...changes }, mfaEnrolled: enrolled });
test("anonymous users cannot enter the staff verification screen", () => assert.equal(staffAccess(null), "denied"));
test("membership payment or editorial role never grants staff verification access", () => {
  for (const role of ["member", "editor"] as const) assert.equal(staffAccess(account({ role, applicationStatus: "approved", billingStatus: "active", accessUntil: Date.now() + 60000, mfaVerified: true })), "denied");
});
test("unverified or suspended administrators are denied before an MFA prompt", () => {
  assert.equal(staffAccess(account({ emailVerified: false }, false)), "denied");
  assert.equal(staffAccess(account({ suspended: true, mfaVerified: true })), "denied");
});
test("enrollment is mandatory even when a claimed factor check is true", () => assert.equal(staffAccess(account({ mfaVerified: true }, false)), "enroll"));
test("enrollment alone never permits viewing applications", () => assert.equal(staffAccess(account()), "reverify"));
test("verified unsuspended staff with enrolled and fresh MFA may operate", () => assert.equal(staffAccess(account({ mfaVerified: true })), "allowed"));
test("staff reverification does not depend on paid membership", () => assert.equal(staffAccess(account({ mfaVerified: true, billingStatus: "canceled", accessUntil: 0 })), "allowed"));

test("a session created before MFA enrollment cannot use provider fallback to enter administration", () => {
  const mfaVerified = staffMfaVerified(true, [0, -1], true);
  assert.equal(mfaVerified, false);
  assert.equal(staffAccess(account({ mfaVerified })), "reverify");
});
test("missing or malformed signed factor ages fail closed", () => {
  for (const ages of [undefined, null, [], Array(2), [0], [0, 0, 0], "0,0", { 0: 0, 1: 0 }, [0, "0"], [0, NaN], [0, Infinity], [0, 0.5], [0, -2], [-1, 0]]) {
    assert.equal(staffMfaVerified(true, ages, true), false);
  }
});
test("both factors must be fresh, including the exact ten-minute boundary", () => {
  for (const ages of [[10, 0], [0, 10], [60, 0], [0, 60], [10, 10]]) assert.equal(staffMfaVerified(true, ages, true), false);
  for (const ages of [[0, 0], [9, 0], [0, 9], [9, 9]]) assert.equal(staffMfaVerified(true, ages, true), true);
});
test("removing MFA denies a session even when both signed ages remain fresh", () => {
  assert.equal(staffMfaVerified(false, [0, 0], true), false);
});
test("the provider check remains mandatory alongside signed evidence", () => {
  assert.equal(staffMfaVerified(true, [0, 0], false), false);
});
test("a successful two-factor retry grants staff access only after fresh evidence arrives", () => {
  assert.equal(staffAccess(account({ mfaVerified: staffMfaVerified(true, [0, -1], true) })), "reverify");
  assert.equal(staffAccess(account({ mfaVerified: staffMfaVerified(true, [0, 0], true) })), "allowed");
});
