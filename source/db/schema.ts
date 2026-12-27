import { sql } from "drizzle-orm";
import { boolean, check, foreignKey, index, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uniqueIndex, uuid, varchar, type AnyPgColumn } from "drizzle-orm/pg-core";

const time = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
export const userRole = pgEnum("user_role", ["member", "editor", "admin"]);
export const applicationStatus = pgEnum("application_status", ["pending", "approved", "rejected", "withdrawn"]);
export const subscriptionStatus = pgEnum("subscription_status", ["inactive", "active", "past_due", "canceled"]);
export const reviewReason = pgEnum("review_reason", ["aligned", "incomplete", "not_aligned", "conduct"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkSubject: varchar("clerk_subject", { length: 128 }).notNull().unique(),
  email: varchar("email", { length: 254 }).notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  role: userRole("role").notNull().default("member"),
  suspended: boolean("suspended").notNull().default(false),
  createdAt: time("created_at").notNull().defaultNow(),
  updatedAt: time("updated_at").notNull().defaultNow(),
}, (t) => [check("users_normalized_email", sql`${t.email} = lower(trim(${t.email}))`)]);

export const applications = pgTable("applications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  email: varchar("email", { length: 254 }).notNull().unique(),
  fullName: varchar("full_name", { length: 100 }).notNull(),
  background: varchar("background", { length: 3000 }).notNull(),
  interests: varchar("interests", { length: 1000 }).notNull(),
  contribution: varchar("contribution", { length: 3000 }).notNull(),
  status: applicationStatus("status").notNull().default("pending"),
  privacyVersion: varchar("privacy_version", { length: 64 }).notNull(),
  consentAt: time("consent_at").notNull().defaultNow(),
  retentionAt: time("retention_at").notNull().default(sql`now() + interval '180 days'`),
  reviewerId: uuid("reviewer_id").references(() => users.id, { onDelete: "set null" }),
  reason: reviewReason("reason"),
  reviewedAt: time("reviewed_at"),
  acceptedAt: time("accepted_at"),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [
  index("applications_review_queue").on(t.status, t.createdAt, t.id),
  unique("applications_invitation_binding_unique").on(t.id, t.userId, t.email),
  check("applications_name_nonempty", sql`char_length(trim(${t.fullName})) >= 2`),
  check("applications_accepted_only_approved", sql`${t.acceptedAt} is null or ${t.status} = 'approved'`),
]);

export const invitations = pgTable("invitations", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: uuid("application_id").notNull().references(() => applications.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  targetEmail: varchar("target_email", { length: 254 }).notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  issuerId: uuid("issuer_id").references(() => users.id, { onDelete: "set null" }),
  expiresAt: time("expires_at").notNull(),
  acceptedAt: time("accepted_at"),
  revokedAt: time("revoked_at"),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("invitations_one_open_per_application").on(t.applicationId).where(sql`${t.acceptedAt} is null and ${t.revokedAt} is null`),
  index("invitations_user").on(t.userId),
  foreignKey({ columns: [t.applicationId, t.userId, t.targetEmail], foreignColumns: [applications.id, applications.userId, applications.email], name: "invitations_application_identity_fk" }).onDelete("cascade"),
  check("invitations_hash_format", sql`${t.tokenHash} ~ '^[a-f0-9]{64}$'`),
  check("invitations_expiry", sql`${t.expiresAt} > ${t.createdAt}`),
  check("invitations_terminal_state", sql`not (${t.acceptedAt} is not null and ${t.revokedAt} is not null)`),
]);

// Admissions can read these records; only the separate billing role may write.
export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  providerCustomerId: varchar("provider_customer_id", { length: 255 }).unique(),
  providerSubscriptionId: varchar("provider_subscription_id", { length: 255 }).unique(),
  status: subscriptionStatus("status").notNull().default("inactive"),
  accessUntil: time("access_until"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  reconciledAt: time("reconciled_at"),
});
export const auditEvents = pgTable("audit_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: varchar("action", { length: 64 }).notNull(),
  targetId: uuid("target_id"),
  requestId: uuid("request_id").notNull(),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [index("audit_events_target").on(t.targetId, t.createdAt)]);
