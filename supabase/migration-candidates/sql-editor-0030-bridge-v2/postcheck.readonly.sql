-- Independent request after COMMIT; no proof refresh, business call or mutation.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
WITH expected AS (
 SELECT regexp_replace(replace(lower('agency_id = nullif(current_setting(''contratpro.billing_agency'',true),'''')::uuid OR current_setting(''contratpro.billing_internal'',true)=''true'''),'::text',''),'[[:space:]()]','','g') AS audit_scope
), checks AS (
 SELECT
 current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('server_version_num')='170011' AND current_setting('transaction_read_only')='on' AS binding_matches,
 ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version)=
 ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000']::text[] AS history_exact_0000_0030,
 NOT has_schema_privilege('contratpro_billing_writer','auth','USAGE') AS auth_schema_not_delegated,
 NOT has_schema_privilege('contratpro_billing_writer','auth','CREATE') AND NOT has_schema_privilege('contratpro_billing_writer','auth','USAGE WITH GRANT OPTION') AS writer_auth_create_absent,
 has_function_privilege('contratpro_billing_writer','auth.uid()','EXECUTE') AND has_function_privilege('contratpro_billing_writer','auth.jwt()','EXECUTE') AS auth_helper_execute,
 NOT has_table_privilege('contratpro_billing_writer','auth.users','SELECT') AND NOT has_table_privilege('contratpro_billing_writer','auth.sessions','SELECT') AS no_auth_table_read_grant,
 EXISTS(SELECT FROM pg_roles WHERE rolname='contratpro_billing_writer' AND NOT rolcanlogin AND NOT rolsuper AND NOT rolbypassrls) AS writer_restricted,
 EXISTS(SELECT FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure AND proowner='contratpro_billing_writer'::regrole AND NOT prosecdef
 AND strpos(prosrc,'app_private.platform_email_authorized()')>0 AND strpos(prosrc,'s.subject=app_private.provisioning_subject()')>0 AND strpos(prosrc,'MFA required')=0) AS email_policy_retained,
 has_function_privilege('contratpro_billing_writer','app_private.platform_email_authorized()','EXECUTE') AS email_guard_execute,
 EXISTS(SELECT FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure AND strpos(prosrc,'app_private.provisioning_subject()')>0 AND prosrc !~ 'auth[[:space:]]*\.[[:space:]]*(uid|jwt)[[:space:]]*\(') AS billing_uses_bridge,
 has_function_privilege('contratpro_billing_writer','app_private.provisioning_subject()','EXECUTE')
 AND NOT has_function_privilege('contratpro_billing_writer','app_private.provisioning_subject()','EXECUTE WITH GRANT OPTION')
 AND NOT has_function_privilege('authenticated','app_private.provisioning_subject()','EXECUTE')
 AND NOT has_function_privilege('anon','app_private.provisioning_subject()','EXECUTE')
 AND NOT has_function_privilege('service_role','app_private.provisioning_subject()','EXECUTE')
 AND EXISTS(SELECT FROM pg_proc WHERE oid='app_private.provisioning_subject()'::regprocedure AND proowner='postgres'::regrole AND prosecdef
 AND cardinality(proconfig)=2 AND replace(proconfig[1],' ','')='search_path=pg_catalog,pg_temp' AND proconfig[2]='row_security=on') AS bridge_internal_only,
 NOT EXISTS(SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE p.proowner='contratpro_billing_writer'::regrole
 AND ((n.nspname='app_private' AND p.proname LIKE 'billing_%') OR (n.nspname='public' AND p.proname LIKE 'contratpro_billing_%'))
 AND p.prosrc ~ 'auth[[:space:]]*\.[[:space:]]*(uid|jwt)[[:space:]]*\(')
 AND has_function_privilege('contratpro_rental_writer','app_private.receipt_auth_uid()','EXECUTE')
 AND has_function_privilege('contratpro_rental_writer','app_private.canonical_auth_user()','EXECUTE')
 AND EXISTS(SELECT FROM pg_proc WHERE oid='app_private.receipt_auth_uid()'::regprocedure AND proowner='postgres'::regrole AND prosecdef)
 AND EXISTS(SELECT FROM pg_proc WHERE oid='app_private.canonical_auth_user()'::regprocedure AND NOT prosecdef AND strpos(prosrc,'app_private.receipt_auth_uid()')>0 AND prosrc !~ 'auth[[:space:]]*\.[[:space:]]*(uid|jwt)[[:space:]]*\(') AS billing_dependency_bridges_ready,
 has_schema_privilege('postgres','auth','USAGE') AND (SELECT count(*) FROM pg_proc WHERE oid IN(
 'app_private.platform_email_authorized()'::regprocedure,'app_private.platform_email_eligible(uuid)'::regprocedure,
 'public.contratpro_platform_email_status()'::regprocedure,'public.contratpro_platform_email_revoke()'::regprocedure)
 AND proowner='postgres'::regrole AND prosecdef)=4 AS email_auth_calls_have_own_authority,
 EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_billing_platform(text,jsonb)'::regprocedure AND proowner='contratpro_billing_writer'::regrole AND prosecdef) AND
 EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_billing_platform_before_a4(text,jsonb)'::regprocedure AND proowner='contratpro_billing_writer'::regrole AND prosecdef
 AND strpos(prosrc,'set_config(''contratpro.billing_internal'',''true'',true)')>0 AND strpos(prosrc,'INSERT INTO app_private.billing_audit')>0) AS rpc_writer_and_internal_scope,
 has_function_privilege('authenticated','public.contratpro_billing_platform(text,jsonb)','EXECUTE') AND NOT has_function_privilege('anon','public.contratpro_billing_platform(text,jsonb)','EXECUTE') AS rpc_acl_correct,
 EXISTS(SELECT FROM pg_class WHERE oid='app_private.billing_audit'::regclass AND relrowsecurity AND relforcerowsecurity)
 AND (SELECT count(*) FROM pg_policy WHERE polrelid='app_private.billing_audit'::regclass)=1
 AND EXISTS(SELECT FROM pg_policy p WHERE p.polrelid='app_private.billing_audit'::regclass AND polname='billing_scope' AND polcmd='*' AND polpermissive AND polroles=ARRAY['contratpro_billing_writer'::regrole::oid]
 AND regexp_replace(replace(lower(pg_get_expr(p.polqual,p.polrelid)),'::text',''),'[[:space:]()]','','g')=(SELECT audit_scope FROM expected)
 AND regexp_replace(replace(lower(pg_get_expr(p.polwithcheck,p.polrelid)),'::text',''),'[[:space:]()]','','g')=(SELECT audit_scope FROM expected)) AS audit_internal_policy,
 has_table_privilege('contratpro_billing_writer','app_private.billing_audit','INSERT') AND has_table_privilege('contratpro_billing_writer','app_private.billing_audit','SELECT') AS audit_table_privileges,
 (SELECT count(*) FROM auth.users)=4 AS auth_users_preserved,
 (SELECT count(*) FROM app_private.billing_admin_subjects m JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active')=1 AS active_admin_mapping_preserved,
 NOT EXISTS(SELECT FROM app_private.billing_plans WHERE plan_key='contratpro_dev_acceptance_v1') AND
 NOT EXISTS(SELECT FROM app_private.billing_receipts WHERE scope LIKE 'platform:%:catalog' AND input->'plan'->>'plan_key'='contratpro_dev_acceptance_v1') AS catalogue_not_replayed,
 (SELECT count(*) FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active')=1 AND
 NOT EXISTS(SELECT FROM app_private.billing_subscriptions s JOIN tenancy.agencies a ON a.id=s.agency_id WHERE a.name='ContratPro E2 TEST 01') AND
 NOT EXISTS(SELECT FROM app_private.billing_trial_history s JOIN tenancy.agencies a ON a.id=s.agency_id WHERE a.name='ContratPro E2 TEST 01') AS no_subscription_or_trial,
 NOT EXISTS(SELECT FROM app_private.a1_gateway_key) AND NOT EXISTS(SELECT FROM app_private.document_renderer_key)
 AND NOT EXISTS(SELECT FROM app_private.signing_gateway_key) AND NOT EXISTS(SELECT FROM app_private.delivery_gateway_key)
 AND NOT EXISTS(SELECT FROM app_private.sheets_gateway_key) AND NOT EXISTS(SELECT FROM app_private.billing_gateway_key)
 AND NOT EXISTS(SELECT FROM app_private.maintenance_key) AS gateways_untouched
)
SELECT jsonb_build_object('status',CASE WHEN (SELECT bool_and(value='true'::jsonb) FROM jsonb_each(to_jsonb(c)))
 THEN '0030_BRIDGE_POSTCHECK_PASSED_PROVISION_NOT_REPLAYED' ELSE '0030_BRIDGE_POSTCHECK_REVIEW_REQUIRED_NO_RETRY' END,
 'passed',(SELECT bool_and(value='true'::jsonb) FROM jsonb_each(to_jsonb(c))),
 'checks',to_jsonb(c),'history_rows',(SELECT count(*) FROM supabase_migrations.schema_migrations),
 'real_catalogue_rpc_accepted',false,'trial_started',false) AS postcheck FROM checks c;
ROLLBACK;
