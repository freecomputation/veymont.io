CREATE TABLE "email_outbox" (
  "id" uuid PRIMARY KEY NOT NULL,
  "event_key" varchar(160) NOT NULL,
  "kind" varchar(32) NOT NULL,
  "user_id" uuid NOT NULL,
  "target_id" uuid NOT NULL,
  "payload" text,
  "status" varchar(16) DEFAULT 'queued' NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "provider_id" uuid,
  "next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
  "expires_at" timestamp with time zone DEFAULT now() + interval '18 hours' NOT NULL,
  "accepted_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "email_outbox_event_key_unique" UNIQUE("event_key"),
  CONSTRAINT "email_outbox_kind" CHECK ("email_outbox"."kind" in ('application-received', 'invitation-issued', 'invitation-accepted')),
  CONSTRAINT "email_outbox_status" CHECK ("email_outbox"."status" in ('queued', 'accepted', 'failed', 'expired', 'suppressed')),
  CONSTRAINT "email_outbox_attempts" CHECK ("email_outbox"."attempts" between 0 and 8),
  CONSTRAINT "email_outbox_payload" CHECK (("email_outbox"."status" = 'queued') = ("email_outbox"."payload" is not null))
);
--> statement-breakpoint
ALTER TABLE "email_outbox" ADD CONSTRAINT "email_outbox_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "email_outbox_due" ON "email_outbox" USING btree ("status","next_attempt_at");