export const rateLimits = pgTable("rate_limits", {
  key: varchar("key", { length: 160 }).primaryKey(),
  windowStart: time("window_start").notNull().defaultNow(),
  attempts: integer("attempts").notNull().default(1),
}, (t) => [check("rate_limits_positive", sql`${t.attempts} > 0`)]);

export const billingCheckouts = pgTable("billing_checkouts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  plan: varchar("plan", { length: 16 }).notNull(),
  priceId: varchar("price_id", { length: 255 }).notNull(),
  termsVersion: varchar("terms_version", { length: 64 }).notNull(),
  consentAt: time("consent_at").notNull().defaultNow(),
  providerSessionId: varchar("provider_session_id", { length: 255 }).unique(),
  expiresAt: time("expires_at").notNull(),
  closedAt: time("closed_at"),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [
  check("billing_checkouts_plan", sql`${t.plan} in ('monthly', 'annual')`),
  check("billing_checkouts_expiry", sql`${t.expiresAt} > ${t.createdAt}`),
  uniqueIndex("billing_checkouts_one_open").on(t.userId).where(sql`${t.closedAt} is null`),
]);

// No event bodies, payment methods, receipt URLs, emails or session URLs are stored.
export const billingEvents = pgTable("billing_events", {
  id: varchar("id", { length: 255 }).primaryKey(),
  type: varchar("type", { length: 100 }).notNull(),
  processedAt: time("processed_at").notNull().defaultNow(),
});

