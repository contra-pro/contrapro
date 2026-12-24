-- E4.2 forward candidate; local qualification only, NOT APPLIED to Dev.
BEGIN;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
DO $guard$
DECLARE expected text[]:=ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200','20261208003300'];
BEGIN
  IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
    OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION '0034_TARGET_MISMATCH'; END IF;
  LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
  IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM expected
    OR to_regprocedure('app_private.e4_operational_guard()') IS NOT NULL THEN RAISE EXCEPTION '0034_PREDECESSOR_MISMATCH_NO_REPLAY'; END IF;
  IF NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('app_private.e4_driver_eligibility()')
    AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552') THEN
    RAISE EXCEPTION '0034_DRIVER_GUARD_MISMATCH'; END IF;
  IF NOT EXISTS(SELECT FROM pg_proc WHERE oid='app_private.vehicle_guard()'::regprocedure AND proowner='postgres'::regrole AND NOT prosecdef
    AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='f4591a156f7ccfa1b859c7f7eb2553951b8396a66132bd4547d4a8bee5d5a2d6')
    OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='app_private.rental_change(uuid,uuid,integer,uuid,text,jsonb)'::regprocedure
      AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='5cd371c6b204d1c78c19081816e07c1697dc145b23da88a5816557fb103bc761')
    OR has_schema_privilege('contratpro_rental_writer','public','CREATE')
    OR has_any_column_privilege('contratpro_rental_writer','tenancy.vehicles','UPDATE')
    OR NOT EXISTS(SELECT FROM pg_roles WHERE rolname='contratpro_rental_writer' AND NOT(rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) THEN RAISE EXCEPTION '0034_AUTHORITY_OR_SOURCE_MISMATCH'; END IF;
END $guard$;
-- E4.2 IMPLEMENTATION BEGIN
CREATE TABLE app_private.rental_inspection_pending(
  agency_id uuid NOT NULL,rental_id uuid NOT NULL,vehicle_id uuid NOT NULL,stage text NOT NULL CHECK(stage IN('departure','return')),
  request_id uuid NOT NULL,expected_version integer NOT NULL,actor_membership_id uuid NOT NULL,payload jsonb NOT NULL,
  PRIMARY KEY(agency_id,rental_id),FOREIGN KEY(agency_id,rental_id) REFERENCES tenancy.rental_contracts(agency_id,id) ON DELETE RESTRICT
);
CREATE TABLE app_private.rental_inspections(
  agency_id uuid NOT NULL,rental_id uuid NOT NULL,stage text NOT NULL CHECK(stage IN('departure','return')),
  request_id uuid NOT NULL,expected_version integer NOT NULL CHECK(expected_version>0),actor_membership_id uuid NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),payload jsonb NOT NULL,
  vehicle_before_version integer NOT NULL,vehicle_after_version integer NOT NULL,mileage_floor integer NOT NULL,
  legacy_departure_missing boolean NOT NULL DEFAULT false,result jsonb NOT NULL,
  PRIMARY KEY(agency_id,rental_id,stage),UNIQUE(agency_id,actor_membership_id,request_id),
  FOREIGN KEY(agency_id,rental_id) REFERENCES tenancy.rental_contracts(agency_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(agency_id,actor_membership_id) REFERENCES tenancy.memberships(agency_id,id) ON DELETE RESTRICT
);
ALTER TABLE app_private.rental_inspection_pending ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.rental_inspection_pending FORCE ROW LEVEL SECURITY;
ALTER TABLE app_private.rental_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.rental_inspections FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.rental_inspection_pending,app_private.rental_inspections FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT,INSERT,DELETE ON app_private.rental_inspection_pending TO contratpro_rental_writer;
GRANT SELECT,INSERT ON app_private.rental_inspections TO contratpro_rental_writer;
GRANT SELECT(version) ON tenancy.vehicles TO contratpro_rental_writer;
CREATE POLICY e4_inspection_pending_scope ON app_private.rental_inspection_pending TO contratpro_rental_writer
  USING(app_private.rental_member(agency_id) IS NOT NULL) WITH CHECK(app_private.rental_member(agency_id) IS NOT NULL);
CREATE POLICY e4_inspection_read ON app_private.rental_inspections FOR SELECT TO contratpro_rental_writer USING(app_private.rental_member(agency_id) IS NOT NULL);
CREATE POLICY e4_inspection_insert ON app_private.rental_inspections FOR INSERT TO contratpro_rental_writer WITH CHECK(app_private.rental_member(agency_id) IS NOT NULL);
-- Installation-only authority bridge; no net ACL or role-edge change.
DO $inspection_trigger_authority$
DECLARE fn oid:=to_regprocedure('app_private.rental_receipt_immutable()'); saved_acl aclitem[]; saved_edges jsonb; saved_role text:=current_setting('role');
BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres' OR fn IS NULL
  OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=fn AND proowner='contratpro_rental_writer'::regrole AND NOT prosecdef AND prorettype='pg_catalog.trigger'::regtype
    AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='ade070e3a5464bebec31e60f34aa9f656d4faaeb77b5e58ca1b91432a38b2942')
  OR has_function_privilege('postgres',fn,'EXECUTE')
  OR NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole AND member='postgres'::regrole AND admin_option)
  OR EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole)
 THEN RAISE EXCEPTION '0034_TRIGGER_AUTHORITY_PRECONDITION' USING ERRCODE='42501'; END IF;
 SELECT proacl INTO saved_acl FROM pg_proc WHERE oid=fn;
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY oid),'[]') INTO saved_edges FROM pg_auth_members x;
 GRANT contratpro_rental_writer TO postgres WITH ADMIN FALSE, INHERIT FALSE, SET TRUE GRANTED BY postgres;
 -- AUTHORITY_TEST_AFTER_EDGE
 EXECUTE 'SET LOCAL ROLE contratpro_rental_writer';
 GRANT EXECUTE ON FUNCTION app_private.rental_receipt_immutable() TO postgres;
 EXECUTE 'RESET ROLE';
 -- AUTHORITY_TEST_AFTER_EXECUTE
 CREATE TRIGGER e4_inspection_immutable BEFORE UPDATE OR DELETE ON app_private.rental_inspections FOR EACH ROW EXECUTE FUNCTION app_private.rental_receipt_immutable();
 -- AUTHORITY_TEST_AFTER_TRIGGER
 EXECUTE 'SET LOCAL ROLE contratpro_rental_writer';
 REVOKE EXECUTE ON FUNCTION app_private.rental_receipt_immutable() FROM postgres;
 EXECUTE 'RESET ROLE';
 REVOKE contratpro_rental_writer FROM postgres GRANTED BY postgres RESTRICT;
 IF (SELECT proacl FROM pg_proc WHERE oid=fn) IS DISTINCT FROM saved_acl
  OR (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY oid),'[]') FROM pg_auth_members x) IS DISTINCT FROM saved_edges
  OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=fn AND proowner='contratpro_rental_writer'::regrole AND NOT prosecdef
    AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='ade070e3a5464bebec31e60f34aa9f656d4faaeb77b5e58ca1b91432a38b2942')
 THEN RAISE EXCEPTION '0034_TRIGGER_AUTHORITY_NOT_RESTORED'; END IF;
 IF saved_role<>'none' THEN EXECUTE format('SET LOCAL ROLE %I',saved_role); END IF;
