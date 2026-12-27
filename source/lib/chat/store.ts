import type { SqlClient } from "../database/sql.ts";
import { transaction } from "../database/sql.ts";
import type { Actor } from "../admissions/store.ts";
import { requireContentAccess } from "../content/store.ts";
import { ChatError, CHAT_CONSENT_VERSION, chatId, chatText, messageInput, profileInput, reportInput } from "./validation.ts";
import type { ChatProfile, ChatThread, ChatPerson } from "./types.ts";

export const unavailable = () => new ChatError(404, "not_available", "This conversation or member is not available.");
export async function chatAudit(db: SqlClient, actor: Actor, action: string, target: string, requestId: string) {
  await db.query("INSERT INTO audit_events(actor_id,action,target_id,request_id) VALUES($1,$2,$3,$4)", [actor.id, action, target, requestId]);
}
export async function chatRateLimit(db: SqlClient, actor: Actor, scope: string, limit: number, seconds = 3600) {
  const result = await db.query<{ attempts: number }>(`INSERT INTO rate_limits(key,attempts,window_start) VALUES($1,1,now())
    ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN rate_limits.window_start<=now()-$2*interval '1 second' THEN 1 ELSE rate_limits.attempts+1 END,
    window_start=CASE WHEN rate_limits.window_start<=now()-$2*interval '1 second' THEN now() ELSE rate_limits.window_start END RETURNING attempts`, [`chat:${scope}:${actor.id}`, seconds]);
  if (result.rows[0].attempts > limit) throw new ChatError(429, "rate_limited", "Please wait before trying again.");
}
export async function pairLock(db: SqlClient, one: string, two: string) {
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [[one, two].sort().join(":")]);
}
export async function blocked(db: SqlClient, one: string, two: string) {
  return (await db.query("SELECT 1 FROM chat_blocks WHERE active AND ((blocker_id=$1 AND blocked_id=$2) OR (blocker_id=$2 AND blocked_id=$1))", [one, two])).rows.length > 0;
}
// Target eligibility uses the same last-known subscription rule as the directory.
// The requesting actor is separately rechecked against fresh provider evidence.
export const eligibleTarget = `u.email_verified AND NOT u.suspended AND (u.role in ('admin','editor') OR
  (a.status='approved' AND a.accepted_at IS NOT NULL AND s.status='active' AND s.access_until>now()))`;
