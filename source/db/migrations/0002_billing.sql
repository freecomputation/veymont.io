CREATE TABLE "billing_checkouts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "plan" varchar(16) NOT NULL,
  "price_id" varchar(255) NOT NULL,
  "terms_version" varchar(64) NOT NULL,
  "consent_at" timestamp with time zone DEFAULT now() NOT NULL,
  "provider_session_id" varchar(255),
  "expires_at" timestamp with time zone NOT NULL,
  "closed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "billing_checkouts_provider_session_id_unique" UNIQUE("provider_session_id"),
  CONSTRAINT "billing_checkouts_plan" CHECK ("billing_checkouts"."plan" in ('monthly', 'annual')),
  CONSTRAINT "billing_checkouts_expiry" CHECK ("billing_checkouts"."expires_at" > "billing_checkouts"."created_at")
);
--> statement-breakpoint
CREATE TABLE "billing_events" (
  "id" varchar(255) PRIMARY KEY NOT NULL,
  "type" varchar(100) NOT NULL,
  "processed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "billing_checkouts" ADD CONSTRAINT "billing_checkouts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "billing_checkouts_one_open" ON "billing_checkouts" USING btree ("user_id") WHERE "billing_checkouts"."closed_at" is null;
