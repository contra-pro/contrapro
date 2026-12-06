BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='10s';
WITH binding AS (
 SELECT current_database() AS database,session_user::text AS login,current_user::text AS effective,current_setting('server_version_num') AS version,current_setting('transaction_read_only') AS read_only,current_setting('transaction_isolation') AS isolation,
 (SELECT ssl FROM pg_catalog.pg_stat_ssl WHERE pid=pg_backend_pid()) AS backend_ssl,
 (SELECT COALESCE(jsonb_agg(version::text ORDER BY version),'[]'::jsonb) FROM supabase_migrations.schema_migrations) AS history,
 (SELECT COALESCE(jsonb_agg(jsonb_build_object('name',p.proname,'owner',pg_catalog.pg_get_userbyid(p.proowner),'definitionSha256',encode(sha256(convert_to(pg_catalog.pg_get_functiondef(p.oid),'UTF8')),'hex')) ORDER BY p.proname),'[]'::jsonb) FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='extensions' AND pg_catalog.pg_get_function_identity_arguments(p.oid)='' AND p.proname IN ('grant_pg_cron_access','grant_pg_graphql_access','grant_pg_net_access','pgrst_ddl_watch','pgrst_drop_watch','set_graphql_placeholder')) AS functions,
 (SELECT COALESCE(jsonb_agg(jsonb_build_object('name',e.evtname,'routine',p.oid::regprocedure::text,'event',e.evtevent,'enabled',e.evtenabled::text,'owner',pg_catalog.pg_get_userbyid(p.proowner),'tags',to_jsonb(e.evttags)) ORDER BY e.evtname),'[]'::jsonb) FROM pg_catalog.pg_event_trigger e JOIN pg_catalog.pg_proc p ON p.oid=e.evtfoid) AS events
)
SELECT jsonb_build_object('id','B0-binding','guard',1/CASE WHEN database='postgres' AND login='postgres' AND effective='postgres' AND version='170011' AND read_only='on' AND isolation='repeatable read' AND history='["20261115000000","20261115000100","20261115000200","20261115000300","20261115000400","20261115000500","20261115000600","20261116000700","20261118000800","20261118000900","20261118001000","20261119001100","20261119001200"]'::jsonb AND functions='[{"name":"grant_pg_cron_access","owner":"supabase_admin","definitionSha256":"eb3fa2e82a0135bc04a6236f93331911861c91b45d72cba5d9c03c1be2c34b4c"},{"name":"grant_pg_graphql_access","owner":"supabase_admin","definitionSha256":"9ec845adab4ba00bbf7740458b6c4461094697023f0f7adc693b373e2ea54f68"},{"name":"grant_pg_net_access","owner":"supabase_admin","definitionSha256":"e38c4060751c9695123350596f1cb0d0c943015f3267a2a455d8efe02c711184"},{"name":"pgrst_ddl_watch","owner":"supabase_admin","definitionSha256":"66c99caf2c3af1e5160a809bbd7dc47ae9fb7e583d782168a67402965864c0c2"},{"name":"pgrst_drop_watch","owner":"supabase_admin","definitionSha256":"853337f0cff2faf3f88c785e0a8a1910b60f9967ed5f9f1f6df4ea0c18a37385"},{"name":"set_graphql_placeholder","owner":"supabase_admin","definitionSha256":"b0cadab880dc68f569b3e01057dc6f5acee9d05e122de6f4256130ae330bbcec"}]'::jsonb AND events='[{"name":"issue_graphql_placeholder","routine":"extensions.set_graphql_placeholder()","event":"sql_drop","enabled":"O","owner":"supabase_admin","tags":["DROP EXTENSION"]},{"name":"issue_pg_cron_access","routine":"extensions.grant_pg_cron_access()","event":"ddl_command_end","enabled":"O","owner":"supabase_admin","tags":["CREATE EXTENSION"]},{"name":"issue_pg_graphql_access","routine":"extensions.grant_pg_graphql_access()","event":"ddl_command_end","enabled":"O","owner":"supabase_admin","tags":["CREATE EXTENSION"]},{"name":"issue_pg_net_access","routine":"extensions.grant_pg_net_access()","event":"ddl_command_end","enabled":"O","owner":"supabase_admin","tags":["CREATE EXTENSION"]},{"name":"pgrst_ddl_watch","routine":"extensions.pgrst_ddl_watch()","event":"ddl_command_end","enabled":"O","owner":"supabase_admin","tags":null},{"name":"pgrst_drop_watch","routine":"extensions.pgrst_drop_watch()","event":"sql_drop","enabled":"O","owner":"supabase_admin","tags":null}]'::jsonb THEN 1 ELSE 0 END,'binding',to_jsonb(binding)) FROM binding;
WITH RECURSIVE wanted(name) AS (VALUES ('dashboard_user'::text),('supabase_etl_admin'),('supabase_realtime_admin')),
closure(oid) AS (
 SELECT oid FROM pg_catalog.pg_roles WHERE rolname IN(SELECT name FROM wanted)
 UNION SELECT x.oid FROM closure c JOIN pg_catalog.pg_auth_members m ON m.member=c.oid CROSS JOIN LATERAL (VALUES (m.roleid),(m.grantor)) x(oid)
),
edges AS (
 SELECT g.rolname AS role,u.rolname AS member,z.rolname AS grantor,m.admin_option AS admin,m.inherit_option AS inherit,m.set_option AS set
 FROM pg_catalog.pg_auth_members m JOIN pg_catalog.pg_roles g ON g.oid=m.roleid JOIN pg_catalog.pg_roles u ON u.oid=m.member JOIN pg_catalog.pg_roles z ON z.oid=m.grantor
 WHERE m.member IN(SELECT oid FROM closure) OR g.rolname IN(SELECT name FROM wanted) OR z.rolname IN(SELECT name FROM wanted)
), names(name) AS (SELECT name FROM wanted UNION SELECT role FROM edges UNION SELECT member FROM edges UNION SELECT grantor FROM edges),
attributes AS (
 SELECT r.rolname,r.rolsuper,r.rolinherit,r.rolcreaterole,r.rolcreatedb,r.rolcanlogin,r.rolreplication,r.rolbypassrls,r.rolconnlimit,
 r.rolvaliduntil::text AS valid_until,pg_catalog.pg_has_role('postgres',r.oid,'USAGE') AS postgres_usage,pg_catalog.pg_has_role('postgres',r.oid,'SET') AS postgres_set,
 COALESCE((SELECT jsonb_agg(x ORDER BY x) FROM unnest(r.rolconfig) x WHERE split_part(x,'=',1) IN ('search_path','row_security','statement_timeout','lock_timeout','idle_in_transaction_session_timeout','timezone')), '[]'::jsonb) AS reviewed_settings,
 COALESCE((SELECT jsonb_agg(CASE WHEN split_part(x,'=',1) ~ '^[a-z_][a-z_0-9.]{0,100}$' THEN split_part(x,'=',1) ELSE 'REDACTED_UNUSUAL_KEY' END ORDER BY x) FROM unnest(r.rolconfig) x WHERE split_part(x,'=',1) NOT IN ('search_path','row_security','statement_timeout','lock_timeout','idle_in_transaction_session_timeout','timezone')), '[]'::jsonb) AS unreviewed_setting_keys,
 (SELECT count(*) FROM pg_catalog.pg_shdepend d WHERE d.refclassid='pg_catalog.pg_authid'::regclass AND d.refobjid=r.oid AND d.deptype='o' AND d.dbid=(SELECT oid FROM pg_catalog.pg_database WHERE datname=current_database())) AS database_owned_object_count
 FROM pg_catalog.pg_roles r JOIN names n ON n.name=r.rolname
)
SELECT jsonb_build_object('id','B1-roles','requested', (SELECT jsonb_agg(name ORDER BY name) FROM wanted),
 'role_count',(SELECT count(*) FROM attributes),'roles',COALESCE((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.rolname) FROM (SELECT * FROM attributes ORDER BY rolname LIMIT 48) a),'[]'::jsonb),
 'membership_count',(SELECT count(*) FROM edges),'memberships',COALESCE((SELECT jsonb_agg(to_jsonb(e) ORDER BY e.role,e.member,e.grantor) FROM (SELECT * FROM edges ORDER BY role,member,grantor LIMIT 160) e),'[]'::jsonb));

ROLLBACK;
