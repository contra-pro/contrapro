-- READ ONLY. First confirm Dashboard project gllsiklbvqpxzucvkehw and SQL role postgres.
-- The project name below is the expected UI binding, not SQL proof of project identity.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='10s';
WITH h AS (
 SELECT ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version LIMIT 64) AS versions,
        (SELECT count(*) FROM supabase_migrations.schema_migrations) AS total
)
SELECT 'gllsiklbvqpxzucvkehw' AS project_ref_to_confirm_in_dashboard,
 current_database() AS database_name, current_user AS effective_role, session_user AS session_role,
 current_setting('server_version_num') AS postgres_version_num,
 current_setting('transaction_read_only') AS read_only,
 COALESCE((SELECT NOT rolsuper AND rolbypassrls AND rolcreaterole AND rolcreatedb AND rolreplication AND rolinherit AND rolcanlogin FROM pg_roles WHERE rolname=current_user),false) AS principal_matches_observed,
 h.total AS history_rows, h.versions AS observed_history,
 h.total=13 AND h.versions=ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200']::text[] AS history_exact_0000_0012,
 (SELECT count(*)=1 AND COALESCE(bool_and(id='0000_roles.sql' AND ordinal=0 AND checksum='21151a1df3618242132084c03f86916280e6c1503e3303b60c87a411beb098b7' AND runner_version=1),false) FROM migration_control.journal) AS foundation_0000_checksum_matches,
 (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='r' AND n.nspname IN ('identity','tenancy','app_private','platform')) AS application_tables_including_platform,
 (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('identity','tenancy','app_private','platform') OR n.nspname='public' AND p.proname LIKE 'contratpro_%') AS application_functions,
 (SELECT count(*) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('identity','tenancy','app_private','platform','public')) AS application_rls_policies,
 (SELECT count(*) FROM auth.users) AS auth_user_count,
 (SELECT count(*) FROM storage.buckets) AS storage_bucket_count,
 (SELECT count(*) FROM storage.objects) AS storage_object_count
FROM h;
ROLLBACK;
