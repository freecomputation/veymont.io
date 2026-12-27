import assert from "node:assert/strict";
import { before, beforeEach, after, test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { SqlClient, QueryRow } from "../../lib/database/sql.ts";
import type { Actor } from "../../lib/admissions/store.ts";
import { submitApplication, issueInvitation, reviewApplication, acceptInvitation, revokeInvitation } from "../../lib/admissions/store.ts";
import { parseApplication } from "../../lib/admissions/validation.ts";
import { assertRuntimeDatabaseRole } from "../../lib/database/permissions.ts";
import { emailConfiguration } from "../../lib/email/config.ts";
import { decryptPayload, type EmailPayload } from "../../lib/email/payload.ts";
import { EmailProviderError, type EmailProvider } from "../../lib/email/provider.ts";
import { drainOneEmail, requireEmailAdmin } from "../../lib/email/store.ts";
import { emailEnvironment } from "../fixtures/email.ts";
const url = new URL(process.env.TEST_DATABASE_URL || "postgresql://invalid/");
if (!["postgres:", "postgresql:"].includes(url.protocol) || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || url.pathname !== "/veymont_test" || url.search || url.hash) throw new Error("Email tests require disposable loopback database veymont_test without URL options.");
const owner = new Pool({ connectionString: url.href, max: 4 });
let email: Pool | undefined, groupCreated = false, loginCreated = false;
const rid = () => randomUUID();
const denied = (error: unknown) => Boolean(error && typeof error === "object" && "code" in error && error.code === "42501");
async function db<T>(work: (client: SqlClient) => Promise<T>) {
  if (!email) throw new Error("Email test pool is not initialized");
  const connection = await email.connect();
  try {
    const client: SqlClient = { async query<R extends QueryRow>(sql: string, params?: unknown[]) { return { rows: (await connection.query(sql, params)).rows as R[] }; } };
    await client.query("SET search_path TO pg_catalog,public,pg_temp");
    await assertRuntimeDatabaseRole(client, "email");
    return await work(client);
  } finally { connection.release(); }
}


let runtime: Pool | undefined, runtimeGroupCreated = false, runtimeLoginCreated = false;
async function app<T>(work: (client: SqlClient) => Promise<T>) {
  if (!runtime) throw new Error("Missing producer pool");
  const connection = await runtime.connect();
  try { const client: SqlClient = { async query<R extends QueryRow>(sql: string, params?: unknown[]) { return { rows: (await connection.query(sql, params)).rows as R[] }; } }; await client.query("SET search_path TO pg_catalog,public,pg_temp"); await assertRuntimeDatabaseRole(client); return await work(client); }
  finally { connection.release(); }
}
async function person(role = "member"): Promise<Actor> {
  const row = (await owner.query("INSERT INTO users(clerk_subject,email,email_verified,role) VALUES($1,$2,true,$3) RETURNING id,email", [`user_${rid().replaceAll("-", "")}`, `delivered+${rid()}@resend.dev`, role])).rows[0];
  return { id: row.id, email: row.email, mfaVerified: role === "admin" };
}
const form = () => parseApplication({ fullName: "Synthetic Email Applicant", background: "A synthetic professional background for email tests.", interests: "Synthetic protocol research", contribution: "Synthetic reviewed technical contributions.", privacyAccepted: true, privacyVersion: "test-v1", turnstileToken: "synthetic-store-only" });
async function submitted() {
  const actor = await person(); process.env.EMAIL_TEST_RECIPIENTS = actor.email;
  await app((client) => submitApplication(client, actor, form(), rid()));
  const application = (await owner.query("SELECT id FROM applications WHERE user_id=$1", [actor.id])).rows[0];
  return { actor, applicationId: application.id, configuration: emailConfiguration()! };
}
class Provider implements EmailProvider {
  sent = new Map<string, { payload: EmailPayload; id: string }>(); calls = 0; failure: boolean | null = null;
  async send(payload: EmailPayload, id: string) {
    this.calls++;
    if (this.failure !== null) throw new EmailProviderError(this.failure);
    const previous = this.sent.get(id);
    if (previous) { assert.deepEqual(previous.payload, payload); return previous.id; }
    const receipt = rid(); this.sent.set(id, { payload, id: receipt }); return receipt;
  }
}
before(async () => {
  Object.assign(process.env, emailEnvironment);
  await migrate(drizzle(owner), { migrationsFolder: "db/migrations" });
  await owner.query(await readFile("db/email-role.sql", "utf8")); groupCreated = true;
  await owner.query(await readFile("db/runtime-role.sql", "utf8")); runtimeGroupCreated = true;
  const password = randomBytes(32).toString("hex");
  await owner.query(`CREATE ROLE veymont_email_test LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${password}'`); loginCreated = true;
  await owner.query("GRANT veymont_email TO veymont_email_test WITH INHERIT TRUE");
  await owner.query("GRANT veymont_email TO veymont_email_test WITH SET FALSE");
  await owner.query(`CREATE ROLE veymont_email_producer_test LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${password}'`); runtimeLoginCreated = true;
  await owner.query("GRANT veymont_runtime TO veymont_email_producer_test WITH INHERIT TRUE");
  await owner.query("GRANT veymont_runtime TO veymont_email_producer_test WITH SET FALSE");
  const runtimeUrl = new URL(url); runtimeUrl.username = "veymont_email_producer_test"; runtimeUrl.password = password;
  runtime = new Pool({ connectionString: runtimeUrl.href, max: 4 });
  const emailUrl = new URL(url); emailUrl.username = "veymont_email_test"; emailUrl.password = password;
  email = new Pool({ connectionString: emailUrl.href, max: 12 });
});
after(async () => {
  await email?.end(); await runtime?.end();
  if (runtimeLoginCreated) { await owner.query("DROP OWNED BY veymont_email_producer_test"); await owner.query("DROP ROLE veymont_email_producer_test"); }
  if (runtimeGroupCreated) { await owner.query("DROP OWNED BY veymont_runtime"); await owner.query("DROP ROLE veymont_runtime"); }
  if (loginCreated) { await owner.query("DROP OWNED BY veymont_email_test"); await owner.query("DROP ROLE veymont_email_test"); }
  if (groupCreated) { await owner.query("DROP OWNED BY veymont_email"); await owner.query("DROP ROLE veymont_email"); }
  await owner.end();
});



beforeEach(async () => { await owner.query("TRUNCATE email_outbox"); });
test("application transaction queues one encrypted receipt and retry does not duplicate it", async () => {
  const item = await submitted();
  await app((client) => submitApplication(client, item.actor, form(), rid()));
  const rows = (await owner.query("SELECT * FROM email_outbox")).rows;
  assert.equal(rows.length, 1); assert.equal(rows[0].status, "queued"); assert.ok(!rows[0].payload.includes(item.actor.email));
  assert.equal(decryptPayload(rows[0].payload, item.configuration.key, rows[0].id).to[0], item.actor.email);
});
test("non-allowlisted applicants receive no queued email", async () => {
  const actor = await person(); process.env.EMAIL_TEST_RECIPIENTS = "delivered@resend.dev";
  await app((client) => submitApplication(client, actor, form(), rid()));
  assert.equal((await owner.query("SELECT id FROM email_outbox")).rows.length, 0);
});
test("queue persistence failure rolls back the application and audit", async () => {
  const actor = await person(); process.env.EMAIL_TEST_RECIPIENTS = actor.email;
  await assert.rejects(app((client) => submitApplication({ async query<R extends QueryRow>(sql: string, params?: unknown[]) { if (sql.startsWith("INSERT INTO email_outbox")) throw new Error("synthetic-queue-failure"); return client.query<R>(sql, params); } }, actor, form(), rid())));
  assert.equal((await owner.query("SELECT id FROM applications WHERE user_id=$1", [actor.id])).rows.length, 0);
});
test("concurrent delivery workers select a queued message only once and erase payload on acceptance", async () => {
  const item = await submitted(), provider = new Provider();
  const results = await Promise.all([db((client) => drainOneEmail(client, item.configuration, provider)), db((client) => drainOneEmail(client, item.configuration, provider))]);
  assert.equal(results.filter((result) => result.processed).length, 1); assert.equal(provider.sent.size, 1);
  const row = (await owner.query("SELECT * FROM email_outbox")).rows[0]; assert.equal(row.status, "accepted"); assert.equal(row.payload, null); assert.ok(row.provider_id);
});
test("provider acceptance followed by database failure retries the same payload and key", async () => {
  const item = await submitted(), provider = new Provider();
  await assert.rejects(db((client) => drainOneEmail({ async query<R extends QueryRow>(sql: string, params?: unknown[]) { if (sql.startsWith("UPDATE email_outbox")) throw new Error("synthetic-write-failure"); return client.query<R>(sql, params); } }, item.configuration, provider)));
  assert.equal((await owner.query("SELECT status FROM email_outbox")).rows[0].status, "queued");
  await db((client) => drainOneEmail(client, item.configuration, provider)); assert.equal(provider.calls, 2); assert.equal(provider.sent.size, 1);
});
test("transient errors schedule bounded retries while permanent errors erase queued payload", async () => {
  const item = await submitted(), provider = new Provider(); provider.failure = true;
  await db((client) => drainOneEmail(client, item.configuration, provider));
  let row = (await owner.query("SELECT * FROM email_outbox")).rows[0]; assert.equal(row.status, "queued"); assert.equal(row.attempts, 1); assert.ok(row.next_attempt_at > new Date());
  assert.equal((await db((client) => drainOneEmail(client, item.configuration, provider))).processed, false);
  await owner.query("UPDATE email_outbox SET next_attempt_at=now() "); provider.failure = false;
  await db((client) => drainOneEmail(client, item.configuration, provider));
  row = (await owner.query("SELECT * FROM email_outbox")).rows[0]; assert.equal(row.status, "failed"); assert.equal(row.payload, null);
});
test("expired messages never send outside the provider idempotency window", async () => {
  const item = await submitted(), provider = new Provider();
  await owner.query("UPDATE email_outbox SET expires_at=now()-interval '1 second',attempts=8");
  await db((client) => drainOneEmail(client, item.configuration, provider));
  const row = (await owner.query("SELECT * FROM email_outbox")).rows[0]; assert.equal(row.status, "expired"); assert.equal(row.attempts, 8); assert.equal(row.payload, null); assert.equal(provider.calls, 0);
});
test("invitation and acceptance messages are queued without storing plaintext codes", async () => {
  const item = await submitted(), admin = await person("admin");
  await app((client) => reviewApplication(client, admin, item.applicationId, { decision: "approved", reason: "aligned" }, rid()));
  const invite = await app((client) => issueInvitation(client, admin, item.applicationId, rid()));
  const invitation = (await owner.query("SELECT * FROM email_outbox WHERE kind='invitation-issued'")).rows[0];
  assert.ok(!invitation.payload.includes(invite.token)); assert.ok(decryptPayload(invitation.payload, item.configuration.key, invitation.id).text.includes(invite.token));
  await app((client) => acceptInvitation(client, item.actor, invite.token, rid()));
  assert.equal((await owner.query("SELECT id FROM email_outbox WHERE kind='invitation-accepted'")).rows.length, 1);
});
test("revoked invitations and changed account emails are suppressed before delivery", async () => {
  const item = await submitted(), admin = await person("admin"), provider = new Provider();
  await owner.query("TRUNCATE email_outbox");
  await app((client) => reviewApplication(client, admin, item.applicationId, { decision: "approved", reason: "aligned" }, rid()));
  const invite = await app((client) => issueInvitation(client, admin, item.applicationId, rid()));
  await app((client) => revokeInvitation(client, admin, invite.invitationId, rid()));
  await db((client) => drainOneEmail(client, item.configuration, provider));
  assert.equal((await owner.query("SELECT status FROM email_outbox")).rows[0].status, "suppressed"); assert.equal(provider.calls, 0);
  await owner.query("TRUNCATE email_outbox");
  const other = await submitted(); await owner.query("UPDATE users SET email=$2 WHERE id=$1", [other.actor.id, `changed+${rid()}@resend.dev`]);
  await db((client) => drainOneEmail(client, other.configuration, provider)); assert.equal(provider.calls, 0);
});
test("operator requires verified unsuspended admin MFA and separate restricted email role", async () => {
  const member = await person(), admin = await person("admin");
  await assert.rejects(db((client) => requireEmailAdmin(client, member)));
  await assert.rejects(db((client) => requireEmailAdmin(client, { ...admin, mfaVerified: false })));
  await db((client) => requireEmailAdmin(client, admin));
  await owner.query("UPDATE users SET suspended=true WHERE id=$1", [admin.id]); await assert.rejects(db((client) => requireEmailAdmin(client, admin)));
  for (const sql of ["SELECT * FROM email_outbox", "UPDATE email_outbox SET status='accepted'"]) await assert.rejects(app((client) => client.query(sql)), denied);
  for (const sql of ["SELECT background FROM applications", "SELECT * FROM subscriptions", "SELECT * FROM member_profiles", "UPDATE users SET email='other@example.com'", "UPDATE invitations SET revoked_at=now()", "DELETE FROM email_outbox", "UPDATE email_outbox SET event_key='changed'", "SELECT * FROM audit_events"]) await assert.rejects(db((client) => client.query(sql)), denied);
});
