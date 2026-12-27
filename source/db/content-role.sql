-- Separate owner-reviewed content role after migration 0006. It cannot read
-- account emails, application bodies, invitation tokens or billing provider IDs.
BEGIN;
CREATE ROLE veymont_content NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB
  NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO veymont_content;
GRANT SELECT (id,role,email_verified,suspended) ON public.users TO veymont_content;
GRANT SELECT (user_id,status,accepted_at) ON public.applications TO veymont_content;
GRANT SELECT (user_id,status,access_until,reconciled_at) ON public.subscriptions TO veymont_content;
GRANT SELECT ON public.publications, public.publication_revisions, public.member_profiles,
  public.member_reports, public.rate_limits TO veymont_content;
GRANT INSERT (kind,slug) ON public.publications TO veymont_content;
GRANT UPDATE (published_revision_id) ON public.publications TO veymont_content;
GRANT INSERT (publication_id,version,author_id,title,summary,data,expires_at)
  ON public.publication_revisions TO veymont_content;
GRANT UPDATE (title,summary,data,expires_at,status,submitted_at,reviewer_id,published_at)
  ON public.publication_revisions TO veymont_content;
GRANT INSERT (user_id,display_name,headline,bio,professional_url,contact_preference,listed,consent_version,consented_at)
  ON public.member_profiles TO veymont_content;
GRANT UPDATE (display_name,headline,bio,professional_url,contact_preference,listed,moderated,consent_version,consented_at,updated_at)
  ON public.member_profiles TO veymont_content;
GRANT INSERT (reporter_id,publication_id,profile_user_id,reason,detail) ON public.member_reports TO veymont_content;
GRANT UPDATE (status,reviewer_id,resolution,resolved_at) ON public.member_reports TO veymont_content;
GRANT INSERT (actor_id,action,target_id,request_id) ON public.audit_events TO veymont_content;
GRANT INSERT (key,attempts,window_start) ON public.rate_limits TO veymont_content;
GRANT UPDATE (attempts,window_start) ON public.rate_limits TO veymont_content;
GRANT SELECT, DELETE ON public.member_projects, public.member_saved_publications TO veymont_content;
GRANT INSERT (id,user_id,data) ON public.member_projects TO veymont_content;
GRANT UPDATE (data,version,updated_at) ON public.member_projects TO veymont_content;
GRANT INSERT (user_id,publication_id) ON public.member_saved_publications TO veymont_content;
COMMIT;
