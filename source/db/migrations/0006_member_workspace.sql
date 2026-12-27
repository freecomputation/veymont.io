CREATE TABLE "member_projects" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "member_projects_version" CHECK ("member_projects"."version" > 0),
	CONSTRAINT "member_projects_data" CHECK (jsonb_typeof("member_projects"."data") = 'object' and octet_length("member_projects"."data"::text) <= 32768)
);
--> statement-breakpoint
CREATE TABLE "member_saved_publications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"publication_id" uuid NOT NULL,
	"saved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "member_saved_publications_pair" UNIQUE("user_id","publication_id")
);
--> statement-breakpoint
ALTER TABLE "member_projects" ADD CONSTRAINT "member_projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_saved_publications" ADD CONSTRAINT "member_saved_publications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_saved_publications" ADD CONSTRAINT "member_saved_publications_publication_id_publications_id_fk" FOREIGN KEY ("publication_id") REFERENCES "public"."publications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "member_projects_owner" ON "member_projects" USING btree ("user_id","updated_at");