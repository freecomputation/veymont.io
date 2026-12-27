import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { QueryRow, SqlClient } from "../../lib/database/sql.ts";
import { assertRuntimeDatabaseRole } from "../../lib/database/permissions.ts";
import { AdmissionError, parseApplication } from "../../lib/admissions/validation.ts";
import { acceptInvitation, consumeRateLimit, issueInvitation, listApplications, ownAdmission, reviewApplication, revokeInvitation, submitApplication, syncIdentity, type Actor } from "../../lib/admissions/store.ts";

// This suite creates real restricted-login connections, NOT SET ROLE on an owner
// session. All role/DDL operations below are isolated to disposable local tests.
const url = new URL(process.env.TEST_DATABASE_URL || "postgresql://invalid/");
if (!["postgres:", "postgresql:"].includes(url.protocol) || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || url.pathname !== "/veymont_test" || url.search || url.hash) throw new Error("Runtime-role tests require disposable loopback database veymont_test, without URL options.");
const owner = new Pool({ connectionString: url.href, max: 2 });
let runtime: Pool | undefined;
let groupCreated = false;
let loginCreated = false;
let admin: Actor;
const rid = () => randomUUID();
const denied = (error: unknown) => Boolean(error && typeof error === "object" && "code" in error && error.code === "42501");
const admissionStatus = (status: number) => (error: unknown) => error instanceof AdmissionError && error.status === status;
async function db<T>(work: (client: SqlClient) => Promise<T>): Promise<T> {
  if (!runtime) throw new Error("Runtime test pool is not initialized.");
  const connection = await runtime.connect();
  try {
    const client: SqlClient = { async query<R extends QueryRow>(text: string, params?: unknown[]) {
      return { rows: (await connection.query(text, params)).rows as R[] };
    } };
    await client.query("SET search_path TO pg_catalog, public, pg_temp");
    await assertRuntimeDatabaseRole(client);
    return await work(client);
  } finally { connection.release(); }
}
async function person() {
  const identity = { subject: `user_${rid().replaceAll("-", "")}`, email: `${rid()}@example.invalid`, mfaVerified: true };
  const row = await db((client) => syncIdentity(client, identity));
  return { identity, actor: { id: row.id, email: row.email, mfaVerified: true } satisfies Actor };
}
const form = () => parseApplication({ fullName: "Synthetic Runtime Applicant", background: "I build software and review open protocol implementations.", interests: "Digital asset engineering", contribution: "I contribute technical research and reviewed software.", privacyAccepted: true, privacyVersion: "runtime-test-v1", turnstileToken: "synthetic-store-only" });
async function application() {
  const personRecord = await person();
  await db((client) => submitApplication(client, personRecord.actor, form(), rid()));
  const row = await db((client) => ownAdmission(client, personRecord.actor));
  return { ...personRecord, id: row!.id as string };
}
async function invited() {
  const item = await application();
  await db((client) => reviewApplication(client, admin, item.id, { decision: "approved", reason: "aligned" }, rid()));
  return { ...item, invitation: await db((client) => issueInvitation(client, admin, item.id, rid())) };
}
before(async () => {
  await migrate(drizzle(owner), { migrationsFolder: "db/migrations" });
  await owner.query(await readFile("db/runtime-role.sql", "utf8"));
  groupCreated = true;
  // Interpolation is confined to random hex generated here, never external input.
  const password = randomBytes(32).toString("hex");
  await owner.query(`CREATE ROLE veymont_integration_login LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${password}'`);
  loginCreated = true;
  await owner.query("GRANT veymont_runtime TO veymont_integration_login WITH INHERIT TRUE");
  await owner.query("GRANT veymont_runtime TO veymont_integration_login WITH SET FALSE");
  const runtimeUrl = new URL(url);
  runtimeUrl.username = "veymont_integration_login";
  runtimeUrl.password = password;
  runtime = new Pool({ connectionString: runtimeUrl.href, max: 12 });
  const staff = await owner.query("INSERT INTO users (clerk_subject,email,email_verified,role) VALUES ($1,$2,true,'admin') RETURNING id,email", [`user_${rid().replaceAll("-", "")}`, `${rid()}@example.invalid`]);
  admin = { id: staff.rows[0].id, email: staff.rows[0].email, mfaVerified: true };
});
after(async () => {
  await runtime?.end();
  // These two roles were created by this suite in the disposable test database.
  if (loginCreated) { await owner.query("DROP OWNED BY veymont_integration_login"); await owner.query("DROP ROLE veymont_integration_login"); }
  if (groupCreated) { await owner.query("DROP OWNED BY veymont_runtime"); await owner.query("DROP ROLE veymont_runtime"); }
  await owner.end();
});

