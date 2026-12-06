-- Version 2: one result row / one JSON column. Owner execution only.
-- Select Dashboard development project gllsiklbvqpxzucvkehw before running the ENTIRE file once.
-- No business RPC, secret column, Auth personal row, private SQL definition or object contents read.
-- The previously observed private bucket is recorded separately; it is not queried again here.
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
 SELECT a.id,a.created_by_user_id FROM tenancy.agencies a CROSS JOIN binding b
 WHERE b.ok AND a.name='ContratPro E2 TEST 01' AND a.state='active'
), target AS MATERIALIZED (
 SELECT id,created_by_user_id FROM named WHERE (SELECT count(*) FROM named)=1
), subscription AS MATERIALIZED (
 SELECT s.agency_id,s.state,s.suspended,s.period_start,s.period_end,s.trial_end,s.grace_end,s.plan_id
 FROM app_private.billing_subscriptions s JOIN target t ON t.id=s.agency_id
), plan AS MATERIALIZED (
 SELECT p.id,p.archived,p.features,p.limits FROM app_private.billing_plans p
 JOIN subscription s ON s.plan_id=p.id
), metrics(metric) AS (VALUES ('contracts'),('vehicles'),('team'),('templates'),('documents'),
 ('signatures'),('email'),('sheets'),('storage')),
