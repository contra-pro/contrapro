-- READ ONLY: observe permanent state, never infer a past rollback from current-session temp tables.
-- Dashboard project must be gllsiklbvqpxzucvkehw, SQL role postgres.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='10s';
WITH h AS (
 SELECT count(*) AS n,ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version LIMIT 64) AS versions
 FROM supabase_migrations.schema_migrations
), t AS (
 SELECT count(*) FILTER(WHERE to_regclass(name) IS NOT NULL) AS present,
 jsonb_object_agg(name,to_regclass(name) IS NOT NULL) AS objects
 FROM (VALUES('tenancy.rental_contracts'),('app_private.rental_numbers'),('app_private.rental_creation_receipts'),('app_private.rental_confirmation_receipts')) v(name)
), f AS (
 SELECT count(DISTINCT n.nspname||'.'||p.proname) AS present FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname||'.'||p.proname=ANY(ARRAY['app_private.rental_member','app_private.rental_receipt_immutable','app_private.rental_history_guard','app_private.rental_price','app_private.rental_input','app_private.rental_number','app_private.rental_lock','app_private.rental_available','public.contratpro_rental_create','public.contratpro_rental_detail','public.contratpro_rental_list','app_private.rental_change','public.contratpro_rental_update_draft','public.contratpro_rental_confirm','public.contratpro_rental_start','public.contratpro_rental_complete','public.contratpro_rental_cancel','public.contratpro_rental_extend']::text[])
), b AS (
 SELECT ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200']::text[] AS versions
), l AS (
 SELECT count(*) AS holders FROM pg_locks WHERE locktype='advisory' AND classid=1129337680::oid AND objid=202611::oid AND objsubid=2 AND granted AND pid<>pg_backend_pid()
), r AS (SELECT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='contratpro_rental_writer') AS present)
SELECT current_database() AS database_name,current_user AS effective_role,session_user AS session_role,
 current_setting('server_version_num') AS postgres_version_num,h.n AS history_rows,h.versions AS observed_history,
 '20261120001300'=ANY(h.versions) AS version_0013_recorded,t.objects AS rental_tables,r.present AS rental_writer_role_exists,
 f.present AS rental_routine_names_present,l.holders AS other_migration_lock_holders,
 CASE WHEN current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' OR current_setting('server_version_num')<>'170011' OR l.holders<>0 THEN 'INCONSISTENT_OR_ACTIVE_STOP'
 WHEN h.n=13 AND h.versions=b.versions AND t.present=0 AND NOT r.present AND f.present=0 THEN 'NO_COMMITTED_0013_OBSERVED'
 WHEN h.n=14 AND h.versions=b.versions||ARRAY['20261120001300']::text[] AND t.present=4 AND r.present AND f.present=18 THEN '0013_PRESENT_RUN_POSTCHECK_DO_NOT_REAPPLY'
 ELSE 'INCONSISTENT_OR_ACTIVE_STOP' END AS checkpoint_status
FROM h CROSS JOIN t CROSS JOIN f CROSS JOIN b CROSS JOIN l CROSS JOIN r;
ROLLBACK;
