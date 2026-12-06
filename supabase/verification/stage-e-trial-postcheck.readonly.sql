-- Independent readback for one trial request on ContratPro E2 TEST 01 only.
-- SQL Editor project gllsiklbvqpxzucvkehw. No UUIDs, receipt bodies or billing profile data are returned.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;
SET LOCAL TIME ZONE 'UTC';

WITH binding AS (
  SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
    AND current_setting('transaction_read_only')='on' AS ok
), named AS MATERIALIZED (
  SELECT a.id,a.created_by_user_id,a.state FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.ok AND a.name='ContratPro E2 TEST 01'
), agency AS MATERIALIZED (
  SELECT * FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), founder AS MATERIALIZED (
  SELECT m.id,m.agency_id FROM agency a JOIN tenancy.memberships m ON m.agency_id=a.id
    AND m.user_id=a.created_by_user_id AND m.state='active'
  JOIN identity.users u ON u.id=m.user_id AND u.state='active'
), plan AS MATERIALIZED (
  SELECT p.id,p.version,p.amount_minor,p.currency,p.trial_days,p.archived,p.interval,p.features,p.limits
  FROM app_private.billing_plans p WHERE p.plan_key='contratpro_dev_acceptance_v1' AND p.version=1
), sub AS MATERIALIZED (
  SELECT s.* FROM agency a JOIN app_private.billing_subscriptions s ON s.agency_id=a.id
), trial AS MATERIALIZED (
  SELECT t.* FROM agency a JOIN app_private.billing_trial_history t ON t.agency_id=a.id
), trial_audits AS MATERIALIZED (
  SELECT e.actor,e.detail FROM agency a JOIN app_private.billing_audit e ON e.agency_id=a.id
  WHERE e.action='agency.trial'
), trial_receipts AS MATERIALIZED (
  SELECT r.scope,r.input,r.result FROM agency a JOIN app_private.billing_receipts r
    ON r.scope LIKE 'agency:'||a.id::text||':%:trial'
), counts AS (
  SELECT (SELECT count(*) FROM sub) AS subscriptions,(SELECT count(*) FROM trial) AS trial_history_rows,
    (SELECT count(*) FROM trial_receipts) AS trial_receipts,(SELECT count(*) FROM trial_audits) AS trial_audits,
    (SELECT count(*) FROM agency a JOIN app_private.billing_payments p ON p.agency_id=a.id) AS payments
), checks AS (
  SELECT b.ok AS binding_matches,
    (SELECT count(*) FROM agency)=1 AND (SELECT count(*) FROM founder)=1 AS target_and_founder_match,
    (SELECT count(*) FROM plan)=1 AND EXISTS(SELECT FROM plan WHERE NOT archived AND amount_minor=0
      AND currency='MAD' AND trial_days=14 AND interval='month'
      AND limits='{"contracts":"50","vehicles":"20","team":"6","templates":"12","documents":"200","signatures":"100","email":"50","sheets":"1","storage":"268435456"}'::jsonb
      AND CASE WHEN jsonb_typeof(features)='array' THEN jsonb_array_length(features)=9
        AND features @> '["contracts","vehicles","team","templates","documents","signatures","email","sheets","storage"]'::jsonb ELSE false END) AS plan_and_finite_quotas_match,
    c.subscriptions=1 AND EXISTS(SELECT FROM sub s JOIN plan p ON p.id=s.plan_id
      WHERE s.state='trialing' AND s.revision=1 AND NOT s.cancel_at_end AND NOT s.suspended AND s.pending_plan IS NULL
        AND s.period_start<=statement_timestamp() AND s.trial_end>statement_timestamp()
        AND s.trial_end=s.period_end AND s.period_end-s.period_start=interval '14 days') AS single_trialing_subscription,
    c.trial_history_rows=1 AND EXISTS(SELECT FROM trial t JOIN sub s ON s.agency_id=t.agency_id AND s.plan_id=t.plan_id
      WHERE t.started_at<=s.period_start) AS single_matching_trial_history,
    c.trial_audits=1 AND EXISTS(SELECT FROM trial_audits e JOIN founder f ON f.id=e.actor
      JOIN plan p ON e.detail->>'planId'=p.id::text) AS single_founder_trial_audit,
    c.trial_receipts=1 AND EXISTS(SELECT FROM trial_receipts r JOIN founder f
      ON r.scope='agency:'||f.agency_id::text||':'||f.id::text||':trial'
      JOIN sub s ON s.agency_id=f.agency_id JOIN plan p ON p.id=s.plan_id
      WHERE r.input->>'planId'=p.id::text AND r.result->'subscription'->>'agency_id'=f.agency_id::text
        AND r.result->'subscription'->>'plan_id'=p.id::text AND r.result->'subscription'->>'state'='trialing'
        AND (r.result->'subscription'->>'trial_end')::timestamptz=s.trial_end) AS single_matching_receipt,
    c.payments=0 AS no_payment
  FROM binding b CROSS JOIN counts c
), verdict AS (
  SELECT j AS checks,NOT EXISTS(SELECT FROM jsonb_each(j) WHERE value IS DISTINCT FROM 'true'::jsonb) AS passed
  FROM (SELECT to_jsonb(c) AS j FROM checks c) q
)
SELECT jsonb_build_object('status',CASE
    WHEN v.passed THEN 'E2_TRIAL_POSTCHECK_PASSED'
    WHEN v.checks->'target_and_founder_match'='true'::jsonb AND v.checks->'plan_and_finite_quotas_match'='true'::jsonb
      AND n.subscriptions=0 AND n.trial_history_rows=0 AND n.trial_audits=0 AND n.trial_receipts=0 AND n.payments=0
      THEN 'E2_TRIAL_NO_COMMIT_OBSERVED_NO_RETRY'
    ELSE 'E2_TRIAL_RECONCILE_NO_RETRY' END,
  'passed',v.passed,'checks',v.checks,'counts',to_jsonb(n),
  'state',(SELECT state FROM sub),'period_start_utc',(SELECT period_start FROM sub),'trial_end_utc',(SELECT trial_end FROM sub))
AS e2_trial_postcheck FROM verdict v CROSS JOIN counts n;

ROLLBACK;
