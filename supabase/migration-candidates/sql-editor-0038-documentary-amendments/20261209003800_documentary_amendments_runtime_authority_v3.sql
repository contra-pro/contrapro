-- 0038 text-authority v2. Distinct local correction; remote installation requires separate authority.
-- Historical 0033–0037 bytes and unresolved journal envelopes are preserved.
BEGIN;
 SET LOCAL search_path=pg_catalog; SET LOCAL lock_timeout='2s'; SET LOCAL statement_timeout='30s';
DO $guard$ BEGIN IF current_user<>'postgres' OR (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) OR current_setting('search_path')<>'pg_catalog' OR (SELECT proowner FROM pg_proc WHERE oid='app_private.j37_a1_effect(uuid,uuid,uuid,text,text,text)'::regprocedure)<>'postgres'::regrole THEN RAISE EXCEPTION 'E4_RUNTIME_INSTALLER_OR_REPLAY'; END IF; END $guard$;
DO $runtime$ DECLARE before jsonb;definition text;body text;rebuilt text; BEGIN
 SELECT to_jsonb(p)-'prosrc',pg_get_functiondef(p.oid),replace(p.prosrc,E'\r\n',E'\n') INTO before,definition,body FROM pg_proc p WHERE oid=to_regprocedure('app_private.j37_authority(uuid,text,boolean)');
 IF before IS NULL OR encode(sha256(convert_to(body,'UTF8')),'hex')<>'2127e5b330a20cb94dee9d23ca89ce6a75868ccf6b0426ebdbb4702e60c0f46d' THEN RAISE EXCEPTION 'E4_RUNTIME_SOURCE_MISMATCH: app_private.j37_authority(uuid,text,boolean)'; END IF;
 definition:=replace(definition,E'\r\n',E'\n');
 IF (length(definition)-length(replace(definition,body,'')))/length(body)<>1 THEN RAISE EXCEPTION 'E4_RUNTIME_RECONSTRUCTION'; END IF;
 rebuilt:=replace(definition,body,'
DECLARE uid uuid;mid uuid;manage boolean;
BEGIN
 IF current_setting(''role'',true) IS DISTINCT FROM ''authenticated'' THEN RAISE EXCEPTION ''Denied'' USING ERRCODE=''42501''; END IF;
 uid:=app_private.canonical_auth_user();
 IF take_lock THEN
  PERFORM 1 FROM identity.users u WHERE u.id=uid ORDER BY u.id FOR SHARE;
  PERFORM 1 FROM tenancy.agencies a WHERE a.id=aid ORDER BY a.id FOR SHARE;
  PERFORM 1 FROM tenancy.memberships m WHERE m.agency_id=aid AND m.user_id=uid ORDER BY m.id FOR SHARE;
  PERFORM 1 FROM tenancy.membership_roles mr JOIN tenancy.memberships m ON m.agency_id=mr.agency_id AND m.id=mr.membership_id WHERE m.agency_id=aid AND m.user_id=uid ORDER BY mr.role_id FOR SHARE OF mr;
  PERFORM 1 FROM tenancy.role_permissions rp JOIN tenancy.membership_roles mr ON mr.agency_id=rp.agency_id AND mr.role_id=rp.role_id JOIN tenancy.memberships m ON m.agency_id=mr.agency_id AND m.id=mr.membership_id WHERE m.agency_id=aid AND m.user_id=uid ORDER BY rp.role_id,rp.permission_key FOR SHARE OF rp;
 END IF;
 SELECT m.id INTO mid FROM tenancy.memberships m JOIN tenancy.agencies a ON a.id=m.agency_id JOIN identity.users u ON u.id=m.user_id WHERE m.agency_id=aid AND m.user_id=uid AND m.state=''active'' AND a.state=''active'' AND u.state=''active'';
 IF mid IS NULL THEN RAISE EXCEPTION ''Denied'' USING ERRCODE=''42501''; END IF;
 manage:=EXISTS(SELECT 1 FROM tenancy.membership_roles mr JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id WHERE mr.agency_id=aid AND mr.membership_id=mid AND rp.permission_key=''agency.manage'');
 IF kind=''payment'' AND NOT((manage AND EXISTS(SELECT 1 FROM tenancy.membership_roles mr JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id WHERE mr.agency_id=aid AND mr.membership_id=mid AND r.key=''owner'')) OR EXISTS(SELECT 1 FROM tenancy.membership_roles mr JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id WHERE mr.agency_id=aid AND mr.membership_id=mid AND rp.permission_key=''rentals.payments'')) THEN RAISE EXCEPTION ''Denied'' USING ERRCODE=''42501''; END IF;
 IF kind IN(''departure'',''return'') AND NOT(app_private.vehicle_allowed(aid,''vehicles.read'') AND app_private.vehicle_allowed(aid,''vehicles.update'')) THEN RAISE EXCEPTION ''Denied'' USING ERRCODE=''42501''; END IF;
 IF kind=''archive-mark'' AND NOT manage THEN RAISE EXCEPTION ''Denied'' USING ERRCODE=''42501''; END IF;
 RETURN jsonb_build_object(''userId'',uid,''memberId'',mid,''canManage'',manage);
END '); EXECUTE rebuilt;
 IF (SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex') FROM pg_proc WHERE oid=to_regprocedure('app_private.j37_authority(uuid,text,boolean)'))<>'06a0a21e9bdc4b0bd07b2fec8224c858d7b179527c49e10a724d6dfe4677b470' THEN RAISE EXCEPTION 'E4_RUNTIME_FINAL_SOURCE'; END IF;
 IF (SELECT to_jsonb(p)-'prosrc' FROM pg_proc p WHERE oid=to_regprocedure('app_private.j37_authority(uuid,text,boolean)')) IS DISTINCT FROM before THEN RAISE EXCEPTION 'E4_RUNTIME_AUTHORITY_CHANGED'; END IF;
 END $runtime$;
DO $runtime$ DECLARE before jsonb;definition text;body text;rebuilt text; BEGIN
 SELECT to_jsonb(p)-'prosrc',pg_get_functiondef(p.oid),replace(p.prosrc,E'\r\n',E'\n') INTO before,definition,body FROM pg_proc p WHERE oid=to_regprocedure('app_private.j37_a1_effect(uuid,uuid,uuid,text,text,text)');
 IF before IS NULL OR encode(sha256(convert_to(body,'UTF8')),'hex')<>'c32ec2756ec40c8350db0b1fe2a2dfb59270dd385e8f93aaebec556d4f3c8050' THEN RAISE EXCEPTION 'E4_RUNTIME_SOURCE_MISMATCH: app_private.j37_a1_effect(uuid,uuid,uuid,text,text,text)'; END IF;
 definition:=replace(definition,E'\r\n',E'\n');
 IF (length(definition)-length(replace(definition,body,'')))/length(body)<>1 THEN RAISE EXCEPTION 'E4_RUNTIME_RECONSTRUCTION'; END IF;
 rebuilt:=replace(definition,body,'
DECLARE value jsonb;
BEGIN
 PERFORM app_private.j37_authority(aid,kind,true);
 PERFORM app_private.j37_require(aid,req,ARRAY[kind]);
 PERFORM set_config(''contratpro.a1_agency'',aid::text,true);
 IF (legacy::jsonb->>''agencyId'')::uuid IS DISTINCT FROM aid OR (legacy::jsonb->''input''->>''requestId'')::uuid IS DISTINCT FROM req OR legacy::jsonb->>''action'' IS DISTINCT FROM (CASE WHEN kind=''create'' THEN ''rental-create'' ELSE kind END) OR mid IS DISTINCT FROM app_private.rental_member(aid) THEN RAISE EXCEPTION ''Bridge binding mismatch'' USING ERRCODE=''P3702''; END IF;
 value:=public.contratpro_a1(legacy,mac);
 IF NOT EXISTS(SELECT FROM app_private.a1_receipts r WHERE r.agency_id=aid AND r.actor=mid AND r.request_id=req AND r.input=legacy::jsonb AND r.result=value) THEN RAISE EXCEPTION ''Receipt binding missing'' USING ERRCODE=''P3799''; END IF;
 RETURN value;
END '); EXECUTE rebuilt;
 IF (SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex') FROM pg_proc WHERE oid=to_regprocedure('app_private.j37_a1_effect(uuid,uuid,uuid,text,text,text)'))<>'57cba2415015723d3ec9f4adba1a71b4f87080e7edccfa4315129e38b0ab97f1' THEN RAISE EXCEPTION 'E4_RUNTIME_FINAL_SOURCE'; END IF;
 IF (SELECT to_jsonb(p)-'prosrc' FROM pg_proc p WHERE oid=to_regprocedure('app_private.j37_a1_effect(uuid,uuid,uuid,text,text,text)')) IS DISTINCT FROM before THEN RAISE EXCEPTION 'E4_RUNTIME_AUTHORITY_CHANGED'; END IF;
 END $runtime$;
DO $runtime$ DECLARE before jsonb;definition text;body text;rebuilt text; BEGIN
 SELECT to_jsonb(p)-'prosrc',pg_get_functiondef(p.oid),replace(p.prosrc,E'\r\n',E'\n') INTO before,definition,body FROM pg_proc p WHERE oid=to_regprocedure('app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean)');
 IF before IS NULL OR encode(sha256(convert_to(body,'UTF8')),'hex')<>'9b9389162fa631f2d9e027b4f521c23a66b08df54adbcac06a921b18919a182a' THEN RAISE EXCEPTION 'E4_RUNTIME_SOURCE_MISMATCH: app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean)'; END IF;
 definition:=replace(definition,E'\r\n',E'\n');
 IF (length(definition)-length(replace(definition,body,'')))/length(body)<>1 THEN RAISE EXCEPTION 'E4_RUNTIME_RECONSTRUCTION'; END IF;
 rebuilt:=replace(definition,body,'
DECLARE v tenancy.vehicles; p app_private.rental_inspection_pending; next_status text; actor uuid;
BEGIN
  IF current_setting(''transaction_isolation'')<>''read committed'' THEN RAISE EXCEPTION ''Unsupported isolation'' USING ERRCODE=''22023''; END IF;
  actor:=(app_private.j37_authority(aid,''inspection'',true)->>''memberId'')::uuid;
  IF NOT app_private.vehicle_allowed(aid,''vehicles.read'') OR NOT app_private.vehicle_allowed(aid,''vehicles.update'') THEN
    RAISE EXCEPTION ''Denied'' USING ERRCODE=''42501''; END IF;
  SELECT * INTO v FROM tenancy.vehicles WHERE agency_id=aid AND id=vid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION ''Vehicle unavailable'' USING ERRCODE=''P0002''; END IF;
  IF expected IS NULL OR expected<>v.version OR expected>=2147483647 THEN RAISE EXCEPTION ''Vehicle changed'' USING ERRCODE=''40001''; END IF;
  IF apply THEN
    SELECT * INTO p FROM app_private.rental_inspection_pending WHERE agency_id=aid AND rental_id=rid AND vehicle_id=vid
      AND request_id=request AND actor_membership_id=actor;
    IF NOT FOUND OR NOT EXISTS(SELECT FROM tenancy.rental_contracts r WHERE r.agency_id=aid AND r.id=rid AND r.vehicle_id=vid
      AND r.version=p.expected_version+1 AND r.state=CASE WHEN p.stage=''departure'' THEN ''en_cours'' ELSE ''termine'' END) THEN
      RAISE EXCEPTION ''Inspection binding required'' USING ERRCODE=''P4I01''; END IF;
    IF (p.payload->>''mileage'')::integer<v.mileage THEN RAISE EXCEPTION ''Mileage cannot decrease'' USING ERRCODE=''P4V02''; END IF;
    next_status:=v.rental_status;
    IF p.stage=''departure'' THEN next_status:=''rented'';
    ELSIF v.state=''active'' AND v.rental_status IN(''rented'',''available'') THEN
      next_status:=CASE WHEN (p.payload->>''roadworthy'')::boolean AND NOT(p.payload->>''damagePresent'')::boolean
        AND p.payload->>''exterior''=''good'' AND p.payload->>''interior''=''good'' THEN ''available'' ELSE ''maintenance'' END;
    END IF;
    UPDATE tenancy.vehicles SET mileage=(p.payload->>''mileage'')::integer,rental_status=next_status WHERE agency_id=aid AND id=vid;
    RETURN jsonb_build_object(''version'',expected+1,''rentalStatus'',next_status,''state'',v.state,''mileage'',(p.payload->>''mileage'')::integer);
  END IF;
  RETURN jsonb_build_object(''version'',v.version,''rentalStatus'',v.rental_status,''state'',v.state,''mileage'',v.mileage);
END '); EXECUTE rebuilt;
 IF (SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex') FROM pg_proc WHERE oid=to_regprocedure('app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean)'))<>'00cc0babbb3ea626c414567031c19d1d48976daf57a4156ef189d3a7abcd5ff1' THEN RAISE EXCEPTION 'E4_RUNTIME_FINAL_SOURCE'; END IF;
 IF (SELECT to_jsonb(p)-'prosrc' FROM pg_proc p WHERE oid=to_regprocedure('app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean)')) IS DISTINCT FROM before THEN RAISE EXCEPTION 'E4_RUNTIME_AUTHORITY_CHANGED'; END IF;
 END $runtime$;
DO $runtime$ DECLARE before jsonb;definition text;body text;rebuilt text; BEGIN
 SELECT to_jsonb(p)-'prosrc',pg_get_functiondef(p.oid),replace(p.prosrc,E'\r\n',E'\n') INTO before,definition,body FROM pg_proc p WHERE oid=to_regprocedure('app_private.vehicle_guard()');
 IF before IS NULL OR encode(sha256(convert_to(body,'UTF8')),'hex')<>'875adf14b4b1b4348a9511fe3def0a477b02321b8685f4975416c1b72345c6d1' THEN RAISE EXCEPTION 'E4_RUNTIME_SOURCE_MISMATCH: app_private.vehicle_guard()'; END IF;
 definition:=replace(definition,E'\r\n',E'\n');
 IF (length(definition)-length(replace(definition,body,'')))/length(body)<>1 THEN RAISE EXCEPTION 'E4_RUNTIME_RECONSTRUCTION'; END IF;
 rebuilt:=replace(definition,body,'
DECLARE required_capability text;
BEGIN
  required_capability:=CASE WHEN TG_OP=''INSERT'' THEN ''vehicles.create'' WHEN NEW.state IS DISTINCT FROM OLD.state THEN ''vehicles.archive'' ELSE ''vehicles.update'' END;
  IF app_private.canonical_auth_user() IS NULL OR NOT app_private.vehicle_allowed(NEW.agency_id,''vehicles.read'')
    OR NOT app_private.vehicle_allowed(NEW.agency_id,required_capability) THEN RAISE EXCEPTION ''Denied'' USING ERRCODE=''42501''; END IF;
  IF NOT app_private.valid_vehicle(app_private.vehicle_payload(NEW)) OR NEW.registration<>btrim(NEW.registration)
    OR NEW.make<>btrim(NEW.make) OR NEW.model<>btrim(NEW.model) THEN RAISE EXCEPTION ''Invalid vehicle'' USING ERRCODE=''22023''; END IF;
  IF TG_OP=''INSERT'' THEN
    IF NEW.state<>''active'' OR NEW.created_by_user_id IS DISTINCT FROM app_private.canonical_auth_user() OR NEW.version<>1 THEN RAISE EXCEPTION ''Denied'' USING ERRCODE=''42501''; END IF;
  ELSE
    IF ROW(NEW.id,NEW.agency_id,NEW.creation_key,NEW.created_by_user_id,NEW.created_at)
      IS DISTINCT FROM ROW(OLD.id,OLD.agency_id,OLD.creation_key,OLD.created_by_user_id,OLD.created_at) THEN RAISE EXCEPTION ''Denied'' USING ERRCODE=''42501''; END IF;
    IF OLD.state<>''active'' THEN
      IF current_user<>''postgres'' OR NEW.state<>OLD.state OR NEW.rental_status<>OLD.rental_status
        OR (app_private.vehicle_payload(NEW)-''mileage'') IS DISTINCT FROM (app_private.vehicle_payload(OLD)-''mileage'')
        OR NOT EXISTS(SELECT FROM app_private.rental_inspection_pending p JOIN tenancy.rental_contracts r ON r.agency_id=p.agency_id AND r.id=p.rental_id
          WHERE p.agency_id=NEW.agency_id AND p.vehicle_id=NEW.id AND p.stage=''return'' AND r.state=''termine'' AND r.version=p.expected_version+1
            AND (p.payload->>''mileage'')::integer=NEW.mileage AND p.actor_membership_id=(app_private.j37_authority(NEW.agency_id,''return'',false)->>''memberId'')::uuid) THEN
        RAISE EXCEPTION ''Denied'' USING ERRCODE=''42501''; END IF;
    END IF;
    IF NEW.state IS DISTINCT FROM OLD.state AND (NEW.state<>''archived'' OR OLD.rental_status=''rented''
      OR app_private.vehicle_payload(NEW) IS DISTINCT FROM app_private.vehicle_payload(OLD)) THEN RAISE EXCEPTION ''Vehicle archive conflict'' USING ERRCODE=''40001''; END IF;
    IF OLD.version>=2147483647 THEN RAISE EXCEPTION ''Vehicle version exhausted'' USING ERRCODE=''40001''; END IF;
    NEW.version:=OLD.version+1;
  END IF;
  NEW.updated_at:=statement_timestamp(); RETURN NEW;
END '); EXECUTE rebuilt;
 IF (SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex') FROM pg_proc WHERE oid=to_regprocedure('app_private.vehicle_guard()'))<>'871713f0e89a6a3805acfadd81ce5842cb37651851f8ab942996679a4f7339f0' THEN RAISE EXCEPTION 'E4_RUNTIME_FINAL_SOURCE'; END IF;
 IF (SELECT to_jsonb(p)-'prosrc' FROM pg_proc p WHERE oid=to_regprocedure('app_private.vehicle_guard()')) IS DISTINCT FROM before THEN RAISE EXCEPTION 'E4_RUNTIME_AUTHORITY_CHANGED'; END IF;
 END $runtime$;
DO $facade$ DECLARE edges jsonb;schema_before aclitem[];BEGIN
 SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.oid),'[]') INTO edges FROM pg_auth_members m;
 SELECT nspacl INTO schema_before FROM pg_namespace WHERE nspname='app_private';
 IF has_schema_privilege('contratpro_a1_writer','app_private','CREATE') OR EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_a1_writer'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole) OR NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_a1_writer'::regrole AND member='postgres'::regrole AND admin_option AND NOT set_option AND NOT inherit_option AND grantor='supabase_admin'::regrole) THEN RAISE EXCEPTION 'E4_RUNTIME_TEMP_AUTHORITY_BASELINE'; END IF;
 GRANT contratpro_a1_writer TO postgres WITH INHERIT TRUE,SET TRUE GRANTED BY postgres;
 GRANT CREATE ON SCHEMA app_private TO contratpro_a1_writer;
 SET LOCAL ROLE contratpro_a1_writer;
 RESET ROLE;
 GRANT EXECUTE ON FUNCTION app_private.j37_authority(uuid,text,boolean) TO contratpro_a1_writer;
 ALTER FUNCTION app_private.j37_a1_effect(uuid,uuid,uuid,text,text,text) OWNER TO contratpro_a1_writer;
 SET LOCAL ROLE contratpro_a1_writer;
 REVOKE ALL ON FUNCTION app_private.j37_a1_effect(uuid,uuid,uuid,text,text,text) FROM PUBLIC,anon,authenticated,service_role,postgres;
 GRANT EXECUTE ON FUNCTION app_private.j37_a1_effect(uuid,uuid,uuid,text,text,text) TO contratpro_rental_writer;
 RESET ROLE;
 REVOKE CREATE ON SCHEMA app_private FROM contratpro_a1_writer;
 REVOKE contratpro_a1_writer FROM postgres GRANTED BY postgres RESTRICT;
 IF (SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.oid),'[]') FROM pg_auth_members m) IS DISTINCT FROM edges OR (SELECT nspacl FROM pg_namespace WHERE nspname='app_private') IS DISTINCT FROM schema_before THEN RAISE EXCEPTION 'E4_RUNTIME_TEMP_AUTHORITY_NOT_RESTORED'; END IF;
END $facade$;


SET LOCAL statement_timeout='30s';SET LOCAL lock_timeout='2s';
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL row_security=on;
DO $guard$
DECLARE expected text[]:=ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200','20261208003300','20261208003400','20261209003500','20261209003600','20261209003700'];
BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION '0038_TARGET_MISMATCH'; END IF;
 LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM expected
  OR to_regclass('app_private.rental_amendments') IS NOT NULL OR to_regclass('app_private.command_journal') IS NULL THEN RAISE EXCEPTION '0038_PREDECESSOR_MISMATCH_NO_REPLAY'; END IF;
 IF EXISTS(SELECT FROM (VALUES
  ('app_private.e4_driver_eligibility()','d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552'),
  ('app_private.rental_available(uuid,uuid,uuid,timestamptz,timestamptz)','6329e0ff0970f9de0285280c97d8c2f805eda9608b7ec030fd2e16ee40f65861'),
  ('app_private.signing_command_before_b1(uuid,uuid,text,text,jsonb)','81dd45fbacbdd79098fe82bdf0a6534a191027d4f20ff9c4a289da8d89e8558f'),
  ('app_private.signing_command_before_a3(uuid,uuid,text,text,jsonb)','58583768d0c1dfb822ee0a4ee2fa68f156b3f9bc68f4c4b3086abd33a69b2d1d'),
  ('app_private.signing_supersede()','352b12692fa1361f841e1ebb91653555552d96644d93d53881ffd2f9c287bfa2'),
  ('public.contratpro_command_journal(uuid,text,jsonb)','576ea457dd8f21b2e5f4b4e669e451bf1b2d812edb3ee25ba9ef2190159390a0'),
  ('public.contratpro_documents(uuid,text,jsonb)','9bc70c37e4fcaa9f0d6d72a53b9b0b9cafd713c84c4854c6548024c70a0ba47e'),
  ('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)','0a317f9403996b05cbb4df08d2c1ebd589ad910757949b59b6a185b216b7a5f9')
 ) pins(signature,sha) LEFT JOIN pg_proc p ON p.oid=to_regprocedure(pins.signature)
 WHERE p.oid IS NULL OR encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')<>pins.sha) THEN RAISE EXCEPTION '0038_SOURCE_PREDECESSOR_MISMATCH'; END IF;
 IF EXISTS(SELECT FROM pg_roles WHERE rolname IN('contratpro_rental_writer','contratpro_a1_writer') AND (rolcanlogin OR rolsuper OR rolinherit OR rolbypassrls)) THEN RAISE EXCEPTION '0038_AUTHORITY_MISMATCH'; END IF;
 IF EXISTS(SELECT FROM (VALUES ('app_private.e4_driver_eligibility()','postgres'),('app_private.rental_available(uuid,uuid,uuid,timestamptz,timestamptz)','contratpro_rental_writer'),('app_private.signing_command_before_a3(uuid,uuid,text,text,jsonb)','postgres'),('app_private.signing_supersede()','contratpro_rental_writer'),('public.contratpro_command_journal(uuid,text,jsonb)','contratpro_rental_writer'),('public.contratpro_documents(uuid,text,jsonb)','contratpro_rental_writer'),('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)','contratpro_rental_writer')) e(signature,owner) LEFT JOIN pg_proc p ON p.oid=to_regprocedure(e.signature) WHERE p.oid IS NULL OR p.proowner<>e.owner::regrole OR p.prokind<>'f' OR (SELECT count(*) FROM pg_proc q WHERE q.pronamespace=p.pronamespace AND q.proname=p.proname)<>1) THEN RAISE EXCEPTION '0038_V2_REPLACEMENT_OWNER';END IF;
END $guard$;
CREATE TEMP TABLE a38_role_edges ON COMMIT DROP AS SELECT * FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole;
CREATE TEMP TABLE a38_schema_rights ON COMMIT DROP AS SELECT nspname,has_schema_privilege('contratpro_rental_writer',oid,'CREATE') AS had_create FROM pg_namespace WHERE nspname IN('public','app_private');
GRANT contratpro_rental_writer TO postgres WITH INHERIT TRUE, SET TRUE GRANTED BY postgres;

-- AMENDMENT ELIGIBILITY BEGIN
CREATE TABLE app_private.driver_licence_history(
 agency_id uuid NOT NULL,client_id uuid NOT NULL,client_version integer NOT NULL CHECK(client_version>0),snapshot jsonb NOT NULL,
 observed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(agency_id,client_id,client_version),FOREIGN KEY(agency_id,client_id) REFERENCES tenancy.clients(agency_id,id),
 CHECK(pg_column_size(snapshot)<4096)
);
ALTER TABLE app_private.driver_licence_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.driver_licence_history FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.driver_licence_history FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT,INSERT ON app_private.driver_licence_history TO contratpro_rental_writer;
CREATE POLICY a38_licence_scope ON app_private.driver_licence_history TO contratpro_rental_writer
 USING(agency_id::text=current_setting('contratpro.a38_licence_agency',true))
 WITH CHECK(agency_id::text=current_setting('contratpro.a38_licence_agency',true));
CREATE TRIGGER a38_licence_immutable BEFORE UPDATE OR DELETE ON app_private.driver_licence_history FOR EACH ROW EXECUTE FUNCTION app_private.rental_receipt_immutable();
CREATE FUNCTION app_private.a38_licence_observed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
BEGIN
 IF ROW(NEW.licence_number,NEW.licence_issue_date,NEW.licence_expiry_date) IS DISTINCT FROM ROW(OLD.licence_number,OLD.licence_issue_date,OLD.licence_expiry_date) THEN
  PERFORM set_config('contratpro.a38_licence_agency',OLD.agency_id::text,true);
  INSERT INTO app_private.driver_licence_history(agency_id,client_id,client_version,snapshot)
  VALUES(OLD.agency_id,OLD.id,OLD.version,jsonb_build_object('state',OLD.state,'drivingLicenseNumber',OLD.licence_number,'licenceIssueDate',OLD.licence_issue_date,'licenceExpiryDate',OLD.licence_expiry_date));
 END IF;
 RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION app_private.a38_licence_observed() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER a38_licence_observed AFTER UPDATE ON tenancy.clients FOR EACH ROW EXECUTE FUNCTION app_private.a38_licence_observed();
-- Pure interval union. A finite historical interval never implies coverage of
-- an unobserved gap. Dates are interpreted in the agency business timezone.
CREATE FUNCTION app_private.a38_licence_covers(evidence jsonb,observed date,starts timestamptz,ends timestamptz,zone text)
RETURNS boolean LANGUAGE plpgsql STABLE SET search_path=pg_catalog,pg_temp AS $f$
DECLARE part record;cursor_at timestamptz:=starts;
BEGIN
 IF evidence IS NULL OR jsonb_typeof(evidence)<>'array' OR observed IS NULL OR NOT isfinite(observed)
   OR starts IS NULL OR ends IS NULL OR NOT isfinite(starts) OR NOT isfinite(ends) OR ends<=starts
   OR NOT EXISTS(SELECT FROM pg_timezone_names WHERE name=zone) THEN RETURN false; END IF;
 FOR part IN SELECT issue::timestamp AT TIME ZONE zone AS first_at,(expiry+1)::timestamp AT TIME ZONE zone AS last_at
  FROM (SELECT (x->>'issueDate')::date AS issue,(x->>'expiryDate')::date AS expiry FROM jsonb_array_elements(evidence) x) d
  WHERE issue IS NOT NULL AND expiry IS NOT NULL AND isfinite(issue) AND isfinite(expiry) AND issue<=expiry AND issue<=observed
  ORDER BY issue,expiry DESC
 LOOP
  IF part.first_at>cursor_at THEN RETURN false; END IF;
  cursor_at:=greatest(cursor_at,part.last_at);
  IF cursor_at>=ends THEN RETURN true; END IF;
 END LOOP;
 RETURN false;
EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN RETURN false;
END $f$;
REVOKE ALL ON FUNCTION app_private.a38_licence_covers(jsonb,date,timestamptz,timestamptz,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.a38_licence_covers(jsonb,date,timestamptz,timestamptz,text) TO contratpro_rental_writer;

CREATE FUNCTION app_private.a38_driver_period(aid uuid,rid uuid,primary_id uuid,starts timestamptz,ends timestamptz,historical_version integer,extension boolean) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $eligibility$
DECLARE zone text;observed timestamptz;driver uuid;secondary_id uuid;secondary boolean:=false;
 c record;cutoff timestamptz;intervals jsonb;captured jsonb;
BEGIN
 IF app_private.rental_member(aid) IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock_shared(hashtextextended('e4:driver-eligibility:'||aid::text,0));
 PERFORM set_config('contratpro.a38_licence_agency',aid::text,true);
 SELECT s.time_zone INTO zone FROM tenancy.agency_settings s WHERE s.agency_id=aid;
 IF zone IS NULL OR NOT EXISTS(SELECT FROM pg_timezone_names WHERE name=zone) THEN RAISE EXCEPTION 'Agency business timezone unavailable' USING ERRCODE='55000'; END IF;
 observed:=clock_timestamp();
 SELECT secondary_client_id INTO secondary_id FROM app_private.rental_drivers WHERE agency_id=aid AND contract_id=rid;
 FOREACH driver IN ARRAY ARRAY[primary_id,secondary_id] LOOP
  IF driver IS NOT NULL THEN
   SELECT state,licence_number,licence_issue_date,licence_expiry_date INTO c FROM tenancy.clients WHERE agency_id=aid AND id=driver;
   IF NOT FOUND OR c.state<>'active' OR nullif(btrim(c.licence_number),'') IS NULL OR c.licence_issue_date IS NULL OR c.licence_expiry_date IS NULL
    OR NOT isfinite(c.licence_issue_date) OR NOT isfinite(c.licence_expiry_date) OR c.licence_issue_date>c.licence_expiry_date OR c.licence_issue_date>(observed AT TIME ZONE zone)::date
   THEN RAISE EXCEPTION 'Driver licence incomplete' USING ERRCODE=CASE WHEN secondary THEN 'P4L04' ELSE 'P4L03' END; END IF;
   cutoff:=(c.licence_expiry_date+1)::timestamp AT TIME ZONE zone;
   intervals:=jsonb_build_array(jsonb_build_object('issueDate',c.licence_issue_date,'expiryDate',c.licence_expiry_date));
   FOR captured IN SELECT snapshot FROM app_private.driver_licence_history WHERE agency_id=aid AND client_id=driver
    AND snapshot->>'state'='active' AND nullif(btrim(snapshot->>'drivingLicenseNumber'),'') IS NOT NULL
   LOOP intervals:=intervals||jsonb_build_array(jsonb_build_object('issueDate',captured->>'licenceIssueDate','expiryDate',captured->>'licenceExpiryDate')); END LOOP;
   -- Only immutable snapshots of an already confirmed contract supply historical
   -- evidence for this same driver. Draft edits and another client's licence do not.
   IF historical_version IS NOT NULL THEN
    FOR captured IN SELECT p FROM app_private.rental_document_versions v
     CROSS JOIN LATERAL (VALUES(v.payload#>'{parties,primaryDriver}'),(v.payload#>'{parties,secondaryDriver}')) parts(p)
     WHERE v.agency_id=aid AND v.contract_id=rid AND v.version<=historical_version
      AND v.payload#>>'{terms,state}' IN('confirme','en_cours','termine') AND p->>'clientId'=driver::text
      AND nullif(btrim(p->>'drivingLicenseNumber'),'') IS NOT NULL
    LOOP intervals:=intervals||jsonb_build_array(jsonb_build_object('issueDate',captured->>'licenceIssueDate','expiryDate',captured->>'licenceExpiryDate')); END LOOP;
   END IF;
   IF extension AND (cutoff<=observed OR ends>cutoff OR NOT app_private.a38_licence_covers(intervals,(observed AT TIME ZONE zone)::date,starts,ends,zone)) THEN
    RAISE EXCEPTION 'Driver licence incompatible with extension' USING ERRCODE=CASE WHEN secondary THEN 'P4L08' ELSE 'P4L07' END;
   ELSIF cutoff<=observed THEN RAISE EXCEPTION 'Driver licence expired' USING ERRCODE=CASE WHEN secondary THEN 'P4L02' ELSE 'P4L01' END;
   ELSIF ends>cutoff OR NOT app_private.a38_licence_covers(intervals,(observed AT TIME ZONE zone)::date,starts,ends,zone) THEN
    RAISE EXCEPTION 'Driver licence does not cover rental period' USING ERRCODE=CASE WHEN secondary THEN 'P4L06' ELSE 'P4L05' END;
   END IF;
  END IF;
  secondary:=true;
 END LOOP;
 RETURN;
END $eligibility$;
REVOKE ALL ON FUNCTION app_private.a38_driver_period(uuid,uuid,uuid,timestamptz,timestamptz,integer,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.a38_driver_period(uuid,uuid,uuid,timestamptz,timestamptz,integer,boolean) TO contratpro_rental_writer;
CREATE OR REPLACE FUNCTION app_private.e4_driver_eligibility() RETURNS trigger
LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
DECLARE extension boolean;
BEGIN
 extension:=OLD.state IN('confirme','en_cours') AND NEW.ends_at IS DISTINCT FROM OLD.ends_at;
 IF (OLD.state='brouillon' AND NEW.state='confirme') OR (OLD.state='confirme' AND NEW.state='en_cours') OR extension THEN
  PERFORM app_private.a38_driver_period(NEW.agency_id,NEW.id,NEW.client_id,NEW.starts_at,NEW.ends_at,
   CASE WHEN OLD.state IN('confirme','en_cours') THEN OLD.version ELSE NULL END,extension);
 END IF;
 RETURN NEW;
END $f$;
-- AMENDMENT ELIGIBILITY END

-- AMENDMENT RESERVATIONS BEGIN
CREATE FUNCTION app_private.a38_hold_active(state text,pinned boolean,deadline timestamptz,observed timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $f$
 SELECT coalesce(state NOT IN('applied','declined','cancelled','expired') AND (pinned OR deadline>observed),false)
$f$;
REVOKE ALL ON FUNCTION app_private.a38_hold_active(text,boolean,timestamptz,timestamptz) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.a38_hold_active(text,boolean,timestamptz,timestamptz) TO contratpro_rental_writer;

CREATE TABLE app_private.rental_amendments(
 agency_id uuid NOT NULL,id uuid NOT NULL,rental_id uuid NOT NULL,vehicle_id uuid NOT NULL,
 root_session_id uuid NOT NULL,predecessor_id uuid,reference text NOT NULL,
 base_version integer NOT NULL CHECK(base_version>0),base_digest text NOT NULL CHECK(base_digest~'^[a-f0-9]{64}$'),
 old_ends_at timestamptz NOT NULL,new_ends_at timestamptz NOT NULL,
 old_total_minor bigint NOT NULL CHECK(old_total_minor>=0),new_total_minor bigint NOT NULL CHECK(new_total_minor>=old_total_minor),
 conditions jsonb NOT NULL,created_by uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 deadline timestamptz NOT NULL DEFAULT(clock_timestamp()+interval '24 hours'),
 state text NOT NULL DEFAULT 'proposed' CHECK(state IN('proposed','partially_signed','consented','finalized','applied','declined','cancelled','expired','resolution_required')),
 pinned boolean NOT NULL DEFAULT false,consented_at timestamptz,applied_at timestamptz,
 session_id uuid,artifact_id uuid,applied_version integer,resolution_code text,execution_xid xid8,
 PRIMARY KEY(agency_id,id),UNIQUE(agency_id,reference),UNIQUE(agency_id,session_id),
 FOREIGN KEY(agency_id,rental_id) REFERENCES tenancy.rental_contracts(agency_id,id),
 FOREIGN KEY(agency_id,vehicle_id) REFERENCES tenancy.vehicles(agency_id,id),
 FOREIGN KEY(agency_id,root_session_id) REFERENCES app_private.signing_sessions(agency_id,id),
 FOREIGN KEY(agency_id,predecessor_id) REFERENCES app_private.rental_amendments(agency_id,id),
 FOREIGN KEY(agency_id,session_id) REFERENCES app_private.signing_sessions(agency_id,id),
 FOREIGN KEY(agency_id,artifact_id) REFERENCES app_private.contract_artifacts(agency_id,id),
 FOREIGN KEY(agency_id,created_by) REFERENCES tenancy.memberships(agency_id,id),
 CHECK(isfinite(old_ends_at) AND isfinite(new_ends_at) AND new_ends_at>old_ends_at AND isfinite(deadline)),
 CHECK(pinned=(consented_at IS NOT NULL)),
 CHECK(state NOT IN('consented','finalized','applied') OR pinned),
 CHECK(NOT pinned OR state NOT IN('declined','cancelled','expired')),
 CHECK((state='applied')=(applied_at IS NOT NULL)),CHECK((state='applied')=(applied_version IS NOT NULL)),
 CHECK(applied_version IS NULL OR applied_version>base_version),
 CHECK(pg_column_size(conditions)<200000)
);
CREATE UNIQUE INDEX a38_one_active ON app_private.rental_amendments(agency_id,rental_id)
 WHERE state NOT IN('applied','declined','cancelled','expired');
CREATE INDEX a38_vehicle_holds ON app_private.rental_amendments(agency_id,vehicle_id,old_ends_at,new_ends_at)
 WHERE state NOT IN('applied','declined','cancelled','expired');
CREATE TABLE app_private.rental_amendment_events(
 agency_id uuid NOT NULL,amendment_id uuid NOT NULL,sequence bigint GENERATED ALWAYS AS IDENTITY,
 event text NOT NULL,at timestamptz NOT NULL DEFAULT clock_timestamp(),details jsonb NOT NULL,
 PRIMARY KEY(agency_id,amendment_id,sequence),
 FOREIGN KEY(agency_id,amendment_id) REFERENCES app_private.rental_amendments(agency_id,id)
);
ALTER TABLE app_private.rental_amendments ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.rental_amendments FORCE ROW LEVEL SECURITY;
ALTER TABLE app_private.rental_amendment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.rental_amendment_events FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.rental_amendments,app_private.rental_amendment_events FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT,INSERT,UPDATE ON app_private.rental_amendments TO contratpro_rental_writer;
GRANT SELECT,INSERT ON app_private.rental_amendment_events TO contratpro_rental_writer;
GRANT USAGE ON SEQUENCE app_private.rental_amendment_events_sequence_seq TO contratpro_rental_writer;
CREATE POLICY a38_scope ON app_private.rental_amendments TO contratpro_rental_writer
 USING(agency_id::text=current_setting('contratpro.signing_agency',true))
 WITH CHECK(agency_id::text=current_setting('contratpro.signing_agency',true));
CREATE POLICY a38_scope ON app_private.rental_amendment_events TO contratpro_rental_writer
 USING(agency_id::text=current_setting('contratpro.signing_agency',true))
 WITH CHECK(agency_id::text=current_setting('contratpro.signing_agency',true));
CREATE TRIGGER a38_event_immutable BEFORE UPDATE OR DELETE ON app_private.rental_amendment_events
 FOR EACH ROW EXECUTE FUNCTION app_private.rental_receipt_immutable();

CREATE FUNCTION app_private.a38_binding_immutable() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Immutable amendment history' USING ERRCODE='42501'; END IF;
 IF (to_jsonb(NEW)-ARRAY['state','pinned','consented_at','applied_at','session_id','artifact_id','applied_version','resolution_code','execution_xid'])
  IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['state','pinned','consented_at','applied_at','session_id','artifact_id','applied_version','resolution_code','execution_xid'])
  OR (OLD.pinned AND (NOT NEW.pinned OR NEW.consented_at IS DISTINCT FROM OLD.consented_at))
  OR (OLD.session_id IS NOT NULL AND NEW.session_id IS DISTINCT FROM OLD.session_id)
  OR (OLD.artifact_id IS NOT NULL AND NEW.artifact_id IS DISTINCT FROM OLD.artifact_id)
  OR (OLD.state IN('applied','declined','cancelled','expired') AND NEW IS DISTINCT FROM OLD)
 THEN RAISE EXCEPTION 'Immutable amendment binding' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION app_private.a38_binding_immutable() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER a38_binding_guard BEFORE UPDATE OR DELETE ON app_private.rental_amendments
 FOR EACH ROW EXECUTE FUNCTION app_private.a38_binding_immutable();
-- AMENDMENT RESERVATIONS END

-- AMENDMENT KERNEL BEGIN
CREATE FUNCTION app_private.a38_terms_digest(aid uuid,rid uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
 SELECT encode(sha256(convert_to(jsonb_build_object('clientId',r.client_id,'vehicleId',r.vehicle_id,
  'start',r.starts_at,'end',r.ends_at,'dailyRateMinor',r.daily_rate_minor,'totalMinor',r.total_minor,'depositMinor',r.deposit_minor,
  'secondaryId',d.secondary_client_id,'pickup',o.pickup,'returnLocation',o.return_location,'signer',o.signer_id)::text,'UTF8')),'hex')
 FROM tenancy.rental_contracts r LEFT JOIN app_private.rental_drivers d ON d.agency_id=r.agency_id AND d.contract_id=r.id
 LEFT JOIN app_private.rental_operations o ON o.agency_id=r.agency_id AND o.rental_id=r.id WHERE r.agency_id=aid AND r.id=rid
$f$;
CREATE FUNCTION app_private.a38_view(a app_private.rental_amendments) RETURNS jsonb
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $f$
 SELECT jsonb_build_object('id',a.id,'rentalId',a.rental_id,'reference',a.reference,'state',a.state,'pinned',a.pinned,
  'baseVersion',a.base_version,'oldEnd',a.old_ends_at,'newEnd',a.new_ends_at,'oldTotalMinor',a.old_total_minor::text,
  'newTotalMinor',a.new_total_minor::text,'differenceMinor',(a.new_total_minor-a.old_total_minor)::text,
  'deadline',a.deadline,'sessionId',a.session_id,'artifactId',a.artifact_id,'appliedVersion',a.applied_version,
  'rootSessionId',a.root_session_id,'predecessorId',a.predecessor_id,'resolutionCode',a.resolution_code)
$f$;

-- Same vehicle advisory lock as existing rental reservations. Every admitting
-- path calls rental_available; this includes both live rentals and active holds.
CREATE OR REPLACE FUNCTION app_private.rental_available(p_agency uuid,p_vehicle uuid,p_id uuid,p_start timestamptz,p_end timestamptz) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
BEGIN
 PERFORM app_private.rental_lock(p_agency,p_vehicle);
 PERFORM set_config('contratpro.signing_agency',p_agency::text,true);
 IF EXISTS(SELECT FROM tenancy.rental_contracts c WHERE c.agency_id=p_agency AND c.vehicle_id=p_vehicle AND c.id<>p_id
  AND c.state IN('confirme','en_cours') AND tstzrange(c.starts_at,c.ends_at,'[)')&&tstzrange(p_start,p_end,'[)'))
 OR EXISTS(SELECT FROM app_private.rental_amendments a WHERE a.agency_id=p_agency AND a.vehicle_id=p_vehicle AND a.rental_id<>p_id
  AND app_private.a38_hold_active(a.state,a.pinned,a.deadline,clock_timestamp()) AND tstzrange(a.old_ends_at,a.new_ends_at,'[)')&&tstzrange(p_start,p_end,'[)'))
 THEN RAISE EXCEPTION 'Unavailable vehicle' USING ERRCODE='23P01'; END IF;
END $f$;

CREATE FUNCTION app_private.a38_effect(aid uuid,rid uuid,expected integer,request uuid,p jsonb) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE actor uuid;r tenancy.rental_contracts;root app_private.signing_sessions;prior app_private.rental_amendments;
 a app_private.rental_amendments;ends timestamptz;days integer;sn jsonb;parties jsonb;t jsonb;serial integer;result jsonb;failure text;
BEGIN
 actor:=app_private.rental_member(aid);
 IF request IS NULL OR expected IS NULL OR expected NOT BETWEEN 1 AND 2147483646 OR jsonb_typeof(p) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid command' USING ERRCODE='22023'; END IF;
 PERFORM set_config('contratpro.signing_agency',aid::text,true);
 PERFORM pg_advisory_xact_lock(hashtextextended('documents:'||aid::text,0));
 SELECT * INTO r FROM tenancy.rental_contracts WHERE agency_id=aid AND id=rid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
 IF r.version<>expected THEN RAISE EXCEPTION 'Stale version' USING ERRCODE='40001'; END IF;
 PERFORM app_private.rental_lock(aid,r.vehicle_id);
 IF p->>'action'='propose' THEN
  IF EXISTS(SELECT FROM jsonb_object_keys(p) k WHERE k NOT IN('action','end','templateVersionId','issueDate','custom'))
   OR NOT(p?&ARRAY['end','templateVersionId','issueDate','custom']) OR jsonb_typeof(p->'end') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p->'custom') IS DISTINCT FROM 'object' OR p->>'end'!~'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$'
   OR p->>'issueDate'!~'^\d{4}-\d{2}-\d{2}$' THEN RAISE EXCEPTION 'Invalid amendment input' USING ERRCODE='22023'; END IF;
  IF r.state NOT IN('confirme','en_cours') THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001'; END IF;
  SELECT * INTO root FROM app_private.signing_sessions s WHERE s.agency_id=aid AND s.rental_id=rid AND s.state='completed'
   AND s.agency_signature IS NOT NULL AND s.client_signature IS NOT NULL AND s.final IS NOT NULL
   AND NOT EXISTS(SELECT FROM app_private.rental_amendments x WHERE x.agency_id=aid AND x.session_id=s.id)
   ORDER BY s.original->>'createdAt',s.id LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'Signed root required' USING ERRCODE='22023'; END IF;
  -- Expiration is serialized with the same documents/rental/vehicle locks as
  -- consent. Fully consented reservations never enter this release path.
  FOR a IN SELECT * FROM app_private.rental_amendments WHERE agency_id=aid AND rental_id=rid AND NOT pinned AND deadline<=clock_timestamp()
   AND state NOT IN('applied','declined','cancelled','expired') FOR UPDATE LOOP
   IF a.session_id IS NOT NULL THEN PERFORM app_private.signing_transition(aid,a.session_id,'expired',jsonb_build_object('reason','amendment-reservation-expired')); END IF;
   UPDATE app_private.rental_amendments SET state='expired' WHERE agency_id=aid AND id=a.id AND state NOT IN('expired','cancelled','declined');
   INSERT INTO app_private.rental_amendment_events(agency_id,amendment_id,event,details) VALUES(aid,a.id,'expired','{}');
  END LOOP;
  IF EXISTS(SELECT FROM app_private.rental_amendments WHERE agency_id=aid AND rental_id=rid AND state NOT IN('applied','declined','cancelled','expired')) THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001'; END IF;
  ends:=(p->>'end')::timestamptz;
  IF ends<=r.ends_at THEN RAISE EXCEPTION 'Invalid amendment end' USING ERRCODE='22023'; END IF;
  days:=app_private.rental_price(r.starts_at,ends,r.daily_rate_minor,r.deposit_minor);
  IF NOT EXISTS(SELECT FROM tenancy.vehicles WHERE agency_id=aid AND id=r.vehicle_id AND state='active' AND rental_status IN('available','rented')) THEN RAISE EXCEPTION 'Vehicle unavailable' USING ERRCODE='P4V01'; END IF;
  PERFORM app_private.rental_available(aid,r.vehicle_id,r.id,r.ends_at,ends);
  PERFORM app_private.a38_driver_period(aid,rid,r.client_id,r.starts_at,ends,r.version,true);
  SELECT v.payload INTO t FROM app_private.contract_template_versions v JOIN app_private.contract_templates b ON b.agency_id=v.agency_id AND b.id=v.template_id
   WHERE v.agency_id=aid AND v.id=(p->>'templateVersionId')::uuid AND NOT b.archived;
  IF t IS NULL THEN RAISE EXCEPTION 'Document template unavailable' USING ERRCODE='P4D02'; END IF;
  PERFORM (p->>'issueDate')::date;
  SELECT * INTO prior FROM app_private.rental_amendments WHERE agency_id=aid AND rental_id=rid AND state='applied' ORDER BY applied_version DESC LIMIT 1;
  SELECT count(*)::integer+1 INTO serial FROM app_private.rental_amendments WHERE agency_id=aid AND rental_id=rid;
  IF serial>1000000 THEN RAISE EXCEPTION 'Amendment limit' USING ERRCODE='22023'; END IF;
  SELECT payload->'parties' INTO parties FROM app_private.rental_document_versions WHERE agency_id=aid AND contract_id=rid ORDER BY version DESC LIMIT 1;
  sn:=app_private.a2_snapshot(aid,rid);
  sn:=jsonb_set(sn,'{parties}',parties);
  sn:=jsonb_set(sn,'{terms,end}',to_jsonb(to_char(ends AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')));
  sn:=jsonb_set(sn,'{terms,totalMinor}',to_jsonb((days::bigint*r.daily_rate_minor)::text));
  sn:=jsonb_set(sn,'{terms,billableDays}',to_jsonb(days));
  INSERT INTO app_private.rental_amendments(agency_id,id,rental_id,vehicle_id,root_session_id,predecessor_id,reference,base_version,base_digest,
   old_ends_at,new_ends_at,old_total_minor,new_total_minor,conditions,created_by)
  VALUES(aid,request,rid,r.vehicle_id,root.id,prior.id,'AV-'||r.contract_number||'-'||serial::text,r.version,app_private.a38_terms_digest(aid,rid),
   r.ends_at,ends,r.total_minor,days::bigint*r.daily_rate_minor,jsonb_build_object('snapshot',sn,'templateVersionId',p->>'templateVersionId','input',p-'action'-'end'-'templateVersionId',
   'rootOriginalChecksum',root.original->>'checksum','rootFinalChecksum',root.final->>'checksum'),actor) RETURNING * INTO a;
  INSERT INTO app_private.rental_amendment_events(agency_id,amendment_id,event,details) VALUES(aid,a.id,'proposed',jsonb_build_object('actor',actor,'requestId',request));
  RETURN app_private.a38_view(a);
 END IF;
 IF p->>'action' IN('cancel','expire') THEN
  IF EXISTS(SELECT FROM jsonb_object_keys(p) k WHERE k NOT IN('action','amendmentId')) OR NOT(p?'amendmentId') THEN RAISE EXCEPTION 'Invalid amendment input' USING ERRCODE='22023'; END IF;
  SELECT * INTO a FROM app_private.rental_amendments WHERE agency_id=aid AND rental_id=rid AND id=(p->>'amendmentId')::uuid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
  IF a.pinned OR a.state IN('applied','declined','cancelled','expired') OR (p->>'action'='expire' AND a.deadline>clock_timestamp()) THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001'; END IF;
  IF a.session_id IS NOT NULL THEN PERFORM app_private.signing_transition(aid,a.session_id,CASE WHEN p->>'action'='cancel' THEN 'cancelled' ELSE 'expired' END,jsonb_build_object('reason','amendment-'||(p->>'action'))); END IF;
  UPDATE app_private.rental_amendments SET state=CASE WHEN p->>'action'='cancel' THEN 'cancelled' ELSE 'expired' END WHERE agency_id=aid AND id=a.id RETURNING * INTO a;
  INSERT INTO app_private.rental_amendment_events(agency_id,amendment_id,event,details) VALUES(aid,a.id,a.state,jsonb_build_object('actor',actor,'requestId',request));
  RETURN app_private.a38_view(a);
 END IF;
 IF p->>'action'='apply' THEN
  IF EXISTS(SELECT FROM jsonb_object_keys(p) k WHERE k NOT IN('action','amendmentId')) OR NOT(p?'amendmentId') THEN RAISE EXCEPTION 'Invalid amendment input' USING ERRCODE='22023'; END IF;
  SELECT * INTO a FROM app_private.rental_amendments WHERE agency_id=aid AND rental_id=rid AND id=(p->>'amendmentId')::uuid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
  IF NOT a.pinned OR a.state NOT IN('finalized','resolution_required') THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001'; END IF;
  SELECT * INTO root FROM app_private.signing_sessions WHERE agency_id=aid AND id=a.session_id FOR UPDATE;
  SELECT payload INTO t FROM app_private.contract_artifacts WHERE agency_id=aid AND id=a.artifact_id;
  IF root.state<>'completed' OR root.agency_signature IS NULL OR root.client_signature IS NULL OR root.final IS NULL
   OR root.artifact_id IS DISTINCT FROM a.artifact_id OR root.original IS DISTINCT FROM t
   OR NOT EXISTS(SELECT FROM app_private.signing_objects o WHERE o.agency_id=aid AND o.session_id=root.id AND o.kind='final' AND o.retained
     AND o.key=root.final->>'key' AND o.checksum=root.final->>'checksum')
   OR NOT EXISTS(SELECT FROM app_private.contract_generation_jobs g WHERE g.agency_id=aid AND g.request_id=(t->>'requestId')::uuid
     AND g.input->>'amendmentId'=a.id::text AND g.snapshot=app_private.a38_document_snapshot(a))
  THEN RAISE EXCEPTION 'Invalid amendment evidence' USING ERRCODE='22023'; END IF;
  SELECT * INTO prior FROM app_private.rental_amendments WHERE agency_id=aid AND rental_id=rid AND state='applied' ORDER BY applied_version DESC LIMIT 1;
  IF r.state NOT IN('confirme','en_cours') OR app_private.a38_terms_digest(aid,rid)<>a.base_digest OR prior.id IS DISTINCT FROM a.predecessor_id THEN
   UPDATE app_private.rental_amendments SET state='resolution_required',resolution_code='contract-base-or-lifecycle-changed' WHERE agency_id=aid AND id=a.id RETURNING * INTO a;
  ELSE
   BEGIN
    PERFORM app_private.rental_available(aid,r.vehicle_id,r.id,r.starts_at,a.new_ends_at);
    PERFORM app_private.a38_driver_period(aid,rid,r.client_id,r.starts_at,a.new_ends_at,r.version,true);
    UPDATE app_private.rental_amendments SET state='finalized',execution_xid=pg_current_xact_id() WHERE agency_id=aid AND id=a.id;
    result:=app_private.rental_change(aid,rid,expected,request,'extend',jsonb_build_object('end',to_char(a.new_ends_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')));
    IF (SELECT total_minor FROM tenancy.rental_contracts WHERE agency_id=aid AND id=rid)<>a.new_total_minor THEN RAISE EXCEPTION 'Accepted price mismatch' USING ERRCODE='P3899'; END IF;
    UPDATE app_private.rental_amendments SET state='applied',applied_at=clock_timestamp(),applied_version=(result->>'version')::integer,execution_xid=NULL,resolution_code=NULL WHERE agency_id=aid AND id=a.id RETURNING * INTO a;
   EXCEPTION WHEN exclusion_violation OR check_violation OR SQLSTATE 'P4L01' OR SQLSTATE 'P4L02' OR SQLSTATE 'P4L03' OR SQLSTATE 'P4L04' OR SQLSTATE 'P4L05' OR SQLSTATE 'P4L06' OR SQLSTATE 'P4L07' OR SQLSTATE 'P4L08' OR SQLSTATE 'P4V01' THEN
    GET STACKED DIAGNOSTICS failure=RETURNED_SQLSTATE;
    UPDATE app_private.rental_amendments SET state='resolution_required',resolution_code=failure WHERE agency_id=aid AND id=a.id RETURNING * INTO a;
   END;
  END IF;
  INSERT INTO app_private.rental_amendment_events(agency_id,amendment_id,event,details) VALUES(aid,a.id,a.state,jsonb_build_object('actor',actor,'requestId',request,'code',a.resolution_code));
  RETURN app_private.a38_view(a);
 END IF;
 RAISE EXCEPTION 'Unsupported amendment operation' USING ERRCODE='22023';
EXCEPTION WHEN invalid_text_representation OR invalid_datetime_format OR datetime_field_overflow THEN RAISE EXCEPTION 'Invalid amendment input' USING ERRCODE='22023';
END $f$;

-- Signed conditions cannot be changed by a legacy RPC or a caller-set GUC.
CREATE FUNCTION app_private.a38_signed_change_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
BEGIN
 IF ROW(NEW.starts_at,NEW.ends_at,NEW.daily_rate_minor,NEW.deposit_minor,NEW.client_id,NEW.vehicle_id)
  IS NOT DISTINCT FROM ROW(OLD.starts_at,OLD.ends_at,OLD.daily_rate_minor,OLD.deposit_minor,OLD.client_id,OLD.vehicle_id) THEN RETURN NEW; END IF;
 PERFORM set_config('contratpro.signing_agency',NEW.agency_id::text,true);
 IF EXISTS(SELECT FROM app_private.signing_sessions WHERE agency_id=NEW.agency_id AND rental_id=NEW.id AND agency_signature IS NOT NULL AND client_signature IS NOT NULL)
  AND NOT EXISTS(SELECT FROM app_private.rental_amendments a WHERE a.agency_id=NEW.agency_id AND a.rental_id=NEW.id AND a.pinned AND a.state='finalized'
   AND a.execution_xid=pg_current_xact_id_if_assigned() AND a.old_ends_at=OLD.ends_at AND a.new_ends_at=NEW.ends_at AND a.new_total_minor=NEW.total_minor
   AND ROW(NEW.starts_at,NEW.daily_rate_minor,NEW.deposit_minor,NEW.client_id,NEW.vehicle_id) IS NOT DISTINCT FROM ROW(OLD.starts_at,OLD.daily_rate_minor,OLD.deposit_minor,OLD.client_id,OLD.vehicle_id))
 THEN RAISE EXCEPTION 'Signed contract requires an applicable amendment' USING ERRCODE='P3801'; END IF;
 RETURN NEW;
END $f$;
CREATE TRIGGER a0_a38_signed_change BEFORE UPDATE ON tenancy.rental_contracts FOR EACH ROW EXECUTE FUNCTION app_private.a38_signed_change_guard();
REVOKE ALL ON FUNCTION app_private.a38_terms_digest(uuid,uuid),app_private.a38_view(app_private.rental_amendments),app_private.a38_effect(uuid,uuid,integer,uuid,jsonb),app_private.a38_signed_change_guard() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.a38_terms_digest(uuid,uuid),app_private.a38_view(app_private.rental_amendments),app_private.a38_effect(uuid,uuid,integer,uuid,jsonb) TO contratpro_rental_writer;
-- AMENDMENT KERNEL END

-- AMENDMENT DOCUMENTS BEGIN
CREATE FUNCTION app_private.a38_document(aid uuid,p jsonb) RETURNS app_private.rental_amendments
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE a app_private.rental_amendments;r tenancy.rental_contracts;
BEGIN
 PERFORM app_private.rental_member(aid);PERFORM set_config('contratpro.signing_agency',aid::text,true);
 SELECT * INTO r FROM tenancy.rental_contracts WHERE agency_id=aid AND id=(p->>'rentalId')::uuid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
 PERFORM app_private.rental_lock(aid,r.vehicle_id);
 SELECT * INTO a FROM app_private.rental_amendments WHERE agency_id=aid AND rental_id=r.id AND id=(p->>'amendmentId')::uuid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
 IF a.state<>'proposed' OR NOT app_private.a38_hold_active(a.state,a.pinned,a.deadline,clock_timestamp())
  OR r.version<>a.base_version OR app_private.a38_terms_digest(aid,r.id)<>a.base_digest OR r.state NOT IN('confirme','en_cours')
 THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001'; END IF;
 IF NOT EXISTS(SELECT FROM app_private.contract_template_versions v JOIN app_private.contract_templates t ON t.agency_id=v.agency_id AND t.id=v.template_id
  WHERE v.agency_id=aid AND v.id=(a.conditions->>'templateVersionId')::uuid AND NOT t.archived) THEN RAISE EXCEPTION 'Document template unavailable' USING ERRCODE='P4D02'; END IF;
 RETURN a;
END $f$;
CREATE FUNCTION app_private.a38_document_snapshot(a app_private.rental_amendments) RETURNS jsonb
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $f$
 SELECT (a.conditions->'snapshot')||jsonb_build_object('number',a.reference,'amendment',jsonb_build_object(
 'id',a.id,'rentalId',a.rental_id,'reference',a.reference,'rootReference',a.conditions#>>'{snapshot,number}',
 'rootOriginalChecksum',a.conditions->>'rootOriginalChecksum','rootFinalChecksum',a.conditions->>'rootFinalChecksum',
 'oldEnd',a.old_ends_at,'newEnd',a.new_ends_at,'oldTotalMinor',a.old_total_minor::text,'newTotalMinor',a.new_total_minor::text,
 'differenceMinor',(a.new_total_minor-a.old_total_minor)::text))
$f$;
CREATE FUNCTION app_private.a38_document_fingerprint(a app_private.rental_amendments) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $f$
 SELECT encode(sha256(convert_to(jsonb_build_object('id',a.id,'base',a.base_digest,'conditions',a.conditions)::text,'UTF8')),'hex')
$f$;
REVOKE ALL ON FUNCTION app_private.a38_document(uuid,jsonb),app_private.a38_document_snapshot(app_private.rental_amendments),app_private.a38_document_fingerprint(app_private.rental_amendments) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.a38_document(uuid,jsonb),app_private.a38_document_snapshot(app_private.rental_amendments),app_private.a38_document_fingerprint(app_private.rental_amendments) TO contratpro_rental_writer;

-- Extend the existing A2 engine's subject projection; all rendering leases,
-- renderer MACs, byte reservations, quota gates and artifact publication remain
-- in their existing implementation. Each anchor must occur exactly once.
DO $adapt$
DECLARE target_oid oid:=to_regprocedure('public.contratpro_documents(uuid,text,jsonb)'); original text;body text;definition text;rebuilt text;installed text;authority_before jsonb;authority_after jsonb;pair record;
BEGIN
 SELECT replace(p.prosrc,E'\r\n',E'\n'),replace(pg_get_functiondef(p.oid),E'\r\n',E'\n'),to_jsonb(p)-'prosrc' INTO STRICT original,definition,authority_before FROM pg_proc p WHERE p.oid=target_oid;
 IF encode(sha256(convert_to(original,'UTF8')),'hex')<>'9bc70c37e4fcaa9f0d6d72a53b9b0b9cafd713c84c4854c6548024c70a0ba47e' THEN RAISE EXCEPTION '0038_V2_SOURCE_adapt';END IF;
 body:=original;
 FOR pair IN SELECT * FROM (VALUES (1,convert_from(decode('6f6666696369616c206170705f707269766174652e636f6e74726163745f67656e65726174696f6e5f6a6f62733b424547494e','hex'),'UTF8'),convert_from(decode('6f6666696369616c206170705f707269766174652e636f6e74726163745f67656e65726174696f6e5f6a6f62733b20616d656e646d656e74206170705f707269766174652e72656e74616c5f616d656e646d656e74733b424547494e','hex'),'UTF8'),1),
(2,convert_from(decode('494620705f616374696f6e3d27636c617573657327205448454e','hex'),'UTF8'),convert_from(decode('494620705f616374696f6e3d27616d656e646d656e742d696e70757427205448454e0a2020616d656e646d656e743a3d6170705f707269766174652e6133385f646f63756d656e7428705f6167656e63795f69642c705f696e707574293b0a202052455455524e20616d656e646d656e742e636f6e646974696f6e732d3e27696e707574277c7c6a736f6e625f6275696c645f6f626a656374282774656d706c61746556657273696f6e4964272c616d656e646d656e742e636f6e646974696f6e732d3e3e2774656d706c61746556657273696f6e496427293b0a20454c53494620705f616374696f6e3d27636c617573657327205448454e','hex'),'UTF8'),1),
(3,convert_from(decode('504552464f524d20312046524f4d2074656e616e63792e72656e74616c5f636f6e747261637473205748455245206167656e63795f69643d705f6167656e63795f696420414e442069643d72696420414e442073746174653d2762726f75696c6c6f6e2720464f52205550444154453b0a20204946204e4f5420464f554e44205448454e20524149534520455843455054494f4e2027436f6e666c69637427205553494e4720455252434f44453d273430303031273b454e442049463b0a2020504552464f524d2070675f61647669736f72795f786163745f6c6f636b286861736874657874657874656e64656428276534343a70726f6a656374696f6e3a277c7c705f6167656e63795f69643a3a746578742c3029293b0a202053454c45435420696e70757420494e544f2062696e64696e672046524f4d206170705f707269766174652e636f6e74726163745f64726166745f696e70757473205748455245206167656e63795f69643d705f6167656e63795f696420414e442072656e74616c5f69643d7269643b','hex'),'UTF8'),convert_from(decode('494620705f696e7075743f27616d656e646d656e7449642720414e4420705f616374696f6e20494e2827707265766965772d626567696e272c27707265766965772d66696e697368272c27707265766965772d6172746966616374272c27707265766965772d7374617465272c27707265766965772d726573657276652729205448454e0a202020616d656e646d656e743a3d6170705f707269766174652e6133385f646f63756d656e7428705f6167656e63795f69642c705f696e707574293b0a20202062696e64696e673a3d616d656e646d656e742e636f6e646974696f6e732d3e27696e707574277c7c6a736f6e625f6275696c645f6f626a6563742827616d656e646d656e744964272c616d656e646d656e742e69642c2774656d706c61746556657273696f6e4964272c616d656e646d656e742e636f6e646974696f6e732d3e3e2774656d706c61746556657273696f6e496427293b0a2020454c53450a202020504552464f524d20312046524f4d2074656e616e63792e72656e74616c5f636f6e747261637473205748455245206167656e63795f69643d705f6167656e63795f696420414e442069643d72696420414e442073746174653d2762726f75696c6c6f6e2720464f52205550444154453b0a2020204946204e4f5420464f554e44205448454e20524149534520455843455054494f4e2027436f6e666c69637427205553494e4720455252434f44453d273430303031273b454e442049463b0a202020504552464f524d2070675f61647669736f72795f786163745f6c6f636b286861736874657874657874656e64656428276534343a70726f6a656374696f6e3a277c7c705f6167656e63795f69643a3a746578742c3029293b0a20202053454c45435420696e70757420494e544f2062696e64696e672046524f4d206170705f707269766174652e636f6e74726163745f64726166745f696e70757473205748455245206167656e63795f69643d705f6167656e63795f696420414e442072656e74616c5f69643d7269643b0a2020454e442049463b','hex'),'UTF8'),1),
(4,convert_from(decode('66703a3d6170705f707269766174652e61325f66696e6765727072696e7428705f6167656e63795f69642c726964293b','hex'),'UTF8'),convert_from(decode('66703a3d43415345205748454e20616d656e646d656e742e6964204953204e4f54204e554c4c205448454e206170705f707269766174652e6133385f646f63756d656e745f66696e6765727072696e7428616d656e646d656e742920454c5345206170705f707269766174652e61325f66696e6765727072696e7428705f6167656e63795f69642c7269642920454e443b','hex'),'UTF8'),1),
(5,convert_from(decode('736e3a3d6170705f707269766174652e61325f736e617073686f7428705f6167656e63795f69642c726964293b','hex'),'UTF8'),convert_from(decode('736e3a3d43415345205748454e20616d656e646d656e742e6964204953204e4f54204e554c4c205448454e206170705f707269766174652e6133385f646f63756d656e745f736e617073686f7428616d656e646d656e742920454c5345206170705f707269766174652e61325f736e617073686f7428705f6167656e63795f69642c7269642920454e443b','hex'),'UTF8'),1),
(6,convert_from(decode('454c53494620705f616374696f6e3d27626567696e27205448454e','hex'),'UTF8'),convert_from(decode('454c53494620705f616374696f6e3d27626567696e2720414e4420705f696e7075743f27616d656e646d656e74496427205448454e0a2020616d656e646d656e743a3d6170705f707269766174652e6133385f646f63756d656e7428705f6167656e63795f69642c705f696e707574293b0a202062696e64696e673a3d616d656e646d656e742e636f6e646974696f6e732d3e27696e707574273b0a2020494620705f696e7075742d3e3e27737461747573273c3e2769737375656427204f522028705f696e7075742d3e3e2772656e74616c56657273696f6e27293a3a696e74656765723c3e616d656e646d656e742e626173655f76657273696f6e0a2020204f5220705f696e7075742d3e3e2774656d706c61746556657273696f6e4964272049532044495354494e43542046524f4d20616d656e646d656e742e636f6e646974696f6e732d3e3e2774656d706c61746556657273696f6e4964270a2020204f5220705f696e7075742d3e3e27697373756544617465272049532044495354494e43542046524f4d2062696e64696e672d3e3e2769737375654461746527204f5220705f696e7075742d3e27637573746f6d272049532044495354494e43542046524f4d2062696e64696e672d3e27637573746f6d270a20205448454e20524149534520455843455054494f4e2027436f6e666c69637427205553494e4720455252434f44453d273430303031273b454e442049463b0a20204946204e4f54204558495354532853454c4543542046524f4d206170705f707269766174652e636f6e74726163745f7072657669657773205748455245206167656e63795f69643d705f6167656e63795f696420414e442072656e74616c5f69643d616d656e646d656e742e72656e74616c5f69640a202020414e442066696e6765727072696e743d6170705f707269766174652e6133385f646f63756d656e745f66696e6765727072696e7428616d656e646d656e742920414e44206172746966616374204953204e4f54204e554c4c20414e4420657870697265735f61743e636c6f636b5f74696d657374616d702829290a20205448454e20524149534520455843455054494f4e2027416d656e646d656e74207072657669657720726571756972656427205553494e4720455252434f44453d275034443031273b454e442049463b0a20207265713a3d28705f696e7075742d3e3e2772657175657374496427293a3a757569643b0a202053454c454354202a20494e544f206f6666696369616c2046524f4d206170705f707269766174652e636f6e74726163745f67656e65726174696f6e5f6a6f6273205748455245206167656e63795f69643d705f6167656e63795f696420414e4420726571756573745f69643d7265713b0a2020494620464f554e44205448454e204946206f6666696369616c2e696e7075742049532044495354494e43542046524f4d20705f696e707574205448454e20524149534520455843455054494f4e2027436f6e666c69637427205553494e4720455252434f44453d273430303031273b454e442049463b0a2020454c53450a202020494620616d656e646d656e742e61727469666163745f6964204953204e4f54204e554c4c204f52204558495354532853454c4543542046524f4d206170705f707269766174652e636f6e74726163745f67656e65726174696f6e5f6a6f6273205748455245206167656e63795f69643d705f6167656e63795f696420414e4420696e7075742d3e3e27616d656e646d656e744964273d616d656e646d656e742e69643a3a7465787429205448454e20524149534520455843455054494f4e2027436f6e666c69637427205553494e4720455252434f44453d273430303031273b454e442049463b0a202020494e5345525420494e544f206170705f707269766174652e636f6e74726163745f67656e65726174696f6e5f6a6f62732056414c55455328705f6167656e63795f69642c7265712c616d656e646d656e742e72656e74616c5f69642c616d656e646d656e742e626173655f76657273696f6e2c0a2020202028616d656e646d656e742e636f6e646974696f6e732d3e3e2774656d706c61746556657273696f6e496427293a3a757569642c705f696e7075742c6170705f707269766174652e6133385f646f63756d656e745f736e617073686f7428616d656e646d656e7429292052455455524e494e47202a20494e544f206f6666696369616c3b0a2020454e442049463b0a202053454c454354207061796c6f616420494e544f2053545249435420762046524f4d206170705f707269766174652e636f6e74726163745f74656d706c6174655f76657273696f6e73205748455245206167656e63795f69643d705f6167656e63795f696420414e442069643d6f6666696369616c2e74656d706c6174655f76657273696f6e5f69643b0a202053454c454354207061796c6f616420494e544f20726573756c742046524f4d206170705f707269766174652e636f6e74726163745f617274696661637473205748455245206167656e63795f69643d705f6167656e63795f696420414e4420726571756573745f69643d7265713b0a202052455455524e206a736f6e625f6275696c645f6f626a65637428276172746966616374272c726573756c742c27736e617073686f74272c6f6666696369616c2e736e617073686f742c2774656d706c617465272c762c2766696e6765727072696e74272c6f6666696369616c2e726571756573745f6964293b0a20454c53494620705f616374696f6e3d27626567696e27205448454e','hex'),'UTF8'),1)) p(seq,old,replacement,expected_count) ORDER BY seq LOOP
  IF length(pair.old)=0 OR length(body)-length(replace(body,pair.old,''))<>pair.expected_count*length(pair.old) THEN RAISE EXCEPTION '0038_V2_ANCHOR_adapt_%',pair.seq;END IF;
  body:=replace(body,pair.old,pair.replacement);
 END LOOP;
 IF encode(sha256(convert_to(body,'UTF8')),'hex')<>'79e628f9485b9cd85b0e369ddcaffc29041d8168c49477ab1fb43e6e2c831274' THEN RAISE EXCEPTION '0038_V2_FINAL_SOURCE_adapt';END IF;
 IF original='' OR length(definition)-length(replace(definition,original,''))<>length(original) THEN RAISE EXCEPTION '0038_V2_RECONSTRUCTION_COUNT_adapt';END IF;
 IF strpos(definition,'AS $function$')=0 OR strpos(original,'$function$')>0 OR strpos(body,'$function$')>0
 OR strpos(definition,original)<>strpos(definition,'AS $function$')+length('AS $function$')
 OR substring(definition FROM strpos(definition,original)+length(original) FOR length('$function$'))<>'$function$' THEN RAISE EXCEPTION '0038_V2_DELIMITER_adapt';END IF;
 rebuilt:=replace(definition,original,body);
 IF length(rebuilt)-length(replace(rebuilt,body,''))<>length(body) THEN RAISE EXCEPTION '0038_V2_REBUILT_COUNT_adapt';END IF;
 EXECUTE rebuilt;
 SELECT p.prosrc,to_jsonb(p)-'prosrc' INTO STRICT installed,authority_after FROM pg_proc p WHERE p.oid=target_oid;
 IF encode(sha256(convert_to(installed,'UTF8')),'hex')<>'79e628f9485b9cd85b0e369ddcaffc29041d8168c49477ab1fb43e6e2c831274' OR strpos(installed,E'\r')>0 THEN RAISE EXCEPTION '0038_V2_INSTALLED_SOURCE_adapt';END IF;
 IF authority_after IS DISTINCT FROM authority_before THEN RAISE EXCEPTION '0038_V2_FUNCTION_AUTHORITY_adapt';END IF;
END $adapt$;

CREATE FUNCTION app_private.a38_artifact_link() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE subject uuid;
BEGIN
 SELECT (input->>'amendmentId')::uuid INTO subject FROM app_private.contract_generation_jobs WHERE agency_id=NEW.agency_id AND request_id=NEW.request_id;
 IF subject IS NOT NULL THEN
  PERFORM set_config('contratpro.signing_agency',NEW.agency_id::text,true);
  UPDATE app_private.rental_amendments SET artifact_id=NEW.id WHERE agency_id=NEW.agency_id AND id=subject AND artifact_id IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001'; END IF;
 END IF;
 RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION app_private.a38_artifact_link() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER a38_artifact_link AFTER INSERT ON app_private.contract_artifacts FOR EACH ROW EXECUTE FUNCTION app_private.a38_artifact_link();
-- AMENDMENT DOCUMENTS END

-- AMENDMENT SIGNING BEGIN
CREATE FUNCTION app_private.a38_signing_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE a app_private.rental_amendments;r tenancy.rental_contracts;
BEGIN
 PERFORM set_config('contratpro.signing_agency',NEW.agency_id::text,true);
 SELECT * INTO r FROM tenancy.rental_contracts WHERE agency_id=NEW.agency_id AND id=NEW.rental_id FOR UPDATE;
 SELECT * INTO a FROM app_private.rental_amendments WHERE agency_id=NEW.agency_id AND artifact_id=NEW.artifact_id;
 IF NOT FOUND THEN RETURN NEW; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('rental:vehicle:'||NEW.agency_id::text||':'||r.vehicle_id::text,0));
 SELECT * INTO a FROM app_private.rental_amendments WHERE agency_id=NEW.agency_id AND id=a.id FOR UPDATE;
 IF a.pinned THEN
  IF NEW.state IN('expired','cancelled','declined','failed') THEN RAISE EXCEPTION 'Consented amendment requires explicit resolution' USING ERRCODE='40001'; END IF;
 ELSE
  IF NEW.state NOT IN('expired','cancelled','declined','failed') AND (a.deadline<=clock_timestamp() OR a.state IN('expired','cancelled','declined')
   OR r.state NOT IN('confirme','en_cours') OR app_private.a38_terms_digest(NEW.agency_id,r.id)<>a.base_digest) THEN RAISE EXCEPTION 'Amendment no longer available for consent' USING ERRCODE='40001'; END IF;
 END IF;
 IF TG_OP='INSERT' AND (a.session_id IS NOT NULL OR a.state<>'proposed') THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001'; END IF;
 RETURN NEW;
END $f$;
CREATE FUNCTION app_private.a38_signing_observed() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE a app_private.rental_amendments;next_state text;
BEGIN
 PERFORM set_config('contratpro.signing_agency',NEW.agency_id::text,true);
 SELECT * INTO a FROM app_private.rental_amendments WHERE agency_id=NEW.agency_id AND artifact_id=NEW.artifact_id FOR UPDATE;
 IF NOT FOUND THEN RETURN NEW; END IF;
 IF a.session_id IS NULL THEN UPDATE app_private.rental_amendments SET session_id=NEW.id WHERE agency_id=NEW.agency_id AND id=a.id; END IF;
 IF NEW.agency_signature IS NOT NULL AND NEW.client_signature IS NOT NULL THEN
  next_state:=CASE WHEN a.state='resolution_required' THEN a.state WHEN NEW.state='completed' AND NEW.final IS NOT NULL THEN 'finalized' ELSE 'consented' END;
  UPDATE app_private.rental_amendments SET state=next_state,pinned=true,consented_at=coalesce(consented_at,clock_timestamp()) WHERE agency_id=NEW.agency_id AND id=a.id;
 ELSIF NEW.state IN('cancelled','declined','expired','failed') THEN
  next_state:=CASE WHEN NEW.state='failed' THEN 'cancelled' ELSE NEW.state END;
  UPDATE app_private.rental_amendments SET state=next_state WHERE agency_id=NEW.agency_id AND id=a.id AND state NOT IN('cancelled','declined','expired');
 ELSIF NEW.agency_signature IS NOT NULL THEN
  UPDATE app_private.rental_amendments SET state='partially_signed' WHERE agency_id=NEW.agency_id AND id=a.id;
 END IF;
 INSERT INTO app_private.rental_amendment_events(agency_id,amendment_id,event,details) VALUES(NEW.agency_id,a.id,'signature.'||NEW.state,jsonb_build_object('sessionId',NEW.id,'sessionVersion',NEW.version));
 RETURN NEW;
END $f$;
CREATE TRIGGER a0_a38_signing_guard BEFORE INSERT OR UPDATE ON app_private.signing_sessions FOR EACH ROW EXECUTE FUNCTION app_private.a38_signing_guard();
CREATE TRIGGER a38_signing_observed AFTER INSERT OR UPDATE ON app_private.signing_sessions FOR EACH ROW EXECUTE FUNCTION app_private.a38_signing_observed();

CREATE FUNCTION app_private.a38_return_observed() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE a app_private.rental_amendments;
BEGIN
 IF NEW.state NOT IN('termine','annule') OR NEW.state=OLD.state THEN RETURN NEW; END IF;
 PERFORM set_config('contratpro.signing_agency',NEW.agency_id::text,true);
 PERFORM app_private.rental_lock(NEW.agency_id,NEW.vehicle_id);
 FOR a IN SELECT * FROM app_private.rental_amendments WHERE agency_id=NEW.agency_id AND rental_id=NEW.id AND state NOT IN('applied','declined','cancelled','expired') FOR UPDATE LOOP
  UPDATE app_private.rental_amendments SET state=CASE WHEN pinned THEN 'resolution_required' ELSE 'cancelled' END,
   resolution_code=CASE WHEN pinned THEN 'physical-return-or-cancellation-before-application' ELSE NULL END WHERE agency_id=a.agency_id AND id=a.id;
  INSERT INTO app_private.rental_amendment_events(agency_id,amendment_id,event,details) VALUES(a.agency_id,a.id,'lifecycle-resolution',jsonb_build_object('rentalVersion',NEW.version,'pinned',a.pinned));
 END LOOP;
 RETURN NEW;
END $f$;
CREATE TRIGGER a38_return_observed AFTER UPDATE ON tenancy.rental_contracts FOR EACH ROW EXECUTE FUNCTION app_private.a38_return_observed();

-- Preserve consented sessions through finalization/recovery after their ordinary
-- invitation/session deadline. Invitation authentication and rate limits remain.
DO $expiry$
DECLARE target_oid oid:=to_regprocedure('app_private.signing_command_before_a3(uuid,uuid,text,text,jsonb)'); original text;body text;definition text;rebuilt text;installed text;authority_before jsonb;authority_after jsonb;pair record;
BEGIN
 SELECT replace(p.prosrc,E'\r\n',E'\n'),replace(pg_get_functiondef(p.oid),E'\r\n',E'\n'),to_jsonb(p)-'prosrc' INTO STRICT original,definition,authority_before FROM pg_proc p WHERE p.oid=target_oid;
 IF encode(sha256(convert_to(original,'UTF8')),'hex')<>'58583768d0c1dfb822ee0a4ee2fa68f156b3f9bc68f4c4b3086abd33a69b2d1d' THEN RAISE EXCEPTION '0038_V2_SOURCE_expiry';END IF;
 body:=original;
 FOR pair IN SELECT * FROM (VALUES (1,convert_from(decode('732e7374617465204e4f5420494e2827636f6d706c65746564272c2765787069726564272c276465636c696e6564272c2763616e63656c6c6564272c276661696c6564272920414e4420732e657870697265735f61743c3d636c6f636b5f74696d657374616d702829','hex'),'UTF8'),convert_from(decode('732e7374617465204e4f5420494e2827636f6d706c65746564272c2765787069726564272c276465636c696e6564272c2763616e63656c6c6564272c276661696c6564272920414e4420732e657870697265735f61743c3d636c6f636b5f74696d657374616d70282920414e4420732e636c69656e745f7369676e6174757265204953204e554c4c','hex'),'UTF8'),1),
(2,convert_from(decode('414e4420657870697265735f61743c3d636c6f636b5f74696d657374616d70282920414e44207374617465204e4f5420494e','hex'),'UTF8'),convert_from(decode('414e4420657870697265735f61743c3d636c6f636b5f74696d657374616d70282920414e4420636c69656e745f7369676e6174757265204953204e554c4c20414e44207374617465204e4f5420494e','hex'),'UTF8'),2)) p(seq,old,replacement,expected_count) ORDER BY seq LOOP
  IF length(pair.old)=0 OR length(body)-length(replace(body,pair.old,''))<>pair.expected_count*length(pair.old) THEN RAISE EXCEPTION '0038_V2_ANCHOR_expiry_%',pair.seq;END IF;
  body:=replace(body,pair.old,pair.replacement);
 END LOOP;
 IF encode(sha256(convert_to(body,'UTF8')),'hex')<>'660957e0890211882cef5ee825dcc4b56504e93fcfb3b2907187cf28c2336be0' THEN RAISE EXCEPTION '0038_V2_FINAL_SOURCE_expiry';END IF;
 IF original='' OR length(definition)-length(replace(definition,original,''))<>length(original) THEN RAISE EXCEPTION '0038_V2_RECONSTRUCTION_COUNT_expiry';END IF;
 IF strpos(definition,'AS $function$')=0 OR strpos(original,'$function$')>0 OR strpos(body,'$function$')>0
 OR strpos(definition,original)<>strpos(definition,'AS $function$')+length('AS $function$')
 OR substring(definition FROM strpos(definition,original)+length(original) FOR length('$function$'))<>'$function$' THEN RAISE EXCEPTION '0038_V2_DELIMITER_expiry';END IF;
 rebuilt:=replace(definition,original,body);
 IF length(rebuilt)-length(replace(rebuilt,body,''))<>length(body) THEN RAISE EXCEPTION '0038_V2_REBUILT_COUNT_expiry';END IF;
 EXECUTE rebuilt;
 SELECT p.prosrc,to_jsonb(p)-'prosrc' INTO STRICT installed,authority_after FROM pg_proc p WHERE p.oid=target_oid;
 IF encode(sha256(convert_to(installed,'UTF8')),'hex')<>'660957e0890211882cef5ee825dcc4b56504e93fcfb3b2907187cf28c2336be0' OR strpos(installed,E'\r')>0 THEN RAISE EXCEPTION '0038_V2_INSTALLED_SOURCE_expiry';END IF;
 IF authority_after IS DISTINCT FROM authority_before THEN RAISE EXCEPTION '0038_V2_FUNCTION_AUTHORITY_expiry';END IF;
END $expiry$;

CREATE OR REPLACE FUNCTION app_private.signing_supersede() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE aid uuid;rid uuid;x record;
BEGIN
 aid:=NEW.agency_id;
 IF TG_TABLE_NAME='rental_contracts' THEN
  rid:=NEW.id;
  -- Inspections, mileage and physical return are not new contract consent.
  IF ROW(NEW.starts_at,NEW.ends_at,NEW.daily_rate_minor,NEW.deposit_minor,NEW.client_id,NEW.vehicle_id)
   IS NOT DISTINCT FROM ROW(OLD.starts_at,OLD.ends_at,OLD.daily_rate_minor,OLD.deposit_minor,OLD.client_id,OLD.vehicle_id) AND NEW.state<>'annule' THEN RETURN NEW; END IF;
 ELSE rid:=NEW.rental_id;IF NEW.payload->>'status'<>'issued' THEN RETURN NEW; END IF; END IF;
 PERFORM set_config('contratpro.signing_agency',aid::text,true);
 FOR x IN SELECT s.id FROM app_private.signing_sessions s WHERE s.agency_id=aid AND s.rental_id=rid
  AND s.state NOT IN('completed','expired','declined','cancelled','failed')
  AND NOT EXISTS(SELECT FROM app_private.rental_amendments a WHERE a.agency_id=aid AND a.session_id=s.id AND a.pinned)
 FOR UPDATE LOOP
  PERFORM app_private.signing_transition(aid,x.id,'cancelled',jsonb_build_object('reason','superseded-document-or-rental'));
 END LOOP;
 RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION app_private.a38_signing_guard(),app_private.a38_signing_observed(),app_private.a38_return_observed() FROM PUBLIC,anon,authenticated,service_role;
-- AMENDMENT SIGNING END

-- AMENDMENT COMMANDS BEGIN
-- Reuse the exact existing 'extend' journal kind, rental target, encryption
-- binding and receipt family. Subcommands are inside the authenticated original
-- payload. There is no new guest authority or long-running prepared command.
DO $command$
DECLARE target_oid oid:=to_regprocedure('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)'); original text;body text;definition text;rebuilt text;installed text;authority_before jsonb;authority_after jsonb;pair record;
BEGIN
 SELECT replace(p.prosrc,E'\r\n',E'\n'),replace(pg_get_functiondef(p.oid),E'\r\n',E'\n'),to_jsonb(p)-'prosrc' INTO STRICT original,definition,authority_before FROM pg_proc p WHERE p.oid=target_oid;
 IF encode(sha256(convert_to(original,'UTF8')),'hex')<>'0a317f9403996b05cbb4df08d2c1ebd589ad910757949b59b6a185b216b7a5f9' THEN RAISE EXCEPTION '0038_V2_SOURCE_command';END IF;
 body:=original;
 FOR pair IN SELECT * FROM (VALUES (1,convert_from(decode('28705f6f7065726174696f6e3d27657874656e642720414e4420282853454c45435420636f756e74282a292046524f4d206a736f6e625f6f626a6563745f6b65797328705f6461746129293c3e31204f52206a736f6e625f747970656f6628705f646174612d3e27656e6427292049532044495354494e43542046524f4d2027737472696e67272929','hex'),'UTF8'),convert_from(decode('28705f6f7065726174696f6e3d27657874656e642720414e44204e4f5420282853454c45435420636f756e74282a292046524f4d206a736f6e625f6f626a6563745f6b65797328705f6461746129293d3120414e4420286a736f6e625f747970656f6628705f646174612d3e27656e6427293d27737472696e6727204f52206a736f6e625f747970656f6628705f646174612d3e27616d656e646d656e7427293d276f626a65637427292929','hex'),'UTF8'),1),
(2,convert_from(decode('454c534520726573756c743a3d6170705f707269766174652e72656e74616c5f6368616e676528705f6167656e63795f69642c705f69642c705f76657273696f6e2c705f726571756573745f69642c705f6f7065726174696f6e2c705f64617461293b20454e442049463b','hex'),'UTF8'),convert_from(decode('454c53494620705f6f7065726174696f6e3d27657874656e642720414e4420705f646174613f27616d656e646d656e7427205448454e20726573756c743a3d6170705f707269766174652e6133385f65666665637428705f6167656e63795f69642c705f69642c705f76657273696f6e2c705f726571756573745f69642c705f646174612d3e27616d656e646d656e7427293b20454c534520726573756c743a3d6170705f707269766174652e72656e74616c5f6368616e676528705f6167656e63795f69642c705f69642c705f76657273696f6e2c705f726571756573745f69642c705f6f7065726174696f6e2c705f64617461293b20454e442049463b','hex'),'UTF8'),1)) p(seq,old,replacement,expected_count) ORDER BY seq LOOP
  IF length(pair.old)=0 OR length(body)-length(replace(body,pair.old,''))<>pair.expected_count*length(pair.old) THEN RAISE EXCEPTION '0038_V2_ANCHOR_command_%',pair.seq;END IF;
  body:=replace(body,pair.old,pair.replacement);
 END LOOP;
 IF encode(sha256(convert_to(body,'UTF8')),'hex')<>'a8ec0db74a04bfafbe615606f6bfbd767c7c4d7d1a605ad185d2e29a45629eb4' THEN RAISE EXCEPTION '0038_V2_FINAL_SOURCE_command';END IF;
 IF original='' OR length(definition)-length(replace(definition,original,''))<>length(original) THEN RAISE EXCEPTION '0038_V2_RECONSTRUCTION_COUNT_command';END IF;
 IF strpos(definition,'AS $function$')=0 OR strpos(original,'$function$')>0 OR strpos(body,'$function$')>0
 OR strpos(definition,original)<>strpos(definition,'AS $function$')+length('AS $function$')
 OR substring(definition FROM strpos(definition,original)+length(original) FOR length('$function$'))<>'$function$' THEN RAISE EXCEPTION '0038_V2_DELIMITER_command';END IF;
 rebuilt:=replace(definition,original,body);
 IF length(rebuilt)-length(replace(rebuilt,body,''))<>length(body) THEN RAISE EXCEPTION '0038_V2_REBUILT_COUNT_command';END IF;
 EXECUTE rebuilt;
 SELECT p.prosrc,to_jsonb(p)-'prosrc' INTO STRICT installed,authority_after FROM pg_proc p WHERE p.oid=target_oid;
 IF encode(sha256(convert_to(installed,'UTF8')),'hex')<>'a8ec0db74a04bfafbe615606f6bfbd767c7c4d7d1a605ad185d2e29a45629eb4' OR strpos(installed,E'\r')>0 THEN RAISE EXCEPTION '0038_V2_INSTALLED_SOURCE_command';END IF;
 IF authority_after IS DISTINCT FROM authority_before THEN RAISE EXCEPTION '0038_V2_FUNCTION_AUTHORITY_command';END IF;
END $command$;
DO $journal_outcome$
DECLARE target_oid oid:=to_regprocedure('public.contratpro_command_journal(uuid,text,jsonb)'); original text;body text;definition text;rebuilt text;installed text;authority_before jsonb;authority_after jsonb;pair record;
BEGIN
 SELECT replace(p.prosrc,E'\r\n',E'\n'),replace(pg_get_functiondef(p.oid),E'\r\n',E'\n'),to_jsonb(p)-'prosrc' INTO STRICT original,definition,authority_before FROM pg_proc p WHERE p.oid=target_oid;
 IF encode(sha256(convert_to(original,'UTF8')),'hex')<>'576ea457dd8f21b2e5f4b4e669e451bf1b2d812edb3ee25ba9ef2190159390a0' THEN RAISE EXCEPTION '0038_V2_SOURCE_journal_outcome';END IF;
 body:=original;
 FOR pair IN SELECT * FROM (VALUES (1,convert_from(decode('275034443031272c275034443032272c2750344430332729','hex'),'UTF8'),convert_from(decode('275034443031272c275034443032272c275034443033272c2750333830312729','hex'),'UTF8'),1)) p(seq,old,replacement,expected_count) ORDER BY seq LOOP
  IF length(pair.old)=0 OR length(body)-length(replace(body,pair.old,''))<>pair.expected_count*length(pair.old) THEN RAISE EXCEPTION '0038_V2_ANCHOR_journal_outcome_%',pair.seq;END IF;
  body:=replace(body,pair.old,pair.replacement);
 END LOOP;
 IF encode(sha256(convert_to(body,'UTF8')),'hex')<>'7eb537ce9d4d6f091cc733a237d7db68d23a87b3cc79253d2c7c3c80f899a620' THEN RAISE EXCEPTION '0038_V2_FINAL_SOURCE_journal_outcome';END IF;
 IF original='' OR length(definition)-length(replace(definition,original,''))<>length(original) THEN RAISE EXCEPTION '0038_V2_RECONSTRUCTION_COUNT_journal_outcome';END IF;
 IF strpos(definition,'AS $function$')=0 OR strpos(original,'$function$')>0 OR strpos(body,'$function$')>0
 OR strpos(definition,original)<>strpos(definition,'AS $function$')+length('AS $function$')
 OR substring(definition FROM strpos(definition,original)+length(original) FOR length('$function$'))<>'$function$' THEN RAISE EXCEPTION '0038_V2_DELIMITER_journal_outcome';END IF;
 rebuilt:=replace(definition,original,body);
 IF length(rebuilt)-length(replace(rebuilt,body,''))<>length(body) THEN RAISE EXCEPTION '0038_V2_REBUILT_COUNT_journal_outcome';END IF;
 EXECUTE rebuilt;
 SELECT p.prosrc,to_jsonb(p)-'prosrc' INTO STRICT installed,authority_after FROM pg_proc p WHERE p.oid=target_oid;
 IF encode(sha256(convert_to(installed,'UTF8')),'hex')<>'7eb537ce9d4d6f091cc733a237d7db68d23a87b3cc79253d2c7c3c80f899a620' OR strpos(installed,E'\r')>0 THEN RAISE EXCEPTION '0038_V2_INSTALLED_SOURCE_journal_outcome';END IF;
 IF authority_after IS DISTINCT FROM authority_before THEN RAISE EXCEPTION '0038_V2_FUNCTION_AUTHORITY_journal_outcome';END IF;
END $journal_outcome$;
CREATE FUNCTION public.contratpro_rental_amendments(p_agency_id uuid,p_id uuid) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE result jsonb;
BEGIN
 PERFORM app_private.rental_member(p_agency_id);
 PERFORM set_config('contratpro.signing_agency',p_agency_id::text,true);
 IF NOT EXISTS(SELECT FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=p_id) THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
 SELECT coalesce(jsonb_agg(app_private.a38_view(a)||CASE WHEN NOT a.pinned AND a.deadline<=clock_timestamp()
  AND a.state IN('proposed','partially_signed') THEN jsonb_build_object('state','expired') ELSE '{}'::jsonb END ORDER BY created_at,id),'[]')
 INTO result FROM app_private.rental_amendments a WHERE agency_id=p_agency_id AND rental_id=p_id;
 RETURN result;
END $f$;
REVOKE ALL ON FUNCTION public.contratpro_rental_amendments(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.contratpro_rental_amendments(uuid,uuid) TO authenticated;
-- AMENDMENT COMMANDS END
DO $owners$
DECLARE edge pg_auth_members;item record;fn regprocedure;
BEGIN
 GRANT CREATE ON SCHEMA public,app_private TO contratpro_rental_writer;
 FOR fn IN SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname LIKE 'a38\_%' ESCAPE '\' AND p.proname NOT IN('a38_signing_guard','a38_terms_digest') LOOP
  EXECUTE format('ALTER FUNCTION %s OWNER TO contratpro_rental_writer',fn);
 END LOOP;
 DO $runtime_signing$ DECLARE before jsonb;BEGIN
 SELECT to_jsonb(p) INTO before FROM pg_proc p WHERE oid='app_private.signing_supersede()'::regprocedure;
 IF (before->>'proowner')::oid<>'contratpro_rental_writer'::regrole OR (before->>'prosecdef')::boolean OR encode(sha256(convert_to(replace(before->>'prosrc',E'\r\n',E'\n'),'UTF8')),'hex')<>'3e3f41c7a01ffacda3ca71d595586d4e7408bbdd2c649e7425f716202a3fae6f' THEN RAISE EXCEPTION 'E4_RUNTIME_SIGNING_PREDECESSOR'; END IF;
 ALTER FUNCTION app_private.signing_supersede() SECURITY DEFINER;
 IF (SELECT to_jsonb(p)-'prosecdef' FROM pg_proc p WHERE oid='app_private.signing_supersede()'::regprocedure) IS DISTINCT FROM (before-'prosecdef') THEN RAISE EXCEPTION 'E4_RUNTIME_SIGNING_METADATA'; END IF;
END $runtime_signing$;
GRANT EXECUTE ON FUNCTION app_private.a38_terms_digest(uuid,uuid) TO contratpro_rental_writer;
ALTER FUNCTION public.contratpro_rental_amendments(uuid,uuid) OWNER TO contratpro_rental_writer;
 FOR item IN SELECT * FROM pg_temp.a38_schema_rights WHERE NOT had_create LOOP EXECUTE format('REVOKE CREATE ON SCHEMA %I FROM contratpro_rental_writer',item.nspname); END LOOP;
 SELECT * INTO edge FROM pg_temp.a38_role_edges WHERE member='postgres'::regrole AND grantor='postgres'::regrole;
 IF edge.oid IS NULL THEN REVOKE contratpro_rental_writer FROM postgres GRANTED BY postgres RESTRICT;
 ELSE EXECUTE format('GRANT contratpro_rental_writer TO postgres WITH INHERIT %s, SET %s GRANTED BY postgres',CASE WHEN edge.inherit_option THEN 'TRUE' ELSE 'FALSE' END,CASE WHEN edge.set_option THEN 'TRUE' ELSE 'FALSE' END); END IF;
 IF (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY oid),'[]') FROM pg_auth_members e WHERE roleid='contratpro_rental_writer'::regrole)
  IS DISTINCT FROM (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY oid),'[]') FROM pg_temp.a38_role_edges e) THEN RAISE EXCEPTION '0038_ROLE_EDGES_CHANGED'; END IF;
END $owners$;
INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261209003800');
COMMIT;