test("runtime connection is genuinely non-owner and passes the effective-grant guard", async () => {
  const result = await db((client) => client.query("SELECT current_user, session_user"));
  assert.equal(result.rows[0].current_user, "veymont_integration_login");
  assert.equal(result.rows[0].session_user, "veymont_integration_login");
});
test("owner credentials are rejected by the web database guard", async () => {
  await assert.rejects(assertRuntimeDatabaseRole({ async query<R extends QueryRow>(text: string, params?: unknown[]) { return { rows: (await owner.query(text, params)).rows as R[] }; } }), /unsafe_runtime_database_role/);
});
test("restricted identity upsert is idempotent and preserves the default member role", async () => {
  const item = await person();
  const again = await db((client) => syncIdentity(client, item.identity));
  assert.equal(again.id, item.actor.id);
  assert.equal(again.role, "member");
});
test("application, review, issue, revoke, replace and acceptance work with restricted grants", async () => {
  const item = await invited();
  const queue = await db((client) => listApplications(client, admin));
  assert.ok(queue.some((row) => row.id === item.id));
  await db((client) => revokeInvitation(client, admin, item.invitation.invitationId, rid()));
  const replacement = await db((client) => issueInvitation(client, admin, item.id, rid()));
  assert.deepEqual(await db((client) => acceptInvitation(client, item.actor, replacement.token, rid())), { accepted: true, billingActive: false });
  assert.ok((await db((client) => ownAdmission(client, item.actor)))?.accepted_at);
  assert.equal((await db((client) => client.query("SELECT id FROM subscriptions WHERE user_id=$1", [item.actor.id]))).rows.length, 0);
  assert.equal((await owner.query("SELECT id FROM audit_events WHERE target_id=$1 AND action='invitation.accepted'", [replacement.invitationId])).rows.length, 1);
});
test("runtime cannot promote users, clear suspension, or rebind identity subjects", async () => {
  const { actor } = await person();
  for (const sql of ["UPDATE users SET role='admin' WHERE id=$1", "UPDATE users SET suspended=false WHERE id=$1", "UPDATE users SET clerk_subject='user_rebound' WHERE id=$1"]) await assert.rejects(db((client) => client.query(sql, [actor.id])), denied);
  await assert.rejects(db((client) => client.query("INSERT INTO users(clerk_subject,email,email_verified,role) VALUES($1,$2,true,'admin')", [`user_${rid().replaceAll("-", "")}`, `${rid()}@example.invalid`])), denied);
});
test("runtime cannot create, extend, cancel, or delete subscription entitlements", async () => {
  const { actor } = await person();
  await assert.rejects(db((client) => client.query("INSERT INTO subscriptions(user_id,status) VALUES($1,'active')", [actor.id])), denied);
  await assert.rejects(db((client) => client.query("UPDATE subscriptions SET access_until=now()+interval '10 years' WHERE user_id=$1", [actor.id])), denied);
  await assert.rejects(db((client) => client.query("UPDATE subscriptions SET status='canceled' WHERE user_id=$1", [actor.id])), denied);
  await assert.rejects(db((client) => client.query("DELETE FROM subscriptions WHERE user_id=$1", [actor.id])), denied);
  for (const sql of ["SELECT * FROM billing_events", "SELECT * FROM billing_checkouts", "INSERT INTO billing_events(id,type) VALUES('evt_forged','invoice.paid')"]) await assert.rejects(db((client) => client.query(sql)), denied);
});
test("runtime can append audit events but cannot read or alter existing audit history", async () => {
  const { actor } = await person();
  await db((client) => client.query("INSERT INTO audit_events(actor_id,action,target_id,request_id) VALUES($1,'test.recorded',$2,$3)", [actor.id, rid(), rid()]));
  for (const sql of ["SELECT * FROM audit_events", "UPDATE audit_events SET action='test.rewritten'", "DELETE FROM audit_events", "TRUNCATE audit_events"]) await assert.rejects(db((client) => client.query(sql)), denied);
});
test("runtime cannot rewrite application content, consent, or ownership", async () => {
  const { id } = await application();
  for (const sql of ["UPDATE applications SET background='rewritten' WHERE id=$1", "UPDATE applications SET consent_at=now() WHERE id=$1", "UPDATE applications SET privacy_version='changed' WHERE id=$1", "UPDATE applications SET user_id=user_id WHERE id=$1", "UPDATE applications SET email='changed@example.invalid' WHERE id=$1"]) await assert.rejects(db((client) => client.query(sql, [id])), denied);
});
test("runtime cannot replace token bindings or extend invitation lifetimes", async () => {
  const { invitation } = await invited();
  for (const sql of ["UPDATE invitations SET token_hash=repeat('a',64) WHERE id=$1", "UPDATE invitations SET user_id=user_id WHERE id=$1", "UPDATE invitations SET target_email='changed@example.invalid' WHERE id=$1", "UPDATE invitations SET expires_at=now()+interval '10 years' WHERE id=$1"]) await assert.rejects(db((client) => client.query(sql, [invitation.invitationId])), denied);
});
test("database rejects invitation bindings to another application's account or email", async () => {
  const item = await application();
  const other = await application();
  for (const [userId, email] of [[other.actor.id, item.actor.email], [item.actor.id, other.actor.email], [other.actor.id, other.actor.email]]) {
    await assert.rejects(db((client) => client.query(`INSERT INTO invitations
      (application_id,user_id,target_email,token_hash,issuer_id,expires_at)
      VALUES ($1,$2,$3,$4,$5,now()+interval '72 hours')`,
    [item.id, userId, email, randomBytes(32).toString("hex"), admin.id])),
    (error: unknown) => Boolean(error && typeof error === "object" && "code" in error && error.code === "23503"));
  }
  assert.equal((await owner.query("SELECT id FROM invitations WHERE application_id=$1", [item.id])).rows.length, 0);
});
test("runtime cannot alter tables, erase records, or create public-schema objects", async () => {
  for (const sql of ["ALTER TABLE users ADD COLUMN unsafe_test text", "DELETE FROM users", "TRUNCATE applications CASCADE", "CREATE TABLE public.unsafe_runtime_test (id integer)"]) await assert.rejects(db((client) => client.query(sql)), denied);
});
test("restricted concurrent invitation acceptance still has exactly one winner", async () => {
  const item = await invited();
  const results = await Promise.allSettled([db((client) => acceptInvitation(client, item.actor, item.invitation.token, rid())), db((client) => acceptInvitation(client, item.actor, item.invitation.token, rid()))]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal((await owner.query("SELECT id FROM audit_events WHERE target_id=$1 AND action='invitation.accepted'", [item.invitation.invitationId])).rows.length, 1);
});
test("restricted runtime enforces fresh staff MFA and per-account rate limits", async () => {
  const item = await application();
  await assert.rejects(db((client) => reviewApplication(client, { ...admin, mfaVerified: false }, item.id, { decision: "approved", reason: "aligned" }, rid())), admissionStatus(403));
  const results = await Promise.allSettled(Array.from({ length: 12 }, () => db((client) => consumeRateLimit(client, item.actor, "apply"))));
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 10);
});
test("changed primary email cannot accept a code for the old verified identity", async () => {
  const item = await invited();
  const changed = await db((client) => syncIdentity(client, { ...item.identity, email: `${rid()}@example.invalid` }));
  await assert.rejects(db((client) => acceptInvitation(client, { ...item.actor, email: changed.email }, item.invitation.token, rid())), admissionStatus(409));
});
test("suspended applicant cannot consume a previously issued code", async () => {
  const item = await invited();
  await owner.query("UPDATE users SET suspended=true WHERE id=$1", [item.actor.id]);
  await assert.rejects(db((client) => acceptInvitation(client, item.actor, item.invitation.token, rid())), admissionStatus(403));
});
test("guard detects newly inherited excess privileges instead of silently accepting them", async () => {
  await owner.query("GRANT UPDATE(role) ON users TO veymont_runtime");
  try { await assert.rejects(db(async () => true), /unsafe_runtime_database_role/); }
  finally { await owner.query("REVOKE UPDATE(role) ON users FROM veymont_runtime"); }
  assert.equal(await db(async () => true), true);
});
test("guard detects missing required grants", async () => {
  await owner.query("REVOKE INSERT(contribution) ON applications FROM veymont_runtime");
  try { await assert.rejects(db(async () => true), /unsafe_runtime_database_role/); }
  finally { await owner.query("GRANT INSERT(contribution) ON applications TO veymont_runtime"); }
  assert.equal(await db(async () => true), true);
});
