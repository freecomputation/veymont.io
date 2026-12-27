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
import { ContentError } from "../../lib/content/validation.ts";
import { ChatError, CHAT_CONSENT_VERSION } from "../../lib/chat/validation.ts";
import { listThreads, openDirect, listMessages, sendMessage, saveChatProfile, ownChatSettings, removeOwnMessage, eraseOwnChat, setBlock, chatPeople, reportMessage, chatReports, moderateChat, chatRateLimit } from "../../lib/chat/store.ts";
import { mentorOffers, saveMentorProfile, hideMentorProfile, requestMentor, mentorInbox, mentorTransition } from "../../lib/chat/mentors.ts";
const url = new URL(process.env.TEST_DATABASE_URL || "postgresql://invalid/");
if (!["postgres:", "postgresql:"].includes(url.protocol) || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || url.pathname !== "/veymont_test" || url.search || url.hash) throw new Error("Community tests require disposable loopback database veymont_test without URL options.");
const owner = new Pool({ connectionString: url.href, max: 4 });
let chat: Pool | undefined, groupCreated = false, loginCreated = false;
const rid = () => randomUUID();
const denied = (error: unknown) => Boolean(error && typeof error === "object" && "code" in error && error.code === "42501");
async function db<T>(work: (client: SqlClient) => Promise<T>) {
  if (!chat) throw new Error("Community test pool is not initialized");
  const connection = await chat.connect();
  try {
    const client: SqlClient = { async query<R extends QueryRow>(sql: string, params?: unknown[]) { return { rows: (await connection.query(sql, params)).rows as R[] }; } };
    await client.query("SET search_path TO pg_catalog,public,pg_temp");
    await assertRuntimeDatabaseRole(client, "chat");
    return await work(client);
  } finally { connection.release(); }
}

const failure = (status: number) => (error: unknown) => error instanceof ChatError && error.status === status;
async function person(role = "member", paid = true): Promise<Actor> {
  const row = (await owner.query("INSERT INTO users(clerk_subject,email,email_verified,role) VALUES($1,$2,true,$3) RETURNING id,email", [`user_${rid().replaceAll("-", "")}`, `${rid()}@example.invalid`, role])).rows[0];
  await owner.query("INSERT INTO applications(user_id,email,full_name,background,interests,contribution,privacy_version,status,accepted_at) VALUES($1,$2,'Synthetic Member','Synthetic background','Synthetic interests','Synthetic contribution','test-v1','approved',now())", [row.id, row.email]);
  if (paid) await owner.query("INSERT INTO subscriptions(user_id,status,access_until,reconciled_at) VALUES($1,'active',now()+interval '1 day',now())", [row.id]);
  return { id: row.id, email: row.email, mfaVerified: role !== "member" };
}
before(async () => {
  await migrate(drizzle(owner), { migrationsFolder: "db/migrations" });
  await owner.query(await readFile("db/chat-role.sql", "utf8")); groupCreated = true;
  const password = randomBytes(32).toString("hex");
  await owner.query(`CREATE ROLE veymont_chat_test LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${password}'`); loginCreated = true;
  await owner.query("GRANT veymont_chat TO veymont_chat_test WITH INHERIT TRUE");
  await owner.query("GRANT veymont_chat TO veymont_chat_test WITH SET FALSE");
  const chatUrl = new URL(url); chatUrl.username = "veymont_chat_test"; chatUrl.password = password;
  chat = new Pool({ connectionString: chatUrl.href, max: 12 });
});
after(async () => {
  await chat?.end();
  if (loginCreated) { await owner.query("DROP OWNED BY veymont_chat_test"); await owner.query("DROP ROLE veymont_chat_test"); }
  if (groupCreated) { await owner.query("DROP OWNED BY veymont_chat"); await owner.query("DROP ROLE veymont_chat"); }
  await owner.end();
});


const consent=(name="Synthetic member",dmEnabled=true)=>({displayName:name,dmEnabled,consentAccepted:true,consentVersion:CHAT_CONSENT_VERSION});
async function participant(role="member"){const p=await person(role);await db((c)=>saveChatProfile(c,p,consent(),rid()));return p;}
async function room(actor:Actor){return (await db((c)=>listThreads(c,actor))).find((t)=>t.room_slug==="lounge")!.id;}
const send=(c:SqlClient,p:Actor,threadId:string,body="Synthetic test message",clientId=rid())=>sendMessage(c,p,{threadId,body,clientId},rid());
const offer={focus:"research",headline:"Synthetic mentor offer",experience:"Synthetic experience for disposable database testing.",helpsWith:"Review a research outline and sources.",capacity:1,consentAccepted:true};
async function mentor(){const p=await participant();await db((c)=>saveMentorProfile(c,p,offer,rid()));return p;}
const ask=(c:SqlClient,mentee:Actor,mentor:Actor)=>requestMentor(c,mentee,{mentorId:mentor.id,goal:"Write a clear research outline",context:"Synthetic context for a bounded mentoring request."},rid());

