-- E4.1 forward candidate. NOT APPLIED. Only the documented Dev lineage is admitted.
BEGIN;
DO $local$ BEGIN IF current_database()<>'postgres' OR session_user<>'postgres' OR current_user<>session_user OR inet_server_addr() IS NOT NULL OR current_setting('listen_addresses')<>'127.0.0.1' OR (SELECT system_identifier::text FROM pg_control_system())<>'7721811552849371183' OR current_setting('server_version_num')<>'170011' OR NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'isolated target required'; END IF; END $local$;

SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
DO $guard$
DECLARE expected text[]:=ARRAY['20261118000900','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200'];
  r record;
BEGIN
  IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
    OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION '0033_TARGET_MISMATCH'; END IF;
  LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
  IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM expected
    OR to_regprocedure('app_private.e4_driver_eligibility()') IS NOT NULL
    THEN RAISE EXCEPTION '0033_PREDECESSOR_MISMATCH_NO_REPLAY'; END IF;
  FOR r IN SELECT * FROM (VALUES
    ('app_private.rental_member(uuid)','77316cd421540f72e1792425b6830408a752918698d8b4f7f37a6a399bc4ae79'),
    ('app_private.rental_change(uuid,uuid,integer,uuid,text,jsonb)','b6beb22a562bbcafde73f9d3cf3c8e94bbf869af02d46aeed162bbf70ca2db62'),
    ('app_private.rental_mvp_guard()','437a3151ef12bc55ec1b0583f66724bee311d9ee952333f841b9b8b29ce9b1c7'),
    ('app_private.a1_rental_guard()','2e1832ef3b5cb07a91aade2ed2fa86d03e3305f00dd80c8a088c49bc4c44f677'),
    ('app_private.a2_confirmation_guard()','2a64279d9885e0fb4c57f526bb2f84173b3690e5663bd09e2f1c8ddd3ab70ff2')
  ) AS source(signature,sha) LOOP
    IF NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure(r.signature)
      AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=r.sha) THEN
      RAISE EXCEPTION '0033_DEPLOYED_SOURCE_MISMATCH' USING DETAIL=r.signature; END IF;
  END LOOP;
  IF EXISTS(SELECT FROM pg_class WHERE oid IN('tenancy.clients'::regclass,'tenancy.rental_contracts'::regclass,'tenancy.agency_settings'::regclass)
    AND (NOT relrowsecurity OR NOT relforcerowsecurity OR relowner<>'postgres'::regrole))
    OR has_any_column_privilege('contratpro_rental_writer','tenancy.clients','UPDATE')
    OR has_table_privilege('authenticated','tenancy.rental_contracts','UPDATE')
    OR EXISTS(SELECT FROM tenancy.agencies a LEFT JOIN tenancy.agency_settings s ON s.agency_id=a.id
      WHERE a.state='active' AND (s.time_zone IS NULL OR NOT EXISTS(SELECT FROM pg_timezone_names WHERE name=s.time_zone)))
    THEN RAISE EXCEPTION '0033_SECURITY_OR_TIMEZONE_PRECONDITION'; END IF;
END $guard$;

-- E4.1 IMPLEMENTATION BEGIN
-- Transaction locks, rather than row locks, avoid granting UPDATE on clients to
-- the rental writer. VOLATILE trigger queries obtain fresh READ COMMITTED snapshots
-- after any wait. All licence/state/timezone writers participate in this fence.
CREATE FUNCTION app_private.e4_driver_fence() RETURNS trigger
LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $fence$
DECLARE aid uuid;
BEGIN
  IF TG_TABLE_NAME='clients' AND TG_OP='UPDATE' THEN
    IF ROW(NEW.licence_number,NEW.licence_issue_date,NEW.licence_expiry_date,NEW.state)
      IS NOT DISTINCT FROM ROW(OLD.licence_number,OLD.licence_issue_date,OLD.licence_expiry_date,OLD.state) THEN RETURN NEW; END IF;
  ELSIF TG_TABLE_NAME='agency_settings' AND TG_OP='UPDATE' THEN
    IF NEW.time_zone IS NOT DISTINCT FROM OLD.time_zone THEN RETURN NEW; END IF;
  END IF;
  aid:=CASE WHEN TG_OP='DELETE' THEN OLD.agency_id ELSE NEW.agency_id END;
  PERFORM pg_advisory_xact_lock(hashtextextended('e4:driver-eligibility:'||aid::text,0));
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $fence$;
REVOKE ALL ON FUNCTION app_private.e4_driver_fence() FROM PUBLIC,anon,authenticated,service_role,contratpro_runtime,contratpro_platform_runtime,contratpro_agency_writer,contratpro_identity_writer;
CREATE TRIGGER a0_e4_client_fence BEFORE UPDATE OR DELETE ON tenancy.clients
  FOR EACH ROW EXECUTE FUNCTION app_private.e4_driver_fence();
CREATE TRIGGER a0_e4_timezone_fence BEFORE INSERT OR UPDATE OR DELETE ON tenancy.agency_settings
  FOR EACH ROW EXECUTE FUNCTION app_private.e4_driver_fence();

-- Internal read only; no authenticated, business-role or existing policy change.
GRANT SELECT(agency_id,time_zone) ON tenancy.agency_settings TO contratpro_rental_writer;
CREATE POLICY e4_rental_timezone_read ON tenancy.agency_settings FOR SELECT TO contratpro_rental_writer
  USING(app_private.rental_member(agency_id) IS NOT NULL);

