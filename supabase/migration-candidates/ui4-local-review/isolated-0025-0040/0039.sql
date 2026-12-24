-- E4 forward correction 0039. LOCAL CANDIDATE ONLY; no remote installation authority.
-- Preserve 0020/0033-0038. A fresh operational precheck is required before operator installation.
BEGIN;
DO $local$ BEGIN IF current_database()<>'postgres' OR session_user<>'postgres' OR current_user<>session_user OR inet_server_addr() IS NOT NULL OR current_setting('listen_addresses')<>'127.0.0.1' OR (SELECT system_identifier::text FROM pg_control_system())<>'7721811552849371183' OR current_setting('server_version_num')<>'170011' OR NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'isolated target required'; END IF; END $local$;

SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
SET LOCAL statement_timeout='30s'; SET LOCAL lock_timeout='2s';
LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
DO $guard$
BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
  OR current_setting('server_version_num')<>'170011'
  OR NOT (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) THEN RAISE EXCEPTION '0039_TARGET_MISMATCH'; END IF;
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version)
  IS DISTINCT FROM ARRAY['20261118000900','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200','20261208003300','20261208003400','20261209003500','20261209003600','20261209003700','20261209003800']::text[] THEN RAISE EXCEPTION '0039_HISTORY_MISMATCH_NO_REPLAY'; END IF;
 IF EXISTS(SELECT FROM (VALUES ('app_private.billing_storage()','9ab449eedc0a1d6c17b1427999d3ec99c816e5397c5782d860e1214eb980e62d'),('app_private.billing_reserve(uuid,text,text,bigint)','7543949fed60d607571c132d2c1fb4341c1c9752615a0048246f8438d1adbaff'),('app_private.billing_settle(uuid,text,text,boolean)','a2fa6ebcbcebf9fb0381260b333e7ac5a5df2c67c29666c10caf9c6c86da46c4'),('app_private.billing_access(uuid,text)','e6dafd002234714dea4c84bc63137fcf0a17f54cbedf0a19dd555c287e7b9cae'),('app_private.billing_refresh(uuid)','881bae768244e84a014b1cd96a8ac4c379e1ed13f638e8adfc2a4c1e65bb035a'),('app_private.billing_transition(uuid,text,uuid,text)','6139ff3d09ff1db7cb3e328fe6639e0da155dfa7aeba153c202511f764309db0')) v(signature,hash)
  LEFT JOIN pg_proc p ON p.oid=to_regprocedure(v.signature)
  WHERE p.oid IS NULL OR encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')<>v.hash
   OR p.proowner<>'contratpro_billing_writer'::regrole
   OR p.prosecdef IS DISTINCT FROM (v.signature LIKE 'app_private.billing_storage(%' OR v.signature LIKE 'app_private.billing_reserve(%' OR v.signature LIKE 'app_private.billing_settle(%')
   OR p.proconfig IS DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','row_security=on']::text[]
   OR has_function_privilege('authenticated',p.oid,'EXECUTE') OR has_function_privilege('anon',p.oid,'EXECUTE') OR has_function_privilege('service_role',p.oid,'EXECUTE')) THEN RAISE EXCEPTION '0039_BILLING_PREDECESSOR_DRIFT'; END IF;
 IF to_regprocedure('app_private.billing_storage_commit()') IS NOT NULL
  OR NOT EXISTS(SELECT FROM pg_trigger WHERE tgrelid='storage.objects'::regclass AND tgname='billing_storage'
    AND tgfoid='app_private.billing_storage()'::regprocedure AND tgtype=31 AND NOT tgisinternal AND tgenabled='O')
  OR NOT has_table_privilege(current_user,'storage.objects','TRIGGER') THEN RAISE EXCEPTION '0039_TRIGGER_AUTHORITY_MISMATCH'; END IF;
 IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='supabase_storage_admin' AND NOT rolsuper)
  OR pg_has_role('anon','supabase_storage_admin','SET') OR pg_has_role('authenticated','supabase_storage_admin','SET') OR pg_has_role('service_role','supabase_storage_admin','SET')
  OR NOT EXISTS(SELECT FROM pg_roles WHERE rolname='contratpro_billing_writer' AND NOT(rolsuper OR rolcanlogin OR rolinherit OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication))
  OR has_schema_privilege('contratpro_billing_writer','app_private','CREATE')
  OR EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_billing_writer'::regrole AND member='postgres'::regrole)
  OR EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_billing_writer'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole)
  THEN RAISE EXCEPTION '0039_MANAGED_AUTHORITY_MISMATCH'; END IF;
