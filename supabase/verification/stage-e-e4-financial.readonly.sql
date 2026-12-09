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
SELECT jsonb_build_object('status',CASE WHEN installed THEN 'E4_FINANCIAL_INSTALL_POSTCHECK_PASSED' ELSE 'E4_FINANCIAL_INSTALL_PRECHECK_READY' END,
 'passed',(SELECT bool_and(v='true'::jsonb) FROM jsonb_each(checks.value) x(k,v)),
 'checks',checks.value,'business_sha256',business_sha256,'existing_policies_sha256',existing_policies_sha256,'existing_authorizations_sha256',existing_authorizations_sha256
) AS e4_financial_installation FROM phase CROSS JOIN checks CROSS JOIN fingerprints;
ROLLBACK;
