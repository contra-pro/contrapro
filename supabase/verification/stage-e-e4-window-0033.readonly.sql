-- Change-window metadata only. Dashboard identity must be confirmed by operator.
-- No business RPC, write, key, private identifier or personal row output.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s'; SET LOCAL lock_timeout='1s'; SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on; SET LOCAL TIME ZONE 'UTC';
WITH agency AS (SELECT id,state FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01'),
 sub AS (SELECT s.* FROM app_private.billing_subscriptions s JOIN agency a ON a.id=s.agency_id),
 checks AS(SELECT jsonb_build_object(
 'sql_editor_binding',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('server_version_num')='170011' AND current_setting('transaction_read_only')='on',
 'full_visibility',NOT row_security_active('tenancy.agencies'::regclass) AND NOT row_security_active('app_private.billing_subscriptions'::regclass),
 'exact_0032_history',ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version)=ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200'],
 'unique_active_agency',(SELECT count(*)=1 AND bool_and(state='active') FROM agency),
 'single_subscription',(SELECT count(*)=1 FROM sub),
 'trial_current',EXISTS(SELECT FROM sub s JOIN app_private.billing_plans p ON p.id=s.plan_id WHERE s.state='trialing' AND NOT s.suspended AND NOT s.cancel_at_end AND s.pending_plan IS NULL AND s.period_start<=statement_timestamp() AND s.trial_end>statement_timestamp() AND s.trial_end=s.period_end AND p.plan_key='contratpro_dev_acceptance_v1' AND p.version=1 AND NOT p.archived),
 'accepted_trial_end_unchanged',EXISTS(SELECT FROM sub WHERE trial_end='2026-12-19T23:57:27.521929Z'::timestamptz)
 ) value)
SELECT jsonb_build_object('status',CASE WHEN NOT EXISTS(SELECT FROM jsonb_each(value) WHERE value IS DISTINCT FROM 'true'::jsonb) THEN 'E4_WINDOW_0033_READONLY_READY' ELSE 'E4_WINDOW_0033_BLOCKED' END,
 'checks',value,'observed_at_utc',statement_timestamp(),'trial_end_utc',(SELECT max(trial_end) FROM sub),'history_count',(SELECT count(*) FROM supabase_migrations.schema_migrations)) AS e4_window_0033 FROM checks;
ROLLBACK;

