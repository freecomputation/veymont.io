import type { SqlClient } from "../database/sql.ts";
import { transaction } from "../database/sql.ts";
import type { Actor } from "../admissions/store.ts";
import { ContentError, DIRECTORY_CONSENT_VERSION, directoryQuery, parseProfile, parseRevision, publicationKind, publicationSlug, reportInput, type Revision } from "./validation.ts";

const denied = () => new ContentError(403, "access_denied", "Access is not available.");
const missing = () => new ContentError(404, "not_found", "This item is not available.");
function uuid(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new ContentError(400, "invalid_input", "Choose a valid item.");
  return value;
}
async function audit(db: SqlClient, actor: Actor, action: string, target: string, requestId: string) {
  await db.query("INSERT INTO audit_events(actor_id,action,target_id,request_id) VALUES($1,$2,$3,$4)", [actor.id, action, target, requestId]);
}
export async function requireContentAccess(db: SqlClient, actor: Actor, mode: "member" | "staff" | "admin" = "member") {
  const row = (await db.query<{ role: string; suspended: boolean; email_verified: boolean; eligible: boolean }>(`SELECT u.role,u.suspended,u.email_verified,
    (a.status='approved' AND a.accepted_at IS NOT NULL AND s.status='active' AND s.access_until>now()
      AND s.reconciled_at>now()-interval '5 minutes' AND s.reconciled_at<=now()+interval '5 seconds') AS eligible
    FROM users u LEFT JOIN applications a ON a.user_id=u.id LEFT JOIN subscriptions s ON s.user_id=u.id WHERE u.id=$1`, [actor.id])).rows[0];
  if (!row || row.suspended !== false || row.email_verified !== true) throw denied();
  const staff = actor.mfaVerified && ["admin", "editor"].includes(row.role);
  if (mode === "admin" ? !staff || row.role !== "admin" : mode === "staff" ? !staff : !staff && row.eligible !== true) throw denied();
  return row.role;
}
export async function contentRateLimit(db: SqlClient, actor: Actor, scope: string, limit = 60) {
  const result = await db.query<{ attempts: number }>(`INSERT INTO rate_limits(key,attempts,window_start) VALUES($1,1,now())
    ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN rate_limits.window_start<=now()-interval '1 hour' THEN 1 ELSE rate_limits.attempts+1 END,
    window_start=CASE WHEN rate_limits.window_start<=now()-interval '1 hour' THEN now() ELSE rate_limits.window_start END RETURNING attempts`, [`content:${scope}:${actor.id}`]);
  if (result.rows[0].attempts > limit) throw new ContentError(429, "rate_limited", "Please wait before trying again.");
}
export type Publication = { id: string; kind: string; slug: string; revision_id: string; version: number; title: string; summary: string; data: Revision; published_at: Date; expires_at: Date | null };
const publishedSelect = `SELECT p.id,p.kind,p.slug,r.id AS revision_id,r.version,r.title,r.summary,r.data,r.published_at,r.expires_at
  FROM publications p JOIN publication_revisions r ON r.id=p.published_revision_id AND r.publication_id=p.id
  WHERE r.status='published' AND r.published_at IS NOT NULL AND (r.expires_at IS NULL OR r.expires_at>now())`;
