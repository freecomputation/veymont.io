import { canAccessAdmin, type Principal } from "../membership.ts";

export type StaffAccess = "denied" | "enroll" | "reverify" | "allowed";

// Clerk may downgrade strict_mfa when the signed session has no second factor.
// A live enrollment check cannot prove that this particular session used it.
// Read ages only from auth()'s verified session, never from request input.
export function staffMfaVerified(enrolled: boolean, factorVerificationAge: unknown, providerVerified: boolean): boolean {
  if (enrolled !== true || providerVerified !== true || !Array.isArray(factorVerificationAge) || factorVerificationAge.length !== 2) return false;
  return [factorVerificationAge[0], factorVerificationAge[1]].every((age: unknown) => typeof age === "number" && Number.isInteger(age) && age >= 0 && age < 10);
}

// This classifies a server-verified account, never a caller-supplied role. The
// verification screen is not permission to read applications or perform actions.
export function staffAccess(account: { principal: Principal; mfaEnrolled: boolean } | null): StaffAccess {
  const principal = account?.principal;
  if (!principal || principal.role !== "admin" || principal.emailVerified !== true || principal.suspended !== false) return "denied";
  // Do not allow a provider's first-factor fallback for a staff account without MFA.
  if (account?.mfaEnrolled !== true) return "enroll";
  return canAccessAdmin(principal) ? "allowed" : "reverify";
}