-- Independent pre/post installation metadata. No UUID, key or personal data input/output.
-- Operator must bind SQL Editor to the existing Dev project before execution.
-- Save the before/after aggregate fingerprints privately and require equality.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='1s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
WITH installation AS (
  SELECT to_regprocedure('app_private.e4_driver_eligibility()') IS NOT NULL AS installed
), checks AS (
  SELECT jsonb_build_object(
    'sql_editor_binding',current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
      AND current_setting('server_version_num')='170011' AND current_setting('transaction_read_only')='on',
    'full_visibility',NOT EXISTS(SELECT FROM pg_class WHERE oid IN('tenancy.clients'::regclass,'tenancy.rental_contracts'::regclass,'tenancy.vehicles'::regclass)
      AND row_security_active(oid)),
    'history_shape',(SELECT count(*)=CASE WHEN installed THEN 34 ELSE 33 END
      AND max(version)=CASE WHEN installed THEN '20261208003300' ELSE '20261206003200' END FROM supabase_migrations.schema_migrations),
    'forced_rls',NOT EXISTS(SELECT FROM pg_class WHERE oid IN('tenancy.clients'::regclass,'tenancy.rental_contracts'::regclass,'tenancy.agency_settings'::regclass)
      AND (NOT relrowsecurity OR NOT relforcerowsecurity OR relowner<>'postgres'::regrole)),
    'timezones_ready',NOT EXISTS(SELECT FROM tenancy.agencies a LEFT JOIN tenancy.agency_settings s ON s.agency_id=a.id
      WHERE a.state='active' AND (s.time_zone IS NULL OR NOT EXISTS(SELECT FROM pg_timezone_names WHERE name=s.time_zone))),
    'no_client_write_grant',NOT has_any_column_privilege('contratpro_rental_writer','tenancy.clients','UPDATE'),
    'no_direct_rental_write',NOT has_table_privilege('authenticated','tenancy.rental_contracts','UPDATE'),
    'guard_source',CASE WHEN installed THEN EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('app_private.e4_driver_eligibility()')
      AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552') ELSE true END,
    'fence_source',CASE WHEN installed THEN EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('app_private.e4_driver_fence()')
      AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='3a33cf6d62da8b63e1c3d9ef9c2905f1475e69f657f502e25caf183a5adefb9c') ELSE true END,
    'triggers',CASE WHEN installed THEN (SELECT count(*)=3 FROM pg_trigger WHERE NOT tgisinternal AND tgenabled='O'
      AND (tgrelid,tgname) IN (('tenancy.clients'::regclass,'a0_e4_client_fence'),('tenancy.agency_settings'::regclass,'a0_e4_timezone_fence'),
        ('tenancy.rental_contracts'::regclass,'a0_e4_driver_eligibility'))) ELSE NOT EXISTS(SELECT FROM pg_trigger WHERE tgname LIKE 'a0_e4_%') END,
    'private_invoker_functions',CASE WHEN installed THEN (SELECT count(*)=2 AND bool_and(NOT p.prosecdef AND p.provolatile='v'
       AND p.proowner='postgres'::regrole AND NOT EXISTS(SELECT FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) acl WHERE acl.grantee<>p.proowner))
       FROM pg_proc p WHERE p.oid IN(to_regprocedure('app_private.e4_driver_eligibility()'),to_regprocedure('app_private.e4_driver_fence()'))) ELSE true END,
    'timezone_reader_policy',CASE WHEN installed THEN EXISTS(SELECT FROM pg_policy WHERE polrelid='tenancy.agency_settings'::regclass
       AND polname='e4_rental_timezone_read' AND polcmd='r' AND polroles=ARRAY['contratpro_rental_writer'::regrole::oid])
       AND has_column_privilege('contratpro_rental_writer','tenancy.agency_settings','time_zone','SELECT') ELSE true END
  ) AS value FROM installation
), fingerprints AS (
  SELECT jsonb_build_object(
    'rentals', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM tenancy.rental_contracts x),
    'clients', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM tenancy.clients x),
    'vehicles', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM tenancy.vehicles x),
    'settings', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id),'[]') FROM tenancy.agency_settings x),
    'numbers', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,year),'[]') FROM app_private.rental_numbers x),
    'create_receipts', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,creator_user_id,creation_key),'[]') FROM app_private.rental_creation_receipts x),
    'confirm_receipts', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,contract_id),'[]') FROM app_private.rental_confirmation_receipts x),
    'snapshots', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,contract_id,version),'[]') FROM app_private.rental_document_versions x),
    'ledger', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.rental_payments x),
    'operations', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,rental_id),'[]') FROM app_private.rental_operations x),
    'artifacts', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.contract_artifacts x),
    'signing', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.signing_sessions x),
    'events', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM tenancy.audit_events x),
    'sheets', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY contract_id,sequence),'[]') FROM app_private.sheets_events x)
  ) AS business,
  (SELECT jsonb_agg(jsonb_build_array(c.oid::regclass::text,p.polname,p.polcmd,p.polroles,pg_get_expr(p.polqual,p.polrelid),pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY c.oid::regclass::text,p.polname)
    FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname IN('tenancy','identity','app_private') AND p.polname<>'e4_rental_timezone_read') AS existing_policies,
  jsonb_build_object(
    'tables',(SELECT jsonb_agg(jsonb_build_array(n.nspname,c.relname,c.relacl::text) ORDER BY n.nspname,c.relname)
       FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN('tenancy','identity','app_private') AND c.relkind='r'),
    'columns',(SELECT jsonb_agg(jsonb_build_array(n.nspname,c.relname,a.attname,acl.grantee,acl.privilege_type,acl.is_grantable) ORDER BY n.nspname,c.relname,a.attname,acl.grantee,acl.privilege_type)
       FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_attribute a ON a.attrelid=c.oid
       CROSS JOIN LATERAL aclexplode(a.attacl) acl WHERE n.nspname IN('tenancy','identity','app_private') AND a.attnum>0 AND NOT a.attisdropped
       AND NOT(c.oid='tenancy.agency_settings'::regclass AND acl.grantee='contratpro_rental_writer'::regrole)),
    'functions',(SELECT jsonb_agg(jsonb_build_array(p.oid::regprocedure::text,p.proowner,p.prosecdef,p.proacl::text) ORDER BY p.oid::regprocedure::text)
       FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN('public','app_private') AND p.proname NOT LIKE 'e4_driver_%'),
    'memberships',(SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY agency_id,id),'[]') FROM tenancy.memberships m),
    'assignments',(SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY agency_id,membership_id,role_id),'[]') FROM tenancy.membership_roles m),
    'permissions',(SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY agency_id,role_id,permission_key),'[]') FROM tenancy.role_permissions p)
  ) AS existing_authorizations
)
SELECT jsonb_build_object('status',CASE WHEN NOT EXISTS(SELECT FROM jsonb_each(checks.value) e WHERE e.value<>'true'::jsonb)
    THEN CASE WHEN installed THEN 'E4_DRIVER_INSTALL_POSTCHECK_PASSED' ELSE 'E4_DRIVER_INSTALL_PRECHECK_READY' END ELSE 'E4_DRIVER_INSTALL_CHECK_FAILED' END,
  'checks',checks.value,
  'business_sha256',encode(sha256(convert_to(fingerprints.business::text,'UTF8')),'hex'),
  'existing_policies_sha256',encode(sha256(convert_to(fingerprints.existing_policies::text,'UTF8')),'hex'),
  'existing_authorizations_sha256',encode(sha256(convert_to(fingerprints.existing_authorizations::text,'UTF8')),'hex'),
  'eligibility_source_sha256',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex') FROM pg_proc WHERE oid=to_regprocedure('app_private.e4_driver_eligibility()')),
  'fence_source_sha256',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex') FROM pg_proc WHERE oid=to_regprocedure('app_private.e4_driver_fence()'))
) AS e4_driver_installation FROM installation,checks,fingerprints;
ROLLBACK;

