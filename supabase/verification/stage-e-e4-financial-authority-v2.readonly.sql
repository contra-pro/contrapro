-- Public installation metadata only. No business identity/secret output.
-- Compare business/policy/authority fingerprints before and after future 0035.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
WITH phase AS(SELECT to_regprocedure('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)') IS NOT NULL installed), checks AS(
 SELECT jsonb_build_object(
 'operator_binding',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('transaction_read_only')='on'
   AND NOT row_security_active('tenancy.rental_contracts'::regclass) AND NOT row_security_active('app_private.rental_payments'::regclass),
 'history_count',(SELECT count(*)=CASE WHEN installed THEN 36 ELSE 35 END AND max(version)=CASE WHEN installed THEN '20261209003500' ELSE '20261208003400' END FROM supabase_migrations.schema_migrations),
 'a1_source',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=CASE WHEN installed THEN 'c962561152a9b16d85714ed0ed84dd3c866f7e4db7a16014e905715fd5ce57e9' ELSE 'b06ae1c432ea85f5b52b71fa53e5967c063338a1b32724bf3e32138b4e26a39a' END FROM pg_proc WHERE oid='public.contratpro_a1(text,text)'::regprocedure),
 'driver_guard_preserved',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552' FROM pg_proc WHERE oid=to_regprocedure('app_private.e4_driver_eligibility()')),
 'inspection_preserved',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='88256fd844241130f66f4dfeecd1fa0054187aeffe49cf76e9182647878489b3' FROM pg_proc WHERE oid=to_regprocedure('public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb)')),
 'writer_roles',(SELECT count(*)=2 FROM pg_roles WHERE rolname IN('contratpro_rental_writer','contratpro_a1_writer') AND NOT(rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)),
 'command_source',NOT installed OR (SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='5d402f7a46cba012ddce09d13fa900623f825655450fea053d0f6aebb3086386' FROM pg_proc WHERE oid=to_regprocedure('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)')),
 'result_source',NOT installed OR (SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='a23bcc6e68e908ef4983a5779e25bc59b91a34241f5e6366551e9fdb7151cee7' FROM pg_proc WHERE oid=to_regprocedure('public.contratpro_rental_command_result(uuid,uuid,integer,uuid,text,jsonb)')),
 'receipt_rls',NOT installed OR EXISTS(SELECT FROM pg_class WHERE oid=to_regclass('app_private.rental_command_receipts') AND relrowsecurity AND relforcerowsecurity),
 'no_direct_ledger',(SELECT NOT has_table_privilege('authenticated','app_private.rental_payments','SELECT,INSERT,UPDATE,DELETE'))
