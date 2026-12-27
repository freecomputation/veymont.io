CREATE TABLE "chat_blocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"blocker_id" uuid NOT NULL,
	"blocked_id" uuid NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_blocks_pair" UNIQUE("blocker_id","blocked_id"),
	CONSTRAINT "chat_blocks_other" CHECK ("chat_blocks"."blocker_id" <> "chat_blocks"."blocked_id")
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"body" varchar(2000) NOT NULL,
	"removed_at" timestamp with time zone,
	"removed_by" uuid,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_messages_retry" UNIQUE("author_id","client_id"),
	CONSTRAINT "chat_messages_body" CHECK (("chat_messages"."removed_at" is null and char_length(trim("chat_messages"."body")) between 1 and 2000) or ("chat_messages"."removed_at" is not null and "chat_messages"."body" = ''))
);
--> statement-breakpoint
CREATE TABLE "chat_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"display_name" varchar(80) NOT NULL,
	"dm_enabled" boolean DEFAULT false NOT NULL,
	"muted" boolean DEFAULT false NOT NULL,
	"consent_version" varchar(64),
	"consented_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_profiles_consent" CHECK (("chat_profiles"."consent_version" is null and "chat_profiles"."consented_at" is null and "chat_profiles"."display_name" = '' and not "chat_profiles"."dm_enabled") or ("chat_profiles"."consent_version" is not null and "chat_profiles"."consented_at" is not null and char_length(trim("chat_profiles"."display_name")) between 2 and 80))
);
--> statement-breakpoint
CREATE TABLE "chat_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_id" uuid,
	"reporter_id" uuid,
	"reason" varchar(32) NOT NULL,
	"detail" varchar(1000) NOT NULL,
	"status" varchar(16) DEFAULT 'open' NOT NULL,
	"reviewer_id" uuid,
	"resolution" varchar(1000),
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_reports_reason" CHECK ("chat_reports"."reason" in ('harassment','spam','privacy','other')),
	CONSTRAINT "chat_reports_status" CHECK ("chat_reports"."status" in ('open','resolved'))
);
--> statement-breakpoint
CREATE TABLE "chat_threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_slug" varchar(32),
	"member_a" uuid,
	"member_b" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_threads_room_slug_unique" UNIQUE("room_slug"),
	CONSTRAINT "chat_threads_pair" UNIQUE("member_a","member_b"),
	CONSTRAINT "chat_threads_kind" CHECK (("chat_threads"."room_slug" is not null and "chat_threads"."room_slug" in ('lounge','research','opportunities') and "chat_threads"."member_a" is null and "chat_threads"."member_b" is null) or ("chat_threads"."room_slug" is null and "chat_threads"."member_a" is not null and "chat_threads"."member_b" is not null and "chat_threads"."member_a" < "chat_threads"."member_b"))
);
--> statement-breakpoint
CREATE TABLE "mentor_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"focus" varchar(32) NOT NULL,
	"headline" varchar(120) NOT NULL,
	"experience" varchar(1200) NOT NULL,
	"helps_with" varchar(600) NOT NULL,
	"capacity" integer DEFAULT 1 NOT NULL,
	"listed" boolean DEFAULT false NOT NULL,
	"consented_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mentor_profiles_focus" CHECK ("mentor_profiles"."focus" in ('engineering','research','product','career','founders')),
	CONSTRAINT "mentor_profiles_capacity" CHECK ("mentor_profiles"."capacity" between 1 and 5),
	CONSTRAINT "mentor_profiles_listing" CHECK (not "mentor_profiles"."listed" or ("mentor_profiles"."consented_at" is not null and char_length(trim("mentor_profiles"."headline")) >= 5 and char_length(trim("mentor_profiles"."experience")) >= 30 and char_length(trim("mentor_profiles"."helps_with")) >= 10))
);
--> statement-breakpoint
CREATE TABLE "mentor_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mentor_id" uuid NOT NULL,
	"mentee_id" uuid NOT NULL,
	"goal" varchar(200) NOT NULL,
	"context" varchar(1500) NOT NULL,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"next_step" varchar(600),
	"thread_id" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mentor_requests_other" CHECK ("mentor_requests"."mentor_id" <> "mentor_requests"."mentee_id"),
	CONSTRAINT "mentor_requests_status" CHECK ("mentor_requests"."status" in ('pending','accepted','declined','completed','canceled'))
);
--> statement-breakpoint
ALTER TABLE "chat_blocks" ADD CONSTRAINT "chat_blocks_blocker_id_users_id_fk" FOREIGN KEY ("blocker_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_blocks" ADD CONSTRAINT "chat_blocks_blocked_id_users_id_fk" FOREIGN KEY ("blocked_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_thread_id_chat_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."chat_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_removed_by_users_id_fk" FOREIGN KEY ("removed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_profiles" ADD CONSTRAINT "chat_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_reports" ADD CONSTRAINT "chat_reports_message_id_chat_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."chat_messages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_reports" ADD CONSTRAINT "chat_reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_reports" ADD CONSTRAINT "chat_reports_reviewer_id_users_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_threads" ADD CONSTRAINT "chat_threads_member_a_users_id_fk" FOREIGN KEY ("member_a") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_threads" ADD CONSTRAINT "chat_threads_member_b_users_id_fk" FOREIGN KEY ("member_b") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mentor_profiles" ADD CONSTRAINT "mentor_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mentor_requests" ADD CONSTRAINT "mentor_requests_mentor_id_users_id_fk" FOREIGN KEY ("mentor_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mentor_requests" ADD CONSTRAINT "mentor_requests_mentee_id_users_id_fk" FOREIGN KEY ("mentee_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mentor_requests" ADD CONSTRAINT "mentor_requests_thread_id_chat_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."chat_threads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chat_messages_history" ON "chat_messages" USING btree ("thread_id","created_at","id");--> statement-breakpoint
CREATE INDEX "chat_reports_queue" ON "chat_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "chat_reports_one_open" ON "chat_reports" USING btree ("reporter_id","message_id") WHERE "chat_reports"."status" = 'open';--> statement-breakpoint
CREATE UNIQUE INDEX "mentor_requests_one_active" ON "mentor_requests" USING btree ("mentor_id","mentee_id") WHERE "mentor_requests"."status" in ('pending','accepted');--> statement-breakpoint
CREATE INDEX "mentor_requests_inbox" ON "mentor_requests" USING btree ("mentor_id","status","created_at");--> statement-breakpoint
-- Room metadata only. Real people, messages and mentor offers are never seeded.
INSERT INTO chat_threads(room_slug) VALUES ('lounge'), ('research'), ('opportunities');