quota_rows AS MATERIALIZED (
 SELECT m.metric,
  (SELECT p.features ? m.metric FROM plan p) AS feature_listed,
  (SELECT p.limits ? m.metric FROM plan p) AS limit_key_present,
  (SELECT CASE WHEN jsonb_typeof(p.limits->m.metric)='null' THEN 'null'::jsonb
    WHEN jsonb_typeof(p.limits->m.metric)='string' AND (p.limits->>m.metric)~'^(0|[1-9][0-9]{0,18})$'
    THEN p.limits->m.metric ELSE NULL END FROM plan p) AS configured_limit,
  (SELECT p.limits ? m.metric AND NOT (jsonb_typeof(p.limits->m.metric)='null'
    OR (jsonb_typeof(p.limits->m.metric)='string' AND (p.limits->>m.metric)~'^(0|[1-9][0-9]{0,18})$'))
   FROM plan p) AS invalid_limit_value_redacted,
  m.metric<>'sheets' AS uses_reservation_counter,
  u.agency_id IS NOT NULL AS current_usage_row_present,
  u.used::text AS stored_used,u.reserved::text AS stored_reserved
 FROM metrics m LEFT JOIN subscription s ON true
 LEFT JOIN app_private.billing_usage u ON u.agency_id=s.agency_id AND u.metric=m.metric
  AND m.metric<>'sheets' AND u.bucket=CASE WHEN m.metric IN('vehicles','team','templates','storage')
   THEN 'current' ELSE (extract(epoch FROM s.period_start)*1000000)::bigint::text END
), creator_memberships AS MATERIALIZED (
 SELECT m.id,m.agency_id,m.user_id FROM tenancy.memberships m JOIN target t
  ON m.agency_id=t.id AND m.user_id=t.created_by_user_id WHERE m.state='active'
), creator_permissions AS MATERIALIZED (
 SELECT DISTINCT rp.permission_key FROM creator_memberships m
 JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id
 JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id
), creator_roles AS MATERIALIZED (
 SELECT DISTINCT r.key FROM creator_memberships m
 JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id
 JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id
), qualified_signers AS MATERIALIZED (
 SELECT a.agency_id,a.membership_id FROM app_private.agency_signers a
 JOIN target t ON t.id=a.agency_id JOIN tenancy.memberships m
  ON m.agency_id=a.agency_id AND m.id=a.membership_id AND m.state='active'
 WHERE a.enabled AND EXISTS (
  SELECT FROM tenancy.membership_roles mr JOIN tenancy.role_permissions rp
   ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id
  WHERE mr.agency_id=m.agency_id AND mr.membership_id=m.id AND rp.permission_key='contracts.sign'
 )
), gateways(gateway,configured) AS MATERIALIZED (
 SELECT 'a1',EXISTS(SELECT FROM app_private.a1_gateway_key WHERE singleton)
 UNION ALL SELECT 'renderer',EXISTS(SELECT FROM app_private.document_renderer_key WHERE singleton)
 UNION ALL SELECT 'signing',EXISTS(SELECT FROM app_private.signing_gateway_key WHERE singleton)
 UNION ALL SELECT 'delivery',EXISTS(SELECT FROM app_private.delivery_gateway_key WHERE singleton)
 UNION ALL SELECT 'sheets',EXISTS(SELECT FROM app_private.sheets_gateway_key WHERE singleton)
 UNION ALL SELECT 'billing',EXISTS(SELECT FROM app_private.billing_gateway_key WHERE singleton)
 UNION ALL SELECT 'maintenance',EXISTS(SELECT FROM app_private.maintenance_key WHERE singleton)
), wanted_rpc(schema_name,routine_name) AS (VALUES
 ('public','contratpro_clients_permissions'),('public','contratpro_clients_list'),
 ('public','contratpro_client_detail'),('public','contratpro_client_create'),
 ('public','contratpro_client_update'),('public','contratpro_client_archive'),
 ('public','contratpro_vehicles_permissions'),('public','contratpro_vehicles_list'),
 ('public','contratpro_vehicles_search'),('public','contratpro_vehicle_detail'),
 ('public','contratpro_vehicle_create'),('public','contratpro_vehicle_update'),('public','contratpro_vehicle_archive'),
 ('public','contratpro_rental_capabilities'),('public','contratpro_rental_list'),
 ('public','contratpro_rental_detail_v2'),('public','contratpro_rental_create'),
 ('public','contratpro_rental_update_draft'),('public','contratpro_rental_confirm'),
 ('public','contratpro_rental_start'),('public','contratpro_rental_complete'),
 ('public','contratpro_rental_cancel'),('public','contratpro_rental_extend'),
 ('public','contratpro_rental_choices'),('public','contratpro_rental_set_driver'),
 ('public','contratpro_rental_document'),('public','contratpro_documents'),
 ('public','contratpro_document_object_access'),('public','contratpro_document_cleanup_access'),
 ('public','contratpro_a1'),('public','contratpro_agency_logo_access'),
 ('public','contratpro_signing_agency'),('public','contratpro_signing_public'),
 ('public','contratpro_signing_object_access'),('app_private','b1_capture_valid'),
 ('public','contratpro_delivery_agency'),('public','contratpro_delivery_worker'),
 ('public','contratpro_sheets_agency'),('public','contratpro_sheets_worker'),
 ('public','contratpro_billing_agency'),('public','contratpro_billing_platform'),
 ('public','contratpro_archive'),('public','contratpro_navigation'),
 ('public','contratpro_maintenance_worker'),('public','contratpro_maintenance_platform')
), rpc_rows AS MATERIALIZED (
 SELECT w.schema_name||'.'||w.routine_name AS routine,p.oid IS NOT NULL AS exists,
  pg_get_function_identity_arguments(p.oid) AS identity_arguments,
  pg_get_userbyid(p.proowner) AS owner,p.prosecdef AS security_definer,p.provolatile AS volatility,
  COALESCE(p.proconfig @> ARRAY['row_security=on']::text[],false) AS explicit_row_security_on,
  EXISTS(SELECT FROM unnest(p.proconfig) setting WHERE setting LIKE 'search_path=%') AS search_path_set,
  has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute,
  has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute
 FROM wanted_rpc w LEFT JOIN pg_namespace n ON n.nspname=w.schema_name
 LEFT JOIN pg_proc p ON p.pronamespace=n.oid AND p.proname=w.routine_name
 ORDER BY w.schema_name,w.routine_name,p.oid LIMIT 81
), wanted_rel(name) AS (VALUES
 ('tenancy.agencies'),('tenancy.agency_settings'),('tenancy.memberships'),('tenancy.membership_roles'),
 ('tenancy.roles'),('tenancy.role_permissions'),('tenancy.clients'),('tenancy.vehicles'),('tenancy.rental_contracts'),
 ('app_private.rental_drivers'),('app_private.rental_document_versions'),
 ('app_private.contract_templates'),('app_private.contract_template_versions'),('app_private.contract_objects'),
 ('app_private.contract_generation_jobs'),('app_private.contract_artifacts'),('app_private.rental_template_selections'),
 ('app_private.contract_clause_versions'),('app_private.contract_draft_inputs'),
 ('app_private.contract_confirmed_inputs'),('app_private.contract_previews'),
 ('app_private.agency_signers'),('app_private.rental_operations'),('app_private.rental_payments'),
 ('app_private.signing_sessions'),('app_private.signing_invitations'),('app_private.signing_events'),
 ('app_private.signing_receipts'),('app_private.signing_objects'),
 ('app_private.delivery_jobs'),('app_private.sheets_connections'),
 ('app_private.billing_subscriptions'),('app_private.billing_usage'),('app_private.billing_reservations'),
 ('storage.objects')
), rel_rows AS MATERIALIZED (
 SELECT w.name,c.oid IS NOT NULL AS exists,pg_get_userbyid(c.relowner) AS owner,
  c.relrowsecurity AS rls,c.relforcerowsecurity AS force_rls,
  (SELECT count(*) FROM pg_policy x WHERE x.polrelid=c.oid) AS policy_count,
  (SELECT count(*) FROM pg_constraint x WHERE x.conrelid=c.oid) AS constraint_count,
  (SELECT count(*) FROM pg_index x WHERE x.indrelid=c.oid) AS index_count,
  (SELECT count(*) FROM pg_trigger x WHERE x.tgrelid=c.oid AND NOT x.tgisinternal) AS application_trigger_count,
  has_table_privilege('authenticated',c.oid,'SELECT') AS authenticated_select,
  has_schema_privilege('authenticated',c.relnamespace,'USAGE') AS authenticated_schema_usage
 FROM wanted_rel w LEFT JOIN pg_class c ON c.oid=to_regclass(w.name)
), wanted_role(name) AS (VALUES ('contratpro_runtime'),('contratpro_platform_runtime'),
 ('contratpro_rental_writer'),('contratpro_a1_writer'),('contratpro_billing_writer'),
 ('contratpro_delivery_worker'),('contratpro_sheets_worker'),('contratpro_maintenance')),
