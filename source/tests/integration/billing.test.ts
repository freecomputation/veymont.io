import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { SqlClient, QueryRow } from "../../lib/database/sql.ts";
import { assertRuntimeDatabaseRole } from "../../lib/database/permissions.ts";
import { billingConfiguration } from "../../lib/billing/config.ts";
import { startCheckout, processBillingEvent, reconcileBilling, openBillingPortal, billingRateLimit } from "../../lib/billing/store.ts";
import { BillingError, record } from "../../lib/billing/validation.ts";
import { BillingProviderFixture } from "../fixtures/billing-provider.ts";

const url = new URL(process.env.TEST_DATABASE_URL || "postgresql://invalid/");
if (!["postgres:", "postgresql:"].includes(url.protocol) || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || url.pathname !== "/veymont_test" || url.search || url.hash) throw new Error("Billing tests require disposable loopback database veymont_test without URL options.");
const owner = new Pool({ connectionString: url.href, max: 4 });
let billing: Pool | undefined, groupCreated = false, loginCreated = false;
const rid = () => randomUUID();
const configuration = billingConfiguration({ AUTH_ENABLED: "true", BILLING_ENABLED: "true", VEYMONT_ENV: "development", NEXT_PUBLIC_SITE_URL: "http://localhost:3000", PRIVACY_NOTICE_URL: "/privacy", PRIVACY_NOTICE_VERSION: "test-v1", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_fixture", CLERK_SECRET_KEY: "sk_test_fixture", DATABASE_URL: "postgresql://app:fixture@localhost/veymont_test", BILLING_DATABASE_URL: "postgresql://billing:fixture@localhost/veymont_test", STRIPE_SECRET_KEY: "sk_test_fixture", STRIPE_WEBHOOK_SECRET: "whsec_fixture", STRIPE_FOUNDING_MONTHLY_PRICE_ID: "price_month", STRIPE_FOUNDING_ANNUAL_PRICE_ID: "price_year", STRIPE_PORTAL_CONFIGURATION_ID: "bpc_fixture", TERMS_NOTICE_URL: "/terms", TERMS_NOTICE_VERSION: "test-v1" })!;
const denied = (error: unknown) => Boolean(error && typeof error === "object" && "code" in error && error.code === "42501");
async function db<T>(work: (client: SqlClient) => Promise<T>) {
  if (!billing) throw new Error("Billing test pool is not initialized");
  const connection = await billing.connect();
  try {
    const client: SqlClient = { async query<R extends QueryRow>(sql: string, params?: unknown[]) { return { rows: (await connection.query(sql, params)).rows as R[] }; } };
    await client.query("SET search_path TO pg_catalog,public,pg_temp");
    await assertRuntimeDatabaseRole(client, "billing");
    return await work(client);
  } finally { connection.release(); }
}
async function applicant(accepted = true) {
  const result = await owner.query("INSERT INTO users(clerk_subject,email,email_verified) VALUES($1,$2,true) RETURNING id,email", [`user_${rid().replaceAll("-", "")}`, `${rid()}@example.invalid`]);
  const actor = { id: result.rows[0].id as string, email: result.rows[0].email as string, mfaVerified: false };
  await owner.query(`INSERT INTO applications(user_id,email,full_name,background,interests,contribution,privacy_version,status,accepted_at)
    VALUES($1,$2,'Synthetic Billing Applicant','Synthetic professional background','Synthetic interests','Synthetic contribution','test-v1',$3,$4)`, [actor.id, actor.email, accepted ? "approved" : "pending", accepted ? new Date() : null]);
  return actor;
}
async function checkout() {
  const actor = await applicant(); const provider = new BillingProviderFixture();
  const result = await db((client) => startCheckout(client, actor, "monthly", configuration, provider, rid()));
  const attempt = (await owner.query("SELECT * FROM billing_checkouts WHERE user_id=$1", [actor.id])).rows[0];
  return { actor, provider, attempt, result };
}
const notification = (customer: unknown, type = "invoice.paid", id = `evt_${rid().replaceAll("-", "")}`) => ({ id, type, object: { customer } });
async function subscriptionRow(userId: string) { return (await owner.query("SELECT * FROM subscriptions WHERE user_id=$1", [userId])).rows[0]; }
before(async () => {
  await migrate(drizzle(owner), { migrationsFolder: "db/migrations" });
  await owner.query(await readFile("db/billing-role.sql", "utf8")); groupCreated = true;
  const password = randomBytes(32).toString("hex");
  await owner.query(`CREATE ROLE veymont_billing_test LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${password}'`); loginCreated = true;
  await owner.query("GRANT veymont_billing TO veymont_billing_test WITH INHERIT TRUE");
  await owner.query("GRANT veymont_billing TO veymont_billing_test WITH SET FALSE");
  const billingUrl = new URL(url); billingUrl.username = "veymont_billing_test"; billingUrl.password = password;
  billing = new Pool({ connectionString: billingUrl.href, max: 12 });
});
after(async () => {
  await billing?.end();
  if (loginCreated) { await owner.query("DROP OWNED BY veymont_billing_test"); await owner.query("DROP ROLE veymont_billing_test"); }
  if (groupCreated) { await owner.query("DROP OWNED BY veymont_billing"); await owner.query("DROP ROLE veymont_billing"); }
  await owner.end();
});

test("billing login has its own policy and cannot operate as the admissions login", async () => {
  assert.equal(await db(async (client) => (await client.query("SELECT current_user")).rows[0].current_user), "veymont_billing_test");
  await assert.rejects(db((client) => assertRuntimeDatabaseRole(client)), /unsafe_runtime_database_role/);
});
test("unaccepted and suspended applicants cannot create a Stripe checkout", async () => {
  const provider = new BillingProviderFixture();
  const pending = await applicant(false), suspended = await applicant();
  await owner.query("UPDATE users SET suspended=true WHERE id=$1", [suspended.id]);
  for (const actor of [pending, suspended]) await assert.rejects(db((client) => startCheckout(client, actor, "monthly", configuration, provider, rid())), (error: unknown) => error instanceof BillingError && error.status === 403);
  assert.equal(provider.customerCreates, 0); assert.equal(provider.sessionCreates, 0);
});
test("concurrent checkout requests reuse one persisted customer, attempt and provider session", async () => {
  const actor = await applicant(), provider = new BillingProviderFixture();
  const results = await Promise.all([db((client) => startCheckout(client, actor, "monthly", configuration, provider, rid())), db((client) => startCheckout(client, actor, "monthly", configuration, provider, rid()))]);
  assert.equal(results[0].url, results[1].url); assert.equal(provider.customerCreates, 1); assert.equal(provider.sessionCreates, 1);
  const rows = (await owner.query("SELECT * FROM billing_checkouts WHERE user_id=$1", [actor.id])).rows;
  assert.equal(rows.length, 1); assert.equal(rows[0].terms_version, "test-v1"); assert.ok(rows[0].consent_at);
  assert.equal((await subscriptionRow(actor.id)).status, "inactive"); assert.equal((await subscriptionRow(actor.id)).access_until, null);
});
test("provider success followed by a database failure retries the same persisted attempt", async () => {
  const actor = await applicant(), provider = new BillingProviderFixture();
  await assert.rejects(db((client) => startCheckout({ async query<R extends QueryRow>(sql: string, params?: unknown[]) {
    if (sql.startsWith("UPDATE billing_checkouts SET provider_session_id=")) throw new Error("synthetic-write-failure");
    return client.query<R>(sql, params);
  } }, actor, "monthly", configuration, provider, rid())));
  const before = (await owner.query("SELECT * FROM billing_checkouts WHERE user_id=$1", [actor.id])).rows[0];
  assert.equal(before.provider_session_id, null);
  await db((client) => startCheckout(client, actor, "monthly", configuration, provider, rid()));
  const after = (await owner.query("SELECT * FROM billing_checkouts WHERE user_id=$1", [actor.id])).rows[0];
  assert.equal(after.id, before.id); assert.equal(after.consent_at.getTime(), before.consent_at.getTime()); assert.equal(provider.sessionCreates, 1);
});
test("a verified payment notification grants access before any browser return", async () => {
  const item = await checkout(), subscription = await item.provider.pay(item.attempt.id);
  await db((client) => processBillingEvent(client, notification(subscription.customer), configuration, item.provider, rid()));
  const saved = await subscriptionRow(item.actor.id);
  assert.equal(saved.status, "active"); assert.equal(saved.provider_subscription_id, subscription.id); assert.ok(saved.access_until > new Date());
});
test("concurrent duplicate events persist and reconcile once", async () => {
  const item = await checkout(), subscription = await item.provider.pay(item.attempt.id), event = notification(subscription.customer);
  item.provider.subscriptionReads = 0;
  const results = await Promise.all([db((client) => processBillingEvent(client, event, configuration, item.provider, rid())), db((client) => processBillingEvent(client, event, configuration, item.provider, rid()))]);
  assert.equal(results.filter((result) => result.duplicate === true).length, 1); assert.equal(item.provider.subscriptionReads, 1);
  assert.equal((await owner.query("SELECT id FROM billing_events WHERE id=$1", [event.id])).rows.length, 1);
});
test("late paid notifications cannot undo current immediate cancellation", async () => {
  const item = await checkout(), subscription = await item.provider.pay(item.attempt.id);
  await db((client) => processBillingEvent(client, notification(subscription.customer), configuration, item.provider, rid()));
  subscription.status = "canceled";
  await db((client) => processBillingEvent(client, notification(subscription.customer, "customer.subscription.deleted"), configuration, item.provider, rid()));
  await db((client) => processBillingEvent(client, notification(subscription.customer, "invoice.paid"), configuration, item.provider, rid()));
  assert.equal((await subscriptionRow(item.actor.id)).status, "canceled"); assert.equal((await subscriptionRow(item.actor.id)).access_until, null);
});
test("refund reconciliation clears previously granted entitlement", async () => {
  const item = await checkout(), subscription = await item.provider.pay(item.attempt.id);
  await db((client) => processBillingEvent(client, notification(subscription.customer), configuration, item.provider, rid()));
  subscription.latest_invoice.charge.amount_refunded = 1;
  await db((client) => processBillingEvent(client, notification(subscription.customer, "charge.refunded"), configuration, item.provider, rid()));
  assert.equal((await subscriptionRow(item.actor.id)).status, "inactive"); assert.equal((await subscriptionRow(item.actor.id)).access_until, null);
});
test("an audit failure rolls back event acceptance and subscription changes", async () => {
  const item = await checkout(), subscription = await item.provider.pay(item.attempt.id), event = notification(subscription.customer);
  await assert.rejects(db((client) => processBillingEvent({ async query<R extends QueryRow>(sql: string, params?: unknown[]) {
    if (sql.startsWith("INSERT INTO audit_events")) throw new Error("synthetic-audit-failure");
    return client.query<R>(sql, params);
  } }, event, configuration, item.provider, rid())));
  assert.equal((await owner.query("SELECT id FROM billing_events WHERE id=$1", [event.id])).rows.length, 0);
  assert.equal((await subscriptionRow(item.actor.id)).status, "inactive");
  await db((client) => processBillingEvent(client, event, configuration, item.provider, rid()));
  assert.equal((await subscriptionRow(item.actor.id)).status, "active");
});
test("provider outages remain retryable and do not acknowledge unprocessed events", async () => {
  const item = await checkout(), subscription = await item.provider.pay(item.attempt.id), event = notification(subscription.customer);
  item.provider.failReads = true;
  await assert.rejects(db((client) => processBillingEvent(client, event, configuration, item.provider, rid())));
  assert.equal((await owner.query("SELECT id FROM billing_events WHERE id=$1", [event.id])).rows.length, 0);
  item.provider.failReads = false;
  await db((client) => processBillingEvent(client, event, configuration, item.provider, rid()));
});
test("cross-account subscription metadata cannot grant entitlement", async () => {
  const item = await checkout(), subscription = await item.provider.pay(item.attempt.id);
  subscription.metadata.veymont_user_id = rid();
  await db((client) => processBillingEvent(client, notification(subscription.customer), configuration, item.provider, rid()));
  assert.equal((await subscriptionRow(item.actor.id)).status, "inactive");
});
test("portal derives ownership from the verified actor and remains usable after cancellation", async () => {
  const item = await checkout();
  const other = await applicant();
  await assert.rejects(db((client) => openBillingPortal(client, { ...item.actor, email: other.email }, configuration, item.provider, rid())));
  await assert.rejects(db((client) => openBillingPortal(client, other, configuration, item.provider, rid())));
  await owner.query("UPDATE subscriptions SET status='canceled' WHERE user_id=$1", [item.actor.id]);
  assert.match((await db((client) => openBillingPortal(client, item.actor, configuration, item.provider, rid()))).url, /^https:\/\/billing\.stripe\.com\//);
});
test("freshness reconciliation avoids repeated provider reads but refreshes stale records", async () => {
  const item = await checkout(); await item.provider.pay(item.attempt.id);
  await db((client) => reconcileBilling(client, item.actor.id, configuration, item.provider, rid(), true));
  const reads = item.provider.subscriptionReads;
  await db((client) => reconcileBilling(client, item.actor.id, configuration, item.provider, rid(), true));
  assert.equal(item.provider.subscriptionReads, reads);
  await owner.query("UPDATE subscriptions SET reconciled_at=now()-interval '6 minutes' WHERE user_id=$1", [item.actor.id]);
  await db((client) => reconcileBilling(client, item.actor.id, configuration, item.provider, rid(), true));
  assert.equal(item.provider.subscriptionReads, reads + 1);
  await owner.query("UPDATE subscriptions SET reconciled_at=now()+interval '1 hour' WHERE user_id=$1", [item.actor.id]);
  await db((client) => reconcileBilling(client, item.actor.id, configuration, item.provider, rid(), true));
  assert.equal(item.provider.subscriptionReads, reads + 2);
});
test("billing role cannot change identity, admission decisions, consent or event history", async () => {
  for (const sql of ["UPDATE users SET role='admin'", "UPDATE users SET suspended=false", "UPDATE applications SET status='approved'", "SELECT * FROM invitations", "UPDATE billing_checkouts SET terms_version='changed'", "UPDATE billing_checkouts SET price_id='price_other'", "UPDATE billing_events SET type='invoice.paid'", "DELETE FROM billing_events", "DELETE FROM subscriptions", "SELECT * FROM audit_events", "CREATE TABLE public.unsafe_billing(id integer)"]) await assert.rejects(db((client) => client.query(sql)), denied);
});
test("billing grant guard detects extra inherited identity privileges", async () => {
  await owner.query("GRANT UPDATE(role) ON users TO veymont_billing");
  try { await assert.rejects(db(async () => true), /unsafe_runtime_database_role/); }
  finally { await owner.query("REVOKE UPDATE(role) ON users FROM veymont_billing"); }
});
test("billing attempts are rate-limited atomically", async () => {
  const actor = await applicant();
  const results = await Promise.allSettled(Array.from({ length: 12 }, () => db((client) => billingRateLimit(client, actor, "checkout"))));
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 10);
});
test("multiple current provider subscriptions fail closed", async () => {
  const item = await checkout(), subscription = await item.provider.pay(item.attempt.id);
  item.provider.subscriptionRows.set("sub_extra", { ...subscription, id: "sub_extra", metadata: record(subscription.metadata) });
  await db((client) => processBillingEvent(client, notification(subscription.customer), configuration, item.provider, rid()));
  assert.equal((await subscriptionRow(item.actor.id)).status, "inactive");
});

test("verified account cancellation remains available during database suspension", async () => {
  const item = await checkout();
  await owner.query("UPDATE users SET suspended=true WHERE id=$1", [item.actor.id]);
  assert.match((await db((client) => openBillingPortal(client, item.actor, configuration, item.provider, rid()))).url, /^https:\/\/billing\.stripe\.com\//);
  await assert.rejects(db((client) => startCheckout(client, item.actor, "annual", configuration, item.provider, rid())));
});
