import type { SqlClient, QueryRow } from "./sql.ts";

type TablePolicy = { read: boolean | readonly string[]; insert: readonly string[]; update: readonly string[]; delete?: boolean };
const noWorkspaceAccess: Record<string, TablePolicy> = Object.fromEntries(["member_projects", "member_saved_publications"].map((table) => [table, { read: false, insert: [], update: [] }]));
const noContentAccess: Record<string, TablePolicy> = Object.fromEntries(["publications", "publication_revisions", "member_profiles", "member_reports"].map((table) => [table, { read: false, insert: [], update: [] }]));
const admissionPolicy: Record<string, TablePolicy> = {
  users: { read: true, insert: ["clerk_subject", "email", "email_verified"], update: ["email", "email_verified", "updated_at"] },
  applications: { read: true, insert: ["user_id", "email", "full_name", "background", "interests", "contribution", "privacy_version"], update: ["status", "reason", "reviewer_id", "reviewed_at", "accepted_at"] },
  invitations: { read: true, insert: ["application_id", "user_id", "target_email", "token_hash", "issuer_id", "expires_at"], update: ["accepted_at", "revoked_at"] },
  subscriptions: { read: true, insert: [], update: [] },
  audit_events: { read: false, insert: ["actor_id", "action", "target_id", "request_id"], update: [] },
  rate_limits: { read: true, insert: ["key", "attempts", "window_start"], update: ["attempts", "window_start"] },
  billing_checkouts: { read: false, insert: [], update: [] },
  billing_events: { read: false, insert: [], update: [] },
  ...noContentAccess,
  email_outbox: { read: false, insert: ["id", "event_key", "kind", "user_id", "target_id", "payload"], update: [] },
};
const billingPolicy: Record<string, TablePolicy> = {
  users: { read: true, insert: [], update: [] },
  applications: { read: true, insert: [], update: [] },
  invitations: { read: false, insert: [], update: [] },
  subscriptions: { read: true, insert: ["user_id"], update: ["provider_customer_id", "provider_subscription_id", "status", "access_until", "cancel_at_period_end", "reconciled_at"] },
  audit_events: admissionPolicy.audit_events,
  rate_limits: admissionPolicy.rate_limits,
  billing_checkouts: { read: true, insert: ["user_id", "plan", "price_id", "terms_version", "expires_at"], update: ["provider_session_id", "closed_at"] },
  billing_events: { read: true, insert: ["id", "type"], update: [] },
  ...noContentAccess,
  email_outbox: { read: false, insert: [], update: [] },
};
const contentPolicy: Record<string, TablePolicy> = {
  member_projects: { read: true, insert: ["id", "user_id", "data"], update: ["data", "version", "updated_at"], delete: true },
  member_saved_publications: { read: true, insert: ["user_id", "publication_id"], update: [], delete: true },
  email_outbox: { read: false, insert: [], update: [] },
  users: { read: ["id", "role", "email_verified", "suspended"], insert: [], update: [] },
  applications: { read: ["user_id", "status", "accepted_at"], insert: [], update: [] },
  subscriptions: { read: ["user_id", "status", "access_until", "reconciled_at"], insert: [], update: [] },
  invitations: { read: false, insert: [], update: [] },
  billing_checkouts: { read: false, insert: [], update: [] },
  billing_events: { read: false, insert: [], update: [] },
  audit_events: admissionPolicy.audit_events,
  rate_limits: admissionPolicy.rate_limits,
  publications: { read: true, insert: ["kind", "slug"], update: ["published_revision_id"] },
  publication_revisions: { read: true, insert: ["publication_id", "version", "author_id", "title", "summary", "data", "expires_at"], update: ["title", "summary", "data", "expires_at", "status", "submitted_at", "reviewer_id", "published_at"] },
  member_profiles: { read: true, insert: ["user_id", "display_name", "headline", "bio", "professional_url", "contact_preference", "listed", "consent_version", "consented_at"], update: ["display_name", "headline", "bio", "professional_url", "contact_preference", "listed", "moderated", "consent_version", "consented_at", "updated_at"] },
  member_reports: { read: true, insert: ["reporter_id", "publication_id", "profile_user_id", "reason", "detail"], update: ["status", "reviewer_id", "resolution", "resolved_at"] },
};
const emailPolicy: Record<string, TablePolicy> = {
  ...Object.fromEntries(Object.keys(admissionPolicy).map((table) => [table, { read: false, insert: [], update: [] }])),
  users: { read: ["id", "email", "email_verified", "suspended", "role"], insert: [], update: [] },
  applications: { read: ["id", "user_id", "status", "accepted_at"], insert: [], update: [] },
  invitations: { read: ["id", "user_id", "target_email", "token_hash", "revoked_at", "accepted_at", "expires_at"], insert: [], update: [] },
  email_outbox: { read: true, insert: [], update: ["status", "attempts", "provider_id", "payload", "next_attempt_at", "accepted_at"] },
  audit_events: admissionPolicy.audit_events,
};
const noChatAccess: Record<string, TablePolicy> = Object.fromEntries(["chat_profiles", "chat_threads", "chat_messages", "chat_blocks", "chat_reports", "mentor_profiles", "mentor_requests"].map((table) => [table, { read: false, insert: [], update: [] }]));
const chatPolicy: Record<string, TablePolicy> = {
  ...Object.fromEntries(Object.keys(admissionPolicy).map((table) => [table, { read: false, insert: [], update: [] }])),
  users: contentPolicy.users, applications: contentPolicy.applications, subscriptions: contentPolicy.subscriptions,
  audit_events: admissionPolicy.audit_events, rate_limits: admissionPolicy.rate_limits,
  chat_profiles: { read: true, insert: ["user_id", "display_name", "dm_enabled", "consent_version", "consented_at"], update: ["display_name", "dm_enabled", "muted", "consent_version", "consented_at", "updated_at"] },
  chat_threads: { read: true, insert: ["member_a", "member_b"], update: [] },
  chat_messages: { read: true, insert: ["thread_id", "author_id", "client_id", "body"], update: ["body", "removed_at", "removed_by"] },
  chat_blocks: { read: true, insert: ["blocker_id", "blocked_id"], update: ["active"] },
  chat_reports: { read: true, insert: ["message_id", "reporter_id", "reason", "detail"], update: ["status", "reviewer_id", "resolution", "resolved_at"] },
  mentor_profiles: { read: true, insert: ["user_id", "focus", "headline", "experience", "helps_with", "capacity", "listed", "consented_at"], update: ["focus", "headline", "experience", "helps_with", "capacity", "listed", "consented_at", "updated_at"] },
  mentor_requests: { read: true, insert: ["mentor_id", "mentee_id", "goal", "context"], update: ["status", "next_step", "thread_id", "updated_at"] },
};
export type DatabaseBoundary = "admissions" | "billing" | "content" | "email" | "chat";
const unsafe = () => new Error("unsafe_runtime_database_role");
type RoleRow = QueryRow & { elevated: boolean; schema_create: boolean; database_create: boolean };
type ColumnRow = QueryRow & {
  table_name: string; column_name: string; owner_member: boolean;
  destructive: boolean; can_delete: boolean; can_select: boolean; can_insert: boolean;
  can_update: boolean; can_reference: boolean;
};

