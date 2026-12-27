import { ownProjects, saveProject, deleteProject, savedPublications, savePublication, removeSavedPublication, exportWorkspace, eraseWorkspace } from "../../lib/workspace/store.ts";
import { templateProject } from "../../lib/workspace/validation.ts";
import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { SqlClient, QueryRow } from "../../lib/database/sql.ts";
import type { Actor } from "../../lib/admissions/store.ts";
import { assertRuntimeDatabaseRole } from "../../lib/database/permissions.ts";
import { requireContentAccess, saveRevision, transitionRevision, listPublished, readPublished, listDrafts, saveProfile, ownProfile, directory, submitReport, listReports, resolveReport, contentRateLimit } from "../../lib/content/store.ts";
import { ContentError, DIRECTORY_CONSENT_VERSION } from "../../lib/content/validation.ts";
const url = new URL(process.env.TEST_DATABASE_URL || "postgresql://invalid/");
if (!["postgres:", "postgresql:"].includes(url.protocol) || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || url.pathname !== "/veymont_test" || url.search || url.hash) throw new Error("Content tests require disposable loopback database veymont_test without URL options.");
const owner = new Pool({ connectionString: url.href, max: 4 });
let content: Pool | undefined, groupCreated = false, loginCreated = false;
const rid = () => randomUUID();
const denied = (error: unknown) => Boolean(error && typeof error === "object" && "code" in error && error.code === "42501");
async function db<T>(work: (client: SqlClient) => Promise<T>) {
  if (!content) throw new Error("Content test pool is not initialized");
  const connection = await content.connect();
  try {
    const client: SqlClient = { async query<R extends QueryRow>(sql: string, params?: unknown[]) { return { rows: (await connection.query(sql, params)).rows as R[] }; } };
    await client.query("SET search_path TO pg_catalog,public,pg_temp");
    await assertRuntimeDatabaseRole(client, "content");
    return await work(client);
  } finally { connection.release(); }
}

const failure = (status: number) => (error: unknown) => error instanceof ContentError && error.status === status;
async function person(role = "member", paid = true): Promise<Actor> {
  const row = (await owner.query("INSERT INTO users(clerk_subject,email,email_verified,role) VALUES($1,$2,true,$3) RETURNING id,email", [`user_${rid().replaceAll("-", "")}`, `${rid()}@example.invalid`, role])).rows[0];
  await owner.query("INSERT INTO applications(user_id,email,full_name,background,interests,contribution,privacy_version,status,accepted_at) VALUES($1,$2,'Synthetic Member','Synthetic background','Synthetic interests','Synthetic contribution','test-v1','approved',now())", [row.id, row.email]);
  if (paid) await owner.query("INSERT INTO subscriptions(user_id,status,access_until,reconciled_at) VALUES($1,'active',now()+interval '1 day',now())", [row.id]);
  return { id: row.id, email: row.email, mfaVerified: role !== "member" };
}
const revision = (title = "Synthetic research briefing") => ({ title, summary: "A synthetic summary for database validation.", byline: "Synthetic Editor", disclosure: "No conflicts in this test fixture.", sources: [{ title: "Synthetic source", url: "https://example.invalid/source" }], body: "This synthetic fixture exists only in the disposable test database. It is not seed content for staging or production.", sourcesReviewed: true });
async function draft(kind = "briefing") {
  const admin = await person("admin", false), editor = await person("editor", false);
  const data = kind === "briefing" ? revision() : { ...revision(), category: "job", eligibility: "Synthetic eligible applicants", location: "Remote", compensation: "Disclosed by source", expiresOn: new Date(Date.now()+86400000).toISOString().slice(0, 10) };
  const slug = `fixture-${rid()}`;
  const row = await db((client) => saveRevision(client, editor, { kind, slug, revision: data }, rid()));
  return { ...row, admin, editor, slug, kind, data };
}
async function published(kind = "briefing") {
  const item = await draft(kind);
  await db((client) => transitionRevision(client, item.editor, item.revisionId, "submit", rid()));
  await db((client) => transitionRevision(client, item.admin, item.revisionId, "publish", rid()));
  return item;
}
const profile = (listed = true) => ({ displayName: "Synthetic Member", headline: "Protocol engineering", bio: "A synthetic professional biography.", professionalUrl: "https://example.invalid/profile", contactPreference: "none", listed, consentAccepted: true, consentVersion: DIRECTORY_CONSENT_VERSION });
before(async () => {
  await migrate(drizzle(owner), { migrationsFolder: "db/migrations" });
  await owner.query(await readFile("db/content-role.sql", "utf8")); groupCreated = true;
  const password = randomBytes(32).toString("hex");
  await owner.query(`CREATE ROLE veymont_content_test LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${password}'`); loginCreated = true;
  await owner.query("GRANT veymont_content TO veymont_content_test WITH INHERIT TRUE");
  await owner.query("GRANT veymont_content TO veymont_content_test WITH SET FALSE");
  const contentUrl = new URL(url); contentUrl.username = "veymont_content_test"; contentUrl.password = password;
  content = new Pool({ connectionString: contentUrl.href, max: 12 });
});
after(async () => {
  await content?.end();
  if (loginCreated) { await owner.query("DROP OWNED BY veymont_content_test"); await owner.query("DROP ROLE veymont_content_test"); }
  if (groupCreated) { await owner.query("DROP OWNED BY veymont_content"); await owner.query("DROP ROLE veymont_content"); }
  await owner.end();
});


