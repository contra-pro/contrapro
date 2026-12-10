-- Public read-only metadata inventory, no project identity inferred from database name.
-- Run only after separate remote-read authorization. Keep resource bindings private.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
SELECT jsonb_build_object(
 'status','E4_PLATFORM_METADATA_INVENTORY_NOT_ACTIVATION_APPROVAL',
 'read_only',current_setting('transaction_read_only')='on',
 'postgres_version_num',current_setting('server_version_num'),
 'sql_editor_authority',current_database()='postgres' AND current_user='postgres' AND session_user='postgres',
 'history',(SELECT jsonb_agg(version ORDER BY version) FROM supabase_migrations.schema_migrations),
 'pgcrypto',(SELECT jsonb_build_object('version',extversion,'schema',n.nspname) FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace WHERE extname='pgcrypto'),
 'writer_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'login',rolcanlogin,'superuser',rolsuper,'bypass_rls',rolbypassrls) ORDER BY rolname) FROM pg_roles WHERE rolname LIKE 'contratpro%writer'),
 'rls',(SELECT jsonb_agg(jsonb_build_object('schema',n.nspname,'table',c.relname,'enabled',c.relrowsecurity,'forced',c.relforcerowsecurity) ORDER BY n.nspname,c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='r' AND n.nspname IN('tenancy','app_private','identity')),
 'public_rpc_sources',(SELECT jsonb_agg(jsonb_build_object('signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),'security_definer',p.prosecdef,'acl',p.proacl::text,'body_sha256',encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')) ORDER BY p.oid::regprocedure::text) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname LIKE 'contratpro%'),
 'private_document_bucket',(SELECT count(*)=1 AND bool_and(NOT public) FROM storage.buckets WHERE id='contract-documents'),
 'project_identity','NOT_ESTABLISHED_BY_SQL_DATABASE_NAME',
 'backup_current','NOT_OBSERVED',
 'restore_tested','NOT_OBSERVED',
 'private_key_values','NEVER_SELECTED'
) AS e4_platform_metadata;
ROLLBACK;
