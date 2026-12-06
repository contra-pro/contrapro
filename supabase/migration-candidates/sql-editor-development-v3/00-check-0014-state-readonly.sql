-- READ ONLY. Dashboard project: gllsiklbvqpxzucvkehw. Run this entire file in a fresh SQL Editor tab.
-- No temp objects, lock acquisition, history repair, or migration replay.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='10s';
WITH expected_history AS (
 SELECT ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300']::text[] AS before_versions
), history AS (
 SELECT count(*) AS rows,ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version LIMIT 64) AS versions FROM supabase_migrations.schema_migrations
), expected_columns(name,default_value) AS (
 VALUES('category','unspecified'),('fuel_type','unspecified'),('transmission','unspecified'),('rental_status','unknown'),('state','active')
), columns_observed AS (
 SELECT count(a.attname) AS present,
 count(*) FILTER(WHERE a.atttypid='text'::regtype AND a.attnotnull AND pg_get_expr(d.adbin,d.adrelid)=quote_literal(e.default_value)||'::text') AS matching,
 jsonb_object_agg(e.name,jsonb_build_object('present',a.attname IS NOT NULL,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid))) AS details
 FROM expected_columns e LEFT JOIN pg_attribute a ON a.attrelid=to_regclass('tenancy.vehicles') AND a.attname=e.name AND a.attnum>0 AND NOT a.attisdropped LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
), routines AS (
 SELECT count(DISTINCT n.nspname||'.'||p.proname) AS names_present,
 coalesce(jsonb_agg(jsonb_build_object('routine',n.nspname||'.'||p.proname,'arguments',pg_get_function_identity_arguments(p.oid),'owner',pg_get_userbyid(p.proowner),'security_definer',p.prosecdef,'settings',p.proconfig,'public_execute',EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) acl WHERE acl.grantee=0 AND acl.privilege_type='EXECUTE'),'authenticated_execute',has_function_privilege('authenticated',p.oid,'EXECUTE')) ORDER BY n.nspname,p.proname,p.oid),'[]'::jsonb) AS details,
 count(*) FILTER(WHERE p.prosecdef AND EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) acl WHERE acl.grantee=0 AND acl.privilege_type='EXECUTE')) AS public_definer_leaks
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname||'.'||p.proname=ANY(ARRAY['app_private.vehicle_allowed','app_private.vehicle_payload','app_private.normalize_vehicle','app_private.valid_vehicle','app_private.vehicle_guard','public.contratpro_vehicles_permissions','public.contratpro_vehicles_search','public.contratpro_vehicles_list','public.contratpro_vehicle_detail','public.contratpro_vehicle_create','public.contratpro_vehicle_update','public.contratpro_vehicle_archive']::text[])
), migration_locks AS (
 SELECT count(*) FILTER(WHERE locktype='advisory' AND classid=1129337680::oid AND objid=202611::oid AND objsubid=2 AND granted) AS other_advisory_holders,
 coalesce(jsonb_agg(jsonb_build_object('pid',pid,'locktype',locktype,'mode',mode,'granted',granted,'relation',relation::regclass::text)) FILTER(WHERE locktype='relation'),'[]'::jsonb) AS relevant_relation_locks
 FROM pg_locks WHERE pid<>pg_backend_pid() AND ((locktype='advisory' AND classid=1129337680::oid AND objid=202611::oid AND objsubid=2) OR (locktype='relation' AND relation IN(to_regclass('supabase_migrations.schema_migrations'),to_regclass('tenancy.vehicles')) AND mode IN('ShareRowExclusiveLock','AccessExclusiveLock','ShareLock','ShareUpdateExclusiveLock','ExclusiveLock')))
), capabilities AS (
 SELECT EXISTS(SELECT 1 FROM tenancy.permissions WHERE key='vehicles.archive') AS archive_permission,
 coalesce((SELECT relrowsecurity AND pg_get_userbyid(relowner)='postgres' FROM pg_class WHERE oid=to_regclass('tenancy.vehicles')),false) AS vehicles_rls_and_owner,
 (SELECT count(*)=4 AND bool_and(has_column_privilege('authenticated','tenancy.vehicles',a.attname,'INSERT') AND has_column_privilege('authenticated','tenancy.vehicles',a.attname,'UPDATE')) FROM pg_attribute a WHERE a.attrelid=to_regclass('tenancy.vehicles') AND a.attname=ANY(ARRAY['category','fuel_type','transmission','rental_status']) AND NOT a.attisdropped) AS new_column_write_grants,
 coalesce((SELECT has_column_privilege('authenticated','tenancy.vehicles',a.attname,'UPDATE') FROM pg_attribute a WHERE a.attrelid=to_regclass('tenancy.vehicles') AND a.attname='state' AND NOT a.attisdropped),false) AS state_update_grant
)
SELECT current_database() AS database_name,current_user AS effective_role,session_user AS session_role,current_setting('server_version_num') AS postgres_version_num,current_setting('transaction_read_only') AS read_only,
 h.rows AS history_rows,h.versions AS observed_history,h.versions=e.before_versions AS exact_through_0013,h.versions=e.before_versions||ARRAY['20261122001400']::text[] AS exact_through_0014,
 c.details AS vehicle_columns,r.details AS vehicle_routines,p.*,l.*,
 (SELECT count(*) FROM auth.users) AS auth_user_count,(SELECT count(*) FROM storage.buckets) AS storage_bucket_count,(SELECT count(*) FROM storage.objects) AS storage_object_count,
 CASE WHEN current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' OR current_setting('server_version_num')<>'170011' OR l.other_advisory_holders<>0 OR jsonb_array_length(l.relevant_relation_locks)<>0 THEN 'STOP_IDENTITY_OR_ACTIVE_LOCK'
 WHEN h.rows=15 AND h.versions=e.before_versions||ARRAY['20261122001400']::text[] AND c.matching=5 AND r.names_present=12 AND r.public_definer_leaks=0 AND p.archive_permission AND p.vehicles_rls_and_owner AND p.new_column_write_grants AND p.state_update_grant THEN '0014_RECORDED_OBJECTS_MATCH_RUN_INDEPENDENT_POSTCHECK_DO_NOT_REPLAY'
 WHEN h.rows=14 AND h.versions=e.before_versions AND c.present=0 THEN '0014_NOT_RECORDED_NO_NEW_COLUMNS_REVIEW_BEFORE_ANY_RETRY'
 ELSE 'STOP_HISTORY_SCHEMA_OR_PERMISSION_MISMATCH' END AS checkpoint_status
FROM expected_history e CROSS JOIN history h CROSS JOIN columns_observed c CROSS JOIN routines r CROSS JOIN migration_locks l CROSS JOIN capabilities p;
ROLLBACK;
