-- Owner-reviewed provisioning after migration 0002, not application startup.
-- Use a separate generated LOGIN that inherits ONLY this role. Do not grant this
-- role to the admissions runtime login or grant database/schema ownership.
BEGIN;
CREATE ROLE veymont_billing NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB
  NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO veymont_billing;
GRANT SELECT ON public.users, public.applications, public.subscriptions,
  public.billing_checkouts, public.billing_events, public.rate_limits TO veymont_billing;
GRANT INSERT (user_id) ON public.subscriptions TO veymont_billing;
GRANT UPDATE (provider_customer_id, provider_subscription_id, status, access_until, cancel_at_period_end, reconciled_at)
  ON public.subscriptions TO veymont_billing;
GRANT INSERT (user_id, plan, price_id, terms_version, expires_at) ON public.billing_checkouts TO veymont_billing;
GRANT UPDATE (provider_session_id, closed_at) ON public.billing_checkouts TO veymont_billing;
GRANT INSERT (id, type) ON public.billing_events TO veymont_billing;
GRANT INSERT (actor_id, action, target_id, request_id) ON public.audit_events TO veymont_billing;
GRANT INSERT (key, attempts, window_start) ON public.rate_limits TO veymont_billing;
GRANT UPDATE (attempts, window_start) ON public.rate_limits TO veymont_billing;
COMMIT;
