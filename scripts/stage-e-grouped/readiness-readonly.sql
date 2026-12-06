-- PREPARED ONLY. Owner approval required before executing this single supplemental snapshot.
-- First select gllsiklbvqpxzucvkehw in Dashboard. SQL cannot attest the Dashboard project reference.
-- No routines are invoked, no secret column is selected, no Auth row/PII is emitted.
-- This admin metadata is NOT end-user JWT/RLS acceptance or proof that local/DB keys match.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH binding AS MATERIALIZED (
 SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
  AND current_setting('transaction_read_only')='on' AS ok
), named AS MATERIALIZED (
 SELECT id,created_by_user_id FROM tenancy.agencies CROSS JOIN binding
 WHERE binding.ok AND name='ContratPro E2 TEST 01' AND state='active'
), target AS MATERIALIZED (SELECT id,created_by_user_id FROM named WHERE (SELECT count(*) FROM named)=1)
SELECT (SELECT ok FROM binding) AS sql_editor_binding_matches,
 (SELECT count(*) FROM named) AS matching_active_agencies,
 (SELECT count(*) FROM target t JOIN app_private.billing_subscriptions s ON s.agency_id=t.id) AS subscription_count,
 (SELECT s.state FROM target t JOIN app_private.billing_subscriptions s ON s.agency_id=t.id) AS subscription_state,
 (SELECT s.suspended FROM target t JOIN app_private.billing_subscriptions s ON s.agency_id=t.id) AS suspended,
 (SELECT s.period_end>statement_timestamp() FROM target t JOIN app_private.billing_subscriptions s ON s.agency_id=t.id) AS period_end_future,
 (SELECT s.trial_end>statement_timestamp() FROM target t JOIN app_private.billing_subscriptions s ON s.agency_id=t.id) AS trial_end_future,
 (SELECT s.grace_end>statement_timestamp() FROM target t JOIN app_private.billing_subscriptions s ON s.agency_id=t.id) AS grace_end_future,
 (SELECT p.features FROM target t JOIN app_private.billing_subscriptions s ON s.agency_id=t.id
   JOIN app_private.billing_plans p ON p.id=s.plan_id) AS technical_plan_features,
 (SELECT p.limits FROM target t JOIN app_private.billing_subscriptions s ON s.agency_id=t.id
   JOIN app_private.billing_plans p ON p.id=s.plan_id) AS technical_plan_limits,
 COALESCE((SELECT jsonb_agg(permission_key ORDER BY permission_key) FROM (
  SELECT DISTINCT rp.permission_key FROM target t JOIN tenancy.memberships m ON m.agency_id=t.id
   AND m.user_id=t.created_by_user_id AND m.state='active'
  JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id
  JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id
  ORDER BY rp.permission_key LIMIT 64
 ) p),'[]'::jsonb) AS creator_explicit_permissions;

-- Existence of a singleton is not cryptographic binding verification. Never export its secret/hash.
SELECT 'a1' AS gateway, EXISTS(SELECT FROM app_private.a1_gateway_key WHERE singleton) AS configured
UNION ALL SELECT 'renderer',EXISTS(SELECT FROM app_private.document_renderer_key WHERE singleton)
UNION ALL SELECT 'signing',EXISTS(SELECT FROM app_private.signing_gateway_key WHERE singleton)
UNION ALL SELECT 'delivery',EXISTS(SELECT FROM app_private.delivery_gateway_key WHERE singleton)
UNION ALL SELECT 'sheets',EXISTS(SELECT FROM app_private.sheets_gateway_key WHERE singleton)
UNION ALL SELECT 'billing',EXISTS(SELECT FROM app_private.billing_gateway_key WHERE singleton)
UNION ALL SELECT 'maintenance',EXISTS(SELECT FROM app_private.maintenance_key WHERE singleton);

WITH wanted(name) AS (VALUES
 ('contratpro_clients_permissions'),('contratpro_vehicles_permissions'),('contratpro_rental_capabilities'),
 ('contratpro_documents'),('contratpro_document_object_access'),('contratpro_a1'),
 ('contratpro_signing_agency'),('contratpro_signing_public'),('contratpro_delivery_agency'),
 ('contratpro_sheets_agency'),('contratpro_billing_agency'),('contratpro_archive'),('contratpro_navigation'))
SELECT w.name, p.oid IS NOT NULL AS exists, pg_get_userbyid(p.proowner) AS owner,
 p.prosecdef AS security_definer, p.provolatile AS volatility,
 p.proconfig @> ARRAY['row_security=on']::text[] AS explicit_row_security_on,
 has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute,
 has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute
FROM wanted w LEFT JOIN pg_proc p ON p.proname=w.name AND p.pronamespace='public'::regnamespace
ORDER BY w.name,p.oid LIMIT 40;

WITH wanted(name) AS (VALUES ('tenancy.agencies'),('tenancy.memberships'),('tenancy.vehicles'),
 ('tenancy.rental_contracts'),('app_private.contract_templates'),('app_private.signing_sessions'),
 ('app_private.delivery_jobs'),('app_private.sheets_connections'),('app_private.billing_subscriptions'),
 ('app_private.agency_signers'),('storage.objects'))
SELECT w.name,c.oid IS NOT NULL AS exists,pg_get_userbyid(c.relowner) AS owner,
 c.relrowsecurity AS rls,c.relforcerowsecurity AS force_rls,
 (SELECT count(*) FROM pg_policy x WHERE x.polrelid=c.oid) AS policy_count
FROM wanted w LEFT JOIN pg_class c ON c.oid=to_regclass(w.name) ORDER BY w.name;

SELECT count(*) AS contract_document_bucket_count,
 COALESCE(bool_and(NOT public),false) AS bucket_private
FROM storage.buckets WHERE id='contract-documents';
ROLLBACK;
