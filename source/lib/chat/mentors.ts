import type { SqlClient } from "../database/sql.ts";
import { transaction } from "../database/sql.ts";
import type { Actor } from "../admissions/store.ts";
import { requireContentAccess } from "../content/store.ts";
import { chatAudit, directThreadInTransaction, eligibleTarget, requireDirectPair, unavailable } from "./store.ts";
import { CHAT_CONSENT_VERSION, ChatError, chatId, chatText, object } from "./validation.ts";
import { MENTOR_FOCUS, mentorProfileInput } from "./mentor-validation.ts";
export async function mentorOffers(db: SqlClient, actor: Actor, focus: unknown) {
  await requireContentAccess(db, actor);
  if (focus != null && (typeof focus !== "string" || !Object.hasOwn(MENTOR_FOCUS, focus))) throw new ChatError(400, "invalid_input", "Choose a mentoring focus.");
  return (await db.query(`SELECT p.user_id,c.display_name,p.focus,p.headline,p.experience,p.helps_with,p.capacity,
    (SELECT count(*)::int FROM mentor_requests r WHERE r.mentor_id=p.user_id AND r.status='accepted') AS active_matches
    FROM mentor_profiles p JOIN chat_profiles c ON c.user_id=p.user_id JOIN users u ON u.id=p.user_id
    LEFT JOIN applications a ON a.user_id=u.id LEFT JOIN subscriptions s ON s.user_id=u.id
    WHERE p.listed AND p.consented_at IS NOT NULL AND c.dm_enabled AND NOT c.muted AND c.consent_version=$3 AND ${eligibleTarget}
      AND p.user_id<>$1 AND ($2::text IS NULL OR p.focus=$2)
      AND (SELECT count(*) FROM mentor_requests r WHERE r.mentor_id=p.user_id AND r.status='accepted')<p.capacity
      AND NOT EXISTS (SELECT 1 FROM chat_blocks b WHERE b.active AND ((b.blocker_id=$1 AND b.blocked_id=p.user_id) OR (b.blocker_id=p.user_id AND b.blocked_id=$1)))
    ORDER BY p.updated_at DESC,p.user_id LIMIT 30`, [actor.id, focus ?? null, CHAT_CONSENT_VERSION])).rows;
}
export async function ownMentorProfile(db: SqlClient, actor: Actor) {
  return (await db.query("SELECT focus,headline,experience,helps_with,capacity,listed FROM mentor_profiles WHERE user_id=$1", [actor.id])).rows[0] ?? null;
}
export async function saveMentorProfile(db: SqlClient, actor: Actor, input: unknown, requestId: string) {
  const data = mentorProfileInput(input);
  return transaction(db, async () => {
    await requireContentAccess(db, actor);
    const profile = (await db.query("SELECT user_id FROM chat_profiles WHERE user_id=$1 AND dm_enabled AND NOT muted AND consent_version=$2 FOR SHARE", [actor.id, CHAT_CONSENT_VERSION])).rows[0];
    if (!profile) throw new ChatError(403, "chat_preferences_required", "Set up your chat name and allow private messages before offering mentorship.");
    await db.query(`INSERT INTO mentor_profiles(user_id,focus,headline,experience,helps_with,capacity,listed,consented_at) VALUES($1,$2,$3,$4,$5,$6,true,now())
      ON CONFLICT(user_id) DO UPDATE SET focus=$2,headline=$3,experience=$4,helps_with=$5,capacity=$6,listed=true,consented_at=now(),updated_at=now()`, [actor.id, data.focus, data.headline, data.experience, data.helpsWith, data.capacity]);
    await chatAudit(db, actor, "mentor.offer_saved", actor.id, requestId);
    return { saved: true };
  });
}
export async function hideMentorProfile(db: SqlClient, actor: Actor, requestId: string) {
  return transaction(db, async () => {
    await db.query("UPDATE mentor_profiles SET listed=false,updated_at=now() WHERE user_id=$1", [actor.id]);
    await chatAudit(db, actor, "mentor.offer_hidden", actor.id, requestId);
    return { saved: true };
  });
}
export async function requestMentor(db: SqlClient, actor: Actor, input: unknown, requestId: string) {
  const data = object(input, ["mentorId", "goal", "context"]);
  const mentorId = chatId(data.mentorId), goal = chatText(data.goal, 10, 200), context = chatText(data.context, 20, 1500);
  return transaction(db, async () => {
    await requireContentAccess(db, actor);
    await requireDirectPair(db, actor, mentorId);
    const mentor = (await db.query<{ capacity: number }>("SELECT capacity FROM mentor_profiles WHERE user_id=$1 AND listed FOR UPDATE", [mentorId])).rows[0];
    if (!mentor) throw unavailable();
    const load = (await db.query<{ active: number; pending: number }>("SELECT count(*) FILTER(WHERE status='accepted')::int AS active,count(*) FILTER(WHERE status='pending')::int AS pending FROM mentor_requests WHERE mentor_id=$1", [mentorId])).rows[0];
    if (load.active >= mentor.capacity || load.pending >= mentor.capacity * 3) throw new ChatError(409, "mentor_at_capacity", "This mentor is currently at capacity. Try another member or check back later.");
    const row = (await db.query<{ id: string }>("INSERT INTO mentor_requests(mentor_id,mentee_id,goal,context) VALUES($1,$2,$3,$4) ON CONFLICT(mentor_id,mentee_id) WHERE status IN ('pending','accepted') DO NOTHING RETURNING id", [mentorId, actor.id, goal, context])).rows[0];
    if (!row) throw new ChatError(409, "request_exists", "You already have an open request with this mentor.");
    await chatAudit(db, actor, "mentor.requested", row.id, requestId);
    return row;
  });
}
export async function mentorInbox(db: SqlClient, actor: Actor) {
  await requireContentAccess(db, actor);
  return (await db.query(`SELECT r.id,r.mentor_id,r.mentee_id,r.goal,r.context,r.status,r.next_step,r.thread_id,r.created_at,
    coalesce(nullif(p.display_name,''),'Former member') AS peer_name
    FROM mentor_requests r LEFT JOIN chat_profiles p ON p.user_id=CASE WHEN r.mentor_id=$1 THEN r.mentee_id ELSE r.mentor_id END
    WHERE $1 IN (r.mentor_id,r.mentee_id) ORDER BY r.updated_at DESC,r.id LIMIT 100`, [actor.id])).rows;
}
export async function mentorTransition(db: SqlClient, actor: Actor, input: unknown, requestId: string) {
  const data = object(input, ["id", "action", "nextStep"]), id = chatId(data.id);
  if (typeof data.action !== "string" || !["accept", "decline", "cancel", "complete", "next-step"].includes(data.action)) throw new ChatError(400, "invalid_input", "Choose a mentoring action.");
  const nextStep = data.action === "accept" || data.action === "next-step" ? chatText(data.nextStep, 10, 600) : null;
  return transaction(db, async () => {
    await requireContentAccess(db, actor);
    const initial = (await db.query<{ mentor_id: string; mentee_id: string }>("SELECT mentor_id,mentee_id FROM mentor_requests WHERE id=$1 AND $2 IN (mentor_id,mentee_id)", [id, actor.id])).rows[0];
    if (!initial) throw unavailable();
    if (data.action === "accept" || data.action === "next-step") await requireDirectPair(db, actor, initial.mentor_id === actor.id ? initial.mentee_id : initial.mentor_id);
    // Serialize accepting requests across the mentor's capacity.
    const mentor = (await db.query<{ capacity: number; listed: boolean }>("SELECT capacity,listed FROM mentor_profiles WHERE user_id=$1 FOR UPDATE", [initial.mentor_id])).rows[0];
    const row = (await db.query<{ status: string }>("SELECT status FROM mentor_requests WHERE id=$1 FOR UPDATE", [id])).rows[0];
    const isMentor = initial.mentor_id === actor.id;
    let status: string = row.status, threadId: string | null = null;
    if (data.action === "accept") {
      if (!isMentor || row.status !== "pending" || !mentor?.listed) throw unavailable();
      const active = (await db.query<{ count: number }>("SELECT count(*)::int AS count FROM mentor_requests WHERE mentor_id=$1 AND status='accepted'", [actor.id])).rows[0].count;
      if (active >= mentor.capacity) throw new ChatError(409, "mentor_at_capacity", "Finish an existing match or update your capacity first.");
      threadId = (await directThreadInTransaction(db, actor, initial.mentee_id)).id;
      status = "accepted";
    } else if (data.action === "decline" && isMentor && row.status === "pending") status = "declined";
    else if (data.action === "cancel" && ["pending", "accepted"].includes(row.status)) status = "canceled";
    else if (data.action === "complete" && row.status === "accepted") status = "completed";
    else if (data.action === "next-step" && isMentor && row.status === "accepted") { /* Keep accepted state. */ }
    else throw new ChatError(409, "invalid_transition", "This request has changed. Refresh and try again.");
    await db.query("UPDATE mentor_requests SET status=$2,next_step=coalesce($3,next_step),thread_id=coalesce($4,thread_id),updated_at=now() WHERE id=$1", [id, status, nextStep, threadId]);
    await chatAudit(db, actor, `mentor.${data.action}`, id, requestId);
    return { saved: true, threadId };
  });
}
