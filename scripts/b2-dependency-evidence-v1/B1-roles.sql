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
