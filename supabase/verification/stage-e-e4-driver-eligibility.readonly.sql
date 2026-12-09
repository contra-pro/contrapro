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