test("content login uses column projections and cannot read account or payment secrets", async () => {
  assert.equal(await db(async (client) => (await client.query("SELECT current_user")).rows[0].current_user), "veymont_content_test");
  for (const sql of ["SELECT email FROM users", "SELECT clerk_subject FROM users", "SELECT background FROM applications", "SELECT provider_customer_id FROM subscriptions", "SELECT * FROM invitations", "SELECT * FROM billing_checkouts", "SELECT * FROM audit_events", "UPDATE users SET role='admin'", "UPDATE subscriptions SET status='active'", "DELETE FROM publication_revisions"]) await assert.rejects(db((client) => client.query(sql)), denied);
  await assert.rejects(db((client) => assertRuntimeDatabaseRole(client, "admissions")), /unsafe_runtime_database_role/);
});
test("extra account-email grants fail the content role guard", async () => {
  await owner.query("GRANT SELECT(email) ON users TO veymont_content");
  try { await assert.rejects(db(async () => true), /unsafe_runtime_database_role/); }
  finally { await owner.query("REVOKE SELECT(email) ON users FROM veymont_content"); }
});
test("member access checks acceptance, paid period, freshness, verified email and suspension", async () => {
  const member = await person();
  await db((client) => requireContentAccess(client, member));
  for (const sql of ["UPDATE subscriptions SET reconciled_at=now()-interval '6 minutes' WHERE user_id=$1", "UPDATE subscriptions SET reconciled_at=now()+interval '1 hour' WHERE user_id=$1", "UPDATE subscriptions SET access_until=now()-interval '1 second' WHERE user_id=$1", "UPDATE applications SET accepted_at=NULL WHERE user_id=$1", "UPDATE users SET email_verified=false WHERE id=$1", "UPDATE users SET suspended=true WHERE id=$1"]) {
    await owner.query(sql, [member.id]);
    await assert.rejects(db((client) => listPublished(client, member)), failure(403));
    await owner.query("UPDATE subscriptions SET reconciled_at=now(),access_until=now()+interval '1 day' WHERE user_id=$1", [member.id]);
    await owner.query("UPDATE applications SET accepted_at=now() WHERE user_id=$1", [member.id]);
    await owner.query("UPDATE users SET email_verified=true,suspended=false WHERE id=$1", [member.id]);
  }
});
test("drafts stay private and publishing requires reviewed status and admin MFA", async () => {
  const item = await draft(), member = await person();
  await assert.rejects(db((client) => readPublished(client, member, item.kind, item.slug)), failure(404));
  await assert.rejects(db((client) => listDrafts(client, member)), failure(403));
  await assert.rejects(db((client) => transitionRevision(client, item.admin, item.revisionId, "publish", rid())), failure(409));
  await db((client) => transitionRevision(client, item.editor, item.revisionId, "submit", rid()));
  await assert.rejects(db((client) => transitionRevision(client, item.editor, item.revisionId, "publish", rid())), failure(403));
  await assert.rejects(db((client) => transitionRevision(client, { ...item.admin, mfaVerified: false }, item.revisionId, "publish", rid())), failure(403));
  await db((client) => transitionRevision(client, item.admin, item.revisionId, "publish", rid()));
  assert.equal((await db((client) => readPublished(client, member, item.kind, item.slug))).data.body, item.data.body);
});
test("published revisions are immutable and must belong to their publication", async () => {
  const item = await published(), other = await published();
  await assert.rejects(db((client) => client.query("UPDATE publication_revisions SET title='Changed published title' WHERE id=$1", [item.revisionId])), /published_revision_is_immutable/);
  await assert.rejects(db((client) => client.query("UPDATE publications SET published_revision_id=$2 WHERE id=$1", [other.publicationId, item.revisionId])), /invalid_published_revision_binding/);
  const unpublished = await draft();
  await assert.rejects(db((client) => client.query("UPDATE publications SET published_revision_id=$2 WHERE id=$1", [unpublished.publicationId, unpublished.revisionId])), /invalid_published_revision_binding/);
});
test("concurrent revisions serialize version numbers and leave the published body unchanged", async () => {
  const item = await published(), member = await person();
  const rows = await Promise.all([1, 2].map((i) => db((client) => saveRevision(client, item.editor, { publicationId: item.publicationId, kind: item.kind, slug: item.slug, revision: revision(`Synthetic updated briefing ${i}`) }, rid()))));
  assert.deepEqual(rows.map((row) => row.version).sort(), [2, 3]);
  assert.equal((await db((client) => readPublished(client, member, item.kind, item.slug))).version, 1);
});
test("unpublishing withdraws member reads while retaining revision history", async () => {
  const item = await published(), member = await person();
  await db((client) => transitionRevision(client, item.admin, item.revisionId, "unpublish", rid()));
  await assert.rejects(db((client) => readPublished(client, member, item.kind, item.slug)), failure(404));
  assert.equal((await owner.query("SELECT status FROM publication_revisions WHERE id=$1", [item.revisionId])).rows[0].status, "published");
});
test("expired opportunities cannot be published or served", async () => {
  const item = await draft("opportunity"), member = await person();
  await db((client) => transitionRevision(client, item.editor, item.revisionId, "submit", rid()));
  await owner.query("UPDATE publication_revisions SET data=jsonb_set(data,'{expiresOn}',to_jsonb('2000-01-01'::text)),expires_at=now()-interval '1 day' WHERE id=$1", [item.revisionId]);
  await assert.rejects(db((client) => transitionRevision(client, item.admin, item.revisionId, "publish", rid())), failure(400));
  await assert.rejects(db((client) => readPublished(client, member, item.kind, item.slug)), failure(404));
});
test("audit failure rolls back publishing", async () => {
  const item = await draft();
  await db((client) => transitionRevision(client, item.editor, item.revisionId, "submit", rid()));
  await assert.rejects(db((client) => transitionRevision({ async query<R extends QueryRow>(sql: string, params?: unknown[]) { if (sql.startsWith("INSERT INTO audit_events")) throw new Error("synthetic-audit-failure"); return client.query<R>(sql, params); } }, item.admin, item.revisionId, "publish", rid())));
  assert.equal((await owner.query("SELECT status FROM publication_revisions WHERE id=$1", [item.revisionId])).rows[0].status, "review");
  assert.equal((await owner.query("SELECT published_revision_id FROM publications WHERE id=$1", [item.publicationId])).rows[0].published_revision_id, null);
});
test("directory is opt-in and never projects account email or disabled contact links", async () => {
  const member = await person(), viewer = await person();
  assert.equal(await db((client) => ownProfile(client, member)), null);
  await db((client) => saveProfile(client, member, profile(false), rid()));
  assert.ok(!(await db((client) => directory(client, viewer, null))).some((row) => row.user_id === member.id));
  await db((client) => saveProfile(client, member, profile(), rid()));
  const row = (await db((client) => directory(client, viewer, null))).find((row) => row.user_id === member.id)!;
  assert.ok(row); assert.deepEqual(Object.keys(row).sort(), ["bio", "display_name", "headline", "professional_url", "user_id"]); assert.equal(row.professional_url, null);
  await db((client) => saveProfile(client, member, { ...profile(), contactPreference: "professional-profile" }, rid()));
  assert.equal((await db((client) => directory(client, viewer, null))).find((row) => row.user_id === member.id)!.professional_url, "https://example.invalid/profile");
});
test("privacy opt-out and erasure remain available after suspension and payment expiry", async () => {
  const member = await person();
  await db((client) => saveProfile(client, member, profile(), rid()));
  await owner.query("UPDATE users SET suspended=true WHERE id=$1", [member.id]);
  await owner.query("UPDATE subscriptions SET status='canceled' WHERE user_id=$1", [member.id]);
  await assert.rejects(db((client) => saveProfile(client, member, profile(), rid())), failure(403));
  await db((client) => saveProfile(client, member, { listed: false }, rid()));
  assert.equal((await db((client) => ownProfile(client, member)))!.listed, false);
  await db((client) => saveProfile(client, member, null, rid(), true));
  const row = (await db((client) => ownProfile(client, member)))!;
  assert.equal(row.display_name, ""); assert.equal(row.professional_url, null); assert.equal(row.consent_version, null);
});
test("profile writes bind to the actor and reject supplied identity and stale consent", async () => {
  const member = await person();
  for (const input of [{ ...profile(), userId: rid() }, { ...profile(), consentVersion: "old" }, { ...profile(), consentAccepted: false }]) await assert.rejects(db((client) => saveProfile(client, member, input, rid())), failure(400));
});
test("reports require visible targets and admin moderation prevents relisting", async () => {
  const member = await person(), viewer = await person(), admin = await person("admin", false), hidden = await draft();
  await assert.rejects(db((client) => submitReport(client, viewer, { publicationId: hidden.publicationId, reason: "other", detail: "A synthetic report detail." }, rid())), failure(404));
  await db((client) => saveProfile(client, member, profile(), rid()));
  await db((client) => submitReport(client, viewer, { profileUserId: member.id, reason: "privacy", detail: "A synthetic privacy concern." }, rid()));
  await assert.rejects(db((client) => listReports(client, viewer)), failure(403));
  const report = (await db((client) => listReports(client, admin))).find((row) => row.profile_user_id === member.id)!;
  assert.equal(report.profile_name, "Synthetic Member");
  assert.equal(report.profile_bio, profile().bio);
  assert.ok(!("email" in report));
  await db((client) => resolveReport(client, admin, report.id, "Hidden pending owner review.", true, rid()));
  assert.equal((await db((client) => ownProfile(client, member)))!.moderated, true);
  await assert.rejects(db((client) => saveProfile(client, member, profile(), rid())), failure(403));
  assert.ok(!(await db((client) => directory(client, viewer, null))).some((row) => row.user_id === member.id));
});
test("directory treats wildcard and SQL-like text as literal bounded search", async () => {
  const viewer = await person();
  assert.deepEqual(await db((client) => directory(client, viewer, "%_' OR true--")), []);
  await assert.rejects(db((client) => directory(client, viewer, "x".repeat(81))), failure(400));
});
test("content rate limits are atomic across concurrent requests", async () => {
  const member = await person();
  const results = await Promise.allSettled(Array.from({ length: 5 }, () => db((client) => contentRateLimit(client, member, "test", 3))));
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 3);
});