export async function requireDirectPair(db: SqlClient, actor: Actor, target: string) {
  if (target === actor.id) throw unavailable();
  await pairLock(db, actor.id, target);
  const profiles = (await db.query<ChatProfile & { user_id: string }>("SELECT user_id,display_name,dm_enabled,muted,consent_version FROM chat_profiles WHERE user_id=ANY($1::uuid[]) ORDER BY user_id FOR SHARE", [[actor.id, target]])).rows;
  if (profiles.length !== 2 || profiles.some((p) => p.muted || !p.dm_enabled || p.consent_version !== CHAT_CONSENT_VERSION)) throw unavailable();
  const allowed = (await db.query(`SELECT u.id FROM users u LEFT JOIN applications a ON a.user_id=u.id LEFT JOIN subscriptions s ON s.user_id=u.id WHERE u.id=$1 AND ${eligibleTarget}`, [target])).rows.length;
  if (!allowed || await blocked(db, actor.id, target)) throw unavailable();
}
type ThreadRow = { id: string; room_slug: string | null; member_a: string | null; member_b: string | null };
export async function requireThread(db: SqlClient, actor: Actor, id: string) {
  await requireContentAccess(db, actor);
  const thread = (await db.query<ThreadRow>("SELECT id,room_slug,member_a,member_b FROM chat_threads WHERE id=$1 AND (room_slug IS NOT NULL OR $2 IN (member_a,member_b))", [id, actor.id])).rows[0];
  if (!thread || (!thread.room_slug && await blocked(db, actor.id, thread.member_a === actor.id ? thread.member_b! : thread.member_a!))) throw unavailable();
  return thread;
}
export async function listThreads(db: SqlClient, actor: Actor) {
  await requireContentAccess(db, actor);
  const rows = (await db.query<Omit<ChatThread,"last_activity_at"> & {last_activity_at:Date|null}>(`SELECT t.id,t.room_slug,CASE WHEN t.member_a=$1 THEN t.member_b ELSE t.member_a END AS peer_id,
    coalesce(nullif(p.display_name,''),'Former member') AS peer_name,activity.created_at AS last_activity_at FROM chat_threads t
    LEFT JOIN chat_profiles p ON p.user_id=CASE WHEN t.member_a=$1 THEN t.member_b ELSE t.member_a END
    LEFT JOIN LATERAL (SELECT m.created_at FROM chat_messages m WHERE m.thread_id=t.id AND m.removed_at IS NULL AND m.created_at>now()-interval '90 days'
      AND NOT EXISTS (SELECT 1 FROM chat_blocks b WHERE b.active AND ((b.blocker_id=$1 AND b.blocked_id=m.author_id) OR (b.blocker_id=m.author_id AND b.blocked_id=$1)))
      ORDER BY m.created_at DESC,m.id DESC LIMIT 1) activity ON true
    WHERE t.room_slug IS NOT NULL OR ($1 IN (t.member_a,t.member_b) AND NOT EXISTS
      (SELECT 1 FROM chat_blocks b WHERE b.active AND ((b.blocker_id=t.member_a AND b.blocked_id=t.member_b) OR (b.blocker_id=t.member_b AND b.blocked_id=t.member_a))))
    ORDER BY t.room_slug NULLS LAST,activity.created_at DESC NULLS LAST,t.created_at DESC,t.id LIMIT 100`, [actor.id])).rows;
  return rows.map((r)=>({...r,last_activity_at:r.last_activity_at?.toISOString()??null}));
}
export async function directThreadInTransaction(db: SqlClient, actor: Actor, target: string) {
  await requireDirectPair(db, actor, target);
  const [one, two] = [actor.id, target].sort();
  await db.query("INSERT INTO chat_threads(member_a,member_b) VALUES($1,$2) ON CONFLICT(member_a,member_b) DO NOTHING", [one, two]);
  return (await db.query<{ id: string }>("SELECT id FROM chat_threads WHERE member_a=$1 AND member_b=$2", [one, two])).rows[0];
}
export async function openDirect(db: SqlClient, actor: Actor, target: unknown, requestId: string) {
  const id = chatId(target);
  return transaction(db, async () => {
    await requireContentAccess(db, actor);
    const thread = await directThreadInTransaction(db, actor, id);
    await chatAudit(db, actor, "chat.conversation_opened", thread.id, requestId);
    return thread;
  });
}
export async function listMessages(db: SqlClient, actor: Actor, id: unknown, cursor: { at: string; id: string } | null) {
  const thread = await requireThread(db, actor, chatId(id));
  const rows = (await db.query<{ id: string; author_id: string; display_name: string; body: string; created_at: Date; removed_at: Date | null }>(`SELECT m.id,m.author_id,coalesce(nullif(p.display_name,''),'Former member') AS display_name,m.body,m.created_at,m.removed_at
    FROM chat_messages m LEFT JOIN chat_profiles p ON p.user_id=m.author_id
    WHERE m.thread_id=$1 AND m.created_at>now()-interval '90 days'
      AND ($3::timestamptz IS NULL OR (m.created_at,m.id)<($3::timestamptz,$4::uuid))
      AND NOT EXISTS (SELECT 1 FROM chat_blocks b WHERE b.active AND ((b.blocker_id=$2 AND b.blocked_id=m.author_id) OR (b.blocker_id=m.author_id AND b.blocked_id=$2)))
    ORDER BY m.created_at DESC,m.id DESC LIMIT 51`, [thread.id, actor.id, cursor?.at ?? null, cursor?.id ?? null])).rows;
  const hasMore = rows.length > 50; const selected = rows.slice(0, 50); const last = selected.at(-1);
  return { messages: selected.reverse().map((row) => ({ ...row, created_at: row.created_at.toISOString(), removed_at: row.removed_at?.toISOString() ?? null })), next: hasMore && last ? { at: last.created_at.toISOString(), id: last.id } : null };
}
export async function sendMessage(db: SqlClient, actor: Actor, input: unknown, requestId: string) {
  const data = messageInput(input);
  return transaction(db, async () => {
    const thread = await requireThread(db, actor, data.threadId);
    if (!thread.room_slug) await requireDirectPair(db, actor, thread.member_a === actor.id ? thread.member_b! : thread.member_a!);
    const profile = (await db.query<ChatProfile>("SELECT display_name,dm_enabled,muted,consent_version FROM chat_profiles WHERE user_id=$1 FOR SHARE", [actor.id])).rows[0];
    if (!profile || profile.muted || profile.consent_version !== CHAT_CONSENT_VERSION) throw new ChatError(403, "participation_required", "Set up your chat name and participation preferences before posting.");
    const inserted = (await db.query<{ id: string }>("INSERT INTO chat_messages(thread_id,author_id,client_id,body) VALUES($1,$2,$3,$4) ON CONFLICT(author_id,client_id) DO NOTHING RETURNING id", [data.threadId, actor.id, data.clientId, data.body])).rows[0];
    if (!inserted) {
      const existing = (await db.query<{ id: string; thread_id: string; body: string }>("SELECT id,thread_id,body FROM chat_messages WHERE author_id=$1 AND client_id=$2", [actor.id, data.clientId])).rows[0];
      if (!existing || existing.thread_id !== data.threadId || existing.body !== data.body) throw new ChatError(409, "retry_conflict", "This send was already used. Refresh before sending again.");
      return { id: existing.id };
    }
    await chatAudit(db, actor, "chat.sent", inserted.id, requestId);
    return inserted;
  });
}
export async function removeOwnMessage(db: SqlClient, actor: Actor, messageId: unknown, requestId: string) {
  return transaction(db, async () => {
    const row = (await db.query<{ id: string }>("UPDATE chat_messages SET body='',removed_at=coalesce(removed_at,now()),removed_by=$2 WHERE id=$1 AND author_id=$2 RETURNING id", [chatId(messageId), actor.id])).rows[0];
    if (!row) throw unavailable();
    await chatAudit(db, actor, "chat.erased_message", row.id, requestId);
    return { saved: true };
  });
}
export async function ownChatSettings(db: SqlClient, actor: Actor) {
  const profile = (await db.query<ChatProfile>("SELECT display_name,dm_enabled,muted,consent_version FROM chat_profiles WHERE user_id=$1", [actor.id])).rows[0] ?? null;
  const blocks = (await db.query<ChatPerson>("SELECT b.blocked_id AS user_id,coalesce(nullif(p.display_name,''),'Former member') AS display_name FROM chat_blocks b LEFT JOIN chat_profiles p ON p.user_id=b.blocked_id WHERE b.blocker_id=$1 AND b.active ORDER BY b.created_at DESC LIMIT 200", [actor.id])).rows;
  return { profile, blocks };
}
export async function saveChatProfile(db: SqlClient, actor: Actor, input: unknown, requestId: string) {
  const data = profileInput(input);
  return transaction(db, async () => {
    if (!("displayName" in data)) await db.query("UPDATE chat_profiles SET dm_enabled=false,updated_at=now() WHERE user_id=$1", [actor.id]);
    else {
      await requireContentAccess(db, actor);
      await db.query(`INSERT INTO chat_profiles(user_id,display_name,dm_enabled,consent_version,consented_at) VALUES($1,$2,$3,$4,now())
        ON CONFLICT(user_id) DO UPDATE SET display_name=$2,dm_enabled=$3,consent_version=$4,consented_at=now(),updated_at=now()`, [actor.id, data.displayName, data.dmEnabled, data.consentVersion]);
    }
    await chatAudit(db, actor, "chat.preferences_updated", actor.id, requestId);
    return { saved: true };
  });
}
export async function eraseOwnChat(db: SqlClient, actor: Actor, requestId: string) {
  return transaction(db, async () => {
    await db.query("UPDATE chat_profiles SET display_name='',dm_enabled=false,consent_version=NULL,consented_at=NULL,updated_at=now() WHERE user_id=$1", [actor.id]);
    await db.query("UPDATE mentor_profiles SET listed=false,headline='',experience='',helps_with='',consented_at=NULL,updated_at=now() WHERE user_id=$1", [actor.id]);
    await db.query("UPDATE chat_messages SET body='',removed_at=coalesce(removed_at,now()),removed_by=$1 WHERE author_id=$1", [actor.id]);
    await chatAudit(db, actor, "chat.erased_history", actor.id, requestId);
    return { saved: true };
  });
}
export async function setBlock(db: SqlClient, actor: Actor, target: unknown, active: boolean, requestId: string) {
  const id = chatId(target); if (id === actor.id) throw unavailable();
  return transaction(db, async () => {
    await pairLock(db, actor.id, id);
    if (active) {
      if (!(await db.query("SELECT 1 FROM chat_profiles WHERE user_id=$1", [id])).rows.length) throw unavailable();
      await db.query("INSERT INTO chat_blocks(blocker_id,blocked_id) VALUES($1,$2) ON CONFLICT(blocker_id,blocked_id) DO UPDATE SET active=true", [actor.id, id]);
    } else await db.query("UPDATE chat_blocks SET active=false WHERE blocker_id=$1 AND blocked_id=$2", [actor.id, id]);
    await chatAudit(db, actor, active ? "chat.blocked" : "chat.unblocked", id, requestId);
    return { saved: true };
  });
}
export async function chatPeople(db: SqlClient, actor: Actor, query: unknown) {
  await requireContentAccess(db, actor);
  const search = chatText(query, 2, 80).replace(/[\\%_]/g, "\\$&");
  return (await db.query<ChatPerson>(`SELECT p.user_id,p.display_name FROM chat_profiles p JOIN users u ON u.id=p.user_id
    LEFT JOIN applications a ON a.user_id=u.id LEFT JOIN subscriptions s ON s.user_id=u.id
    WHERE p.dm_enabled AND NOT p.muted AND p.consent_version=$3 AND p.user_id<>$1 AND ${eligibleTarget}
      AND p.display_name ILIKE $2 ESCAPE '\\' AND NOT EXISTS (SELECT 1 FROM chat_blocks b WHERE b.active AND
        ((b.blocker_id=$1 AND b.blocked_id=p.user_id) OR (b.blocker_id=p.user_id AND b.blocked_id=$1)))
    ORDER BY p.display_name,p.user_id LIMIT 20`, [actor.id, `%${search}%`, CHAT_CONSENT_VERSION])).rows;
}
export async function reportMessage(db: SqlClient, actor: Actor, input: unknown, requestId: string) {
  const data = reportInput(input);
  return transaction(db, async () => {
    const message = (await db.query<{ thread_id: string; author_id: string; removed_at: Date | null }>("SELECT thread_id,author_id,removed_at FROM chat_messages WHERE id=$1 AND created_at>now()-interval '90 days'", [data.messageId])).rows[0];
    if (!message || message.removed_at || message.author_id === actor.id || await blocked(db, actor.id, message.author_id)) throw unavailable();
    await requireThread(db, actor, message.thread_id);
    const row = (await db.query<{ id: string }>("INSERT INTO chat_reports(message_id,reporter_id,reason,detail) VALUES($1,$2,$3,$4) ON CONFLICT(reporter_id,message_id) WHERE status='open' DO NOTHING RETURNING id", [data.messageId, actor.id, data.reason, data.detail])).rows[0];
    if (row) await chatAudit(db, actor, "chat.reported", row.id, requestId);
    return { received: true };
  });
}
export async function chatReports(db: SqlClient, actor: Actor) {
  await requireContentAccess(db, actor, "admin");
  return (await db.query(`SELECT r.id,r.reason,r.detail,r.created_at,coalesce(m.body,'') AS message_body,
    coalesce(nullif(p.display_name,''),'Former member') AS author_name,CASE WHEN t.room_slug IS NULL THEN 'Reported direct message' ELSE t.room_slug END AS location
    FROM chat_reports r LEFT JOIN chat_messages m ON m.id=r.message_id LEFT JOIN chat_profiles p ON p.user_id=m.author_id
    LEFT JOIN chat_threads t ON t.id=m.thread_id WHERE r.status='open' ORDER BY r.created_at,r.id LIMIT 100`)).rows;
}
export async function moderateChat(db: SqlClient, actor: Actor, reportId: unknown, action: unknown, resolution: unknown, requestId: string) {
  if (!["dismiss", "remove", "remove-and-mute"].includes(String(action))) throw new ChatError(400, "invalid_input", "Choose a moderation action.");
  const detail = chatText(resolution, 10, 1000);
  return transaction(db, async () => {
    await requireContentAccess(db, actor, "admin");
    const report = (await db.query<{ id: string; message_id: string | null; status: string }>("SELECT id,message_id,status FROM chat_reports WHERE id=$1 FOR UPDATE", [chatId(reportId)])).rows[0];
    if (!report || report.status !== "open") throw unavailable();
    if (action !== "dismiss" && report.message_id) {
      const message = (await db.query<{ author_id: string }>("SELECT author_id FROM chat_messages WHERE id=$1", [report.message_id])).rows[0];
      if (message) {
        if (action === "remove-and-mute") await db.query("UPDATE chat_profiles SET muted=true,updated_at=now() WHERE user_id=$1", [message.author_id]);
        await db.query("UPDATE chat_messages SET body='',removed_at=coalesce(removed_at,now()),removed_by=$2 WHERE id=$1", [report.message_id, actor.id]);
      }
    }
    await db.query("UPDATE chat_reports SET status='resolved',reviewer_id=$2,resolution=$3,resolved_at=now() WHERE id=$1", [report.id, actor.id, detail]);
    await chatAudit(db, actor, `chat.${action}`, report.id, requestId);
    return { saved: true };
  });
}
