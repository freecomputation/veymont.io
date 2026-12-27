export const foundingOffer = Object.freeze({
  currency: "USD", monthlyUsd: 49, annualUsd: 490, status: "proposed",
});

export type Principal = {
  id: string;
  role: "member" | "editor" | "admin";
  emailVerified: boolean;
  mfaVerified: boolean;
  suspended: boolean;
  applicationStatus: "pending" | "approved" | "rejected";
  billingStatus: "inactive" | "active" | "past_due" | "canceled";
  accessUntil: number | null;
};

// Principal must come from verified server-side identity and database state.
// Never construct it from submitted JSON, localStorage, or client-writable cookies.
export function canAccessMembers(principal: Principal | null, now = Date.now()): boolean {
  return Boolean(principal && principal.emailVerified && !principal.suspended
    && principal.applicationStatus === "approved" && principal.billingStatus === "active"
    && principal.accessUntil !== null && Number.isFinite(principal.accessUntil)
    && Number.isFinite(now) && principal.accessUntil > now);
}

export function canAccessAdmin(principal: Principal | null): boolean {
  return Boolean(principal && principal.role === "admin" && principal.emailVerified
    && principal.mfaVerified && !principal.suspended);
}
