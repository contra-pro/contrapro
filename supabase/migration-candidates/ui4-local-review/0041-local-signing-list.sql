BEGIN;
SET LOCAL lock_timeout='4s';
SET LOCAL statement_timeout='45s';
SET LOCAL search_path=pg_catalog,pg_temp;
DO $fix$
DECLARE
 fn regprocedure:='app_private.signing_command_before_a3(uuid,uuid,text,text,jsonb)'::regprocedure;
 old_body text;
 original text;
 stamp jsonb;
 old_sql text:=$o$SELECT COALESCE(jsonb_agg(app_private.signing_view(x) ORDER BY x.id),'[]'::jsonb) INTO result FROM app_private.signing_sessions x WHERE agency_id=aid AND rental_id=(p->>'rentalId')::uuid;$o$;
 new_sql text:=$n$SELECT COALESCE(jsonb_agg(app_private.signing_view(signing_row) ORDER BY signing_row.id),'[]'::jsonb) INTO result FROM app_private.signing_sessions AS signing_row WHERE signing_row.agency_id=aid AND signing_row.rental_id=(p->>'rentalId')::uuid;$n$;
BEGIN
 IF current_database()<>'postgres' OR session_user<>'postgres' OR current_user<>session_user OR inet_server_addr() IS NOT NULL OR current_setting('server_version_num')<>'170011'
 OR (SELECT system_identifier::text FROM pg_control_system()) IS DISTINCT FROM current_setting('srsui4.target')
 OR NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'local guard'; END IF;
 LOCK TABLE supabase_migrations.schema_migrations IN EXCLUSIVE MODE NOWAIT;
 IF (SELECT count(*)<>29 OR max(version)<>'20261215004000' FROM supabase_migrations.schema_migrations) THEN RAISE EXCEPTION 'history'; END IF;
 SELECT prosrc,pg_get_functiondef(fn),to_jsonb(p)-'prosrc' INTO STRICT old_body,original,stamp FROM pg_proc p WHERE oid=fn;
 IF encode(sha256(convert_to(old_body,'UTF8')),'hex')<>'2780859d51bab0d6d0e0c30a5a3bf9bdb47550eea2d0beabb7aed49fc2ae8a04' OR cardinality(string_to_array(original,old_sql))<>2 THEN RAISE EXCEPTION 'source';END IF;
 EXECUTE replace(original,old_sql,new_sql);
 IF NOT EXISTS(SELECT FROM pg_proc p WHERE oid=fn AND prosrc=replace(old_body,old_sql,new_sql) AND to_jsonb(p)-'prosrc'=stamp) THEN RAISE EXCEPTION 'identity or authority'; END IF;
 INSERT INTO supabase_migrations.schema_migrations(version,name,statements) VALUES('20261222004100','local_signing_list_alias',ARRAY[]::text[]);
END $fix$;
NOTIFY pgrst,'reload schema';
COMMIT;
SELECT 'committed';
