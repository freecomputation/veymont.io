-- Provision with separate owner credentials after migration 0004.
BEGIN;
CREATE ROLE veymont_email NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB
  NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO veymont_email;
GRANT SELECT (id,email,email_verified,suspended,role) ON public.users TO veymont_email;
GRANT SELECT (id,user_id,status,accepted_at) ON public.applications TO veymont_email;
GRANT SELECT (id,user_id,target_email,token_hash,revoked_at,accepted_at,expires_at) ON public.invitations TO veymont_email;
GRANT SELECT ON public.email_outbox TO veymont_email;
GRANT UPDATE (status,attempts,provider_id,payload,next_attempt_at,accepted_at) ON public.email_outbox TO veymont_email;
GRANT INSERT (actor_id,action,target_id,request_id) ON public.audit_events TO veymont_email;
COMMIT;