-- Public before/after preservation snapshot. No IDs, payloads or private keys returned.
-- Compare each digest/count before 0033 and after 0036; no historical test is replayed.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
WITH names(alias,name) AS(VALUES('A','ContratPro E2 TEST 01'),('B','fhjklm')),
 binding AS(SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
 AND current_setting('transaction_read_only')='on' AND NOT row_security_active('tenancy.agencies'::regclass)
 AND NOT row_security_active('tenancy.clients'::regclass) AND NOT row_security_active('tenancy.vehicles'::regclass) AS ready),
 scope AS(SELECT n.alias,a.id,a.state FROM names n JOIN tenancy.agencies a ON a.name=n.name CROSS JOIN binding b WHERE b.ready),
 summaries AS(SELECT n.alias,
 (SELECT count(*) FROM scope a WHERE a.alias=n.alias) AS matching_named_agencies,
 (SELECT count(*) FROM scope a WHERE a.alias=n.alias AND a.state='active') AS matching_active_agencies,
 (SELECT count(*) FROM tenancy.clients c JOIN scope a ON a.id=c.agency_id WHERE a.alias=n.alias) AS clients_all_states,
 (SELECT count(*) FROM tenancy.vehicles v JOIN scope a ON a.id=v.agency_id WHERE a.alias=n.alias) AS vehicles_all_states,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.id),'[]')::text,'UTF8')),'hex') FROM tenancy.clients c JOIN scope a ON a.id=c.agency_id WHERE a.alias=n.alias) AS clients_sha256,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(v) ORDER BY v.id),'[]')::text,'UTF8')),'hex') FROM tenancy.vehicles v JOIN scope a ON a.id=v.agency_id WHERE a.alias=n.alias) AS vehicles_sha256
 FROM names n), a04 AS(SELECT v.* FROM tenancy.vehicles v JOIN scope a ON a.id=v.agency_id WHERE a.alias='A' AND v.registration_key='E3-VEH-A04')
SELECT jsonb_build_object('status','E4_EXISTING_FIXTURES_PRESERVATION_SNAPSHOT','scope_verified',(SELECT ready FROM binding) AND (SELECT bool_and(matching_named_agencies=1 AND matching_active_agencies=1) FROM summaries),
 'agencies',(SELECT jsonb_agg(to_jsonb(s) ORDER BY alias) FROM summaries s),
 'a04_final_e3_matches',(SELECT count(*)=1 AND bool_and(state='active' AND version=2 AND mileage=31010 AND make='renault' AND model='clio' AND model_year=2021 AND category='economy' AND fuel_type='diesel' AND transmission='manual' AND rental_status='available') FROM a04)) AS e4_existing_fixtures;
ROLLBACK;
