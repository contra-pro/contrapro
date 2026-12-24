-- Public unbound installation check. Compare fingerprints before/after future0036.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
WITH phase AS(SELECT to_regprocedure('public.contratpro_rental_workflow(uuid,uuid)') IS NOT NULL installed), checks AS(
 SELECT jsonb_build_object(
 'operator_binding',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('transaction_read_only')='on' AND NOT row_security_active('tenancy.rental_contracts'::regclass),
 'history',(SELECT count(*)=CASE WHEN installed THEN 37 ELSE 36 END AND max(version)=CASE WHEN installed THEN '20261209003600' ELSE '20261209003500' END FROM supabase_migrations.schema_migrations),
 'fingerprint_source',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=CASE WHEN installed THEN '3b93c4d4234b46bdeddb154484d3aa8d1a7c5e94874130949fb0c5713337243d' ELSE 'f502ecaa45b37e471f548fa1b96188ff97864e9fe6c007a600bbdb40f59ca15d' END FROM pg_proc WHERE oid='app_private.a2_fingerprint(uuid,uuid)'::regprocedure),
 'confirmation_source',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=CASE WHEN installed THEN '986f9f96a20c7e1d20a7a299c9bffc2eb5c4d922b52ac83a48d29c44d9cf3cea' ELSE '1872e91992a0a4eb6cf7c287c1bdf50094a5a9af365d6c4106334c6f02b437c1' END FROM pg_proc WHERE oid='app_private.a2_confirmation_guard()'::regprocedure),
 'documents_source',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=CASE WHEN installed THEN '932cdb6e111d831dad812e4b802c5bd92d61aa74dc34c4a64151a7813d0a9d04' ELSE '7b11cd5ec35c726255378aee54ba008e6989b1114d94d10fed5738f3b8781e36' END FROM pg_proc WHERE oid='public.contratpro_documents(uuid,text,jsonb)'::regprocedure),
 'driver_preserved',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552' FROM pg_proc WHERE oid='app_private.e4_driver_eligibility()'::regprocedure),
 'inspections_preserved',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='88256fd844241130f66f4dfeecd1fa0054187aeffe49cf76e9182647878489b3' FROM pg_proc WHERE oid='public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb)'::regprocedure),
 'commands_preserved',(SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='5d402f7a46cba012ddce09d13fa900623f825655450fea053d0f6aebb3086386' FROM pg_proc WHERE oid='public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)'::regprocedure),
 'writer_role',(SELECT NOT(rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls) FROM pg_roles WHERE rolname='contratpro_rental_writer'),
 'workflow_authority',NOT installed OR (SELECT proowner='contratpro_rental_writer'::regrole AND prosecdef AND cardinality(proconfig)=2 AND proconfig[2]='row_security=on'
   AND NOT EXISTS(SELECT FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a WHERE a.grantee<>proowner AND (a.grantee<>'authenticated'::regrole OR a.privilege_type<>'EXECUTE' OR a.is_grantable)) FROM pg_proc WHERE oid=to_regprocedure('public.contratpro_rental_workflow(uuid,uuid)'))
