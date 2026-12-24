-- One-result read-only failure diagnostic. No business RPC or helper invocation.
-- Independent 0034 installation pre/postcheck. Bind SQL Editor to Dev separately.
-- No private identifiers or personal fields are returned. Compare all three hashes.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
WITH phase AS(SELECT to_regclass('app_private.rental_inspections') IS NOT NULL AS installed), checks AS(
 SELECT jsonb_build_object(
  'operator_binding',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('server_version_num')='170011' AND current_setting('transaction_read_only')='on',
  'full_visibility',NOT row_security_active('tenancy.rental_contracts'::regclass) AND NOT row_security_active('tenancy.vehicles'::regclass),
  'history',(SELECT count(*)=CASE WHEN installed THEN 35 ELSE 34 END AND max(version)=CASE WHEN installed THEN '20261208003400' ELSE '20261208003300' END FROM supabase_migrations.schema_migrations),
  'e4_1_preserved',EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('app_private.e4_driver_eligibility()') AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552'),
  'sources',CASE WHEN installed THEN NOT EXISTS(SELECT FROM (VALUES
     ('app_private.vehicle_guard()','875adf14b4b1b4348a9511fe3def0a477b02321b8685f4975416c1b72345c6d1'),
     ('app_private.e4_operational_guard()','58d85ba229d2d15af492ed9474cf2780356b906ef04e96296c1ec367e02402a8'),
     ('app_private.e4_vehicle_fence()','1be415dc1cc52f62478e40b2ace026c37834e481a38dd3c12be320bc846bd6d5'),
     ('app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean)','9b9389162fa631f2d9e027b4f521c23a66b08df54adbcac06a921b18919a182a'),
     ('app_private.e4_inspection_valid(jsonb)','451b64235bac4ac6d8a5650dc6cb6af3419c280f2f022cd23a0a8b1a6f9949ec'),
     ('public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb)','88256fd844241130f66f4dfeecd1fa0054187aeffe49cf76e9182647878489b3'),
     ('public.contratpro_rental_inspections(uuid,uuid)','0cf369ccea4bb8eb33f0a222bf7dc431979ec61122f71f54af0aeb421c71dbe5')
   ) s(signature,sha) WHERE NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure(s.signature) AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=s.sha))
   ELSE EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('app_private.vehicle_guard()') AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='f4591a156f7ccfa1b859c7f7eb2553951b8396a66132bd4547d4a8bee5d5a2d6') END,
  'no_vehicle_update_grant',NOT has_any_column_privilege('contratpro_rental_writer','tenancy.vehicles','UPDATE'),
  'writer_limited',EXISTS(SELECT FROM pg_roles WHERE rolname='contratpro_rental_writer' AND NOT(rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)),
  'no_rental_direct_update',NOT has_table_privilege('authenticated','tenancy.rental_contracts','UPDATE'),
  'forced_rls',NOT EXISTS(SELECT FROM pg_class c WHERE (c.oid IN('tenancy.vehicles'::regclass,'tenancy.rental_contracts'::regclass)
     OR c.oid IN(to_regclass('app_private.rental_inspections'),to_regclass('app_private.rental_inspection_pending'))) AND (NOT c.relrowsecurity OR NOT c.relforcerowsecurity)),
  'inspection_tables',CASE WHEN installed THEN (SELECT count(*)=2 FROM pg_class WHERE oid IN(to_regclass('app_private.rental_inspections'),to_regclass('app_private.rental_inspection_pending')) AND relowner='postgres'::regrole) ELSE true END,
  'triggers',CASE WHEN installed THEN (SELECT count(*)=3 FROM pg_trigger WHERE NOT tgisinternal AND tgenabled='O' AND tgname IN('a0_e4_vehicle_fence','a0_e4_operational','e4_inspection_immutable')) ELSE NOT EXISTS(SELECT FROM pg_trigger WHERE tgname IN('a0_e4_vehicle_fence','a0_e4_operational','e4_inspection_immutable')) END,
  'private_bridge',CASE WHEN installed THEN EXISTS(SELECT FROM pg_proc p WHERE p.oid=to_regprocedure('app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean)')
    AND p.proowner='postgres'::regrole AND p.prosecdef AND NOT EXISTS(SELECT FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee<>p.proowner AND (a.grantee<>'contratpro_rental_writer'::regrole OR a.is_grantable))) ELSE true END
 ) AS value FROM phase
), business AS(
 SELECT jsonb_build_object(
  'rentals',(SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY id),'[]') FROM tenancy.rental_contracts r),
  'vehicles',(SELECT coalesce(jsonb_agg(to_jsonb(v) ORDER BY id),'[]') FROM tenancy.vehicles v),
  'clients',(SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY id),'[]') FROM tenancy.clients c),
  'numbers',(SELECT coalesce(jsonb_agg(to_jsonb(n) ORDER BY agency_id,year),'[]') FROM app_private.rental_numbers n),
  'snapshots',(SELECT coalesce(jsonb_agg(to_jsonb(d) ORDER BY agency_id,contract_id,version),'[]') FROM app_private.rental_document_versions d),
  'artifacts',(SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY id),'[]') FROM app_private.contract_artifacts a),
  'signatures',(SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY id),'[]') FROM app_private.signing_sessions s),
  'ledger',(SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY id),'[]') FROM app_private.rental_payments p),
  'audit',(SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY id),'[]') FROM tenancy.audit_events a),
  'events',(SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY contract_id,sequence),'[]') FROM app_private.sheets_events e)
 ) AS value
), policies AS(
 SELECT coalesce(jsonb_agg(jsonb_build_array(c.oid::regclass::text,p.polname,p.polroles,pg_get_expr(p.polqual,p.polrelid),pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY c.oid::regclass::text,p.polname),'[]') AS value
 FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN('tenancy','identity','app_private')
 AND c.relname NOT IN('rental_inspections','rental_inspection_pending')
), authority AS(
 SELECT jsonb_build_object(
  'table_acl',(SELECT jsonb_agg(jsonb_build_array(n.nspname,c.relname,c.relacl::text) ORDER BY n.nspname,c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname IN('tenancy','identity','app_private') AND c.relkind='r' AND c.relname NOT IN('rental_inspections','rental_inspection_pending')),
  'columns',(SELECT jsonb_agg(jsonb_build_array(n.nspname,c.relname,a.attname,acl.grantee,acl.privilege_type,acl.is_grantable) ORDER BY n.nspname,c.relname,a.attname,acl.grantee,acl.privilege_type)
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_attribute a ON a.attrelid=c.oid CROSS JOIN LATERAL aclexplode(a.attacl) acl
    WHERE n.nspname IN('tenancy','identity','app_private') AND a.attnum>0 AND NOT a.attisdropped AND c.relname NOT IN('rental_inspections','rental_inspection_pending')
      AND NOT(c.oid='tenancy.vehicles'::regclass AND a.attname='version' AND acl.grantee='contratpro_rental_writer'::regrole AND acl.privilege_type='SELECT')),
  'assignments',(SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY agency_id,membership_id,role_id),'[]') FROM tenancy.membership_roles m),
  'permissions',(SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY agency_id,role_id,permission_key),'[]') FROM tenancy.role_permissions p)
 ) AS value
)
SELECT jsonb_build_object('status',CASE WHEN NOT EXISTS(SELECT FROM jsonb_each(checks.value) e WHERE e.value<>'true'::jsonb)
 THEN CASE WHEN installed THEN 'E4_OPERATIONAL_INSTALL_POSTCHECK_PASSED' ELSE 'E4_OPERATIONAL_INSTALL_PRECHECK_READY' END ELSE 'E4_OPERATIONAL_INSTALL_CHECK_FAILED' END,
 
 'caller',jsonb_build_object('current_user',current_user,'session_user',session_user,'role_setting',current_setting('role',true),'superuser',(SELECT rolsuper FROM pg_roles WHERE rolname=current_user)),
 'immutable_function',(SELECT jsonb_build_object('exists',true,'owner',pg_get_userbyid(p.proowner),'security_definer',p.prosecdef,'returns_trigger',p.prorettype='pg_catalog.trigger'::regtype,
 'body_sha256',encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex'),
 'caller_execute',has_function_privilege(current_user,p.oid,'EXECUTE'),'postgres_execute',has_function_privilege('postgres',p.oid,'EXECUTE'),
 'caller_inherits_owner',pg_has_role(current_user,p.proowner,'USAGE'),'caller_can_set_owner',pg_has_role(current_user,p.proowner,'SET'),
 'acl',(SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.privilege_type) FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a)) FROM pg_proc p WHERE p.oid=to_regprocedure('app_private.rental_receipt_immutable()')),
 'writer_memberships',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY roleid,member,grantor),'[]') FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole),
 'history',jsonb_build_object('count',(SELECT count(*) FROM supabase_migrations.schema_migrations),'latest',(SELECT max(version) FROM supabase_migrations.schema_migrations),'exact_0033',(ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version)=ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200','20261208003300']),'0034_record_absent',NOT EXISTS(SELECT FROM supabase_migrations.schema_migrations WHERE version='20261208003400')),
 'rollback_state_checks',jsonb_build_object(
 'inspection_tables_absent',to_regclass('app_private.rental_inspections') IS NULL AND to_regclass('app_private.rental_inspection_pending') IS NULL,
 'new_functions_absent',NOT EXISTS(SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE (n.nspname,p.proname) IN(('app_private','e4_inspection_valid'),('app_private','e4_vehicle_fence'),('app_private','e4_operational_guard'),('app_private','e4_inspection_vehicle'),('public','contratpro_rental_inspect'),('public','contratpro_rental_inspections'))),
 'new_triggers_absent',NOT EXISTS(SELECT FROM pg_trigger WHERE NOT tgisinternal AND tgname IN('e4_inspection_immutable','a0_e4_vehicle_fence','a0_e4_operational')),
 '0033_sources_preserved',NOT EXISTS(SELECT FROM (VALUES('app_private.e4_driver_eligibility()','d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552'),('app_private.e4_driver_fence()','3a33cf6d62da8b63e1c3d9ef9c2905f1475e69f657f502e25caf183a5adefb9c')) s(signature,sha) WHERE NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure(s.signature) AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=s.sha)),
 'original_vehicle_guard_preserved',EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('app_private.vehicle_guard()') AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='f4591a156f7ccfa1b859c7f7eb2553951b8396a66132bd4547d4a8bee5d5a2d6')),
 'diagnostic_scope','READ_ONLY_CURRENT_STATE_NOT_HISTORICAL_ROLLBACK_EVENT',
'checks',checks.value,'business_sha256',encode(sha256(convert_to(business.value::text,'UTF8')),'hex'),
 'existing_policies_sha256',encode(sha256(convert_to(policies.value::text,'UTF8')),'hex'),
 'existing_authorizations_sha256',encode(sha256(convert_to(authority.value::text,'UTF8')),'hex'),
 'source_hashes',(SELECT jsonb_object_agg(p.proname,encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')) FROM pg_proc p WHERE p.oid IN(
   to_regprocedure('app_private.vehicle_guard()'),to_regprocedure('app_private.e4_operational_guard()'),to_regprocedure('app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean)'),
   to_regprocedure('app_private.e4_inspection_valid(jsonb)'),to_regprocedure('app_private.e4_vehicle_fence()')))
) AS e4_0034_failure_diagnostic FROM phase,checks,business,policies,authority;
ROLLBACK;
