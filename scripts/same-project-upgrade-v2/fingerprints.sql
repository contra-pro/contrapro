-- Private aggregate preservation manifest, within the authorized sensitive backup.
-- psql executes ONLY the generated SELECTs. No records/identifiers are output.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='5s'; SET LOCAL lock_timeout='2s'; SET LOCAL idle_in_transaction_session_timeout='10s';
DO $scope$ BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION 'Backup fingerprint identity drift'; END IF;
 IF (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p') AND NOT c.relispartition AND n.nspname IN ('identity','tenancy','app_private','platform','auth','storage','supabase_migrations','migration_control'))>128 THEN RAISE EXCEPTION 'Fingerprint relation scope exceeded'; END IF;
END $scope$;
SELECT format(
 'SELECT json_build_object(''relation'',%L,''rows'',count(*),''multisetSha256'',encode(sha256(convert_to(COALESCE(string_agg(h,E''\n'' ORDER BY h),''''),''UTF8'')),''hex''))::text FROM (SELECT encode(sha256(convert_to(to_jsonb(t)::text,''UTF8'')),''hex'') AS h FROM %I.%I AS t) AS hashes;',
 n.nspname||'.'||c.relname,n.nspname,c.relname)
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE c.relkind IN ('r','p') AND NOT c.relispartition
 AND n.nspname IN ('identity','tenancy','app_private','platform','auth','storage','supabase_migrations','migration_control')
ORDER BY n.nspname,c.relname
\gexec
ROLLBACK;
