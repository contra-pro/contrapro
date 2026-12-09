-- Public independent metadata readback after 0036. No private binding or business write.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
WITH sources(signature,sha) AS (VALUES
 ('app_private.e4_driver_eligibility()','d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552'),
 ('public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb)','88256fd844241130f66f4dfeecd1fa0054187aeffe49cf76e9182647878489b3'),
 ('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)','5d402f7a46cba012ddce09d13fa900623f825655450fea053d0f6aebb3086386'),
 ('public.contratpro_rental_command_result(uuid,uuid,integer,uuid,text,jsonb)','a23bcc6e68e908ef4983a5779e25bc59b91a34241f5e6366551e9fdb7151cee7'),
 ('app_private.e44_document_readiness(uuid,uuid)','3ff07af0726cfaa0eeb530b5d10e23e4c2c91a82d6208c69f27f477c3110112a'),
 ('public.contratpro_rental_workflow(uuid,uuid)','84259592cd6cf7b3959d68eb040029b6d7b5ce4df02b0879b93550c13e6c328a')
), checks AS(SELECT jsonb_build_object(
 'operator_binding',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('server_version_num')='170011' AND current_setting('transaction_read_only')='on',
 'history_count_tip',(SELECT count(*)=37 AND max(version)='20261209003600' FROM supabase_migrations.schema_migrations),
 'four_versions',(SELECT count(*)=4 FROM supabase_migrations.schema_migrations WHERE version IN('20261208003300','20261208003400','20261209003500','20261209003600')),
 'composed_sources',NOT EXISTS(SELECT FROM sources s LEFT JOIN pg_proc p ON p.oid=to_regprocedure(s.signature) WHERE p.oid IS NULL OR encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')<>s.sha),
 'forced_rls',NOT EXISTS(SELECT FROM pg_class WHERE oid IN('tenancy.clients'::regclass,'tenancy.vehicles'::regclass,'tenancy.rental_contracts'::regclass,'app_private.rental_command_receipts'::regclass) AND (NOT relrowsecurity OR NOT relforcerowsecurity)),
 'no_direct_writes',NOT has_table_privilege('authenticated','tenancy.rental_contracts','INSERT,UPDATE,DELETE') AND NOT has_table_privilege('authenticated','app_private.rental_payments','SELECT,INSERT,UPDATE,DELETE'),
 'writer_attributes',(SELECT count(*)=2 AND bool_and(NOT(rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) FROM pg_roles WHERE rolname IN('contratpro_rental_writer','contratpro_a1_writer')),
 'no_writer_schema_create',NOT has_schema_privilege('contratpro_rental_writer','public','CREATE') AND NOT has_schema_privilege('contratpro_rental_writer','app_private','CREATE'),
 'workflow_rpc_acl',has_function_privilege('authenticated','public.contratpro_rental_workflow(uuid,uuid)','EXECUTE') AND NOT has_function_privilege('anon','public.contratpro_rental_workflow(uuid,uuid)','EXECUTE') AND NOT has_function_privilege('service_role','public.contratpro_rental_workflow(uuid,uuid)','EXECUTE'),
 'valid_indexes',NOT EXISTS(SELECT FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN('tenancy','app_private','identity') AND (NOT i.indisvalid OR NOT i.indisready)),
 'valid_constraints',NOT EXISTS(SELECT FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace WHERE n.nspname IN('tenancy','app_private','identity') AND NOT c.convalidated),
 'no_pending_inspection',NOT EXISTS(SELECT FROM app_private.rental_inspection_pending)
 ) AS value)
SELECT jsonb_build_object('status','E4_INTEGRATED_INSTALLATION_READBACK','passed',(SELECT bool_and(v='true'::jsonb) FROM jsonb_each(checks.value) x(k,v)),'checks',checks.value) AS e4_integrated_installation FROM checks;
ROLLBACK;
