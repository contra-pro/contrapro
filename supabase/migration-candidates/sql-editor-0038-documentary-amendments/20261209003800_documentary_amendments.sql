-- Forward LOCAL candidate under qualification. No Dev activation authorized.
-- Historical 0033–0037 bytes and unresolved journal envelopes are preserved.
BEGIN;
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
LANGUAGE sql STABLE SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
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
DECLARE body text;definition text;old text;replacement text;pair record;
BEGIN
 SELECT prosrc,pg_get_functiondef(oid) INTO STRICT body,definition FROM pg_proc WHERE oid='public.contratpro_documents(uuid,text,jsonb)'::regprocedure;
 FOR pair IN SELECT * FROM (VALUES
 ($old$official app_private.contract_generation_jobs;BEGIN$old$,$new$official app_private.contract_generation_jobs; amendment app_private.rental_amendments;BEGIN$new$),
 ($old$IF p_action='clauses' THEN$old$,$new$IF p_action='amendment-input' THEN
  amendment:=app_private.a38_document(p_agency_id,p_input);
  RETURN amendment.conditions->'input'||jsonb_build_object('templateVersionId',amendment.conditions->>'templateVersionId');
 ELSIF p_action='clauses' THEN$new$),
 ($old$PERFORM 1 FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=rid AND state='brouillon' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('e44:projection:'||p_agency_id::text,0));
  SELECT input INTO binding FROM app_private.contract_draft_inputs WHERE agency_id=p_agency_id AND rental_id=rid;$old$,
 $new$IF p_input?'amendmentId' AND p_action IN('preview-begin','preview-finish','preview-artifact','preview-state','preview-reserve') THEN
   amendment:=app_private.a38_document(p_agency_id,p_input);
   binding:=amendment.conditions->'input'||jsonb_build_object('amendmentId',amendment.id,'templateVersionId',amendment.conditions->>'templateVersionId');
  ELSE
   PERFORM 1 FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=rid AND state='brouillon' FOR UPDATE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
   PERFORM pg_advisory_xact_lock(hashtextextended('e44:projection:'||p_agency_id::text,0));
   SELECT input INTO binding FROM app_private.contract_draft_inputs WHERE agency_id=p_agency_id AND rental_id=rid;
  END IF;$new$),
 ($old$fp:=app_private.a2_fingerprint(p_agency_id,rid);$old$,$new$fp:=CASE WHEN amendment.id IS NOT NULL THEN app_private.a38_document_fingerprint(amendment) ELSE app_private.a2_fingerprint(p_agency_id,rid) END;$new$),
 ($old$sn:=app_private.a2_snapshot(p_agency_id,rid);$old$,$new$sn:=CASE WHEN amendment.id IS NOT NULL THEN app_private.a38_document_snapshot(amendment) ELSE app_private.a2_snapshot(p_agency_id,rid) END;$new$),
 ($old$ELSIF p_action='begin' THEN$old$,$new$ELSIF p_action='begin' AND p_input?'amendmentId' THEN
  amendment:=app_private.a38_document(p_agency_id,p_input);
  binding:=amendment.conditions->'input';
  IF p_input->>'status'<>'issued' OR (p_input->>'rentalVersion')::integer<>amendment.base_version
   OR p_input->>'templateVersionId' IS DISTINCT FROM amendment.conditions->>'templateVersionId'
   OR p_input->>'issueDate' IS DISTINCT FROM binding->>'issueDate' OR p_input->'custom' IS DISTINCT FROM binding->'custom'
  THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
  IF NOT EXISTS(SELECT FROM app_private.contract_previews WHERE agency_id=p_agency_id AND rental_id=amendment.rental_id
   AND fingerprint=app_private.a38_document_fingerprint(amendment) AND artifact IS NOT NULL AND expires_at>clock_timestamp())
  THEN RAISE EXCEPTION 'Amendment preview required' USING ERRCODE='P4D01';END IF;
  req:=(p_input->>'requestId')::uuid;
  SELECT * INTO official FROM app_private.contract_generation_jobs WHERE agency_id=p_agency_id AND request_id=req;
  IF FOUND THEN IF official.input IS DISTINCT FROM p_input THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
  ELSE
   IF amendment.artifact_id IS NOT NULL OR EXISTS(SELECT FROM app_private.contract_generation_jobs WHERE agency_id=p_agency_id AND input->>'amendmentId'=amendment.id::text) THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
   INSERT INTO app_private.contract_generation_jobs VALUES(p_agency_id,req,amendment.rental_id,amendment.base_version,
    (amendment.conditions->>'templateVersionId')::uuid,p_input,app_private.a38_document_snapshot(amendment)) RETURNING * INTO official;
  END IF;
  SELECT payload INTO STRICT v FROM app_private.contract_template_versions WHERE agency_id=p_agency_id AND id=official.template_version_id;
  SELECT payload INTO result FROM app_private.contract_artifacts WHERE agency_id=p_agency_id AND request_id=req;
  RETURN jsonb_build_object('artifact',result,'snapshot',official.snapshot,'template',v,'fingerprint',official.request_id);
 ELSIF p_action='begin' THEN$new$)
 ) AS patches(before,after) LOOP
  old:=pair.before;replacement:=pair.after;
  IF length(body)-length(replace(body,old,''))<>length(old) THEN RAISE EXCEPTION '0038_DOCUMENT_ANCHOR_MISMATCH: %',left(old,100); END IF;
  body:=replace(body,old,replacement);
 END LOOP;
 SELECT replace(definition,prosrc,body) INTO definition FROM pg_proc WHERE oid='public.contratpro_documents(uuid,text,jsonb)'::regprocedure;
 EXECUTE definition;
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
CREATE FUNCTION app_private.a38_signing_guard() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE a app_private.rental_amendments;r tenancy.rental_contracts;
BEGIN
 PERFORM set_config('contratpro.signing_agency',NEW.agency_id::text,true);
 SELECT * INTO r FROM tenancy.rental_contracts WHERE agency_id=NEW.agency_id AND id=NEW.rental_id FOR UPDATE;
 SELECT * INTO a FROM app_private.rental_amendments WHERE agency_id=NEW.agency_id AND artifact_id=NEW.artifact_id;
 IF NOT FOUND THEN RETURN NEW; END IF;
 PERFORM app_private.rental_lock(NEW.agency_id,r.vehicle_id);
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
DECLARE target_oid oid;body text;definition text;anchor text;
BEGIN
 SELECT p.oid,p.prosrc,pg_get_functiondef(p.oid) INTO STRICT target_oid,body,definition FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='app_private' AND p.proname='signing_command_before_a3';
 anchor:='s.state NOT IN(''completed'',''expired'',''declined'',''cancelled'',''failed'') AND s.expires_at<=clock_timestamp()';
 IF length(body)-length(replace(body,anchor,''))<>length(anchor) THEN RAISE EXCEPTION '0038_SIGNING_EXPIRY_ANCHOR'; END IF;
 body:=replace(body,anchor,'s.state NOT IN(''completed'',''expired'',''declined'',''cancelled'',''failed'') AND s.expires_at<=clock_timestamp() AND s.client_signature IS NULL');
 -- list/create cleanup also cannot expire a fully consented session.
 body:=replace(body,'AND expires_at<=clock_timestamp() AND state NOT IN','AND expires_at<=clock_timestamp() AND client_signature IS NULL AND state NOT IN');
 EXECUTE replace(definition,(SELECT prosrc FROM pg_proc WHERE pg_proc.oid=target_oid),body);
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
DECLARE body text;definition text;anchor text;
BEGIN
 SELECT prosrc,pg_get_functiondef(oid) INTO STRICT body,definition FROM pg_proc WHERE oid='public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)'::regprocedure;
 anchor:='(p_operation=''extend'' AND ((SELECT count(*) FROM jsonb_object_keys(p_data))<>1 OR jsonb_typeof(p_data->''end'') IS DISTINCT FROM ''string''))';
 IF length(body)-length(replace(body,anchor,''))<>length(anchor) THEN RAISE EXCEPTION '0038_COMMAND_SHAPE_ANCHOR'; END IF;
 body:=replace(body,anchor,'(p_operation=''extend'' AND NOT ((SELECT count(*) FROM jsonb_object_keys(p_data))=1 AND (jsonb_typeof(p_data->''end'')=''string'' OR jsonb_typeof(p_data->''amendment'')=''object'')))');
 anchor:='ELSE result:=app_private.rental_change(p_agency_id,p_id,p_version,p_request_id,p_operation,p_data); END IF;';
 IF length(body)-length(replace(body,anchor,''))<>length(anchor) THEN RAISE EXCEPTION '0038_COMMAND_EFFECT_ANCHOR'; END IF;
 body:=replace(body,anchor,'ELSIF p_operation=''extend'' AND p_data?''amendment'' THEN result:=app_private.a38_effect(p_agency_id,p_id,p_version,p_request_id,p_data->''amendment''); '||anchor);
 EXECUTE replace(definition,(SELECT prosrc FROM pg_proc WHERE oid='public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)'::regprocedure),body);
END $command$;
DO $journal_outcome$
DECLARE body text;definition text;anchor text:='''P4D01'',''P4D02'',''P4D03'')';
BEGIN
 IF to_regprocedure('public.contratpro_command_journal(uuid,text,jsonb)') IS NOT NULL THEN
  SELECT prosrc,pg_get_functiondef(oid) INTO STRICT body,definition FROM pg_proc WHERE oid='public.contratpro_command_journal(uuid,text,jsonb)'::regprocedure;
  IF length(body)-length(replace(body,anchor,''))<>length(anchor) THEN RAISE EXCEPTION '0038_JOURNAL_OUTCOME_ANCHOR'; END IF;
  EXECUTE replace(definition,body,replace(body,anchor,'''P4D01'',''P4D02'',''P4D03'',''P3801'')'));
 END IF;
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
 FOR fn IN SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname LIKE 'a38\_%' ESCAPE '\' LOOP
  EXECUTE format('ALTER FUNCTION %s OWNER TO contratpro_rental_writer',fn);
 END LOOP;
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
