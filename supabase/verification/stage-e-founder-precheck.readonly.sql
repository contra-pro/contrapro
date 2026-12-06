-- Current development checkpoint after 0029. Historical hybrid V1 is unchanged.
-- Select gllsiklbvqpxzucvkehw in Dashboard; no UUID/secret replacement is required.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
WITH named AS MATERIALIZED (
 SELECT id,created_by_user_id FROM tenancy.agencies
 WHERE name='ContratPro E2 TEST 01' AND state='active'
), target AS MATERIALIZED (
 SELECT * FROM named WHERE (SELECT count(*) FROM named)=1
), member AS MATERIALIZED (
 SELECT m.id,m.agency_id FROM tenancy.memberships m
 JOIN target a ON a.id=m.agency_id AND a.created_by_user_id=m.user_id
 JOIN identity.users u ON u.id=m.user_id AND u.state='active'
 WHERE m.state='active' AND (SELECT count(*) FROM identity.supabase_users l WHERE l.user_id=u.id)=1
), authority AS MATERIALIZED (
 SELECT m.subject FROM app_private.billing_admin_subjects m
 JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active'
 WHERE app_private.platform_email_eligible(m.subject)
), checks AS MATERIALIZED (
 SELECT
 current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
 AND current_setting('server_version_num')='170011'
 AND current_setting('transaction_read_only')='on' AS binding_matches,
 ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version)=
 ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900']::text[] AS history_exact_0000_0029,
 (SELECT count(*) FROM named)=1 AND (SELECT count(*) FROM member)=1 AS target_resolved,
 (SELECT count(*) FROM tenancy.memberships m JOIN target a ON m.agency_id=a.id)=1 AS sole_membership,
 (SELECT count(*) FROM member m JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id)=1 AS sole_owner_role,
 EXISTS(SELECT FROM member m JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id
 JOIN tenancy.roles r ON r.id=mr.role_id AND r.agency_id=mr.agency_id
 JOIN tenancy.role_permissions p ON p.role_id=r.id AND p.agency_id=r.agency_id
 WHERE r.key='owner' AND p.permission_key='agency.manage') AS owner_manage_preserved,
 NOT EXISTS(SELECT FROM app_private.billing_subscriptions s JOIN target a ON a.id=s.agency_id)
 AND NOT EXISTS(SELECT FROM app_private.billing_trial_history h JOIN target a ON a.id=h.agency_id) AS no_subscription_or_trial,
 NOT EXISTS(SELECT FROM tenancy.roles r WHERE r.id='e1000000-0000-4000-8000-000000000001'::uuid
 OR (r.agency_id IN(SELECT id FROM target) AND r.key='dev_acceptance_operator_v1')) AS additive_role_absent,
 (SELECT count(*) FROM tenancy.permissions WHERE key=ANY(ARRAY['billing.view','billing.manage','contracts.deliver','sheets.view','sheets.manage']))=5 AS permission_keys_present,
 (SELECT count(*) FROM authority)=1 AND (SELECT count(*) FROM app_private.billing_admin_subjects)=1
 AND (SELECT count(*) FROM platform.admin_identities)=1 AS one_independent_platform_admin,
 EXISTS(SELECT FROM authority a JOIN app_private.platform_email_sessions p ON p.subject=a.subject
 JOIN auth.sessions s ON s.id=p.final_session AND s.user_id=p.subject
 JOIN auth.users u ON u.id=p.subject
 WHERE p.state='verified' AND p.proof_expires_at>clock_timestamp()
 AND (s.not_after IS NULL OR s.not_after>clock_timestamp())
 AND p.email_binding=encode(sha256(convert_to(lower(u.email),'UTF8')),'hex')) AS admin_email_proof_fresh
)
SELECT jsonb_build_object(
 'status','CURRENT_PROVISION_READINESS_REVIEW_REQUIRED',
 'checks',to_jsonb(c),
 'ready_for_founder_bootstrap',binding_matches AND history_exact_0000_0029 AND target_resolved
 AND sole_membership AND sole_owner_role AND owner_manage_preserved AND no_subscription_or_trial
 AND additive_role_absent AND permission_keys_present AND one_independent_platform_admin AND admin_email_proof_fresh,
 'catalogue',jsonb_build_object(
  'all_plan_count',(SELECT count(*) FROM app_private.billing_plans),
  'technical_plan_count',(SELECT count(*) FROM app_private.billing_plans WHERE plan_key='contratpro_dev_acceptance_v1' AND version=1)),
 'target_subscription_count',(SELECT count(*) FROM app_private.billing_subscriptions s JOIN target a ON a.id=s.agency_id),
 'target_trial_history_count',(SELECT count(*) FROM app_private.billing_trial_history h JOIN target a ON a.id=h.agency_id),
 'enabled_agency_signer_count',(SELECT count(*) FROM app_private.agency_signers s JOIN target a ON a.id=s.agency_id WHERE s.enabled),
 'gateway_row_counts',jsonb_build_object(
  'a1',(SELECT count(*) FROM app_private.a1_gateway_key),
  'renderer',(SELECT count(*) FROM app_private.document_renderer_key),
  'signing',(SELECT count(*) FROM app_private.signing_gateway_key),
  'delivery',(SELECT count(*) FROM app_private.delivery_gateway_key),
  'sheets',(SELECT count(*) FROM app_private.sheets_gateway_key),
  'billing',(SELECT count(*) FROM app_private.billing_gateway_key),
  'maintenance',(SELECT count(*) FROM app_private.maintenance_key)),
 'storage',jsonb_build_object('bucket_count',(SELECT count(*) FROM storage.buckets WHERE id='contract-documents'),
  'private',(SELECT count(*)=1 AND bool_and(NOT public) FROM storage.buckets WHERE id='contract-documents')),
 'auth_user_count',(SELECT count(*) FROM auth.users),
 'jwt_rls_acceptance','NOT_ESTABLISHED_BY_SQL_ADMIN_METADATA'
) AS readiness FROM checks c;
ROLLBACK;
