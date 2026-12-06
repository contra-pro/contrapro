-- Prepared independent postcheck only. No RPC, refresh, secret value, account row or routine body.
-- Owner must select exact development project gllsiklbvqpxzucvkehw first.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
WITH binding AS MATERIALIZED (
 SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
  AND current_setting('transaction_read_only')='on' AS ok
), named AS MATERIALIZED (
 SELECT a.id,a.created_by_user_id FROM tenancy.agencies a CROSS JOIN binding b
 WHERE b.ok AND a.name='ContratPro E2 TEST 01' AND a.state='active'
), target AS MATERIALIZED (
 SELECT id,created_by_user_id FROM named WHERE (SELECT count(*) FROM named)=1
), member AS MATERIALIZED (
 SELECT m.id,m.agency_id FROM tenancy.memberships m JOIN target t
  ON t.id=m.agency_id AND t.created_by_user_id=m.user_id WHERE m.state='active'
), grants AS MATERIALIZED (
 SELECT DISTINCT p.permission_key FROM member m JOIN tenancy.membership_roles mr
  ON mr.agency_id=m.agency_id AND mr.membership_id=m.id
 JOIN tenancy.role_permissions p ON p.agency_id=mr.agency_id AND p.role_id=mr.role_id
), expected_permissions(key) AS (VALUES ('billing.view'),('billing.manage'),('contracts.deliver'),('sheets.view'),('sheets.manage')),
subscription AS MATERIALIZED (
 SELECT s.state,s.period_start,s.period_end,s.trial_end,s.suspended,p.plan_key,p.version,p.amount_minor,p.features,p.limits
 FROM target t JOIN app_private.billing_subscriptions s ON s.agency_id=t.id
 JOIN app_private.billing_plans p ON p.id=s.plan_id
), gateways(name,present) AS (
 SELECT 'a1',EXISTS(SELECT FROM app_private.a1_gateway_key WHERE singleton)
 UNION ALL SELECT 'renderer',EXISTS(SELECT FROM app_private.document_renderer_key WHERE singleton)
 UNION ALL SELECT 'signing',EXISTS(SELECT FROM app_private.signing_gateway_key WHERE singleton)
 UNION ALL SELECT 'delivery',EXISTS(SELECT FROM app_private.delivery_gateway_key WHERE singleton)
 UNION ALL SELECT 'sheets',EXISTS(SELECT FROM app_private.sheets_gateway_key WHERE singleton)
 UNION ALL SELECT 'billing',EXISTS(SELECT FROM app_private.billing_gateway_key WHERE singleton)
 UNION ALL SELECT 'maintenance',EXISTS(SELECT FROM app_private.maintenance_key WHERE singleton)
)
SELECT jsonb_build_object(
 'status','POST_SETUP_READONLY_REVIEW_REQUIRED',
 'binding_matches',(SELECT ok FROM binding),'active_agency_count',(SELECT count(*) FROM named),
 'active_creator_membership_count',(SELECT count(*) FROM member),
 'owner_preserved',EXISTS(SELECT FROM member m JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id WHERE r.key='owner'),
 'manage_preserved',EXISTS(SELECT FROM grants WHERE permission_key='agency.manage'),
 'expected_explicit_permissions_present',NOT EXISTS(SELECT FROM expected_permissions p WHERE NOT EXISTS(SELECT FROM grants g WHERE g.permission_key=p.key)),
 'subscription_count',(SELECT count(*) FROM subscription),
 'technical_plan_matches',(SELECT plan_key='contratpro_dev_acceptance_v1' AND version=1 AND amount_minor=0 FROM subscription),
 'trial_active',(SELECT state='trialing' AND NOT suspended AND trial_end>statement_timestamp() FROM subscription),
 'trial_duration_matches',(SELECT trial_end=period_end AND period_end-period_start=interval '14 days' FROM subscription),
 'finite_limits_match',(SELECT limits='{"contracts":"50","vehicles":"20","team":"6","templates":"12","documents":"200","signatures":"100","email":"50","sheets":"1","storage":"268435456"}'::jsonb FROM subscription),
 'features_match',(SELECT CASE WHEN jsonb_typeof(features)='array' THEN features @> '["contracts","vehicles","team","templates","documents","signatures","email","sheets","storage"]'::jsonb AND jsonb_array_length(features)=9 ELSE false END FROM subscription),
 'gateways',(SELECT jsonb_agg(jsonb_build_object('name',name,'present',present) ORDER BY name) FROM gateways),
 'enabled_founder_signer_count',(SELECT count(*) FROM member m JOIN app_private.agency_signers s ON s.agency_id=m.agency_id AND s.membership_id=m.id WHERE s.enabled),
 'explicit_sign_permission',EXISTS(SELECT FROM grants WHERE permission_key='contracts.sign'),
 'gateway_value_match','PRIVATE_PARAMETERIZED_PROBE_REQUIRED_NOT_SHOWN',
 'jwt_rls_and_business_acceptance','NOT_ESTABLISHED_BY_ADMIN_METADATA'
) AS post_setup;
ROLLBACK;
