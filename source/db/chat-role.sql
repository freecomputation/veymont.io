-- Separate owner-reviewed community role after migration 0005.
-- Create a distinct SQL LOGIN; never use Neon console-created administrator roles.
CREATE ROLE veymont_chat NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO veymont_chat;
GRANT SELECT (id,role,email_verified,suspended) ON public.users TO veymont_chat;
GRANT SELECT (user_id,status,accepted_at) ON public.applications TO veymont_chat;
GRANT SELECT (user_id,status,access_until,reconciled_at) ON public.subscriptions TO veymont_chat;
GRANT INSERT (actor_id,action,target_id,request_id) ON public.audit_events TO veymont_chat;
GRANT SELECT ON public.rate_limits TO veymont_chat;
GRANT INSERT (key,attempts,window_start) ON public.rate_limits TO veymont_chat;
GRANT UPDATE (attempts,window_start) ON public.rate_limits TO veymont_chat;
GRANT SELECT ON public.chat_profiles,public.chat_threads,public.chat_messages,public.chat_blocks,public.chat_reports,public.mentor_profiles,public.mentor_requests TO veymont_chat;
GRANT INSERT (user_id,display_name,dm_enabled,consent_version,consented_at) ON public.chat_profiles TO veymont_chat;
GRANT UPDATE (display_name,dm_enabled,muted,consent_version,consented_at,updated_at) ON public.chat_profiles TO veymont_chat;
GRANT INSERT (member_a,member_b) ON public.chat_threads TO veymont_chat;
GRANT INSERT (thread_id,author_id,client_id,body) ON public.chat_messages TO veymont_chat;
GRANT UPDATE (body,removed_at,removed_by) ON public.chat_messages TO veymont_chat;
GRANT INSERT (blocker_id,blocked_id) ON public.chat_blocks TO veymont_chat;
GRANT UPDATE (active) ON public.chat_blocks TO veymont_chat;
GRANT INSERT (message_id,reporter_id,reason,detail) ON public.chat_reports TO veymont_chat;
GRANT UPDATE (status,reviewer_id,resolution,resolved_at) ON public.chat_reports TO veymont_chat;
GRANT INSERT (user_id,focus,headline,experience,helps_with,capacity,listed,consented_at) ON public.mentor_profiles TO veymont_chat;
GRANT UPDATE (focus,headline,experience,helps_with,capacity,listed,consented_at,updated_at) ON public.mentor_profiles TO veymont_chat;
GRANT INSERT (mentor_id,mentee_id,goal,context) ON public.mentor_requests TO veymont_chat;
GRANT UPDATE (status,next_step,thread_id,updated_at) ON public.mentor_requests TO veymont_chat;