END $inspection_trigger_authority$;

CREATE FUNCTION app_private.e4_inspection_valid(p jsonb) RETURNS boolean LANGUAGE plpgsql IMMUTABLE
SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
  IF jsonb_typeof(p) IS DISTINCT FROM 'object' OR NOT(p ?& ARRAY['mileage','fuelLevel','exterior','interior','damagePresent','damage','notes','occurredAt','roadworthy','legacyAcknowledged'])
    OR (SELECT count(*) FROM jsonb_object_keys(p))<>10 OR pg_column_size(p)>12000 THEN RETURN false; END IF;
  IF jsonb_typeof(p->'mileage')<>'number' OR p->>'mileage' !~ '^(0|[1-9][0-9]{0,6})$'
    OR jsonb_typeof(p->'fuelLevel')<>'number' OR p->>'fuelLevel' !~ '^[0-4]$'
    OR p->>'exterior' NOT IN('good','needs-attention') OR p->>'interior' NOT IN('good','needs-attention')
    OR jsonb_typeof(p->'damagePresent')<>'boolean' OR jsonb_typeof(p->'roadworthy')<>'boolean'
    OR jsonb_typeof(p->'legacyAcknowledged')<>'boolean' THEN RETURN false; END IF;
  IF EXISTS(SELECT FROM jsonb_each(p) e WHERE e.key IN('damage','notes','occurredAt','exterior','interior')
    AND (jsonb_typeof(e.value)<>'string' OR length(e.value#>>'{}')>2000 OR (e.value#>>'{}') ~ '[[:cntrl:]]'
      OR (e.value#>>'{}') ~ U&'[\202A-\202E\2066-\2069]')) THEN RETURN false; END IF;
  IF ((p->>'damagePresent')::boolean AND nullif(btrim(p->>'damage'),'') IS NULL)
    OR (NOT(p->>'damagePresent')::boolean AND p->>'damage'<>'')
    OR p->>'occurredAt' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?(Z|[+-][0-9]{2}:[0-9]{2})$' THEN RETURN false; END IF;
  RETURN isfinite((p->>'occurredAt')::timestamptz);
EXCEPTION WHEN OTHERS THEN RETURN false;
END $f$;
REVOKE ALL ON FUNCTION app_private.e4_inspection_valid(jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.e4_inspection_valid(jsonb) TO contratpro_rental_writer;
CREATE FUNCTION app_private.e4_vehicle_fence() RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('rental:vehicle:'||OLD.agency_id::text||':'||OLD.id::text,0));
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  IF NEW.mileage<OLD.mileage THEN RAISE EXCEPTION 'Mileage cannot decrease' USING ERRCODE='P4V02'; END IF;
  RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION app_private.e4_vehicle_fence() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER a0_e4_vehicle_fence BEFORE UPDATE OR DELETE ON tenancy.vehicles
  FOR EACH ROW EXECUTE FUNCTION app_private.e4_vehicle_fence();

CREATE FUNCTION app_private.e4_operational_guard() RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path=pg_catalog,pg_temp AS $f$
DECLARE v record;
BEGIN
  IF (OLD.state='brouillon' AND NEW.state='confirme') OR (OLD.state='confirme' AND NEW.state='en_cours')
    OR (OLD.state IN('confirme','en_cours') AND NEW.ends_at IS DISTINCT FROM OLD.ends_at) THEN
    PERFORM app_private.rental_member(NEW.agency_id);
    PERFORM app_private.rental_lock(NEW.agency_id,NEW.vehicle_id);
    SELECT state,rental_status INTO v FROM tenancy.vehicles WHERE agency_id=NEW.agency_id AND id=NEW.vehicle_id;
    IF NOT FOUND OR v.state<>'active' OR v.rental_status NOT IN('available','rented') THEN
      RAISE EXCEPTION 'Vehicle operationally unavailable' USING ERRCODE='P4V01'; END IF;
    IF (OLD.state='confirme' AND NEW.state='en_cours' AND v.rental_status<>'available')
      OR (OLD.state='brouillon' AND NEW.state='confirme' AND v.rental_status='rented' AND NEW.starts_at<=clock_timestamp()) THEN
      RAISE EXCEPTION 'Vehicle not ready for departure or current admission' USING ERRCODE='P4V01'; END IF;
  END IF;
  IF (OLD.state='confirme' AND NEW.state='en_cours') OR (OLD.state='en_cours' AND NEW.state='termine') THEN
    IF NOT EXISTS(SELECT FROM app_private.rental_inspection_pending p WHERE p.agency_id=NEW.agency_id AND p.rental_id=NEW.id
      AND p.vehicle_id=NEW.vehicle_id AND p.expected_version=OLD.version AND NEW.version=OLD.version+1
      AND p.stage=CASE WHEN NEW.state='en_cours' THEN 'departure' ELSE 'return' END
      AND p.actor_membership_id=app_private.rental_member(NEW.agency_id)) THEN
      RAISE EXCEPTION 'Inspection required for transition' USING ERRCODE='P4I01'; END IF;
  END IF;
  RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION app_private.e4_operational_guard() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER a0_e4_operational BEFORE UPDATE ON tenancy.rental_contracts
  FOR EACH ROW EXECUTE FUNCTION app_private.e4_operational_guard();

-- Bounded bridge: no table UPDATE grant is given to the rental writer. The bridge
-- rechecks the existing user's vehicles.read/update capabilities and tenant scope.
CREATE FUNCTION app_private.e4_inspection_vehicle(aid uuid,vid uuid,expected integer,rid uuid,request uuid,apply boolean)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE v tenancy.vehicles; p app_private.rental_inspection_pending; next_status text; actor uuid;
BEGIN
  actor:=app_private.rental_member(aid);
  IF NOT app_private.vehicle_allowed(aid,'vehicles.read') OR NOT app_private.vehicle_allowed(aid,'vehicles.update') THEN
    RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
  SELECT * INTO v FROM tenancy.vehicles WHERE agency_id=aid AND id=vid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle unavailable' USING ERRCODE='P0002'; END IF;
  IF expected IS NULL OR expected<>v.version OR expected>=2147483647 THEN RAISE EXCEPTION 'Vehicle changed' USING ERRCODE='40001'; END IF;
  IF apply THEN
    SELECT * INTO p FROM app_private.rental_inspection_pending WHERE agency_id=aid AND rental_id=rid AND vehicle_id=vid
      AND request_id=request AND actor_membership_id=actor;
    IF NOT FOUND OR NOT EXISTS(SELECT FROM tenancy.rental_contracts r WHERE r.agency_id=aid AND r.id=rid AND r.vehicle_id=vid
      AND r.version=p.expected_version+1 AND r.state=CASE WHEN p.stage='departure' THEN 'en_cours' ELSE 'termine' END) THEN
      RAISE EXCEPTION 'Inspection binding required' USING ERRCODE='P4I01'; END IF;
    IF (p.payload->>'mileage')::integer<v.mileage THEN RAISE EXCEPTION 'Mileage cannot decrease' USING ERRCODE='P4V02'; END IF;
    next_status:=v.rental_status;
    IF p.stage='departure' THEN next_status:='rented';
    ELSIF v.state='active' AND v.rental_status IN('rented','available') THEN
      next_status:=CASE WHEN (p.payload->>'roadworthy')::boolean AND NOT(p.payload->>'damagePresent')::boolean
        AND p.payload->>'exterior'='good' AND p.payload->>'interior'='good' THEN 'available' ELSE 'maintenance' END;
    END IF;
    UPDATE tenancy.vehicles SET mileage=(p.payload->>'mileage')::integer,rental_status=next_status WHERE agency_id=aid AND id=vid;
    RETURN jsonb_build_object('version',expected+1,'rentalStatus',next_status,'state',v.state,'mileage',(p.payload->>'mileage')::integer);
  END IF;
  RETURN jsonb_build_object('version',v.version,'rentalStatus',v.rental_status,'state',v.state,'mileage',v.mileage);
END $f$;
REVOKE ALL ON FUNCTION app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean) TO contratpro_rental_writer;

CREATE FUNCTION public.contratpro_rental_inspect(p_agency_id uuid,p_id uuid,p_version integer,p_request_id uuid,
  p_vehicle_version integer,p_stage text,p_inspection jsonb) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE r tenancy.rental_contracts; prior app_private.rental_inspections; departure app_private.rental_inspections;
  actor uuid; vehicle jsonb; after_vehicle jsonb; result jsonb; floor integer; occurred timestamptz; legacy boolean;
BEGIN
  actor:=app_private.rental_member(p_agency_id);
  IF p_request_id IS NULL OR p_stage IS NULL OR p_stage NOT IN('departure','return') OR p_version IS NULL OR p_version NOT BETWEEN 1 AND 2147483646
    OR NOT app_private.e4_inspection_valid(p_inspection) THEN RAISE EXCEPTION 'Complete inspection required' USING ERRCODE='P4I01'; END IF;
  SELECT * INTO r FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
  SELECT * INTO prior FROM app_private.rental_inspections WHERE agency_id=p_agency_id AND rental_id=p_id AND stage=p_stage;
  IF FOUND THEN
    IF prior.request_id=p_request_id AND prior.actor_membership_id=actor AND prior.expected_version=p_version
      AND prior.vehicle_before_version=p_vehicle_version AND prior.payload=p_inspection THEN RETURN prior.result; END IF;
    RAISE EXCEPTION 'Inspection already recorded' USING ERRCODE='40001';
  END IF;
  IF r.version<>p_version THEN RAISE EXCEPTION 'Rental changed' USING ERRCODE='40001'; END IF;
  IF (p_stage='departure' AND r.state<>'confirme') OR (p_stage='return' AND r.state<>'en_cours') THEN
    RAISE EXCEPTION 'Invalid transition' USING ERRCODE='22023'; END IF;
  -- Row lock BEFORE advisory lock: regular vehicle edits already hold this row
  -- when their BEFORE trigger acquires the shared rental:vehicle protocol.
  vehicle:=app_private.e4_inspection_vehicle(p_agency_id,r.vehicle_id,p_vehicle_version,p_id,p_request_id,false);
  PERFORM app_private.rental_lock(p_agency_id,r.vehicle_id);
  SELECT * INTO departure FROM app_private.rental_inspections WHERE agency_id=p_agency_id AND rental_id=p_id AND stage='departure';
  legacy:=p_stage='return' AND NOT FOUND;
  IF (p_inspection->>'legacyAcknowledged')::boolean IS DISTINCT FROM legacy
    OR (legacy AND nullif(btrim(p_inspection->>'notes'),'') IS NULL) THEN RAISE EXCEPTION 'Historical departure missing: acknowledge explicitly' USING ERRCODE='P4I03'; END IF;
  floor:=greatest((vehicle->>'mileage')::integer,coalesce((departure.payload->>'mileage')::integer,0));
  IF (p_inspection->>'mileage')::integer<floor THEN RAISE EXCEPTION 'Mileage below authoritative baseline' USING ERRCODE='P4V02'; END IF;
  occurred:=(p_inspection->>'occurredAt')::timestamptz;
  IF occurred>clock_timestamp() OR occurred<coalesce((departure.payload->>'occurredAt')::timestamptz,r.confirmed_at)
    OR (p_stage='departure' AND (occurred<r.starts_at OR occurred>=r.ends_at)) THEN RAISE EXCEPTION 'Invalid inspection time' USING ERRCODE='P4I04'; END IF;
  IF p_stage='departure' AND (NOT(p_inspection->>'roadworthy')::boolean OR p_inspection->>'exterior'<>'good' OR p_inspection->>'interior'<>'good') THEN
    RAISE EXCEPTION 'Vehicle not ready for departure' USING ERRCODE='P4V01'; END IF;
  INSERT INTO app_private.rental_inspection_pending VALUES(p_agency_id,p_id,r.vehicle_id,p_stage,p_request_id,p_version,actor,p_inspection);
  result:=app_private.rental_change(p_agency_id,p_id,p_version,p_request_id,CASE WHEN p_stage='departure' THEN 'start' ELSE 'complete' END,
    CASE WHEN p_stage='return' THEN '{"vehicleReturned":true}'::jsonb ELSE NULL END);
  after_vehicle:=app_private.e4_inspection_vehicle(p_agency_id,r.vehicle_id,p_vehicle_version,p_id,p_request_id,true);
  INSERT INTO app_private.rental_inspections(agency_id,rental_id,stage,request_id,expected_version,actor_membership_id,payload,
    vehicle_before_version,vehicle_after_version,mileage_floor,legacy_departure_missing,result)
    VALUES(p_agency_id,p_id,p_stage,p_request_id,p_version,actor,p_inspection,p_vehicle_version,(after_vehicle->>'version')::integer,floor,legacy,result);
  DELETE FROM app_private.rental_inspection_pending WHERE agency_id=p_agency_id AND rental_id=p_id;
  INSERT INTO tenancy.audit_events(agency_id,actor_membership_id,action,request_id,metadata)
    VALUES(p_agency_id,actor,'rentals.inspection.'||p_stage,p_request_id,jsonb_build_object('contractId',p_id,'version',p_version+1,'vehicleVersion',(after_vehicle->>'version')::integer,'legacyDepartureMissing',legacy));
  RETURN result;
END $f$;
REVOKE ALL ON FUNCTION public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb) TO authenticated;

CREATE FUNCTION public.contratpro_rental_inspections(p_agency_id uuid,p_id uuid) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE r tenancy.rental_contracts;
BEGIN
  PERFORM app_private.rental_member(p_agency_id);
  SELECT * INTO r FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
  RETURN jsonb_build_object('items',coalesce((SELECT jsonb_agg(jsonb_build_object('stage',stage,'payload',payload,
      'actorMembershipId',actor_membership_id,'recordedAt',recorded_at,'rentalVersion',expected_version+1,
      'vehicleBeforeVersion',vehicle_before_version,'vehicleAfterVersion',vehicle_after_version,
      'mileageFloor',mileage_floor,'legacyDepartureMissing',legacy_departure_missing) ORDER BY expected_version)
    FROM app_private.rental_inspections WHERE agency_id=p_agency_id AND rental_id=p_id),'[]'::jsonb),
    'vehicle',(SELECT jsonb_build_object('version',version,'mileage',mileage,'state',state,'rentalStatus',rental_status) FROM tenancy.vehicles WHERE agency_id=p_agency_id AND id=r.vehicle_id),
    'physicallyOut',EXISTS(SELECT FROM tenancy.rental_contracts x WHERE x.agency_id=p_agency_id AND x.vehicle_id=r.vehicle_id AND x.state='en_cours'),
    'legacyDepartureMissing',r.state='en_cours' AND NOT EXISTS(SELECT FROM app_private.rental_inspections WHERE agency_id=p_agency_id AND rental_id=p_id AND stage='departure'));
END $f$;
REVOKE ALL ON FUNCTION public.contratpro_rental_inspections(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.contratpro_rental_inspections(uuid,uuid) TO authenticated;
DO $owners$
DECLARE writer oid:='contratpro_rental_writer'::regrole; edges jsonb; edge pg_auth_members%ROWTYPE;
BEGIN
  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.oid),'[]'::jsonb) INTO edges FROM pg_auth_members e WHERE e.roleid=writer;
  SELECT * INTO edge FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole AND grantor='postgres'::regrole;
  GRANT contratpro_rental_writer TO postgres WITH INHERIT FALSE, SET TRUE GRANTED BY postgres;
  GRANT CREATE ON SCHEMA public TO contratpro_rental_writer;
  ALTER FUNCTION public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb) OWNER TO contratpro_rental_writer;
  ALTER FUNCTION public.contratpro_rental_inspections(uuid,uuid) OWNER TO contratpro_rental_writer;
  REVOKE CREATE ON SCHEMA public FROM contratpro_rental_writer;
  IF edge.oid IS NULL THEN REVOKE contratpro_rental_writer FROM postgres GRANTED BY postgres RESTRICT;
  ELSE EXECUTE format('GRANT contratpro_rental_writer TO postgres WITH INHERIT %s, SET %s GRANTED BY postgres',
    CASE WHEN edge.inherit_option THEN 'TRUE' ELSE 'FALSE' END,CASE WHEN edge.set_option THEN 'TRUE' ELSE 'FALSE' END); END IF;
  IF (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.oid),'[]'::jsonb) FROM pg_auth_members e WHERE e.roleid=writer) IS DISTINCT FROM edges THEN
    RAISE EXCEPTION '0034_ROLE_EDGES_CHANGED_ROLLBACK'; END IF;