END $guard$;
CREATE TEMP TABLE b39_authority ON COMMIT DROP AS SELECT jsonb_build_object(
 'edges',(SELECT jsonb_agg(to_jsonb(m) ORDER BY oid) FROM pg_auth_members m),
 'schemas',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'acl',nspacl) ORDER BY oid) FROM pg_namespace WHERE nspname IN('app_private','storage')),
 'old_functions',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'owner',proowner,'acl',proacl,'config',proconfig,'definer',prosecdef) ORDER BY oid) FROM pg_proc WHERE oid IN('app_private.billing_storage()'::regprocedure,'app_private.billing_reserve(uuid,text,text,bigint)'::regprocedure,'app_private.billing_settle(uuid,text,text,boolean)'::regprocedure,'app_private.billing_access(uuid,text)'::regprocedure,'app_private.billing_refresh(uuid)'::regprocedure,'app_private.billing_transition(uuid,text,uuid,text)'::regprocedure)),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY schemaname,tablename,policyname) FROM pg_policies p),
 'table',(SELECT jsonb_build_object('owner',relowner,'acl',relacl,'rls',relrowsecurity,'forced',relforcerowsecurity) FROM pg_class WHERE oid='storage.objects'::regclass)
) value;
-- Byte-for-byte row multiset preservation for affected data, no output of contents.
CREATE TEMP TABLE b39_data ON COMMIT DROP AS
 SELECT relation_name,hash FROM (VALUES ('storage.objects',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM storage.objects r)),('app_private.billing_usage',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.billing_usage r)),('app_private.billing_reservations',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.billing_reservations r)),('app_private.contract_objects',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.contract_objects r))) v(relation_name,hash);

CREATE FUNCTION app_private.billing_storage_commit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
 SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE aid uuid; logical text; units bigint; size_text text; admitted boolean:=false;
 sid uuid; prior app_private.billing_reservations; invoking_role text;
BEGIN
 IF COALESCE(NEW.bucket_id,OLD.bucket_id)<>'contract-documents' THEN RETURN NULL; END IF;
 IF TG_OP='UPDATE' THEN RETURN NULL; END IF; -- immutable metadata checked BEFORE
 aid:=split_part(COALESCE(NEW.name,OLD.name),'/',1)::uuid;
 logical:=COALESCE(NEW.bucket_id,OLD.bucket_id)||':'||COALESCE(NEW.name,OLD.name);
 PERFORM set_config('contratpro.billing_agency',aid::text,true);
 IF TG_OP='DELETE' THEN
  PERFORM app_private.billing_settle(aid,'storage',logical,false); RETURN NULL;
 END IF;
 -- role is PostgreSQL's protected SET ROLE setting, not a custom/JWT setting.
 -- SECURITY DEFINER changes current_user, but not this setting or session_user.
 invoking_role:=current_setting('role');
 IF invoking_role='none' THEN invoking_role:=session_user; END IF;
 IF invoking_role IS DISTINCT FROM 'supabase_storage_admin' THEN
  RAISE EXCEPTION 'Storage service authority required at accounting boundary' USING ERRCODE='42501';
 END IF;
 size_text:=NEW.metadata->>'size';
 IF jsonb_typeof(NEW.metadata->'size') NOT IN('number','string')
  OR size_text IS NULL OR size_text !~ '^(0|[1-9][0-9]{0,18})$'
  OR length(size_text)>19 THEN
  RAISE EXCEPTION 'Verified storage size required' USING ERRCODE='22023';
 END IF;
 IF size_text::numeric>9223372036854775807::numeric THEN
  RAISE EXCEPTION 'Verified storage size out of range' USING ERRCODE='22023';
 END IF;
 units:=size_text::bigint;
 -- Preserve the historical explicit-zero-byte policy. No missing value becomes 0.
 IF units=0 THEN RETURN NULL; END IF;
 PERFORM 1 FROM app_private.billing_subscriptions WHERE agency_id=aid FOR UPDATE;
 SELECT * INTO prior FROM app_private.billing_reservations r
  WHERE r.agency_id=aid AND r.metric='storage' AND r.logical_key=logical FOR UPDATE;
 IF prior.state='consumed' THEN
  RAISE EXCEPTION 'Storage accounting identity already consumed' USING ERRCODE='40001';
 END IF;
 IF split_part(NEW.name,'/',2)='issued' THEN
  sid:=split_part(NEW.name,'/',3)::uuid;
  SELECT EXISTS(SELECT FROM app_private.billing_reservations
   WHERE agency_id=aid AND metric='signatures' AND logical_key=sid::text AND state='consumed') INTO admitted;
 END IF;
 IF admitted THEN
  -- Historical completion allowance: record actual bytes after admission, even
  -- after a plan change/expiry. A prior live storage reservation is not ignored.
  IF prior.state='reserved' THEN
   IF prior.units<>units THEN RAISE EXCEPTION 'Usage replay conflict' USING ERRCODE='40001'; END IF;
   PERFORM app_private.billing_settle(aid,'storage',logical,true);
  ELSE
   INSERT INTO app_private.billing_usage(agency_id,metric,bucket,used)
    VALUES(aid,'storage','current',units)
    ON CONFLICT(agency_id,metric,bucket) DO UPDATE SET used=billing_usage.used+units;
   INSERT INTO app_private.billing_reservations VALUES(aid,'storage',logical,'current',units,'consumed')
    ON CONFLICT(agency_id,metric,logical_key) DO UPDATE
    SET bucket=EXCLUDED.bucket,units=EXCLUDED.units,state='consumed';
  END IF;
 ELSE
  PERFORM app_private.billing_reserve(aid,'storage',logical,units);
  PERFORM app_private.billing_settle(aid,'storage',logical,true);
 END IF;
 RETURN NULL;
