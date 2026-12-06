-- Owner-operated only, in Dashboard SQL Editor for gllsiklbvqpxzucvkehw.
-- Metadata/counts only. Does not call a business RPC, impersonate a JWT, or renew proof.
-- One result set; a clean SQL Editor request must execute this entire block.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
WITH expected_functions(signature,caller) AS (VALUES
 ('public.contratpro_billing_platform(text,jsonb)','authenticated'),
 ('public.contratpro_billing_platform_before_a4(text,jsonb)','contratpro_billing_writer'),
 ('app_private.billing_admin()','contratpro_billing_writer'),
 ('app_private.billing_catalog(jsonb)','contratpro_billing_writer'),
 ('app_private.platform_email_authorized()','contratpro_billing_writer'),
 ('app_private.platform_email_eligible(uuid)','postgres'),
 ('auth.uid()','contratpro_billing_writer'),
 ('auth.jwt()','contratpro_billing_writer'),
 ('pg_catalog.gen_random_uuid()','contratpro_billing_writer'),
 ('pg_catalog.pg_advisory_xact_lock(bigint)','contratpro_billing_writer'),
 ('pg_catalog.hashtextextended(text,bigint)','contratpro_billing_writer'),
 ('pg_catalog.set_config(text,text,boolean)','contratpro_billing_writer')
), routines AS MATERIALIZED (
 SELECT e.signature,e.caller,p.*,n.nspname
 FROM expected_functions e LEFT JOIN pg_proc p ON p.oid=to_regprocedure(e.signature)
 LEFT JOIN pg_namespace n ON n.oid=p.pronamespace
), target AS MATERIALIZED (
 SELECT id FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active'
), expected_plan AS (
 SELECT '{"plan_key":"contratpro_dev_acceptance_v1","version":1,"name":"ContratPro — acceptation technique uniquement","description_fr":"Plan synthétique borné de validation, sans offre commerciale ni paiement.","description_ar":"خطة تقنية محدودة للاختبار فقط، دون عرض تجاري أو أداء.","interval":"month","amount_minor":"0","currency":"MAD","trial_days":14,"features":["contracts","vehicles","team","templates","documents","signatures","email","sheets","storage"],"limits":{"contracts":"50","vehicles":"20","team":"6","templates":"12","documents":"200","signatures":"100","email":"50","sheets":"1","storage":"268435456"}}'::jsonb AS value
), plans AS MATERIALIZED (
 SELECT p.*, jsonb_build_object('plan_key',plan_key,'version',version,'name',name,
 'description_fr',description_fr,'description_ar',description_ar,'interval',interval,
 'amount_minor',amount_minor::text,'currency',currency,'trial_days',trial_days,
 'features',features,'limits',limits)=(SELECT value FROM expected_plan) AND NOT archived AS exact
 FROM app_private.billing_plans p WHERE plan_key='contratpro_dev_acceptance_v1'
), receipts AS MATERIALIZED (
 SELECT r.* FROM app_private.billing_receipts r
 WHERE r.scope LIKE 'platform:%:catalog'
 AND r.input->'plan'->>'plan_key'='contratpro_dev_acceptance_v1'
), expected_relations(name,need_insert) AS (VALUES
 ('app_private.billing_admin_subjects',false),('platform.admin_identities',false),
 ('app_private.billing_plans',true),('app_private.billing_receipts',true),
 ('app_private.billing_audit',true)
), relations AS MATERIALIZED (
 SELECT e.*,c.oid,c.relowner,c.relrowsecurity,c.relforcerowsecurity
 FROM expected_relations e LEFT JOIN pg_class c ON c.oid=to_regclass(e.name)
), gateway_counts AS (
 SELECT 'a1' AS gateway,count(*) AS rows FROM app_private.a1_gateway_key UNION ALL
 SELECT 'renderer',count(*) FROM app_private.document_renderer_key UNION ALL
 SELECT 'signing',count(*) FROM app_private.signing_gateway_key UNION ALL
 SELECT 'delivery',count(*) FROM app_private.delivery_gateway_key UNION ALL
 SELECT 'sheets',count(*) FROM app_private.sheets_gateway_key UNION ALL
 SELECT 'billing',count(*) FROM app_private.billing_gateway_key UNION ALL
 SELECT 'maintenance',count(*) FROM app_private.maintenance_key
), states AS (
 SELECT
 (SELECT count(*) FROM plans) AS plan_rows,
 (SELECT count(*) FROM plans WHERE exact) AS exact_plan_rows,
 (SELECT count(*) FROM receipts) AS receipt_rows,
 (SELECT count(*) FROM receipts r JOIN plans p ON r.result->>'id'=p.id::text
   AND r.input->'plan'->>'id'=p.id::text WHERE p.exact) AS matching_receipt_rows,
 (SELECT count(*) FROM app_private.billing_audit a WHERE a.action='platform.catalog'
   AND EXISTS(SELECT FROM receipts r WHERE r.input->>'requestId'=a.detail->>'requestId'
   AND r.scope='platform:'||a.actor::text||':catalog')) AS matching_audit_rows
)
SELECT jsonb_build_object(
 'status','CATALOGUE_FAILURE_READONLY_REVIEW_REQUIRED',
 'binding',jsonb_build_object(
   'sql_editor_database_and_roles_match',current_database()='postgres' AND current_user='postgres' AND session_user='postgres',
   'version_matches',current_setting('server_version_num')='170011',
   'read_only',current_setting('transaction_read_only')='on',
   'history_rows',(SELECT count(*) FROM supabase_migrations.schema_migrations),
   'history_exact_0000_0029',ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version)=
    ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900']::text[]),
 'catalogue',to_jsonb(s)||jsonb_build_object(
   'reconciliation',CASE WHEN plan_rows=0 AND receipt_rows=0 AND matching_audit_rows=0 THEN 'ABSENT_NO_CATALOGUE_COMMIT_OBSERVED'
     WHEN plan_rows=1 AND exact_plan_rows=1 AND receipt_rows=1 AND matching_receipt_rows=1 AND matching_audit_rows=1 THEN 'EXACT_COMMITTED_CATALOGUE_DO_NOT_RECREATE'
     ELSE 'DIVERGENT_OR_INCOMPLETE_STOP_NO_REPLAY' END),
 'preservation',jsonb_build_object(
   'target_count',(SELECT count(*) FROM target),
   'target_subscription_count',(SELECT count(*) FROM app_private.billing_subscriptions WHERE agency_id IN(SELECT id FROM target)),
   'target_trial_count',(SELECT count(*) FROM app_private.billing_trial_history WHERE agency_id IN(SELECT id FROM target)),
   'auth_user_count',(SELECT count(*) FROM auth.users),
   'gateway_counts',(SELECT jsonb_agg(to_jsonb(g) ORDER BY gateway) FROM gateway_counts g)),
 'routines',(SELECT jsonb_agg(jsonb_build_object('signature',r.signature,'caller',r.caller,
   'exists',r.oid IS NOT NULL,'owner',pg_get_userbyid(r.proowner),'security_definer',r.prosecdef,
   'caller_execute',has_function_privilege(r.caller,r.oid,'EXECUTE'),
   'caller_schema_usage',has_schema_privilege(r.caller,r.pronamespace,'USAGE'),
   'authenticated_execute',has_function_privilege('authenticated',r.oid,'EXECUTE'),
   'anon_execute',has_function_privilege('anon',r.oid,'EXECUTE'),
   'config',r.proconfig,'source_fingerprint',md5(r.prosrc)) ORDER BY r.signature) FROM routines r),
 'billing_admin_policy',(
   SELECT jsonb_build_object('calls_email_policy',strpos(prosrc,'app_private.platform_email_authorized()')>0,
    'old_aal2_guard_present',strpos(prosrc,'MFA required')>0,
    'active_mapping_guard_present',strpos(prosrc,'a.state=''active''')>0,
    'auth_subject_guard_present',strpos(prosrc,'s.subject=auth.uid()')>0)
   FROM pg_proc WHERE oid=to_regprocedure('app_private.billing_admin()')),
 'schemas',(SELECT jsonb_object_agg(n,has_schema_privilege('contratpro_billing_writer',n,'USAGE'))
   FROM unnest(ARRAY['public','app_private','platform','auth']) AS x(n)),
 'tables',(SELECT jsonb_agg(jsonb_build_object('relation',r.name,'exists',r.oid IS NOT NULL,
   'owner',pg_get_userbyid(r.relowner),'rls',r.relrowsecurity,'force_rls',r.relforcerowsecurity,
   'writer_select',CASE WHEN r.name='platform.admin_identities' THEN
     has_column_privilege('contratpro_billing_writer',r.oid,'id','SELECT') AND has_column_privilege('contratpro_billing_writer',r.oid,'state','SELECT')
     ELSE has_table_privilege('contratpro_billing_writer',r.oid,'SELECT') END,
   'insert_required',r.need_insert,'writer_insert',has_table_privilege('contratpro_billing_writer',r.oid,'INSERT'),
   'applicable_policies',(SELECT COALESCE(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,
     'permissive',p.polpermissive,'using_fingerprint',md5(pg_get_expr(p.polqual,p.polrelid)),
     'check_fingerprint',md5(pg_get_expr(p.polwithcheck,p.polrelid)),
     'internal_scope_guard',COALESCE(strpos(pg_get_expr(p.polqual,p.polrelid),'contratpro.billing_internal')>0,false),
     'using_true',pg_get_expr(p.polqual,p.polrelid)='true',
     'check_true',pg_get_expr(p.polwithcheck,p.polrelid)='true') ORDER BY p.polname),'[]'::jsonb)
     FROM pg_policy p WHERE p.polrelid=r.oid AND EXISTS(SELECT FROM unnest(p.polroles) AS x(roleid)
       WHERE CASE WHEN x.roleid=0 THEN true ELSE pg_has_role('contratpro_billing_writer',x.roleid,'USAGE') END)),
   'noninternal_triggers',(SELECT COALESCE(jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled,
     'function',t.tgfoid::regprocedure::text,'definition_fingerprint',md5(pg_get_triggerdef(t.oid))) ORDER BY t.tgname),'[]'::jsonb)
     FROM pg_trigger t WHERE t.tgrelid=r.oid AND NOT t.tgisinternal)) ORDER BY r.name) FROM relations r),
 'writer_role',(SELECT jsonb_build_object('login',rolcanlogin,'superuser',rolsuper,'bypass_rls',rolbypassrls,'inherit',rolinherit)
   FROM pg_roles WHERE rolname='contratpro_billing_writer'),
 'admin_counts',jsonb_build_object(
   'active_mappings',(SELECT count(*) FROM app_private.billing_admin_subjects m JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active'),
   'eligible_active_mappings',(SELECT count(*) FROM app_private.billing_admin_subjects m JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active' WHERE app_private.platform_email_eligible(m.subject))),
 'proof_note','Current proof expiry/revocation after cleanup does not establish its state at the failed RPC; SQL Editor is not the original authenticated JWT context.',
 'mutation_or_retry_authorized',false
) AS catalogue_diagnostic FROM states s;
ROLLBACK;