END $owners$;

-- Forward replacement of the 0014 guard: unchanged normal capability checks.
-- The only archived-row exception is a private, bound, already-returned inspection.
CREATE OR REPLACE FUNCTION app_private.vehicle_guard() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,pg_temp AS $f$
DECLARE required_capability text;
BEGIN
  required_capability:=CASE WHEN TG_OP='INSERT' THEN 'vehicles.create' WHEN NEW.state IS DISTINCT FROM OLD.state THEN 'vehicles.archive' ELSE 'vehicles.update' END;
  IF app_private.canonical_auth_user() IS NULL OR NOT app_private.vehicle_allowed(NEW.agency_id,'vehicles.read')
    OR NOT app_private.vehicle_allowed(NEW.agency_id,required_capability) THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
  IF NOT app_private.valid_vehicle(app_private.vehicle_payload(NEW)) OR NEW.registration<>btrim(NEW.registration)
    OR NEW.make<>btrim(NEW.make) OR NEW.model<>btrim(NEW.model) THEN RAISE EXCEPTION 'Invalid vehicle' USING ERRCODE='22023'; END IF;
  IF TG_OP='INSERT' THEN
    IF NEW.state<>'active' OR NEW.created_by_user_id IS DISTINCT FROM app_private.canonical_auth_user() OR NEW.version<>1 THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
  ELSE
    IF ROW(NEW.id,NEW.agency_id,NEW.creation_key,NEW.created_by_user_id,NEW.created_at)
      IS DISTINCT FROM ROW(OLD.id,OLD.agency_id,OLD.creation_key,OLD.created_by_user_id,OLD.created_at) THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
    IF OLD.state<>'active' THEN
      IF current_user<>'postgres' OR NEW.state<>OLD.state OR NEW.rental_status<>OLD.rental_status
        OR (app_private.vehicle_payload(NEW)-'mileage') IS DISTINCT FROM (app_private.vehicle_payload(OLD)-'mileage')
        OR NOT EXISTS(SELECT FROM app_private.rental_inspection_pending p JOIN tenancy.rental_contracts r ON r.agency_id=p.agency_id AND r.id=p.rental_id
          WHERE p.agency_id=NEW.agency_id AND p.vehicle_id=NEW.id AND p.stage='return' AND r.state='termine' AND r.version=p.expected_version+1
            AND (p.payload->>'mileage')::integer=NEW.mileage AND p.actor_membership_id=app_private.rental_member(NEW.agency_id)) THEN
        RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
    END IF;
    IF NEW.state IS DISTINCT FROM OLD.state AND (NEW.state<>'archived' OR OLD.rental_status='rented'
      OR app_private.vehicle_payload(NEW) IS DISTINCT FROM app_private.vehicle_payload(OLD)) THEN RAISE EXCEPTION 'Vehicle archive conflict' USING ERRCODE='40001'; END IF;
    IF OLD.version>=2147483647 THEN RAISE EXCEPTION 'Vehicle version exhausted' USING ERRCODE='40001'; END IF;
    NEW.version:=OLD.version+1;
  END IF;
  NEW.updated_at:=statement_timestamp(); RETURN NEW;