test("historically published expired opportunities are excluded from detail and list reads", async () => {
  const item = await draft("opportunity"), member = await person();
  // Owner fixture represents a previously valid publication whose deadline passed.
  await owner.query("UPDATE publication_revisions SET status='published',published_at=now()-interval '2 days',expires_at=now()-interval '1 second' WHERE id=$1", [item.revisionId]);
  await owner.query("UPDATE publications SET published_revision_id=$2 WHERE id=$1", [item.publicationId, item.revisionId]);
  await assert.rejects(db((client) => readPublished(client, member, item.kind, item.slug)), failure(404));
  assert.ok(!(await db((client) => listPublished(client, member, "opportunity"))).some((row) => row.id === item.publicationId));
});


test("workspace projects are private to their owner, including from administrators", async () => {
  const member=await person(),other=await person(),admin=await person("admin",false),v={id:rid(),version:0,data:templateProject("build")};
  await db((c)=>saveProject(c,member,v,rid()));
  for(const actor of [other,admin]) { assert.equal((await db((c)=>ownProjects(c,actor))).length,0); await assert.rejects(db((c)=>saveProject(c,actor,{...v,version:1},rid())),failure(409)); await db((c)=>deleteProject(c,actor,v.id,rid())); }
  assert.equal((await db((c)=>ownProjects(c,member)))[0].data.title,v.data.title);
});
test("project retries are idempotent and concurrent edits cannot overwrite each other",async()=>{
  const member=await person(),v={id:rid(),version:0,data:templateProject("learn")};
  assert.deepEqual(await db((c)=>saveProject(c,member,v,rid())),{id:v.id,version:1});
  assert.deepEqual(await db((c)=>saveProject(c,member,v,rid())),{id:v.id,version:1});
  const results=await Promise.allSettled(["First possible edit","Second possible edit"].map((title)=>db((c)=>saveProject(c,member,{...v,version:1,data:{...v.data,title}},rid()))));
  assert.equal(results.filter((r)=>r.status==="fulfilled").length,1); assert.equal(results.filter((r)=>r.status==="rejected"&&failure(409)(r.reason)).length,1);
  assert.equal((await db((c)=>ownProjects(c,member)))[0].version,2);
});
test("workspace writes require current membership while export and erasure survive cancellation",async()=>{
  const member=await person(),v={id:rid(),version:0,data:templateProject("research")};await db((c)=>saveProject(c,member,v,rid()));
  await owner.query("UPDATE subscriptions SET status='canceled' WHERE user_id=$1",[member.id]);
  await assert.rejects(db((c)=>saveProject(c,member,{...v,version:1},rid())),failure(403));
  assert.equal((await db((c)=>exportWorkspace(c,member))).projects.length,1);
  await db((c)=>eraseWorkspace(c,member,rid()));assert.equal((await db((c)=>ownProjects(c,member))).length,0);
});
test("workspace capacity is serialized and deleting a project makes room",async()=>{
  const member=await person(),data=templateProject("learn");
  await owner.query("INSERT INTO member_projects(id,user_id,data) SELECT gen_random_uuid(),$1,$2::jsonb FROM generate_series(1,49)",[member.id,JSON.stringify(data)]);
  const results=await Promise.allSettled([1,2].map(()=>db((c)=>saveProject(c,member,{id:rid(),version:0,data},rid()))));
  assert.equal(results.filter((r)=>r.status==="fulfilled").length,1);assert.equal(results.filter((r)=>r.status==="rejected"&&failure(409)(r.reason)).length,1);
  const list=await db((c)=>ownProjects(c,member));assert.equal(list.length,50);await db((c)=>deleteProject(c,member,list[0].id,rid()));await db((c)=>saveProject(c,member,{id:rid(),version:0,data},rid()));
});
test("saving a publication is idempotent, owner-scoped and never exposes withdrawn text",async()=>{
  const member=await person(),other=await person(),item=await published();
  await Promise.all([1,2].map(()=>db((c)=>savePublication(c,member,item.publicationId,rid()))));
  assert.equal((await db((c)=>savedPublications(c,member))).length,1);assert.equal((await db((c)=>savedPublications(c,other))).length,0);
  await db((c)=>removeSavedPublication(c,other,item.publicationId,rid()));
  await db((c)=>transitionRevision(c,item.admin,item.revisionId,"unpublish",rid()));
  const saved=(await db((c)=>savedPublications(c,member)))[0];assert.equal(saved.title,null);assert.equal(saved.slug,null);assert.equal(saved.summary,null);
  await assert.rejects(db((c)=>savePublication(c,member,item.publicationId,rid())),failure(404));
});
test("saved references follow the current reviewed revision and conceal expired opportunities",async()=>{
  const member=await person(),item=await published();await db((c)=>savePublication(c,member,item.publicationId,rid()));
  const next=await db((c)=>saveRevision(c,item.editor,{publicationId:item.publicationId,kind:item.kind,slug:item.slug,revision:revision("A newly reviewed revision")},rid()));
  await db((c)=>transitionRevision(c,item.editor,next.revisionId,"submit",rid()));assert.notEqual((await db((c)=>savedPublications(c,member)))[0].title,"A newly reviewed revision");
  await db((c)=>transitionRevision(c,item.admin,next.revisionId,"publish",rid()));assert.equal((await db((c)=>savedPublications(c,member)))[0].title,"A newly reviewed revision");
  const opportunity=await published("opportunity");await db((c)=>savePublication(c,member,opportunity.publicationId,rid()));
  // Owner fixture changes only expiry, outside the immutable publishing API.
  await owner.query("ALTER TABLE publication_revisions DISABLE TRIGGER USER");
  try { await owner.query("UPDATE publication_revisions SET expires_at=now()-interval '1 second' WHERE id=$1",[opportunity.revisionId]); } finally { await owner.query("ALTER TABLE publication_revisions ENABLE TRIGGER USER"); }
  assert.equal((await db((c)=>savedPublications(c,member))).find((s)=>s.publication_id===opportunity.publicationId)?.title,null);
});
test("privacy exports contain own projects and references without publication text or other members",async()=>{
  const member=await person(),item=await published();await db((c)=>savePublication(c,member,item.publicationId,rid()));
  await owner.query("UPDATE subscriptions SET status='canceled' WHERE user_id=$1",[member.id]);
  const data=await db((c)=>exportWorkspace(c,member));assert.equal(data.savedPublications.length,1);assert.deepEqual(Object.keys(data.savedPublications[0]).sort(),["publication_id","saved_at"]);
  await assert.rejects(db((c)=>savedPublications(c,member)),failure(403));await db((c)=>removeSavedPublication(c,member,item.publicationId,rid()));assert.equal((await db((c)=>exportWorkspace(c,member))).savedPublications.length,0);
});
test("workspace changes roll back if the metadata audit cannot be written",async()=>{
  const member=await person(),v={id:rid(),version:0,data:templateProject("build")};
  const failing=(client:SqlClient):SqlClient=>({async query<R extends QueryRow>(sql:string,params?:unknown[]){if(sql.startsWith("INSERT INTO audit_events"))throw new Error("synthetic-audit-failure");return client.query<R>(sql,params);}});
  await assert.rejects(db((c)=>saveProject(failing(c),member,v,rid())));assert.equal((await db((c)=>ownProjects(c,member))).length,0);
  await db((c)=>saveProject(c,member,v,rid()));await assert.rejects(db((c)=>eraseWorkspace(failing(c),member,rid())));assert.equal((await db((c)=>ownProjects(c,member))).length,1);
});
test("workspace delete grants are restricted to private workspace tables",async()=>{
  await db((c)=>c.query("DELETE FROM member_projects WHERE false"));await db((c)=>c.query("DELETE FROM member_saved_publications WHERE false"));
  for(const table of ["publications","publication_revisions","chat_messages","mentor_requests","users"])await assert.rejects(db((c)=>c.query(`DELETE FROM ${table} WHERE false`)),denied);
  await owner.query("GRANT DELETE ON publications TO veymont_content");try{await assert.rejects(db(async()=>true),/unsafe_runtime_database_role/);}finally{await owner.query("REVOKE DELETE ON publications FROM veymont_content");}
});