test("community role rejects account secrets, billing mutations, deletion and other boundaries",async()=>{await db(async()=>true);for(const sql of ["SELECT email FROM users","SELECT clerk_subject FROM users","SELECT background FROM applications","SELECT provider_customer_id FROM subscriptions","SELECT * FROM email_outbox","SELECT * FROM invitations","SELECT * FROM audit_events","UPDATE users SET role='admin'","UPDATE subscriptions SET status='active'","DELETE FROM chat_messages","INSERT INTO chat_threads(room_slug) VALUES ('lounge')"])await assert.rejects(db((c)=>c.query(sql)),denied);for(const boundary of ["admissions","billing","content","email"] as const)await assert.rejects(db((c)=>assertRuntimeDatabaseRole(c,boundary)),/unsafe_runtime_database_role/);});
test("extra community grants fail the effective permission guard",async()=>{await owner.query("GRANT SELECT(email) ON users TO veymont_chat");try{await assert.rejects(db(async()=>true),/unsafe_runtime_database_role/);}finally{await owner.query("REVOKE SELECT(email) ON users FROM veymont_chat");}});
test("rooms contain only metadata and invalid null-thread shape is denied",async()=>{const p=await person();assert.equal((await db((c)=>listThreads(c,p))).filter((t)=>t.room_slug).length,3);await assert.rejects(owner.query("INSERT INTO chat_threads DEFAULT VALUES"),/chat_threads_kind/);});
test("room posting requires current member access and explicit participation",async()=>{const p=await person(),id=await room(p);await assert.rejects(db((c)=>send(c,p,id)),failure(403));await db((c)=>saveChatProfile(c,p,consent("Room participant",false),rid()));await db((c)=>send(c,p,id));await owner.query("UPDATE subscriptions SET access_until=now()-interval '1 second' WHERE user_id=$1",[p.id]);await assert.rejects(db((c)=>listMessages(c,p,id,null)),(e)=>e instanceof ContentError&&e.status===403);});
test("DM creation requires both consent and target eligibility and never creates self threads",async()=>{const a=await participant(),b=await person();await assert.rejects(db((c)=>openDirect(c,a,b.id,rid())),failure(404));await db((c)=>saveChatProfile(c,b,consent(),rid()));await db((c)=>openDirect(c,a,b.id,rid()));await assert.rejects(db((c)=>openDirect(c,a,a.id,rid())),failure(404));await owner.query("UPDATE users SET suspended=true WHERE id=$1",[b.id]);await assert.rejects(db((c)=>openDirect(c,a,b.id,rid())),failure(404));});
test("simultaneous bilateral DM creation yields one stable thread",async()=>{const a=await participant(),b=await participant();const rows=await Promise.all([db((c)=>openDirect(c,a,b.id,rid())),db((c)=>openDirect(c,b,a.id,rid()))]);assert.equal(rows[0].id,rows[1].id);});
test("third parties and admins cannot open or post in unrelated private conversations",async()=>{const a=await participant(),b=await participant(),outsider=await participant(),admin=await participant("admin");const t=await db((c)=>openDirect(c,a,b.id,rid()));await db((c)=>send(c,a,t.id,"Private fixture"));for(const p of [outsider,admin]){assert.equal((await db((c)=>listThreads(c,p))).some((x)=>x.id===t.id),false);await assert.rejects(db((c)=>listMessages(c,p,t.id,null)),failure(404));await assert.rejects(db((c)=>send(c,p,t.id)),failure(404));}});
test("message retries are idempotent and conflicting retries cannot change text",async()=>{const p=await participant(),id=await room(p),client=rid();const rows=await Promise.all([db((c)=>send(c,p,id,"Retry fixture",client)),db((c)=>send(c,p,id,"Retry fixture",client))]);assert.equal(rows[0].id,rows[1].id);await assert.rejects(db((c)=>send(c,p,id,"Changed retry",client)),failure(409));});
test("keyset pagination handles equal millisecond timestamps without gaps or duplicates",async()=>{const a=await participant(),b=await participant(),t=await db((c)=>openDirect(c,a,b.id,rid()));await owner.query("INSERT INTO chat_messages(thread_id,author_id,client_id,body,created_at) SELECT $1,$2,gen_random_uuid(),'Pagination fixture',date_trunc('milliseconds',now()) FROM generate_series(1,75)",[t.id,a.id]);const first=await db((c)=>listMessages(c,a,t.id,null));assert.equal(first.messages.length,50);assert.ok(first.next);const second=await db((c)=>listMessages(c,a,t.id,first.next));assert.equal(second.messages.length,25);assert.equal(new Set([...first.messages,...second.messages].map((m)=>m.id)).size,75);assert.equal(second.next,null);});
test("ninety-day display window omits older history without claiming physical deletion",async()=>{const a=await participant(),b=await participant(),t=await db((c)=>openDirect(c,a,b.id,rid()));await owner.query("INSERT INTO chat_messages(thread_id,author_id,client_id,body,created_at) VALUES($1,$2,$3,'Old fixture',now()-interval '91 days')",[t.id,a.id,rid()]);assert.equal((await db((c)=>listMessages(c,a,t.id,null))).messages.length,0);});
test("blocking hides room contributions, removes DM discovery and denies later sends",async()=>{const a=await participant(),b=await participant(),t=await db((c)=>openDirect(c,a,b.id,rid())),id=await room(a);await db((c)=>send(c,b,id));await db((c)=>setBlock(c,a,b.id,true,rid()));assert.equal((await db((c)=>listMessages(c,a,id,null))).messages.some((m)=>m.author_id===b.id),false);assert.equal((await db((c)=>listThreads(c,b))).some((x)=>x.id===t.id),false);await assert.rejects(db((c)=>send(c,b,t.id)),failure(404));assert.equal((await db((c)=>chatPeople(c,b,"Synthetic"))).some((p)=>p.user_id===a.id),false);await db((c)=>setBlock(c,a,b.id,false,rid()));await db((c)=>send(c,b,t.id));});
test("opt-out keeps existing DM readable but prevents new messages",async()=>{const a=await participant(),b=await participant(),t=await db((c)=>openDirect(c,a,b.id,rid()));await db((c)=>send(c,a,t.id));await db((c)=>saveChatProfile(c,b,{dmEnabled:false},rid()));assert.equal((await db((c)=>listMessages(c,b,t.id,null))).messages.length,1);await assert.rejects(db((c)=>send(c,a,t.id)),failure(404));});
test("message removal is author-only and privacy erasure remains available after cancellation",async()=>{const a=await participant(),b=await participant(),t=await db((c)=>openDirect(c,a,b.id,rid())),m=await db((c)=>send(c,a,t.id));await assert.rejects(db((c)=>removeOwnMessage(c,b,m.id,rid())),failure(404));await db((c)=>saveMentorProfile(c,a,offer,rid()));await owner.query("UPDATE subscriptions SET status='canceled',access_until=now() WHERE user_id=$1",[a.id]);await db((c)=>eraseOwnChat(c,a,rid()));const settings=await db((c)=>ownChatSettings(c,a));assert.equal(settings.profile?.display_name,"");assert.equal(settings.profile?.dm_enabled,false);assert.equal((await db((c)=>listMessages(c,b,t.id,null))).messages[0].body,"");});
test("reports expose only reported content to MFA-verified admins and deduplicate open reports",async()=>{const a=await participant(),b=await participant(),other=await participant(),admin=await participant("admin"),t=await db((c)=>openDirect(c,a,b.id,rid())),m=await db((c)=>send(c,a,t.id,"Reportable fixture"));const report={messageId:m.id,reason:"spam",detail:"Synthetic report for moderation test."};await assert.rejects(db((c)=>reportMessage(c,other,report,rid())),failure(404));await db((c)=>reportMessage(c,b,report,rid()));await db((c)=>reportMessage(c,b,report,rid()));await assert.rejects(db((c)=>chatReports(c,b)),(e)=>e instanceof ContentError&&e.status===403);await assert.rejects(db((c)=>chatReports(c,{...admin,mfaVerified:false})),(e)=>e instanceof ContentError&&e.status===403);const reports=await db((c)=>chatReports(c,admin));const found=reports.filter((r)=>r.message_body==="Reportable fixture");assert.equal(found.length,1);assert.equal("thread_id" in found[0],false);await db((c)=>moderateChat(c,admin,found[0].id,"remove-and-mute","Removed synthetic spam and paused posting.",rid()));assert.equal((await db((c)=>listMessages(c,b,t.id,null))).messages[0].body,"");await assert.rejects(db((c)=>send(c,a,t.id)),failure(404));const roomId=await room(a);await assert.rejects(db((c)=>send(c,a,roomId)),failure(403));});
test("rate limits persist across rejected attempts",async()=>{const p=await participant();await db((c)=>chatRateLimit(c,p,"fixture",1));await assert.rejects(db((c)=>chatRateLimit(c,p,"fixture",1)),failure(429));assert.equal((await owner.query("SELECT attempts FROM rate_limits WHERE key=$1",[`chat:fixture:${p.id}`])).rows[0].attempts,2);});
test("mentor offers require DM opt-in and hiding removes them from discovery",async()=>{const a=await participant(),b=await mentor();assert.equal((await db((c)=>mentorOffers(c,a,null))).some((p)=>p.user_id===b.id),true);await db((c)=>hideMentorProfile(c,b,rid()));assert.equal((await db((c)=>mentorOffers(c,a,null))).some((p)=>p.user_id===b.id),false);await db((c)=>saveChatProfile(c,b,{dmEnabled:false},rid()));await assert.rejects(db((c)=>saveMentorProfile(c,b,offer,rid())),failure(403));});
test("mentor requests are participant-private, duplicate-safe and accepted by the mentor only",async()=>{const a=await participant(),b=await mentor(),other=await participant(),r=await db((c)=>ask(c,a,b));await assert.rejects(db((c)=>ask(c,a,b)),failure(409));assert.equal((await db((c)=>mentorInbox(c,other))).some((m)=>m.id===r.id),false);await assert.rejects(db((c)=>mentorTransition(c,a,{id:r.id,action:"accept",nextStep:"Read and compare two source documents."},rid())),failure(404));const result=await db((c)=>mentorTransition(c,b,{id:r.id,action:"accept",nextStep:"Read and compare two source documents."},rid()));assert.ok(result.threadId);await db((c)=>send(c,a,result.threadId!));await db((c)=>mentorTransition(c,b,{id:r.id,action:"next-step",nextStep:"Draft one paragraph with your main finding."},rid()));await db((c)=>mentorTransition(c,a,{id:r.id,action:"complete"},rid()));assert.equal((await db((c)=>mentorInbox(c,a))).find((m)=>m.id===r.id)?.status,"completed");});
test("concurrent mentor acceptances serialize available capacity",async()=>{const mentorPerson=await mentor(),a=await participant(),b=await participant();const ra=await db((c)=>ask(c,a,mentorPerson)),rb=await db((c)=>ask(c,b,mentorPerson));const results=await Promise.allSettled([ra,rb].map((r)=>db((c)=>mentorTransition(c,mentorPerson,{id:r.id,action:"accept",nextStep:"Review the outline together this week."},rid()))));assert.equal(results.filter((r)=>r.status==="fulfilled").length,1);assert.equal(results.filter((r)=>r.status==="rejected"&&r.reason instanceof ChatError&&r.reason.code==="mentor_at_capacity").length,1);});
test("audit failure rolls back messages and mentor acceptance",async()=>{const a=await participant(),b=await mentor(),r=await db((c)=>ask(c,a,b)),id=await room(a);function failAudit(c:SqlClient):SqlClient{return{query:async(sql,params)=>{if(sql.startsWith("INSERT INTO audit_events"))throw new Error("synthetic_audit_failure");return c.query(sql,params);}};}await assert.rejects(db((c)=>send(failAudit(c),a,id,"Must roll back")),/synthetic_audit_failure/);assert.equal((await db((c)=>listMessages(c,a,id,null))).messages.some((m)=>m.body==="Must roll back"),false);await assert.rejects(db((c)=>mentorTransition(failAudit(c),b,{id:r.id,action:"accept",nextStep:"This acceptance must roll back fully."},rid())),/synthetic_audit_failure/);assert.equal((await db((c)=>mentorInbox(c,a))).find((m)=>m.id===r.id)?.status,"pending");});

