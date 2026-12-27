import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { SqlClient, QueryRow } from "../../lib/database/sql.ts";
import { AdmissionError, parseApplication } from "../../lib/admissions/validation.ts";
import { acceptInvitation, consumeRateLimit, hashInvitation, issueInvitation, listApplications, ownAdmission, reviewApplication, revokeInvitation, submitApplication, syncIdentity, type Actor } from "../../lib/admissions/store.ts";

// Integration fixtures are restricted to an ephemeral local database. Never use a
// production URL, a remote service, or a database containing real member records.
const url = new URL(process.env.TEST_DATABASE_URL || "postgresql://invalid/");
if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || url.pathname !== "/veymont_test") throw new Error("Tests require disposable loopback database veymont_test.");
const pool = new Pool({ connectionString: url.href, max: 12 });
async function db<T>(work: (client: SqlClient) => Promise<T>): Promise<T> {
  const connection = await pool.connect();
  try { return await work({ async query<R extends QueryRow>(text: string, params?: unknown[]) { return { rows: (await connection.query(text, params)).rows as R[] }; } }); }
  finally { connection.release(); }
}
const rid = () => randomUUID();
const isStatus = (status: number) => (error: unknown) => error instanceof AdmissionError && error.status === status;
async function person() {
  const row = await db((client) => syncIdentity(client, { subject: `user_${rid().replaceAll("-", "")}`, email: `${rid()}@example.invalid`, mfaVerified: true }));
  return { id: row.id, email: row.email, mfaVerified: true } satisfies Actor;
}
const form = () => parseApplication({ fullName: "Synthetic Applicant", background: "I build software and work on protocol research.", interests: "Digital asset engineering", contribution: "I contribute technical analysis and software reviews.", privacyAccepted: true, privacyVersion: "integration-test-v1", turnstileToken: "synthetic-not-used-by-store" });
async function application() { const applicant = await person(); await db((client) => submitApplication(client, applicant, form(), rid())); const record = await db((client) => ownAdmission(client, applicant)); return { applicant, id: record!.id as string }; }
let admin: Actor;
async function invited() { const item = await application(); await db((client) => reviewApplication(client, admin, item.id, { decision: "approved", reason: "aligned" }, rid())); const invitation = await db((client) => issueInvitation(client, admin, item.id, rid())); return { ...item, invitation }; }
before(async () => {
  await migrate(drizzle(pool), { migrationsFolder: "db/migrations" });
  await migrate(drizzle(pool), { migrationsFolder: "db/migrations" });
  // Synthetic staff fixture, not a runtime role-management endpoint.
  const staff = await pool.query("INSERT INTO users(clerk_subject,email,email_verified,role) VALUES($1,$2,true,'admin') RETURNING id,email", [`user_${rid().replaceAll("-", "")}`, `${rid()}@example.invalid`]);
  admin = { id: staff.rows[0].id, email: staff.rows[0].email, mfaVerified: true };
});
after(async () => { await pool.end(); });