role_rows AS MATERIALIZED (
 SELECT w.name,r.oid IS NOT NULL AS exists,r.rolsuper AS superuser,r.rolbypassrls AS bypass_rls,
  r.rolcanlogin AS login,r.rolinherit AS inherit,
  pg_has_role('authenticated',r.oid,'MEMBER') AS authenticated_member,
  pg_has_role('authenticated',r.oid,'USAGE') AS authenticated_inherits,
  pg_has_role('anon',r.oid,'MEMBER') AS anon_member
 FROM wanted_role w LEFT JOIN pg_roles r ON r.rolname=w.name
), documents_signatures AS MATERIALIZED (
 SELECT jsonb_build_object(
  'active_templates',(SELECT count(*) FROM app_private.contract_templates d JOIN target t ON t.id=d.agency_id WHERE NOT d.archived),
  'default_templates',(SELECT count(*) FROM app_private.contract_templates d JOIN target t ON t.id=d.agency_id WHERE d.is_default AND NOT d.archived),
  'template_versions',(SELECT count(*) FROM app_private.contract_template_versions d JOIN target t ON t.id=d.agency_id),
  'retained_original_objects',(SELECT count(*) FROM app_private.contract_objects d JOIN target t ON t.id=d.agency_id WHERE d.kind='originals' AND d.state='retained'),
  'clause_versions',(SELECT count(*) FROM app_private.contract_clause_versions d JOIN target t ON t.id=d.agency_id),
  'draft_inputs',(SELECT count(*) FROM app_private.contract_draft_inputs d JOIN target t ON t.id=d.agency_id),
  'confirmed_inputs',(SELECT count(*) FROM app_private.contract_confirmed_inputs d JOIN target t ON t.id=d.agency_id),
  'preview_records',(SELECT count(*) FROM app_private.contract_previews d JOIN target t ON t.id=d.agency_id),
  'unexpired_preview_records',(SELECT count(*) FROM app_private.contract_previews d JOIN target t ON t.id=d.agency_id WHERE d.expires_at>statement_timestamp()),
  'generation_jobs',(SELECT count(*) FROM app_private.contract_generation_jobs d JOIN target t ON t.id=d.agency_id),
  'artifact_records',(SELECT count(*) FROM app_private.contract_artifacts d JOIN target t ON t.id=d.agency_id),
  'enabled_signer_records',(SELECT count(*) FROM app_private.agency_signers d JOIN target t ON t.id=d.agency_id WHERE d.enabled),
  'active_signers_with_explicit_sign_permission',(SELECT count(*) FROM qualified_signers),
  'assigned_rental_signers',(SELECT count(*) FROM app_private.rental_operations d JOIN target t ON t.id=d.agency_id WHERE d.signer_id IS NOT NULL),
  'assigned_qualified_rental_signers',(SELECT count(*) FROM app_private.rental_operations d JOIN qualified_signers s ON s.agency_id=d.agency_id AND s.membership_id=d.signer_id),
  'signing_sessions',(SELECT count(*) FROM app_private.signing_sessions d JOIN target t ON t.id=d.agency_id),
  'unexpired_nonterminal_signing_sessions',(SELECT count(*) FROM app_private.signing_sessions d JOIN target t ON t.id=d.agency_id WHERE d.expires_at>statement_timestamp() AND d.state NOT IN('completed','expired','declined','cancelled','failed')),
  'completed_signing_sessions',(SELECT count(*) FROM app_private.signing_sessions d JOIN target t ON t.id=d.agency_id WHERE d.state='completed'),
  'signature_capture_validator_present',EXISTS(SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='b1_capture_valid'),
  'physical_files_integrity','NOT_TESTED','local_font_docx_runtime','NOT_OBSERVED',
  'gateway_runtime_key_match','NOT_OBSERVED','typed_drawn_managed_acceptance','NOT_TESTED'
 ) AS value
), report AS MATERIALIZED (
 SELECT jsonb_build_object(
  'package','grouped-readiness-v2',
  'status',CASE WHEN NOT (SELECT ok FROM binding) THEN 'BINDING_MISMATCH_NO_GO'
   WHEN (SELECT count(*) FROM named)<>1 THEN 'AGENCY_BINDING_MISMATCH_NO_GO'
   WHEN (SELECT count(*) FROM rpc_rows)>80 OR (SELECT count(*) FROM creator_permissions)>64 OR (SELECT count(*) FROM creator_roles)>32 THEN 'METADATA_SCOPE_EXCEEDED_NO_GO'
   ELSE 'READONLY_METADATA_CAPTURED_REVIEW_REQUIRED' END,
  'binding',jsonb_build_object('database_matches',current_database()='postgres',
   'principal_matches',current_user='postgres' AND session_user='postgres',
   'read_only',current_setting('transaction_read_only'),'isolation',current_setting('transaction_isolation'),
   'statement_timeout',current_setting('statement_timeout'),'lock_timeout',current_setting('lock_timeout'),
   'idle_timeout',current_setting('idle_in_transaction_session_timeout'),
   'postgres_version_num',current_setting('server_version_num'),
   'snapshot_time',transaction_timestamp(),'project_ref_requires_dashboard_confirmation',true),
  'agency_subscription',jsonb_build_object('matching_active_agencies',(SELECT count(*) FROM named),
   'active_creator_memberships',(SELECT count(*) FROM creator_memberships),
   'subscription_count',(SELECT count(*) FROM subscription),'state',(SELECT state FROM subscription),
   'suspended',(SELECT suspended FROM subscription),'plan_count',(SELECT count(*) FROM plan),
   'plan_archived',(SELECT archived FROM plan),
   'feature_list_shape_valid',(SELECT jsonb_typeof(features)='array' FROM plan),
   'limit_map_shape_valid',(SELECT jsonb_typeof(limits)='object' FROM plan),
   'period_end_future',(SELECT period_end>statement_timestamp() FROM subscription),
   'trial_end_future',(SELECT trial_end>statement_timestamp() FROM subscription),
   'grace_end_future',(SELECT grace_end>statement_timestamp() FROM subscription)),
  'quotas',(SELECT jsonb_agg(to_jsonb(q) ORDER BY q.metric) FROM quota_rows q),
  'permissions',jsonb_build_object('role_count',(SELECT count(*) FROM creator_roles),
   'role_keys',COALESCE((SELECT jsonb_agg(key ORDER BY key) FROM (SELECT key FROM creator_roles ORDER BY key LIMIT 32) r),'[]'::jsonb),
   'explicit_count',(SELECT count(*) FROM creator_permissions),
   'explicit_keys',COALESCE((SELECT jsonb_agg(permission_key ORDER BY permission_key) FROM (SELECT permission_key FROM creator_permissions ORDER BY permission_key LIMIT 64) p),'[]'::jsonb),
   'creator_owner_role',EXISTS(SELECT FROM creator_roles WHERE key='owner'),
   'creator_manage_permission',EXISTS(SELECT FROM creator_permissions WHERE permission_key='agency.manage'),
   'effective_jwt_authorization','NOT_TESTED_NO_BUSINESS_RPC_CALLED'),
  'gateways',(SELECT jsonb_agg(to_jsonb(g) ORDER BY g.gateway) FROM gateways g),
  'rpc_metadata',(SELECT jsonb_agg(to_jsonb(r) ORDER BY r.routine,r.identity_arguments) FROM (SELECT routine,exists,identity_arguments,owner,security_definer,volatility,explicit_row_security_on,search_path_set,authenticated_execute,anon_execute FROM rpc_rows LIMIT 80) r),
  'rls_metadata',(SELECT jsonb_agg(to_jsonb(r) ORDER BY r.name) FROM rel_rows r),
  'execution_roles',(SELECT jsonb_agg(to_jsonb(r) ORDER BY r.name) FROM role_rows r),
  'documents_signatures',(SELECT value FROM documents_signatures),
  'limitations',jsonb_build_object('target_writes',false,'business_rpc_called',false,
   'secrets_selected',false,'personal_records_returned',false,'rollback_after_result_not_yet_observable',true,
   'gateway_presence_is_not_key_match',true,'metadata_is_not_jwt_rls_acceptance',true,
   'bucket_owner_reported_private_count_one_already_recorded_not_recollected',true,
   'quota_rows_are_stored_counters_not_live_admission',true)
 ) AS report
)
SELECT CASE WHEN octet_length(report::text)<=65536 THEN report
 ELSE jsonb_build_object('package','grouped-readiness-v2','status','OUTPUT_LIMIT_EXCEEDED_NO_GO','retry',false)
 END AS readiness FROM report;
ROLLBACK;