test("conversation activity excludes removed, blocked, old and inaccessible messages",async()=>{
  const a=await participant(),b=await participant(),other=await participant(),t=await db((c)=>openDirect(c,a,b.id,rid()));
  const message=await db((c)=>send(c,a,t.id));assert.ok((await db((c)=>listThreads(c,b))).find((x)=>x.id===t.id)?.last_activity_at);
  assert.equal((await db((c)=>listThreads(c,other))).some((x)=>x.id===t.id),false);
  await db((c)=>removeOwnMessage(c,a,message.id,rid()));assert.equal((await db((c)=>listThreads(c,b))).find((x)=>x.id===t.id)?.last_activity_at,null);
  const old=await db((c)=>send(c,a,t.id));await owner.query("UPDATE chat_messages SET created_at=now()-interval '91 days' WHERE id=$1",[old.id]);assert.equal((await db((c)=>listThreads(c,b))).find((x)=>x.id===t.id)?.last_activity_at,null);
  await db((c)=>send(c,a,t.id));await db((c)=>setBlock(c,b,a.id,true,rid()));assert.equal((await db((c)=>listThreads(c,b))).some((x)=>x.id===t.id),false);
  for(const table of ["member_projects","member_saved_publications"])await assert.rejects(db((c)=>c.query(`SELECT * FROM ${table}`)),denied);
});