export async function listPublished(db: SqlClient, actor: Actor, kind?: unknown) {
  await requireContentAccess(db, actor);
  return (await db.query<Publication>(publishedSelect + (kind ? " AND p.kind=$1" : "") + " ORDER BY r.published_at DESC,p.id LIMIT 50", kind ? [publicationKind(kind)] : [])).rows;
}
export async function readPublished(db: SqlClient, actor: Actor, kind: unknown, slug: unknown) {
  await requireContentAccess(db, actor);
  const row = (await db.query<Publication>(publishedSelect + " AND p.kind=$1 AND p.slug=$2", [publicationKind(kind), publicationSlug(slug)])).rows[0];
  if (!row) throw missing();
  return row;
}
type Draft = { id: string; publication_id: string; kind: string; slug: string; version: number; author_id: string | null; status: string; data: Revision; published_at: Date | null; expires_at: Date | null };
export async function listDrafts(db: SqlClient, actor: Actor) {
  const role = await requireContentAccess(db, actor, "staff");
  return (await db.query<Draft>(`SELECT r.id,r.publication_id,p.kind,p.slug,r.version,r.author_id,r.status,r.data,r.published_at,r.expires_at
    FROM publication_revisions r JOIN publications p ON p.id=r.publication_id
    WHERE ($1='admin' OR r.author_id=$2) ORDER BY r.created_at DESC,r.id LIMIT 100`, [role, actor.id])).rows;
}
export async function saveRevision(db: SqlClient, actor: Actor, input: { publicationId?: unknown; kind: unknown; slug: unknown; revision: unknown }, requestId: string) {
  const kind = publicationKind(input.kind), slug = publicationSlug(input.slug), revision = parseRevision(input.revision, kind);
  return transaction(db, async () => {
    await requireContentAccess(db, actor, "staff");
    let id: string;
    if (input.publicationId) {
      id = uuid(input.publicationId);
      const parent = (await db.query<{ kind: string; slug: string }>("SELECT kind,slug FROM publications WHERE id=$1 FOR UPDATE", [id])).rows[0];
      if (!parent || parent.kind !== kind || parent.slug !== slug) throw missing();
    } else {
      const existing = (await db.query("SELECT id FROM publications WHERE kind=$1 AND slug=$2", [kind, slug])).rows[0];
      if (existing) throw new ContentError(409, "slug_exists", "This address already exists. Create a revision from the existing publication.");
      id = (await db.query<{ id: string }>("INSERT INTO publications(kind,slug) VALUES($1,$2) RETURNING id", [kind, slug])).rows[0].id;
    }
    const version = (await db.query<{ version: number }>("SELECT coalesce(max(version),0)+1 AS version FROM publication_revisions WHERE publication_id=$1", [id])).rows[0].version;
    const expiry = revision.expiresOn ? new Date(Math.min(Date.parse(revision.expiresOn + "T23:59:59.999Z"), revision.deadline ? Date.parse(revision.deadline + "T23:59:59.999Z") : Infinity)) : null;
    const row = (await db.query<{ id: string }>(`INSERT INTO publication_revisions(publication_id,version,author_id,title,summary,data,expires_at)
      VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`, [id, version, actor.id, revision.title, revision.summary, JSON.stringify(revision), expiry])).rows[0];
    await audit(db, actor, "content.drafted", id, requestId);
    return { publicationId: id, revisionId: row.id, version };
  });
}
export async function transitionRevision(db: SqlClient, actor: Actor, revisionId: unknown, action: unknown, requestId: string) {
  if (!["submit", "publish", "unpublish"].includes(String(action))) throw new ContentError(400, "invalid_input", "Choose a valid publishing action.");
  return transaction(db, async () => {
    const role = await requireContentAccess(db, actor, action === "submit" ? "staff" : "admin");
    const row = (await db.query<Draft>(`SELECT r.id,r.publication_id,r.author_id,r.status,r.data,r.expires_at,p.kind FROM publication_revisions r
      JOIN publications p ON p.id=r.publication_id WHERE r.id=$1 FOR UPDATE OF p,r`, [uuid(revisionId)])).rows[0];
    if (!row || (role !== "admin" && row.author_id !== actor.id)) throw missing();
    if (action === "unpublish") {
      await db.query("UPDATE publications SET published_revision_id=NULL WHERE id=$1 AND published_revision_id=$2", [row.publication_id, row.id]);
    } else if (action === "submit") {
      if (row.status !== "draft") throw new ContentError(409, "invalid_transition", "Only a draft can be submitted.");
      await db.query("UPDATE publication_revisions SET status='review',submitted_at=now() WHERE id=$1", [row.id]);
    } else {
      if (row.status !== "review") throw new ContentError(409, "invalid_transition", "Submit a new revision for review before publishing.");
      parseRevision({ ...row.data, sourcesReviewed: true }, publicationKind(row.kind));
      await db.query("UPDATE publication_revisions SET status='published',reviewer_id=$2,published_at=now() WHERE id=$1", [row.id, actor.id]);
      await db.query("UPDATE publications SET published_revision_id=$2 WHERE id=$1", [row.publication_id, row.id]);
    }
    await audit(db, actor, `content.${action}`, row.publication_id, requestId);
    return { saved: true };
  });
}
export async function ownProfile(db: SqlClient, actor: Actor) {
  return (await db.query("SELECT display_name,headline,bio,professional_url,contact_preference,listed,moderated,consent_version FROM member_profiles WHERE user_id=$1", [actor.id])).rows[0] || null;
}
export async function saveProfile(db: SqlClient, actor: Actor, input: unknown, requestId: string, erase = false) {
  const profile = erase ? null : parseProfile(input);
  return transaction(db, async () => {
    if (profile?.listed) await requireContentAccess(db, actor);
    if (!profile || !("displayName" in profile)) {
      await db.query(erase ? `UPDATE member_profiles SET listed=false,display_name='',headline='',bio='',professional_url=NULL,contact_preference='none',consent_version=NULL,consented_at=NULL,updated_at=now() WHERE user_id=$1`
        : "UPDATE member_profiles SET listed=false,updated_at=now() WHERE user_id=$1", [actor.id]);
    } else {
      const current = await ownProfile(db, actor);
      if (profile.listed && current?.moderated === true) throw new ContentError(403, "profile_moderated", "This profile is hidden pending staff review.");
      await db.query(`INSERT INTO member_profiles(user_id,display_name,headline,bio,professional_url,contact_preference,listed,consent_version,consented_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,CASE WHEN $7 THEN now() ELSE NULL END)
        ON CONFLICT(user_id) DO UPDATE SET display_name=$2,headline=$3,bio=$4,professional_url=$5,contact_preference=$6,listed=$7,
        consent_version=CASE WHEN $7 THEN $8 ELSE member_profiles.consent_version END,
        consented_at=CASE WHEN $7 THEN now() ELSE member_profiles.consented_at END,updated_at=now()`,
      [actor.id, profile.displayName, profile.headline, profile.bio, profile.professionalUrl, profile.contactPreference, profile.listed, profile.listed ? DIRECTORY_CONSENT_VERSION : null]);
    }
    await audit(db, actor, erase ? "profile.erased" : profile?.listed ? "profile.listed" : "profile.hidden", actor.id, requestId);
    return { saved: true };
  });
}
const directorySelect = `SELECT p.user_id,p.display_name,p.headline,p.bio,
  CASE WHEN p.contact_preference='professional-profile' THEN p.professional_url ELSE NULL END AS professional_url
  FROM member_profiles p JOIN users u ON u.id=p.user_id JOIN applications a ON a.user_id=u.id JOIN subscriptions s ON s.user_id=u.id
  WHERE p.listed=true AND p.moderated=false AND u.suspended=false AND u.email_verified=true AND a.status='approved' AND a.accepted_at IS NOT NULL AND s.status='active' AND s.access_until>now()`;
