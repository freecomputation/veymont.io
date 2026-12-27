CREATE TABLE "publications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "kind" varchar(16) NOT NULL,
  "slug" varchar(100) NOT NULL,
  "published_revision_id" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "publications_kind_slug_unique" UNIQUE("kind","slug"),
  CONSTRAINT "publications_kind" CHECK ("publications"."kind" in ('briefing', 'opportunity'))
);
--> statement-breakpoint
CREATE TABLE "publication_revisions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "publication_id" uuid NOT NULL,
  "version" integer NOT NULL,
  "author_id" uuid,
  "status" varchar(16) DEFAULT 'draft' NOT NULL,
  "title" varchar(180) NOT NULL,
  "summary" varchar(500) NOT NULL,
  "data" jsonb NOT NULL,
  "expires_at" timestamp with time zone,
  "submitted_at" timestamp with time zone,
  "reviewer_id" uuid,
  "published_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "publication_revisions_version_unique" UNIQUE("publication_id","version"),
  CONSTRAINT "publication_revisions_status" CHECK ("publication_revisions"."status" in ('draft', 'review', 'published')),
  CONSTRAINT "publication_revisions_version" CHECK ("publication_revisions"."version" > 0),
  CONSTRAINT "publication_revisions_published" CHECK (("publication_revisions"."status" = 'published') = ("publication_revisions"."published_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "member_profiles" (
  "user_id" uuid PRIMARY KEY NOT NULL,
  "display_name" varchar(100) DEFAULT '' NOT NULL,
  "headline" varchar(160) DEFAULT '' NOT NULL,
  "bio" varchar(1000) DEFAULT '' NOT NULL,
  "professional_url" varchar(2048),
  "contact_preference" varchar(32) DEFAULT 'none' NOT NULL,
  "listed" boolean DEFAULT false NOT NULL,
  "moderated" boolean DEFAULT false NOT NULL,
  "consent_version" varchar(64),
  "consented_at" timestamp with time zone,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "member_profiles_contact" CHECK ("member_profiles"."contact_preference" in ('none', 'professional-profile')),
  CONSTRAINT "member_profiles_consent" CHECK (not "member_profiles"."listed" or ("member_profiles"."consented_at" is not null and "member_profiles"."consent_version" is not null and char_length(trim("member_profiles"."display_name")) >= 2))
);
--> statement-breakpoint
CREATE TABLE "member_reports" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "reporter_id" uuid,
  "publication_id" uuid,
  "profile_user_id" uuid,
  "reason" varchar(32) NOT NULL,
  "detail" text NOT NULL,
  "status" varchar(16) DEFAULT 'open' NOT NULL,
  "reviewer_id" uuid,
  "resolution" varchar(1000),
  "resolved_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "member_reports_target" CHECK (num_nonnulls("member_reports"."publication_id", "member_reports"."profile_user_id") = 1),
  CONSTRAINT "member_reports_status" CHECK ("member_reports"."status" in ('open', 'resolved')),
  CONSTRAINT "member_reports_reason" CHECK ("member_reports"."reason" in ('outdated', 'inappropriate', 'privacy', 'other')),
  CONSTRAINT "member_reports_detail" CHECK (char_length("member_reports"."detail") between 10 and 2000)
);
--> statement-breakpoint
ALTER TABLE "publications" ADD CONSTRAINT "publications_published_revision_id_publication_revisions_id_fk" FOREIGN KEY ("published_revision_id") REFERENCES "public"."publication_revisions"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "publication_revisions" ADD CONSTRAINT "publication_revisions_publication_id_publications_id_fk" FOREIGN KEY ("publication_id") REFERENCES "public"."publications"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "publication_revisions" ADD CONSTRAINT "publication_revisions_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "publication_revisions" ADD CONSTRAINT "publication_revisions_reviewer_id_users_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "member_profiles" ADD CONSTRAINT "member_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "member_reports" ADD CONSTRAINT "member_reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "member_reports" ADD CONSTRAINT "member_reports_publication_id_publications_id_fk" FOREIGN KEY ("publication_id") REFERENCES "public"."publications"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "member_reports" ADD CONSTRAINT "member_reports_profile_user_id_users_id_fk" FOREIGN KEY ("profile_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "member_reports" ADD CONSTRAINT "member_reports_reviewer_id_users_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "member_reports_queue" ON "member_reports" USING btree ("status","created_at");
--> statement-breakpoint
CREATE FUNCTION public.preserve_published_revision() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  IF OLD.published_at IS NOT NULL AND (
    (to_jsonb(NEW) - 'author_id' - 'reviewer_id') IS DISTINCT FROM (to_jsonb(OLD) - 'author_id' - 'reviewer_id')
    OR (NEW.author_id IS DISTINCT FROM OLD.author_id AND NEW.author_id IS NOT NULL)
    OR (NEW.reviewer_id IS DISTINCT FROM OLD.reviewer_id AND NEW.reviewer_id IS NOT NULL)
  ) THEN RAISE EXCEPTION 'published_revision_is_immutable'; END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER preserve_published_revision BEFORE UPDATE ON public.publication_revisions
FOR EACH ROW EXECUTE FUNCTION public.preserve_published_revision();
--> statement-breakpoint
CREATE FUNCTION public.check_published_revision_binding() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  IF NEW.published_revision_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.publication_revisions r WHERE r.id=NEW.published_revision_id
      AND r.publication_id=NEW.id AND r.status='published' AND r.published_at IS NOT NULL
  ) THEN RAISE EXCEPTION 'invalid_published_revision_binding'; END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER check_published_revision_binding BEFORE INSERT OR UPDATE ON public.publications
FOR EACH ROW EXECUTE FUNCTION public.check_published_revision_binding();
