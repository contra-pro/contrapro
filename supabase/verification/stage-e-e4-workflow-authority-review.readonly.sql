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
SELECT jsonb_build_object('status','E4_0036_AUTHORITY_ORDER_BLOCKED','installation_ready',false,
 'static_review',jsonb_build_object('reviewed_migration_sha256','7ff2df5d9fe8b1fba12ae3f2874eaabbfce824e63859a6d056d0197f7458dde9','late_rpc_execute_grant_after_owner_and_edge_removal',true),
 'workflow_already_installed',installed,
 'history_count',(SELECT count(*) FROM supabase_migrations.schema_migrations),'history_latest',(SELECT max(version) FROM supabase_migrations.schema_migrations),
 'authority_observations',jsonb_build_object('current_user',current_user,'session_user',session_user,'superuser',(SELECT rolsuper FROM pg_roles WHERE rolname=current_user),
 'writer_set_now',pg_has_role('postgres','contratpro_rental_writer','SET'),'writer_inherit_now',pg_has_role('postgres','contratpro_rental_writer','USAGE'),
 'writer_edges',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY grantor),'[]') FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole AND member='postgres'::regrole),
 'existing_source_owners',(SELECT jsonb_object_agg(p.oid::regprocedure::text,pg_get_userbyid(proowner)) FROM pg_proc p WHERE p.oid IN(to_regprocedure('app_private.a2_fingerprint(uuid,uuid)'),to_regprocedure('app_private.a2_confirmation_guard()'),to_regprocedure('public.contratpro_documents(uuid,text,jsonb)')))),
 'immutable_authority_sha256',(SELECT encode(sha256(convert_to(jsonb_build_object('owner',proowner,'acl',proacl,'definer',prosecdef,'config',proconfig)::text,'UTF8')),'hex') FROM pg_proc WHERE oid='app_private.rental_receipt_immutable()'::regprocedure),
 'existing_function_authority_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(jsonb_build_object('oid',p.oid,'owner',p.proowner,'acl',p.proacl,'definer',p.prosecdef,'config',p.proconfig) ORDER BY p.oid),'[]')::text,'UTF8')),'hex') FROM pg_proc p WHERE p.pronamespace IN('public'::regnamespace,'app_private'::regnamespace) AND p.proname NOT IN('e44_projection_fence','e44_document_readiness','contratpro_rental_workflow')),

 'metadata_passed',NOT EXISTS(SELECT FROM jsonb_each(checks.value) x(k,v) WHERE v IS DISTINCT FROM 'true'::jsonb),'checks',checks.value,
 'business_sha256',business_sha256,'policies_sha256',policies_sha256,'authorizations_sha256',authorizations_sha256) AS e4_workflow_installation
FROM phase CROSS JOIN checks CROSS JOIN fingerprints;
ROLLBACK;