export const publications = pgTable("publications", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: varchar("kind", { length: 16 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull(),
  publishedRevisionId: uuid("published_revision_id").references((): AnyPgColumn => publicationRevisions.id, { onDelete: "restrict" }),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [unique("publications_kind_slug_unique").on(t.kind, t.slug), check("publications_kind", sql`${t.kind} in ('briefing', 'opportunity')`)]);

export const publicationRevisions = pgTable("publication_revisions", {
  id: uuid("id").primaryKey().defaultRandom(),
  publicationId: uuid("publication_id").notNull().references((): AnyPgColumn => publications.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  status: varchar("status", { length: 16 }).notNull().default("draft"),
  title: varchar("title", { length: 180 }).notNull(),
  summary: varchar("summary", { length: 500 }).notNull(),
  data: jsonb("data").notNull(),
  expiresAt: time("expires_at"),
  submittedAt: time("submitted_at"),
  reviewerId: uuid("reviewer_id").references(() => users.id, { onDelete: "set null" }),
  publishedAt: time("published_at"),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [unique("publication_revisions_version_unique").on(t.publicationId, t.version), check("publication_revisions_status", sql`${t.status} in ('draft', 'review', 'published')`), check("publication_revisions_version", sql`${t.version} > 0`), check("publication_revisions_published", sql`(${t.status} = 'published') = (${t.publishedAt} is not null)`)]);

export const memberProfiles = pgTable("member_profiles", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  displayName: varchar("display_name", { length: 100 }).notNull().default(""),
  headline: varchar("headline", { length: 160 }).notNull().default(""),
  bio: varchar("bio", { length: 1000 }).notNull().default(""),
  professionalUrl: varchar("professional_url", { length: 2048 }),
  contactPreference: varchar("contact_preference", { length: 32 }).notNull().default("none"),
  listed: boolean("listed").notNull().default(false),
  moderated: boolean("moderated").notNull().default(false),
  consentVersion: varchar("consent_version", { length: 64 }),
  consentedAt: time("consented_at"),
  updatedAt: time("updated_at").notNull().defaultNow(),
}, (t) => [check("member_profiles_contact", sql`${t.contactPreference} in ('none', 'professional-profile')`), check("member_profiles_consent", sql`not ${t.listed} or (${t.consentedAt} is not null and ${t.consentVersion} is not null and char_length(trim(${t.displayName})) >= 2)`)]);

export const memberReports = pgTable("member_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
  publicationId: uuid("publication_id").references(() => publications.id, { onDelete: "cascade" }),
  profileUserId: uuid("profile_user_id").references(() => users.id, { onDelete: "cascade" }),
  reason: varchar("reason", { length: 32 }).notNull(),
  detail: text("detail").notNull(),
  status: varchar("status", { length: 16 }).notNull().default("open"),
  reviewerId: uuid("reviewer_id").references(() => users.id, { onDelete: "set null" }),
  resolution: varchar("resolution", { length: 1000 }),
  resolvedAt: time("resolved_at"),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [check("member_reports_target", sql`num_nonnulls(${t.publicationId}, ${t.profileUserId}) = 1`), check("member_reports_status", sql`${t.status} in ('open', 'resolved')`), check("member_reports_reason", sql`${t.reason} in ('outdated', 'inappropriate', 'privacy', 'other')`), check("member_reports_detail", sql`char_length(${t.detail}) between 10 and 2000`), index("member_reports_queue").on(t.status, t.createdAt)]);

export const emailOutbox = pgTable("email_outbox", {
  id: uuid("id").primaryKey(),
  eventKey: varchar("event_key", { length: 160 }).notNull().unique(),
  kind: varchar("kind", { length: 32 }).notNull(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  targetId: uuid("target_id").notNull(),
  payload: text("payload"),
  status: varchar("status", { length: 16 }).notNull().default("queued"),
  attempts: integer("attempts").notNull().default(0),
  providerId: uuid("provider_id"),
  nextAttemptAt: time("next_attempt_at").notNull().defaultNow(),
  expiresAt: time("expires_at").notNull().default(sql`now() + interval '18 hours'`),
  acceptedAt: time("accepted_at"),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [check("email_outbox_kind", sql`${t.kind} in ('application-received', 'invitation-issued', 'invitation-accepted')`), check("email_outbox_status", sql`${t.status} in ('queued', 'accepted', 'failed', 'expired', 'suppressed')`), check("email_outbox_attempts", sql`${t.attempts} between 0 and 8`), check("email_outbox_payload", sql`(${t.status} = 'queued') = (${t.payload} is not null)`), index("email_outbox_due").on(t.status, t.nextAttemptAt)]);

export const chatProfiles = pgTable("chat_profiles", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  dmEnabled: boolean("dm_enabled").notNull().default(false),
  muted: boolean("muted").notNull().default(false),
  consentVersion: varchar("consent_version", { length: 64 }),
  consentedAt: time("consented_at"),
  updatedAt: time("updated_at").notNull().defaultNow(),
}, (t) => [check("chat_profiles_consent", sql`(${t.consentVersion} is null and ${t.consentedAt} is null and ${t.displayName} = '' and not ${t.dmEnabled}) or (${t.consentVersion} is not null and ${t.consentedAt} is not null and char_length(trim(${t.displayName})) between 2 and 80)`)]);
export const chatThreads = pgTable("chat_threads", {
  id: uuid("id").primaryKey().defaultRandom(),
  roomSlug: varchar("room_slug", { length: 32 }).unique(),
  memberA: uuid("member_a").references(() => users.id, { onDelete: "cascade" }),
  memberB: uuid("member_b").references(() => users.id, { onDelete: "cascade" }),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [unique("chat_threads_pair").on(t.memberA, t.memberB), check("chat_threads_kind", sql`(${t.roomSlug} is not null and ${t.roomSlug} in ('lounge','research','opportunities') and ${t.memberA} is null and ${t.memberB} is null) or (${t.roomSlug} is null and ${t.memberA} is not null and ${t.memberB} is not null and ${t.memberA} < ${t.memberB})`)]);
export const chatMessages = pgTable("chat_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  threadId: uuid("thread_id").notNull().references(() => chatThreads.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  clientId: uuid("client_id").notNull(),
  body: varchar("body", { length: 2000 }).notNull(),
  removedAt: time("removed_at"),
  removedBy: uuid("removed_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date", precision: 3 }).notNull().defaultNow(),
}, (t) => [unique("chat_messages_retry").on(t.authorId, t.clientId), index("chat_messages_history").on(t.threadId, t.createdAt, t.id), check("chat_messages_body", sql`(${t.removedAt} is null and char_length(trim(${t.body})) between 1 and 2000) or (${t.removedAt} is not null and ${t.body} = '')`)]);
export const chatBlocks = pgTable("chat_blocks", {
  id: uuid("id").primaryKey().defaultRandom(),
  blockerId: uuid("blocker_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  blockedId: uuid("blocked_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  active: boolean("active").notNull().default(true),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [unique("chat_blocks_pair").on(t.blockerId, t.blockedId), check("chat_blocks_other", sql`${t.blockerId} <> ${t.blockedId}`)]);
export const chatReports = pgTable("chat_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  messageId: uuid("message_id").references(() => chatMessages.id, { onDelete: "set null" }),
  reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
  reason: varchar("reason", { length: 32 }).notNull(),
  detail: varchar("detail", { length: 1000 }).notNull(),
  status: varchar("status", { length: 16 }).notNull().default("open"),
  reviewerId: uuid("reviewer_id").references(() => users.id, { onDelete: "set null" }),
  resolution: varchar("resolution", { length: 1000 }),
  resolvedAt: time("resolved_at"),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [check("chat_reports_reason", sql`${t.reason} in ('harassment','spam','privacy','other')`), check("chat_reports_status", sql`${t.status} in ('open','resolved')`), index("chat_reports_queue").on(t.status, t.createdAt), uniqueIndex("chat_reports_one_open").on(t.reporterId, t.messageId).where(sql`${t.status} = 'open'`)]);

export const mentorProfiles = pgTable("mentor_profiles", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  focus: varchar("focus", { length: 32 }).notNull(),
  headline: varchar("headline", { length: 120 }).notNull(),
  experience: varchar("experience", { length: 1200 }).notNull(),
  helpsWith: varchar("helps_with", { length: 600 }).notNull(),
  capacity: integer("capacity").notNull().default(1),
  listed: boolean("listed").notNull().default(false),
  consentedAt: time("consented_at"),
  updatedAt: time("updated_at").notNull().defaultNow(),
}, (t) => [check("mentor_profiles_focus", sql`${t.focus} in ('engineering','research','product','career','founders')`), check("mentor_profiles_capacity", sql`${t.capacity} between 1 and 5`), check("mentor_profiles_listing", sql`not ${t.listed} or (${t.consentedAt} is not null and char_length(trim(${t.headline})) >= 5 and char_length(trim(${t.experience})) >= 30 and char_length(trim(${t.helpsWith})) >= 10)`)]);
export const mentorRequests = pgTable("mentor_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  mentorId: uuid("mentor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  menteeId: uuid("mentee_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  goal: varchar("goal", { length: 200 }).notNull(),
  context: varchar("context", { length: 1500 }).notNull(),
  status: varchar("status", { length: 16 }).notNull().default("pending"),
  nextStep: varchar("next_step", { length: 600 }),
  threadId: uuid("thread_id").references(() => chatThreads.id, { onDelete: "set null" }),
  updatedAt: time("updated_at").notNull().defaultNow(),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [check("mentor_requests_other", sql`${t.mentorId} <> ${t.menteeId}`), check("mentor_requests_status", sql`${t.status} in ('pending','accepted','declined','completed','canceled')`), uniqueIndex("mentor_requests_one_active").on(t.mentorId, t.menteeId).where(sql`${t.status} in ('pending','accepted')`), index("mentor_requests_inbox").on(t.mentorId, t.status, t.createdAt)]);

export const memberProjects = pgTable("member_projects", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  data: jsonb("data").notNull(),
  version: integer("version").notNull().default(1),
  updatedAt: time("updated_at").notNull().defaultNow(),
}, (t) => [index("member_projects_owner").on(t.userId, t.updatedAt), check("member_projects_version", sql`${t.version} > 0`), check("member_projects_data", sql`jsonb_typeof(${t.data}) = 'object' and octet_length(${t.data}::text) <= 32768`)]);
export const memberSavedPublications = pgTable("member_saved_publications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  publicationId: uuid("publication_id").notNull().references(() => publications.id, { onDelete: "cascade" }),
  savedAt: time("saved_at").notNull().defaultNow(),
}, (t) => [unique("member_saved_publications_pair").on(t.userId, t.publicationId)]);
