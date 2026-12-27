import { createHash, randomBytes } from "node:crypto";
import { transaction, type SqlClient, type QueryRow } from "../database/sql.ts";
import { AdmissionError, invitationToken, normalizeEmail, uuid, type ApplicationInput, type parseReview } from "./validation.ts";

import { enqueueEmail } from "../email/store.ts";

export type Actor = { id: string; email: string; mfaVerified: boolean };
export type Identity = { subject: string; email: string; mfaVerified: boolean };
export type UserRow = QueryRow & { id: string; clerk_subject: string; email: string; role: "member" | "editor" | "admin"; suspended: boolean; email_verified: boolean };
type ApplicationRow = QueryRow & { id: string; user_id: string; email: string; status: "pending" | "approved" | "rejected" | "withdrawn"; accepted_at: Date | null };
const denied = () => new AdmissionError(403, "access_denied", "Access is not available.");
const invalidInvite = () => new AdmissionError(409, "invalid_invitation", "Invitation is unavailable or invalid.");
export const hashInvitation = (token: string) => createHash("sha256").update(invitationToken(token)).digest("hex");

// This module has no transport or session bypass. Its actors are provided only by the
// server-only Clerk adapter. Runtime SQL credentials cannot update roles or billing.
export async function syncIdentity(db: SqlClient, identity: Identity): Promise<UserRow> {
  if (!/^user_[A-Za-z0-9_]{1,120}$/.test(identity.subject)) throw denied();
  try {
    const result = await db.query<UserRow>(`INSERT INTO users (clerk_subject, email, email_verified)
      VALUES ($1, $2, true) ON CONFLICT (clerk_subject) DO UPDATE
      SET email = EXCLUDED.email, email_verified = true, updated_at = now()
      WHERE users.suspended = false
      RETURNING id, clerk_subject, email, role, suspended, email_verified`, [identity.subject, normalizeEmail(identity.email)]);
    if (!result.rows[0] || result.rows[0].suspended) throw denied();
    return result.rows[0];
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") throw new AdmissionError(409, "identity_conflict", "Account review is required. Do not create another account.");
    throw error;
  }
}
async function authorize(db: SqlClient, actor: Actor, staff = false) {
  const result = await db.query<UserRow>("SELECT id, clerk_subject, email, role, suspended, email_verified FROM users WHERE id = $1 FOR SHARE", [uuid(actor.id)]);
  const user = result.rows[0];
  if (!user || user.suspended || !user.email_verified || user.email !== normalizeEmail(actor.email)) throw denied();
  if (staff && (user.role !== "admin" || actor.mfaVerified !== true)) throw denied();
  return user;
}
async function audit(db: SqlClient, actor: Actor, action: string, targetId: string, requestId: string) {
  await db.query("INSERT INTO audit_events (actor_id, action, target_id, request_id) VALUES ($1, $2, $3, $4)", [actor.id, action, targetId, uuid(requestId)]);
}
export async function consumeRateLimit(db: SqlClient, actor: Actor, scope: "apply" | "accept" | "admin") {
  const limit = scope === "apply" ? 10 : scope === "accept" ? 20 : 120;
  const result = await db.query(`INSERT INTO rate_limits (key, attempts, window_start) VALUES ($1, 1, clock_timestamp())
    ON CONFLICT (key) DO UPDATE SET
      attempts = CASE WHEN rate_limits.window_start < clock_timestamp() - interval '1 hour' THEN 1 ELSE rate_limits.attempts + 1 END,
      window_start = CASE WHEN rate_limits.window_start < clock_timestamp() - interval '1 hour' THEN clock_timestamp() ELSE rate_limits.window_start END
    WHERE rate_limits.attempts < $2 OR rate_limits.window_start < clock_timestamp() - interval '1 hour'
    RETURNING key`, [`${scope}:${uuid(actor.id)}`, limit]);
  if (!result.rows.length) throw new AdmissionError(429, "rate_limited", "Too many attempts. Please try again later.");
}
export async function submitApplication(db: SqlClient, actor: Actor, input: ApplicationInput, requestId: string) {
  return transaction(db, async () => {
    await authorize(db, actor);
    const result = await db.query<ApplicationRow>(`INSERT INTO applications (user_id, email, full_name, background, interests, contribution, privacy_version)
      VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING RETURNING id, user_id, email, status, accepted_at`,
    [actor.id, actor.email, input.fullName, input.background, input.interests, input.contribution, input.privacyVersion]);
    if (result.rows[0]) {
      await audit(db, actor, "application.submitted", result.rows[0].id, requestId);
      await enqueueEmail(db, { kind: "application-received", userId: actor.id, targetId: result.rows[0].id, recipient: actor.email });
    }
    else {
      const own = await db.query("SELECT id FROM applications WHERE user_id = $1", [actor.id]);
      if (!own.rows[0]) throw new AdmissionError(409, "application_conflict", "An application needs staff review before you can proceed.");
    }
    // Retries are idempotent; they cannot overwrite an earlier application or review.
    return { received: true };
  });
}
export async function ownAdmission(db: SqlClient, actor: Actor) {
  return transaction(db, async () => {
    await authorize(db, actor);
    const result = await db.query("SELECT id, status, created_at, reviewed_at, accepted_at FROM applications WHERE user_id = $1", [actor.id]);
    return result.rows[0] || null;
  });
}
export async function listApplications(db: SqlClient, actor: Actor, page = 0) {
  if (!Number.isInteger(page) || page < 0 || page > 1000) throw new AdmissionError(400, "invalid_input", "Invalid page.");
  return transaction(db, async () => {
    await authorize(db, actor, true);
    const result = await db.query(`SELECT a.id, a.full_name, a.email, a.background, a.interests, a.contribution,
      a.status, a.created_at, a.accepted_at,
      i.id AS invitation_id, i.expires_at AS invitation_expires_at
      FROM applications a LEFT JOIN invitations i ON i.application_id = a.id AND i.accepted_at IS NULL AND i.revoked_at IS NULL
      WHERE a.retention_at > clock_timestamp()
      ORDER BY a.created_at DESC, a.id DESC LIMIT 25 OFFSET $1`, [page * 25]);
    return result.rows;
  });
}
async function lockedApplication(db: SqlClient, id: string) {
  const result = await db.query<ApplicationRow>("SELECT id, user_id, email, status, accepted_at FROM applications WHERE id = $1 AND retention_at > clock_timestamp() FOR UPDATE", [uuid(id)]);
  if (!result.rows[0]) throw new AdmissionError(404, "not_found", "Application is unavailable.");
  return result.rows[0];
}
export async function reviewApplication(db: SqlClient, actor: Actor, id: string, review: ReturnType<typeof parseReview>, requestId: string) {
  return transaction(db, async () => {
    await authorize(db, actor, true);
    const application = await lockedApplication(db, id);
    if (application.user_id === actor.id) throw denied();
    if (application.status !== "pending") throw new AdmissionError(409, "already_reviewed", "This application has already been reviewed.");
    await db.query("UPDATE applications SET status = $1, reason = $2, reviewer_id = $3, reviewed_at = now() WHERE id = $4", [review.decision, review.reason, actor.id, id]);
    await audit(db, actor, `application.${review.decision}`, id, requestId);
    return { status: review.decision };
  });
}
export async function issueInvitation(db: SqlClient, actor: Actor, id: string, requestId: string) {
  return transaction(db, async () => {
    await authorize(db, actor, true);
    const application = await lockedApplication(db, id);
    if (application.user_id === actor.id) throw denied();
    if (application.status !== "approved" || application.accepted_at) throw new AdmissionError(409, "not_invitable", "Application is not ready for an invitation.");
    const target = await db.query<UserRow>("SELECT id, email, suspended FROM users WHERE id = $1 FOR SHARE", [application.user_id]);
    if (!target.rows[0] || target.rows[0].suspended || target.rows[0].email !== application.email) throw new AdmissionError(409, "recipient_changed", "The applicant identity needs review before inviting.");
    await db.query("UPDATE invitations SET revoked_at = now() WHERE application_id = $1 AND accepted_at IS NULL AND revoked_at IS NULL", [id]);
    const token = randomBytes(32).toString("base64url");
    const result = await db.query<{ id: string; expires_at: Date }>(`INSERT INTO invitations
      (application_id, user_id, target_email, token_hash, issuer_id, expires_at)
      VALUES ($1, $2, $3, $4, $5, now() + interval '72 hours') RETURNING id, expires_at`,
    [id, application.user_id, application.email, hashInvitation(token), actor.id]);
    await audit(db, actor, "invitation.issued", result.rows[0].id, requestId);
    const emailQueued = await enqueueEmail(db, { kind: "invitation-issued", userId: application.user_id, targetId: result.rows[0].id, recipient: application.email, token, expiresAt: result.rows[0].expires_at });
    return { emailQueued, invitationId: result.rows[0].id, token, expiresAt: result.rows[0].expires_at, recipientEmail: application.email };
  });
}
export async function revokeInvitation(db: SqlClient, actor: Actor, id: string, requestId: string) {
  return transaction(db, async () => {
    await authorize(db, actor, true);
    const found = await db.query<{ application_id: string }>("SELECT application_id FROM invitations WHERE id = $1", [uuid(id)]);
    if (!found.rows[0]) throw invalidInvite();
    await lockedApplication(db, found.rows[0].application_id);
    const result = await db.query("UPDATE invitations SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL AND accepted_at IS NULL RETURNING id", [id]);
    if (!result.rows.length) throw invalidInvite();
    await audit(db, actor, "invitation.revoked", id, requestId);
    return { revoked: true };
  });
}
export async function acceptInvitation(db: SqlClient, actor: Actor, token: string, requestId: string) {
  const hash = hashInvitation(token);
  return transaction(db, async () => {
    await authorize(db, actor);
    const found = await db.query<{ id: string; application_id: string }>("SELECT id, application_id FROM invitations WHERE token_hash = $1 AND user_id = $2 AND target_email = $3", [hash, actor.id, actor.email]);
    if (!found.rows[0]) throw invalidInvite();
    const application = await lockedApplication(db, found.rows[0].application_id);
    if (application.user_id !== actor.id || application.email !== actor.email || application.status !== "approved" || application.accepted_at) throw invalidInvite();
    const result = await db.query(`UPDATE invitations SET accepted_at = now()
      WHERE id = $1 AND user_id = $2 AND target_email = $3 AND token_hash = $4
      AND revoked_at IS NULL AND accepted_at IS NULL AND expires_at > clock_timestamp() RETURNING id`, [found.rows[0].id, actor.id, actor.email, hash]);
    if (!result.rows[0]) throw invalidInvite();
    await db.query("UPDATE applications SET accepted_at = now() WHERE id = $1", [application.id]);
    await audit(db, actor, "invitation.accepted", found.rows[0].id, requestId);
    await enqueueEmail(db, { kind: "invitation-accepted", userId: actor.id, targetId: application.id, recipient: actor.email });
    // Admission is not billing. Never create a subscription or grant paid access here.
    return { accepted: true, billingActive: false };
  });
}