/** Check effective grants, including inherited/PUBLIC privileges, before using a
 * web connection. Community tables are checked when present for existing roles,
 * and required for the chat role. This is not row-level isolation
 * or a complete audit of database extensions and SECURITY DEFINER functions. */
export async function assertRuntimeDatabaseRole(db: SqlClient, boundary: DatabaseBoundary = "admissions"): Promise<void> {
  const base = boundary === "chat" ? chatPolicy : boundary === "email" ? emailPolicy : boundary === "content" ? contentPolicy : boundary === "billing" ? billingPolicy : admissionPolicy;
  const policy = { ...noChatAccess, ...noWorkspaceAccess, ...base };
  const roles = await db.query<RoleRow>(`SELECT
    (rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls) AS elevated,
    has_schema_privilege(current_user, 'public', 'CREATE') AS schema_create,
    has_database_privilege(current_user, current_database(), 'CREATE') AS database_create
    FROM pg_roles WHERE rolname = current_user`);
  const role = roles.rows[0];
  if (!role || role.elevated !== false || role.schema_create !== false || role.database_create !== false) throw unsafe();
  const columns = await db.query<ColumnRow>(`SELECT c.relname AS table_name, a.attname AS column_name,
    pg_has_role(current_user, c.relowner, 'MEMBER') AS owner_member,
    has_table_privilege(current_user, c.oid, 'DELETE') AS can_delete,
    (has_table_privilege(current_user, c.oid, 'TRUNCATE') OR
     has_table_privilege(current_user, c.oid, 'TRIGGER') OR
     has_table_privilege(current_user, c.oid, 'MAINTAIN')) AS destructive,
    has_column_privilege(current_user, c.oid, a.attnum, 'SELECT') AS can_select,
    has_column_privilege(current_user, c.oid, a.attnum, 'INSERT') AS can_insert,
    has_column_privilege(current_user, c.oid, a.attnum, 'UPDATE') AS can_update,
    has_column_privilege(current_user, c.oid, a.attnum, 'REFERENCES') AS can_reference
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_attribute a ON a.attrelid = c.oid
    WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname = ANY($1::text[])
      AND a.attnum > 0 AND NOT a.attisdropped`, [Object.keys(policy)]);
  const seen = new Map<string, Set<string>>();
  for (const column of columns.rows) {
    const expected = policy[column.table_name];
    if (!expected || column.owner_member !== false || column.destructive !== false || column.can_delete !== (expected.delete === true) || column.can_reference !== false ||
        column.can_select !== (typeof expected.read === "boolean" ? expected.read : expected.read.includes(column.column_name)) || column.can_insert !== expected.insert.includes(column.column_name) ||
        column.can_update !== expected.update.includes(column.column_name)) throw unsafe();
    if (!seen.has(column.table_name)) seen.set(column.table_name, new Set());
    seen.get(column.table_name)!.add(column.column_name);
  }
  for (const [table, expected] of Object.entries(base)) {
    const fields = seen.get(table);
    if (!fields?.size || [...expected.insert, ...expected.update, ...(typeof expected.read === "boolean" ? [] : expected.read)].some((name) => !fields.has(name))) throw unsafe();
  }
}