,
 'server_version',current_setting('server_version_num')='170011',
 'installer_not_superuser',NOT (SELECT rolsuper FROM pg_roles WHERE rolname=current_user),
 'immutable_definition_owner',EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('app_private.rental_receipt_immutable()') AND proowner='contratpro_rental_writer'::regrole AND NOT prosecdef AND prorettype='pg_catalog.trigger'::regtype AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='ade070e3a5464bebec31e60f34aa9f656d4faaeb77b5e58ca1b91432a38b2942'),
 'immutable_acl_boundary',NOT has_function_privilege('postgres','app_private.rental_receipt_immutable()','EXECUTE') AND NOT EXISTS(SELECT FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid='app_private.rental_receipt_immutable()'::regprocedure AND (a.grantee NOT IN(p.proowner,'contratpro_a1_writer'::regrole) OR a.privilege_type<>'EXECUTE' OR a.is_grantable)),
 'observed_admin_edges_preserved',(SELECT count(*)=2 AND bool_and(admin_option AND NOT inherit_option AND NOT set_option AND grantor='supabase_admin'::regrole) FROM pg_auth_members WHERE roleid IN('contratpro_rental_writer'::regrole,'contratpro_a1_writer'::regrole) AND member='postgres'::regrole),
 'no_installer_self_edges',NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid IN('contratpro_rental_writer'::regrole,'contratpro_a1_writer'::regrole) AND member='postgres'::regrole AND grantor='postgres'::regrole),
 'rpc_execute_boundary',NOT installed OR (SELECT count(*)=2 AND bool_and(p.proowner='contratpro_rental_writer'::regrole AND p.prosecdef AND has_function_privilege('authenticated',p.oid,'EXECUTE') AND NOT has_function_privilege('anon',p.oid,'EXECUTE') AND NOT has_function_privilege('service_role',p.oid,'EXECUTE')) FROM pg_proc p WHERE p.oid IN(to_regprocedure('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)'),to_regprocedure('public.contratpro_rental_command_result(uuid,uuid,integer,uuid,text,jsonb)'))),
 'receipt_immutable_trigger',NOT installed OR EXISTS(SELECT FROM pg_trigger WHERE tgrelid=to_regclass('app_private.rental_command_receipts') AND tgname='e43_receipt_immutable' AND tgenabled='O' AND tgfoid='app_private.rental_receipt_immutable()'::regprocedure),
 'predecessor_sources_preserved',NOT EXISTS(SELECT FROM (VALUES('app_private.e4_driver_fence()','3a33cf6d62da8b63e1c3d9ef9c2905f1475e69f657f502e25caf183a5adefb9c'),('app_private.vehicle_guard()','875adf14b4b1b4348a9511fe3def0a477b02321b8685f4975416c1b72345c6d1'),('app_private.e4_vehicle_fence()','1be415dc1cc52f62478e40b2ace026c37834e481a38dd3c12be320bc846bd6d5'),('app_private.e4_operational_guard()','58d85ba229d2d15af492ed9474cf2780356b906ef04e96296c1ec367e02402a8'),('app_private.e4_inspection_valid(jsonb)','451b64235bac4ac6d8a5650dc6cb6af3419c280f2f022cd23a0a8b1a6f9949ec'),('app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean)','9b9389162fa631f2d9e027b4f521c23a66b08df54adbcac06a921b18919a182a')) s(signature,sha) WHERE NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure(s.signature) AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=s.sha)),
 'writer_schema_create_absent',NOT EXISTS(SELECT FROM (VALUES('contratpro_rental_writer'),('contratpro_a1_writer')) r(name) CROSS JOIN (VALUES('public'),('app_private')) n(name) WHERE has_schema_privilege(r.name,n.name,'CREATE'))
 ) value FROM phase
), fingerprints AS(SELECT
 encode(sha256(convert_to(jsonb_build_object(
 'rentals',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM tenancy.rental_contracts x),
 'ledger',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.rental_payments x),
 'receipts',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,actor,request_id),'[]') FROM app_private.a1_receipts x),
 'inspections',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,rental_id,stage),'[]') FROM app_private.rental_inspections x),
 'documents',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY contract_id,version),'[]') FROM app_private.rental_document_versions x)
 )::text,'UTF8')),'hex') business_sha256,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(x) ORDER BY schemaname,tablename,policyname),'[]')::text,'UTF8')),'hex') FROM pg_policies x WHERE tablename<>'rental_command_receipts') existing_policies_sha256,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(x) ORDER BY oid),'[]')::text,'UTF8')),'hex') FROM pg_auth_members x) existing_authorizations_sha256)
SELECT jsonb_build_object('status',CASE WHEN NOT EXISTS(SELECT FROM jsonb_each(checks.value) x(k,v) WHERE v IS DISTINCT FROM 'true'::jsonb) THEN CASE WHEN installed THEN 'E4_FINANCIAL_INSTALL_POSTCHECK_PASSED' ELSE 'E4_FINANCIAL_INSTALL_PRECHECK_READY' END ELSE 'E4_FINANCIAL_INSTALL_CHECK_FAILED' END,
 'passed',NOT EXISTS(SELECT FROM jsonb_each(checks.value) x(k,v) WHERE v IS DISTINCT FROM 'true'::jsonb),
 'immutable_authority_sha256',(SELECT encode(sha256(convert_to(jsonb_build_object('owner',proowner,'acl',proacl,'definer',prosecdef,'config',proconfig)::text,'UTF8')),'hex') FROM pg_proc WHERE oid='app_private.rental_receipt_immutable()'::regprocedure),
 'existing_function_authority_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(jsonb_build_object('oid',p.oid,'owner',p.proowner,'acl',p.proacl,'definer',p.prosecdef,'config',p.proconfig) ORDER BY p.oid),'[]')::text,'UTF8')),'hex') FROM pg_proc p WHERE p.pronamespace IN('public'::regnamespace,'app_private'::regnamespace) AND p.proname NOT IN('e43_driver_change','e43_payment_valid','e43_a1_result','contratpro_rental_command','contratpro_rental_command_result')),
 'checks',checks.value,'business_sha256',business_sha256,'existing_policies_sha256',existing_policies_sha256,'existing_authorizations_sha256',existing_authorizations_sha256
) AS e4_financial_installation FROM phase CROSS JOIN checks CROSS JOIN fingerprints;
ROLLBACK;
