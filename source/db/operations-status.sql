-- Read-only, aggregate operator diagnostics. Run only against the selected
-- private environment with an owner-approved read-only monitoring login.
BEGIN READ ONLY;
SET LOCAL statement_timeout = '10s';
SELECT status, count(*) AS applications,
  count(*) FILTER (WHERE retention_at <= now()) AS past_review_retention
  FROM public.applications GROUP BY status ORDER BY status;
SELECT status, count(*) AS subscriptions,
  count(*) FILTER (WHERE access_until <= now()) AS past_paid_period,
  count(*) FILTER (WHERE reconciled_at IS NULL OR reconciled_at <= now()-interval '5 minutes') AS needs_access_time_reconciliation
  FROM public.subscriptions GROUP BY status ORDER BY status;
SELECT status, count(*) AS messages, min(created_at) AS oldest,
  count(*) FILTER (WHERE status='queued' AND expires_at<=now()) AS expired_pending_retirement
  FROM public.email_outbox GROUP BY status ORDER BY status;
SELECT count(*) AS open_reports, min(created_at) AS oldest_open_report
  FROM public.member_reports WHERE status='open';
SELECT p.kind, count(*) AS published, count(*) FILTER (WHERE r.expires_at<=now()) AS expired
  FROM public.publications p JOIN public.publication_revisions r ON r.id=p.published_revision_id
  GROUP BY p.kind ORDER BY p.kind;
COMMIT;