test("fresh migrations are idempotent and provision twenty-two tables", async () => { const tables = await pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public'"); for (const name of ["users", "applications", "invitations", "subscriptions", "audit_events", "rate_limits", "billing_checkouts", "billing_events", "publications", "publication_revisions", "member_profiles", "member_reports", "email_outbox", "chat_profiles", "chat_threads", "chat_messages", "chat_blocks", "chat_reports", "mentor_profiles", "mentor_requests", "member_projects", "member_saved_publications"]) assert.ok(tables.rows.some((row) => row.tablename === name)); });
test("the additive identity migration preserves existing valid invitations", async () => {
  const item = await invited();
  const connection = await pool.connect();
  try {
    await connection.query("BEGIN");
    await connection.query("ALTER TABLE invitations DROP CONSTRAINT invitations_application_identity_fk");
    await connection.query("ALTER TABLE applications DROP CONSTRAINT applications_invitation_binding_unique");
    await connection.query(await readFile("db/migrations/0001_invitation_identity.sql", "utf8"));
    const row = await connection.query("SELECT token_hash,accepted_at,revoked_at FROM invitations WHERE id=$1", [item.invitation.invitationId]);
    assert.equal(row.rows[0].token_hash, hashInvitation(item.invitation.token));
    assert.equal(row.rows[0].accepted_at, null);
    assert.equal(row.rows[0].revoked_at, null);
  } finally { await connection.query("ROLLBACK"); connection.release(); }
  assert.deepEqual(await db((client) => acceptInvitation(client, item.applicant, item.invitation.token, rid())), { accepted: true, billingActive: false });
});
test("identity migration rejects inconsistent old bindings without silently rewriting data", async () => {
  const item = await invited();
  const other = await person();
  const connection = await pool.connect();
  try {
    await connection.query("BEGIN");
    await connection.query("ALTER TABLE invitations DROP CONSTRAINT invitations_application_identity_fk");
    await connection.query("ALTER TABLE applications DROP CONSTRAINT applications_invitation_binding_unique");
    await connection.query("UPDATE invitations SET user_id=$1 WHERE id=$2", [other.id, item.invitation.invitationId]);
    await assert.rejects(connection.query(await readFile("db/migrations/0001_invitation_identity.sql", "utf8")),
      (error: unknown) => Boolean(error && typeof error === "object" && "code" in error && error.code === "23503"));
  } finally { await connection.query("ROLLBACK"); connection.release(); }
  assert.equal((await pool.query("SELECT user_id FROM invitations WHERE id=$1", [item.invitation.invitationId])).rows[0].user_id, item.applicant.id);
});
test("new accounts cannot acquire staff roles through identity synchronization", async () => { const identity = { subject: `user_${rid().replaceAll("-", "")}`, email: `${rid()}@example.invalid`, mfaVerified: false }; const user = await db((client) => syncIdentity(client, identity)); assert.equal(user.role, "member"); assert.equal((await db((client) => syncIdentity(client, identity))).id, user.id); await assert.rejects(db((client) => syncIdentity(client, { ...identity, subject: `user_${rid().replaceAll("-", "")}` })), isStatus(409)); });
test("application retries cannot replace content", async () => { const { applicant, id } = await application(); await db((client) => submitApplication(client, applicant, { ...form(), background: "This changed content must not overwrite the original." }, rid())); const rows = await pool.query("SELECT id,background FROM applications WHERE user_id=$1", [applicant.id]); assert.equal(rows.rows.length, 1); assert.equal(rows.rows[0].id, id); assert.equal(rows.rows[0].background, form().background); assert.equal((await pool.query("SELECT id FROM audit_events WHERE target_id=$1 AND action='application.submitted'", [id])).rows.length, 1); });
test("ordinary accounts cannot review, list, or issue invitations", async () => { const { applicant, id } = await application(); await assert.rejects(db((client) => reviewApplication(client, applicant, id, { decision: "approved", reason: "aligned" }, rid())), isStatus(403)); await assert.rejects(db((client) => listApplications(client, applicant)), isStatus(403)); await assert.rejects(db((client) => issueInvitation(client, applicant, id, rid())), isStatus(403)); });
test("staff actions require recent MFA and cannot approve their own application", async () => { const item = await application(); await assert.rejects(db((client) => reviewApplication(client, { ...admin, mfaVerified: false }, item.id, { decision: "approved", reason: "aligned" }, rid())), isStatus(403)); await db((client) => submitApplication(client, admin, form(), rid())); const own = await db((client) => ownAdmission(client, admin)); await assert.rejects(db((client) => reviewApplication(client, admin, own!.id as string, { decision: "approved", reason: "aligned" }, rid())), isStatus(403)); });
test("stale identity cannot read another account's admission", async () => { const { applicant } = await application(); await assert.rejects(db((client) => ownAdmission(client, { ...applicant, email: "different@example.invalid" })), isStatus(403)); const other = await person(); assert.equal(await db((client) => ownAdmission(client, other)), null); });
test("invitation stores a hash and is bound to one account", async () => { const { applicant, invitation } = await invited(); const row = (await pool.query("SELECT * FROM invitations WHERE id=$1", [invitation.invitationId])).rows[0]; assert.equal(row.token_hash, hashInvitation(invitation.token)); assert.equal(row.user_id, applicant.id); assert.equal(row.target_email, applicant.email); assert.ok(!JSON.stringify(row).includes(invitation.token)); const other = await person(); await assert.rejects(db((client) => acceptInvitation(client, other, invitation.token, rid())), isStatus(409)); });
test("acceptance is single-use and does not activate billing", async () => { const { applicant, invitation } = await invited(); assert.deepEqual(await db((client) => acceptInvitation(client, applicant, invitation.token, rid())), { accepted: true, billingActive: false }); await assert.rejects(db((client) => acceptInvitation(client, applicant, invitation.token, rid())), isStatus(409)); assert.equal((await pool.query("SELECT id FROM subscriptions WHERE user_id=$1", [applicant.id])).rows.length, 0); });
test("parallel acceptance yields exactly one successful transaction", async () => { const { applicant, invitation } = await invited(); const results = await Promise.allSettled([db((client) => acceptInvitation(client, applicant, invitation.token, rid())), db((client) => acceptInvitation(client, applicant, invitation.token, rid()))]); assert.equal(results.filter((result) => result.status === "fulfilled").length, 1); assert.equal((await pool.query("SELECT id FROM audit_events WHERE target_id=$1 AND action='invitation.accepted'", [invitation.invitationId])).rows.length, 1); });
test("revoked and expired invitations are unusable", async () => { const revoked = await invited(); await db((client) => revokeInvitation(client, admin, revoked.invitation.invitationId, rid())); await assert.rejects(db((client) => acceptInvitation(client, revoked.applicant, revoked.invitation.token, rid())), isStatus(409)); const expired = await invited(); await pool.query("UPDATE invitations SET created_at=now()-interval '4 days',expires_at=now()-interval '1 day' WHERE id=$1", [expired.invitation.invitationId]); await assert.rejects(db((client) => acceptInvitation(client, expired.applicant, expired.invitation.token, rid())), isStatus(409)); });
test("reissue leaves one usable code", async () => { const { applicant, id, invitation } = await invited(); const next = await db((client) => issueInvitation(client, admin, id, rid())); await assert.rejects(db((client) => acceptInvitation(client, applicant, invitation.token, rid())), isStatus(409)); assert.equal((await pool.query("SELECT id FROM invitations WHERE application_id=$1 AND revoked_at IS NULL AND accepted_at IS NULL", [id])).rows.length, 1); await db((client) => acceptInvitation(client, applicant, next.token, rid())); });
test("audit failure rolls back both acceptance and token consumption", async () => { const { applicant, id, invitation } = await invited(); await assert.rejects(db((client) => acceptInvitation({ async query<R extends QueryRow>(text: string, params?: unknown[]) { if (text.startsWith("INSERT INTO audit_events")) throw new Error("simulated audit outage"); return client.query<R>(text, params); } }, applicant, invitation.token, rid()))); assert.equal((await pool.query("SELECT accepted_at FROM applications WHERE id=$1", [id])).rows[0].accepted_at, null); assert.equal((await pool.query("SELECT accepted_at FROM invitations WHERE id=$1", [invitation.invitationId])).rows[0].accepted_at, null); await db((client) => acceptInvitation(client, applicant, invitation.token, rid())); });
test("rejected applications cannot be invited or reviewed again", async () => { const { id } = await application(); await db((client) => reviewApplication(client, admin, id, { decision: "rejected", reason: "incomplete" }, rid())); await assert.rejects(db((client) => issueInvitation(client, admin, id, rid())), isStatus(409)); await assert.rejects(db((client) => reviewApplication(client, admin, id, { decision: "approved", reason: "aligned" }, rid())), isStatus(409)); });
test("concurrent rate-limit checks admit at most the configured count", async () => { const applicant = await person(); const results = await Promise.allSettled(Array.from({ length: 15 }, () => db((client) => consumeRateLimit(client, applicant, "apply")))); assert.equal(results.filter((result) => result.status === "fulfilled").length, 10); assert.equal(results.filter((result) => result.status === "rejected").length, 5); });