END $f$;
-- E4.2 IMPLEMENTATION END
DO $boundary$
DECLARE p record;
BEGIN
  IF EXISTS(SELECT FROM pg_class WHERE oid IN('app_private.rental_inspections'::regclass,'app_private.rental_inspection_pending'::regclass)
    AND (NOT relrowsecurity OR NOT relforcerowsecurity OR relowner<>'postgres'::regrole))
    OR has_any_column_privilege('authenticated','app_private.rental_inspections','INSERT,UPDATE')
    OR has_table_privilege('authenticated','app_private.rental_inspections','DELETE,TRUNCATE,TRIGGER')
    OR has_any_column_privilege('contratpro_rental_writer','tenancy.vehicles','UPDATE')
    OR has_schema_privilege('contratpro_rental_writer','public','CREATE') THEN RAISE EXCEPTION '0034_RLS_OR_GRANTS_MISMATCH_ROLLBACK'; END IF;
  FOR p IN SELECT * FROM pg_proc WHERE oid IN('app_private.e4_inspection_vehicle(uuid,uuid,integer,uuid,uuid,boolean)'::regprocedure,
    'public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb)'::regprocedure,'public.contratpro_rental_inspections(uuid,uuid)'::regprocedure) LOOP
    IF NOT p.prosecdef OR cardinality(p.proconfig)<>2 OR replace(p.proconfig[1],' ','')<>'search_path=pg_catalog,pg_temp' OR p.proconfig[2]<>'row_security=on'
      OR p.proowner<>(CASE WHEN p.proname='e4_inspection_vehicle' THEN 'postgres'::regrole ELSE 'contratpro_rental_writer'::regrole END)
      OR EXISTS(SELECT FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee<>p.proowner
        AND (a.is_grantable OR a.privilege_type<>'EXECUTE' OR a.grantee<>CASE WHEN p.proname='e4_inspection_vehicle' THEN 'contratpro_rental_writer'::regrole ELSE 'authenticated'::regrole END)) THEN
      RAISE EXCEPTION '0034_FUNCTION_BOUNDARY_MISMATCH_ROLLBACK'; END IF;
  END LOOP;
  IF EXISTS(SELECT FROM pg_class c CROSS JOIN LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
    WHERE c.oid IN('app_private.rental_inspections'::regclass,'app_private.rental_inspection_pending'::regclass) AND a.grantee<>c.relowner
      AND (a.grantee<>'contratpro_rental_writer'::regrole OR a.is_grantable OR a.privilege_type NOT IN('SELECT','INSERT')
        AND NOT(c.relname='rental_inspection_pending' AND a.privilege_type='DELETE')))
    OR EXISTS(SELECT FROM pg_proc fn CROSS JOIN LATERAL aclexplode(coalesce(fn.proacl,acldefault('f',fn.proowner))) a
      WHERE fn.oid IN('app_private.e4_vehicle_fence()'::regprocedure,'app_private.e4_operational_guard()'::regprocedure,'app_private.e4_inspection_valid(jsonb)'::regprocedure)
       AND a.grantee<>fn.proowner AND (fn.proname<>'e4_inspection_valid' OR a.grantee<>'contratpro_rental_writer'::regrole OR a.is_grantable OR a.privilege_type<>'EXECUTE')) THEN
    RAISE EXCEPTION '0034_DEFAULT_ACL_EXPOSURE_ROLLBACK'; END IF;
END $boundary$;
INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261208003400');
COMMIT;