CREATE FUNCTION app_private.e4_driver_eligibility() RETURNS trigger
LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $eligibility$
DECLARE zone text; observed timestamptz; driver uuid; secondary_id uuid; secondary boolean:=false;
  c record; cutoff timestamptz; extension boolean;
BEGIN
  extension:=OLD.state IN ('confirme','en_cours') AND NEW.ends_at IS DISTINCT FROM OLD.ends_at;
  IF NOT ((OLD.state='brouillon' AND NEW.state='confirme')
    OR (OLD.state='confirme' AND NEW.state='en_cours') OR extension) THEN RETURN NEW; END IF;
  IF app_private.rental_member(NEW.agency_id) IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
  PERFORM pg_advisory_xact_lock_shared(hashtextextended('e4:driver-eligibility:'||NEW.agency_id::text,0));
  SELECT s.time_zone INTO zone FROM tenancy.agency_settings s WHERE s.agency_id=NEW.agency_id;
  IF zone IS NULL OR NOT EXISTS(SELECT FROM pg_timezone_names WHERE name=zone) THEN
    RAISE EXCEPTION 'Agency business timezone unavailable' USING ERRCODE='55000'; END IF;
  observed:=clock_timestamp();
  SELECT secondary_client_id INTO secondary_id FROM app_private.rental_drivers
    WHERE agency_id=NEW.agency_id AND contract_id=NEW.id;
  FOREACH driver IN ARRAY ARRAY[NEW.client_id,secondary_id] LOOP
    IF driver IS NOT NULL THEN
      SELECT state,licence_number,licence_issue_date,licence_expiry_date INTO c FROM tenancy.clients
        WHERE agency_id=NEW.agency_id AND id=driver;
      IF NOT FOUND OR c.state<>'active' OR nullif(btrim(c.licence_number),'') IS NULL
        OR c.licence_issue_date IS NULL OR c.licence_expiry_date IS NULL
        OR NOT isfinite(c.licence_issue_date) OR NOT isfinite(c.licence_expiry_date)
        OR c.licence_issue_date>c.licence_expiry_date OR c.licence_issue_date>(observed AT TIME ZONE zone)::date THEN
        RAISE EXCEPTION 'Driver licence incomplete' USING ERRCODE=CASE WHEN secondary THEN 'P4L04' ELSE 'P4L03' END;
      END IF;
      cutoff:=(c.licence_expiry_date+1)::timestamp AT TIME ZONE zone;
      IF extension AND (cutoff<=observed OR NEW.ends_at>cutoff
        OR NEW.starts_at<(c.licence_issue_date::timestamp AT TIME ZONE zone)) THEN
        RAISE EXCEPTION 'Driver licence incompatible with extension' USING ERRCODE=CASE WHEN secondary THEN 'P4L08' ELSE 'P4L07' END;
      ELSIF cutoff<=observed THEN
        RAISE EXCEPTION 'Driver licence expired' USING ERRCODE=CASE WHEN secondary THEN 'P4L02' ELSE 'P4L01' END;
      ELSIF NEW.ends_at>cutoff OR NEW.starts_at<(c.licence_issue_date::timestamp AT TIME ZONE zone) THEN
        RAISE EXCEPTION 'Driver licence does not cover rental period' USING ERRCODE=CASE WHEN secondary THEN 'P4L06' ELSE 'P4L05' END;
      END IF;
    END IF;
    secondary:=true;
  END LOOP;
  RETURN NEW;
END $eligibility$;
REVOKE ALL ON FUNCTION app_private.e4_driver_eligibility() FROM PUBLIC,anon,authenticated,service_role,contratpro_runtime,contratpro_platform_runtime,contratpro_agency_writer,contratpro_identity_writer;
CREATE TRIGGER a0_e4_driver_eligibility BEFORE UPDATE ON tenancy.rental_contracts
  FOR EACH ROW EXECUTE FUNCTION app_private.e4_driver_eligibility();
-- E4.1 IMPLEMENTATION END

DO $boundary$
BEGIN
  IF EXISTS(SELECT FROM pg_proc p WHERE p.oid IN('app_private.e4_driver_fence()'::regprocedure,'app_private.e4_driver_eligibility()'::regprocedure)
      AND (p.proowner<>'postgres'::regrole OR p.prosecdef OR p.provolatile<>'v'
        OR cardinality(p.proconfig)<>1 OR replace(p.proconfig[1],' ','')<>'search_path=pg_catalog,pg_temp'
        OR EXISTS(SELECT FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee<>p.proowner)))
    OR NOT EXISTS(SELECT FROM pg_roles WHERE rolname='contratpro_rental_writer'
      AND NOT(rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
    OR has_any_column_privilege('contratpro_rental_writer','tenancy.clients','UPDATE')
    OR has_table_privilege('contratpro_rental_writer','tenancy.agency_settings','INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER')
    OR (SELECT count(*) FROM pg_attribute WHERE attrelid='tenancy.agency_settings'::regclass AND attnum>0 AND NOT attisdropped
      AND has_column_privilege('contratpro_rental_writer','tenancy.agency_settings',attnum,'SELECT'))<>2 THEN
    RAISE EXCEPTION '0033_EXECUTION_BOUNDARY_MISMATCH_ROLLBACK';
  END IF;
END $boundary$;
INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261208003300');
COMMIT;
