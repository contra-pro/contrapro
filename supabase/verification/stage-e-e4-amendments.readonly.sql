-- Independent installation metadata/readback only. No fixture mutation or keys.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='15s';SET LOCAL lock_timeout='1s';SET LOCAL search_path=pg_catalog;SET LOCAL row_security=on;
WITH scope AS(
 SELECT to_regclass('app_private.rental_amendments') IS NOT NULL AS installed,
 ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) AS history,
 ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200','20261208003300','20261208003400','20261209003500','20261209003600','20261209003700']::text[] AS predecessor
), pins(signature,before_sha,after_sha) AS(VALUES
 ('app_private.e4_driver_eligibility()','d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552','d6b720e13e4c3164d8a84d7e517b71fbab51b9fbd0738e624373578f98744814'),
 ('app_private.rental_available(uuid,uuid,uuid,timestamptz,timestamptz)','6329e0ff0970f9de0285280c97d8c2f805eda9608b7ec030fd2e16ee40f65861','f689cc5a340c0e5e1098d16e73fff157841af9f13378862c0e6c21c5ae799664'),
 ('app_private.signing_command_before_b1(uuid,uuid,text,text,jsonb)','81dd45fbacbdd79098fe82bdf0a6534a191027d4f20ff9c4a289da8d89e8558f','81dd45fbacbdd79098fe82bdf0a6534a191027d4f20ff9c4a289da8d89e8558f'),
 ('app_private.signing_command_before_a3(uuid,uuid,text,text,jsonb)','58583768d0c1dfb822ee0a4ee2fa68f156b3f9bc68f4c4b3086abd33a69b2d1d','660957e0890211882cef5ee825dcc4b56504e93fcfb3b2907187cf28c2336be0'),
 ('app_private.signing_supersede()','352b12692fa1361f841e1ebb91653555552d96644d93d53881ffd2f9c287bfa2','3e3f41c7a01ffacda3ca71d595586d4e7408bbdd2c649e7425f716202a3fae6f'),
 ('public.contratpro_command_journal(uuid,text,jsonb)','576ea457dd8f21b2e5f4b4e669e451bf1b2d812edb3ee25ba9ef2190159390a0','7eb537ce9d4d6f091cc733a237d7db68d23a87b3cc79253d2c7c3c80f899a620'),
 ('public.contratpro_documents(uuid,text,jsonb)','9bc70c37e4fcaa9f0d6d72a53b9b0b9cafd713c84c4854c6548024c70a0ba47e','79e628f9485b9cd85b0e369ddcaffc29041d8168c49477ab1fb43e6e2c831274'),
 ('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)','0a317f9403996b05cbb4df08d2c1ebd589ad910757949b59b6a185b216b7a5f9','a8ec0db74a04bfafbe615606f6bfbd767c7c4d7d1a605ad185d2e29a45629eb4')
), sources AS(
 SELECT signature,encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex') AS observed,
 CASE WHEN s.installed THEN after_sha ELSE before_sha END AS expected
 FROM pins CROSS JOIN scope s LEFT JOIN pg_proc p ON p.oid=to_regprocedure(signature)
), objects AS(
 SELECT c.* FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='app_private' AND c.relname IN('rental_amendments','rental_amendment_events','driver_licence_history')
), checks AS(
 SELECT jsonb_build_object(
 'target_verified',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('server_version_num')='170011',
 'read_only',current_setting('transaction_read_only')='on',
 'exact_history',history=CASE WHEN installed THEN predecessor||ARRAY['20261209003800'] ELSE predecessor END,
 'exact_predecessor_or_installed_sources',(SELECT count(*)=8 AND bool_and(observed IS NOT NULL AND observed=expected) FROM sources),
 'complete_objects',(SELECT count(*)=CASE WHEN s.installed THEN 3 ELSE 0 END FROM objects),
 'forced_private_rls',NOT EXISTS(SELECT FROM objects WHERE NOT relrowsecurity OR NOT relforcerowsecurity),
 'no_direct_business_role_access',NOT EXISTS(SELECT FROM objects CROSS JOIN (VALUES('anon'),('authenticated'),('service_role')) roles(name) WHERE has_table_privilege(roles.name,objects.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')),
 'writer_roles_safe',NOT EXISTS(SELECT FROM pg_roles WHERE rolname IN('contratpro_rental_writer','contratpro_a1_writer') AND(rolcanlogin OR rolsuper OR rolinherit OR rolbypassrls)),
 'read_gateway_narrow',NOT installed OR EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('public.contratpro_rental_amendments(uuid,uuid)') AND prosecdef AND proowner='contratpro_rental_writer'::regrole AND proconfig@>ARRAY['search_path=pg_catalog, pg_temp','row_security=on']),
 'licence_observer_narrow',NOT installed OR EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('app_private.a38_licence_observed()') AND prosecdef AND proowner='contratpro_rental_writer'::regrole AND NOT has_function_privilege('authenticated',oid,'EXECUTE') AND NOT has_function_privilege('anon',oid,'EXECUTE')),
 'full_business_visibility',NOT(row_security_active('tenancy.rental_contracts'::regclass) OR row_security_active('app_private.rental_document_versions'::regclass) OR row_security_active('app_private.signing_sessions'::regclass) OR row_security_active('app_private.rental_payments'::regclass))) AS value,s.installed
 FROM scope s
), business AS(
 SELECT encode(sha256(convert_to(jsonb_build_object(
 'rentals',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,id),'[]') FROM tenancy.rental_contracts x),
 'clients',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,id),'[]') FROM tenancy.clients x),
 'vehicles',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,id),'[]') FROM tenancy.vehicles x),
 'snapshots',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,contract_id,version),'[]') FROM app_private.rental_document_versions x),
 'documents',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,id),'[]') FROM app_private.contract_artifacts x),
 'signatures',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,id),'[]') FROM app_private.signing_sessions x),
 'payments',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,sequence),'[]') FROM app_private.rental_payments x),
 'inspections',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,rental_id,stage),'[]') FROM app_private.rental_inspections x),
 'journal',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.command_journal x))::text,'UTF8')),'hex') AS sha
)
SELECT jsonb_build_object('status',CASE WHEN NOT EXISTS(SELECT FROM jsonb_each(checks.value) WHERE value<>'true'::jsonb) THEN CASE WHEN installed THEN 'E4_AMENDMENTS_INSTALL_POSTCHECK_PASSED' ELSE 'E4_AMENDMENTS_INSTALL_PRECHECK_READY' END ELSE 'E4_AMENDMENTS_INSTALL_BLOCKED' END,
 'passed',NOT EXISTS(SELECT FROM jsonb_each(checks.value) WHERE value<>'true'::jsonb),'checks',checks.value,'business_sha256',business.sha,
 'sources',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'sha256',observed) ORDER BY signature) FROM sources)) AS e4_amendment_installation
FROM checks CROSS JOIN business;
ROLLBACK;
