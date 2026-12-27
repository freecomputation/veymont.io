-- Owner-reviewed provisioning, NOT an application migration or startup script.
-- Run once after schema migration in a dedicated Veymont database.
-- Existing role names deliberately cause an error: review rather than silently
-- modifying a role that might already be used elsewhere.
BEGIN;
CREATE ROLE veymont_runtime NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB
  NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO veymont_runtime;

GRANT SELECT ON public.users TO veymont_runtime;
GRANT INSERT (clerk_subject, email, email_verified) ON public.users TO veymont_runtime;
GRANT UPDATE (email, email_verified, updated_at) ON public.users TO veymont_runtime;

GRANT SELECT ON public.applications TO veymont_runtime;
GRANT INSERT (user_id, email, full_name, background, interests, contribution, privacy_version)
  ON public.applications TO veymont_runtime;
GRANT UPDATE (status, reason, reviewer_id, reviewed_at, accepted_at)
  ON public.applications TO veymont_runtime;

GRANT SELECT ON public.invitations TO veymont_runtime;
GRANT INSERT (application_id, user_id, target_email, token_hash, issuer_id, expires_at)
  ON public.invitations TO veymont_runtime;
GRANT UPDATE (accepted_at, revoked_at) ON public.invitations TO veymont_runtime;

GRANT SELECT ON public.subscriptions TO veymont_runtime;
GRANT INSERT (actor_id, action, target_id, request_id) ON public.audit_events TO veymont_runtime;
GRANT SELECT ON public.rate_limits TO veymont_runtime;
GRANT INSERT (key, attempts, window_start) ON public.rate_limits TO veymont_runtime;
GRANT UPDATE (attempts, window_start) ON public.rate_limits TO veymont_runtime;
GRANT INSERT (id,event_key,kind,user_id,target_id,payload) ON public.email_outbox TO veymont_runtime;
COMMIT;

-- Provision a separate LOGIN with a generated secret outside Git. It must not
-- own this database, any table, or any schema; give it only this group's grants.
-- The login must inherit this role and must NOT inherit the owner/migration role.
-- Do not grant broad default table privileges to this role.
-- Run pnpm db:check-runtime with that login before enabling authentication.