,
 'server_version',current_setting('server_version_num')='170011',
 'installer_not_superuser',NOT (SELECT rolsuper FROM pg_roles WHERE rolname=current_user),
 'observed_admin_edge_preserved',(SELECT count(*)=1 AND bool_and(admin_option AND NOT inherit_option AND NOT set_option AND grantor='supabase_admin'::regrole) FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole AND member='postgres'::regrole),
 'no_installer_self_edge',NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole),
 'writer_schema_create_absent',NOT has_schema_privilege('contratpro_rental_writer','public','CREATE') AND NOT has_schema_privilege('contratpro_rental_writer','app_private','CREATE'),
 'rpc_execute_boundary',NOT installed OR (SELECT has_function_privilege('authenticated',oid,'EXECUTE') AND NOT has_function_privilege('anon',oid,'EXECUTE') AND NOT has_function_privilege('service_role',oid,'EXECUTE') FROM pg_proc WHERE oid=to_regprocedure('public.contratpro_rental_workflow(uuid,uuid)')),
 'immutable_definition_owner',EXISTS(SELECT FROM pg_proc WHERE oid='app_private.rental_receipt_immutable()'::regprocedure AND proowner='contratpro_rental_writer'::regrole AND NOT prosecdef AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='ade070e3a5464bebec31e60f34aa9f656d4faaeb77b5e58ca1b91432a38b2942'),
 'immutable_acl_boundary',NOT has_function_privilege('postgres','app_private.rental_receipt_immutable()','EXECUTE') AND NOT EXISTS(SELECT FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid='app_private.rental_receipt_immutable()'::regprocedure AND (a.grantee NOT IN(p.proowner,'contratpro_a1_writer'::regrole) OR a.privilege_type<>'EXECUTE' OR a.is_grantable)),
 'predecessor_sources_preserved',NOT EXISTS(SELECT FROM (VALUES('app_private.e4_driver_fence()','3a33cf6d62da8b63e1c3d9ef9c2905f1475e69f657f502e25caf183a5adefb9c'),('app_private.vehicle_guard()','875adf14b4b1b4348a9511fe3def0a477b02321b8685f4975416c1b72345c6d1'),('app_private.e4_operational_guard()','58d85ba229d2d15af492ed9474cf2780356b906ef04e96296c1ec367e02402a8'),('app_private.e4_vehicle_fence()','1be415dc1cc52f62478e40b2ace026c37834e481a38dd3c12be320bc846bd6d5'),('app_private.e4_inspection_valid(jsonb)','451b64235bac4ac6d8a5650dc6cb6af3419c280f2f022cd23a0a8b1a6f9949ec'),('app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean)','9b9389162fa631f2d9e027b4f521c23a66b08df54adbcac06a921b18919a182a')) s(signature,sha) WHERE NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure(s.signature) AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=s.sha)),
 'financial_gateway_preserved',EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_a1(text,text)'::regprocedure AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='c962561152a9b16d85714ed0ed84dd3c866f7e4db7a16014e905715fd5ce57e9')
 ) value FROM phase
), fingerprints AS(SELECT
 encode(sha256(convert_to(jsonb_build_object(
 'rentals',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM tenancy.rental_contracts x),
 'ledger',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.rental_payments x),
 'drafts',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,rental_id),'[]') FROM app_private.contract_draft_inputs x),
 'previews',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,request_id),'[]') FROM app_private.contract_previews x),
 'confirmed',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,rental_id),'[]') FROM app_private.contract_confirmed_inputs x),
 'versions',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,contract_id,version),'[]') FROM app_private.rental_document_versions x),
 'artifacts',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.contract_artifacts x),
 'signatures',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.signing_sessions x)
 )::text,'UTF8')),'hex') business_sha256,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(x) ORDER BY schemaname,tablename,policyname),'[]')::text,'UTF8')),'hex') FROM pg_policies x) policies_sha256,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(x) ORDER BY oid),'[]')::text,'UTF8')),'hex') FROM pg_auth_members x) authorizations_sha256)
SELECT jsonb_build_object('status',CASE WHEN NOT EXISTS(SELECT FROM jsonb_each(checks.value) x(k,v) WHERE v IS DISTINCT FROM 'true'::jsonb) THEN CASE WHEN installed THEN 'E4_WORKFLOW_INSTALL_POSTCHECK_PASSED' ELSE 'E4_WORKFLOW_INSTALL_PRECHECK_READY' END ELSE 'E4_WORKFLOW_INSTALL_CHECK_FAILED' END,
 'passed',NOT EXISTS(SELECT FROM jsonb_each(checks.value) x(k,v) WHERE v IS DISTINCT FROM 'true'::jsonb),'checks',checks.value,
 'immutable_authority_sha256',(SELECT encode(sha256(convert_to(jsonb_build_object('owner',proowner,'acl',proacl,'definer',prosecdef,'config',proconfig)::text,'UTF8')),'hex') FROM pg_proc WHERE oid='app_private.rental_receipt_immutable()'::regprocedure),
 'existing_function_authority_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(jsonb_build_object('oid',p.oid,'owner',p.proowner,'acl',p.proacl,'definer',p.prosecdef,'config',p.proconfig) ORDER BY p.oid),'[]')::text,'UTF8')),'hex') FROM pg_proc p WHERE p.pronamespace IN('public'::regnamespace,'app_private'::regnamespace) AND p.proname NOT IN('e44_projection_fence','e44_document_readiness','contratpro_rental_workflow')),
 'business_sha256',business_sha256,'policies_sha256',policies_sha256,'authorizations_sha256',authorizations_sha256) AS e4_workflow_installation
FROM phase CROSS JOIN checks CROSS JOIN fingerprints;
ROLLBACK;
