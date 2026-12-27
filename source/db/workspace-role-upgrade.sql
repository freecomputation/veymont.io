-- Apply only after migration 0006 to an EXISTING veymont_content group.
-- Fresh setup uses content-role.sql. No new login or credential is needed.
BEGIN;
GRANT SELECT, DELETE ON public.member_projects, public.member_saved_publications TO veymont_content;
GRANT INSERT (id,user_id,data) ON public.member_projects TO veymont_content;
GRANT UPDATE (data,version,updated_at) ON public.member_projects TO veymont_content;
GRANT INSERT (user_id,publication_id) ON public.member_saved_publications TO veymont_content;
COMMIT;