export async function directory(db: SqlClient, actor: Actor, query: string | null) {
  await requireContentAccess(db, actor);
  const search = directoryQuery(query).replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
  await contentRateLimit(db, actor, "directory", 60);
  return (await db.query(directorySelect + " AND (p.display_name ILIKE $1 OR p.headline ILIKE $1) ORDER BY lower(p.display_name),p.user_id LIMIT 20", [`%${search}%`])).rows;
}
export async function submitReport(db: SqlClient, actor: Actor, input: unknown, requestId: string) {
  const report = reportInput(input), publicationId = report.publicationId ? uuid(report.publicationId) : null, profileId = report.profileUserId ? uuid(report.profileUserId) : null;
  return transaction(db, async () => {
    await requireContentAccess(db, actor);
    const visible = publicationId ? await db.query(publishedSelect + " AND p.id=$1", [publicationId]) : await db.query(directorySelect + " AND p.user_id=$1", [profileId]);
    if (!visible.rows.length) throw missing();
    const row = (await db.query<{ id: string }>("INSERT INTO member_reports(reporter_id,publication_id,profile_user_id,reason,detail) VALUES($1,$2,$3,$4,$5) RETURNING id", [actor.id, publicationId, profileId, report.reason, report.detail])).rows[0];
    await audit(db, actor, "content.reported", row.id, requestId);
    return { received: true };
  });
}
export async function listReports(db: SqlClient, actor: Actor) {
  await requireContentAccess(db, actor, "admin");
  return (await db.query(`SELECT m.id,m.publication_id,m.profile_user_id,m.reason,m.detail,m.status,m.created_at,
    p.slug AS publication_slug,r.title AS publication_title,r.version AS publication_version,
    left(r.data->>'body',3000) AS publication_excerpt,
    f.display_name AS profile_name,f.headline AS profile_headline,f.bio AS profile_bio
    FROM member_reports m LEFT JOIN publications p ON p.id=m.publication_id
    LEFT JOIN publication_revisions r ON r.id=p.published_revision_id
    LEFT JOIN member_profiles f ON f.user_id=m.profile_user_id
    WHERE m.status='open' ORDER BY m.created_at,m.id LIMIT 100`)).rows;
}
export async function resolveReport(db: SqlClient, actor: Actor, reportId: unknown, resolution: unknown, hide: unknown, requestId: string) {
  if (typeof resolution !== "string" || resolution.trim().length < 10 || resolution.length > 1000 || typeof hide !== "boolean") throw new ContentError(400, "invalid_input", "Add a resolution of 10–1000 characters.");
  return transaction(db, async () => {
    await requireContentAccess(db, actor, "admin");
    const report = (await db.query<{ id: string; publication_id: string | null; profile_user_id: string | null }>("SELECT id,publication_id,profile_user_id FROM member_reports WHERE id=$1 AND status='open' FOR UPDATE", [uuid(reportId)])).rows[0];
    if (!report) throw missing();
    if (hide && report.publication_id) await db.query("UPDATE publications SET published_revision_id=NULL WHERE id=$1", [report.publication_id]);
    if (hide && report.profile_user_id) await db.query("UPDATE member_profiles SET listed=false,moderated=true,updated_at=now() WHERE user_id=$1", [report.profile_user_id]);
    await db.query("UPDATE member_reports SET status='resolved',reviewer_id=$2,resolution=$3,resolved_at=now() WHERE id=$1", [report.id, actor.id, resolution.trim()]);
    await audit(db, actor, "content.report_resolved", report.id, requestId);
    return { resolved: true };
  });
}