END $f$;
REVOKE ALL ON FUNCTION app_private.billing_storage_commit() FROM PUBLIC,anon,authenticated,service_role;
CREATE CONSTRAINT TRIGGER billing_storage_commit AFTER INSERT OR UPDATE OR DELETE ON storage.objects
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION app_private.billing_storage_commit();
-- CREATE TRIGGER takes the relation DDL lock (bounded above) using the existing
-- TRIGGER privilege. Replace the immediate function only after that lock is held.
-- Do not require a new UPDATE/DELETE privilege merely for LOCK TABLE.
CREATE OR REPLACE FUNCTION app_private.billing_storage() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
 SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
BEGIN
 -- Check both sides before the outside-bucket return: a bucket move cannot escape.
 IF TG_OP='UPDATE' AND (OLD.bucket_id='contract-documents' OR NEW.bucket_id='contract-documents') THEN
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.name IS DISTINCT FROM OLD.name
   OR NEW.bucket_id IS DISTINCT FROM OLD.bucket_id OR NEW.metadata IS DISTINCT FROM OLD.metadata THEN
   RAISE EXCEPTION 'Immutable object accounting' USING ERRCODE='42501';
  END IF;
 END IF;
 IF COALESCE(NEW.bucket_id,OLD.bucket_id)='contract-documents' THEN
  -- Existing Storage policies still perform reservation, identity and tenant checks.
  -- Do not trust request headers or client-settable GUCs as verified size.
  PERFORM split_part(COALESCE(NEW.name,OLD.name),'/',1)::uuid;
 END IF;
 RETURN COALESCE(NEW,OLD);
END $f$;
GRANT CREATE ON SCHEMA app_private TO contratpro_billing_writer;
ALTER FUNCTION app_private.billing_storage_commit() OWNER TO contratpro_billing_writer;
REVOKE CREATE ON SCHEMA app_private FROM contratpro_billing_writer;

DO $preserve$
DECLARE now_authority jsonb; item record; observed text;
BEGIN
 SELECT jsonb_build_object(
 'edges',(SELECT jsonb_agg(to_jsonb(m) ORDER BY oid) FROM pg_auth_members m),
 'schemas',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'acl',nspacl) ORDER BY oid) FROM pg_namespace WHERE nspname IN('app_private','storage')),
 'old_functions',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'owner',proowner,'acl',proacl,'config',proconfig,'definer',prosecdef) ORDER BY oid) FROM pg_proc WHERE oid IN('app_private.billing_storage()'::regprocedure,'app_private.billing_reserve(uuid,text,text,bigint)'::regprocedure,'app_private.billing_settle(uuid,text,text,boolean)'::regprocedure,'app_private.billing_access(uuid,text)'::regprocedure,'app_private.billing_refresh(uuid)'::regprocedure,'app_private.billing_transition(uuid,text,uuid,text)'::regprocedure)),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY schemaname,tablename,policyname) FROM pg_policies p),
 'table',(SELECT jsonb_build_object('owner',relowner,'acl',relacl,'rls',relrowsecurity,'forced',relforcerowsecurity) FROM pg_class WHERE oid='storage.objects'::regclass)
 ) INTO now_authority;
 IF now_authority IS DISTINCT FROM (SELECT value FROM pg_temp.b39_authority) THEN RAISE EXCEPTION '0039_AUTHORITY_NOT_RESTORED'; END IF;
 FOR item IN SELECT * FROM pg_temp.b39_data LOOP
  EXECUTE format('SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),''[]'')::text,''UTF8'')),''hex'') FROM %s r',item.relation_name::regclass) INTO observed;
  IF observed IS DISTINCT FROM item.hash THEN RAISE EXCEPTION '0039_DATA_NOT_PRESERVED'; END IF;
 END LOOP;
 IF EXISTS(SELECT FROM pg_proc WHERE oid='app_private.billing_storage_commit()'::regprocedure
  AND (proowner<>'contratpro_billing_writer'::regrole OR NOT prosecdef))
  OR has_function_privilege('authenticated','app_private.billing_storage_commit()','EXECUTE')
  OR has_function_privilege('service_role','app_private.billing_storage_commit()','EXECUTE')
  THEN RAISE EXCEPTION '0039_PRIVATE_BOUNDARY_MISMATCH'; END IF;
END $preserve$;
INSERT INTO supabase_migrations.schema_migrations(version,name,statements)
 VALUES('20261213003900','billing_storage_lifecycle_v1',ARRAY[]::text[]);
COMMIT;
