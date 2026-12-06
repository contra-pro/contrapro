-- SQL EDITOR DEVELOPMENT ADAPTER V3. OWNER MANUAL CONTINUATION ONLY AFTER CHECKPOINT.
-- Original source comments below retain their historical meaning; see the new decision/manifest.
-- Source: supabase/migration-drafts/20261122001400_vehicle_module.sql; raw SHA256 5fe673381f862fc65e7e9b8c83e38de090f8d075167041d5c5398ceed243e051
-- contratpro-d2-0013-0028-v1; historical draft retained unchanged; native acceptance pending.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='30s';
SET LOCAL idle_in_transaction_session_timeout='10s';
SET LOCAL contratpro.dev_project_ref='gllsiklbvqpxzucvkehw';
SET LOCAL contratpro.dev_execution_channel='supabase-sql-editor-development';
SET LOCAL contratpro.dev_risk_decision_sha256='f75f7e501ce6ed5e1b4a0b88bfff091e30e0ff232d690b864e93974badf320f3';
DO $sql_editor_target$ BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')<>'170011'
 OR current_setting('contratpro.dev_project_ref',true) IS DISTINCT FROM 'gllsiklbvqpxzucvkehw'
 OR current_setting('contratpro.dev_execution_channel',true) IS DISTINCT FROM 'supabase-sql-editor-development'
 OR current_setting('contratpro.dev_risk_decision_sha256',true) IS DISTINCT FROM 'f75f7e501ce6ed5e1b4a0b88bfff091e30e0ff232d690b864e93974badf320f3'
 THEN RAISE EXCEPTION 'SQL Editor development target/owner-decision binding mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname=current_user AND NOT rolsuper AND rolbypassrls AND rolcreaterole AND rolcreatedb AND rolreplication AND rolinherit AND rolcanlogin) THEN RAISE EXCEPTION 'Managed administrative principal attributes drifted';END IF;
 IF NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'Managed migration contender';END IF;
END $sql_editor_target$;
SET LOCAL contratpro.managed_version='0014';

DO $managed_predecessor$ DECLARE name text;BEGIN FOREACH name IN ARRAY ARRAY['tenancy.rental_contracts','app_private.rental_numbers','app_private.rental_creation_receipts','app_private.rental_confirmation_receipts'] LOOP IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(name) AND relowner='postgres'::regrole AND relkind='r') THEN RAISE EXCEPTION 'Managed cumulative predecessor relation missing/owner drift';END IF;END LOOP;END $managed_predecessor$;
DO $managed_functions$ DECLARE name text;BEGIN FOREACH name IN ARRAY ARRAY['app_private.rental_member','app_private.rental_receipt_immutable','app_private.rental_history_guard','app_private.rental_price','app_private.rental_input','app_private.rental_number','app_private.rental_lock','app_private.rental_available','public.contratpro_rental_create','public.contratpro_rental_detail','public.contratpro_rental_list','app_private.rental_change','public.contratpro_rental_update_draft','public.contratpro_rental_confirm','public.contratpro_rental_start','public.contratpro_rental_complete','public.contratpro_rental_cancel','public.contratpro_rental_extend'] LOOP IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname||'.'||p.proname=name) THEN RAISE EXCEPTION 'Managed cumulative predecessor routine missing';END IF;END LOOP;END $managed_functions$;
DO $sql_editor_managed_memberships$ BEGIN
 PERFORM set_config('contratpro.sql_editor_snapshot_xid',pg_current_xact_id()::text,true);
 CREATE TEMP TABLE pg_temp.managed_memberships (roleid pg_catalog.oid,member pg_catalog.oid,grantor pg_catalog.oid,admin_option pg_catalog.bool,inherit_option pg_catalog.bool,set_option pg_catalog.bool) ON COMMIT DROP;
 INSERT INTO pg_temp.managed_memberships SELECT roleid,member,grantor,admin_option,inherit_option,set_option FROM pg_auth_members;
 IF to_regclass('pg_temp.managed_memberships') IS NULL THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_NOT_VISIBLE';END IF;
 EXCEPTION WHEN OTHERS THEN
 RAISE EXCEPTION USING ERRCODE=SQLSTATE,MESSAGE='SQL_EDITOR_MANAGED_MEMBERSHIPS_INIT_FAILED: '||SQLERRM;
END $sql_editor_managed_memberships$;
DO $sql_editor_managed_default_acl$ BEGIN
 IF current_setting('contratpro.sql_editor_snapshot_xid',true) IS DISTINCT FROM pg_current_xact_id()::text THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_TRANSACTION_CHANGED';END IF;
 CREATE TEMP TABLE pg_temp.managed_default_acl (defaclrole pg_catalog.oid,defaclnamespace pg_catalog.oid,defaclobjtype pg_catalog."char",acl pg_catalog.text) ON COMMIT DROP;
 INSERT INTO pg_temp.managed_default_acl SELECT defaclrole,defaclnamespace,defaclobjtype,defaclacl::text acl FROM pg_default_acl;
 IF to_regclass('pg_temp.managed_default_acl') IS NULL THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_NOT_VISIBLE';END IF;
 EXCEPTION WHEN OTHERS THEN
 RAISE EXCEPTION USING ERRCODE=SQLSTATE,MESSAGE='SQL_EDITOR_MANAGED_DEFAULT_ACL_INIT_FAILED: '||SQLERRM;
END $sql_editor_managed_default_acl$;
DO $managed_default_guard$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_default_acl d WHERE d.defaclrole='postgres'::regrole AND d.defaclnamespace='public'::regnamespace AND d.defaclobjtype='f' AND d.defaclacl::text='{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}') THEN RAISE EXCEPTION 'Managed public default ACL differs from observed baseline';END IF;
END $managed_default_guard$;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon,authenticated,service_role;
LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
DO $d2_history$ BEGIN
 IF ARRAY(SELECT version FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300']::text[]
 THEN RAISE EXCEPTION 'D2 exact predecessor history mismatch';END IF;
END $d2_history$;

DO $sql_editor_managed_auth_count$ BEGIN
 IF current_setting('contratpro.sql_editor_snapshot_xid',true) IS DISTINCT FROM pg_current_xact_id()::text THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_TRANSACTION_CHANGED';END IF;
 CREATE TEMP TABLE pg_temp.managed_auth_count (n pg_catalog.int8) ON COMMIT DROP;
 INSERT INTO pg_temp.managed_auth_count SELECT count(*) AS n FROM auth.users;
 IF to_regclass('pg_temp.managed_auth_count') IS NULL THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_NOT_VISIBLE';END IF;
 EXCEPTION WHEN OTHERS THEN
 RAISE EXCEPTION USING ERRCODE=SQLSTATE,MESSAGE='SQL_EDITOR_MANAGED_AUTH_COUNT_INIT_FAILED: '||SQLERRM;
END $sql_editor_managed_auth_count$;
DO $sql_editor_managed_preservation$ BEGIN
 IF current_setting('contratpro.sql_editor_snapshot_xid',true) IS DISTINCT FROM pg_current_xact_id()::text THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_TRANSACTION_CHANGED';END IF;
 CREATE TEMP TABLE pg_temp.managed_preservation(relation_name text, columns_before text[], row_hash text) ON COMMIT DROP;
 IF to_regclass('pg_temp.managed_preservation') IS NULL THEN RAISE EXCEPTION 'SQL_EDITOR_TEMP_NOT_VISIBLE';END IF;
 EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION USING ERRCODE=SQLSTATE,MESSAGE='SQL_EDITOR_MANAGED_PRESERVATION_INIT_FAILED: '||SQLERRM;
END $sql_editor_managed_preservation$;
DO $managed_preserve$ DECLARE r record; expression text; BEGIN
 FOR r IN SELECT n.nspname,c.relname,c.oid FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='r' AND (n.nspname IN ('identity','tenancy','app_private','platform') OR n.nspname='auth' AND c.relname='users' OR n.nspname='storage' AND c.relname IN ('buckets','objects')) ORDER BY n.nspname,c.relname LOOP
  expression:='to_jsonb(t)';
  IF current_setting('contratpro.managed_version')='0021' AND r.nspname='storage' AND r.relname='buckets' THEN expression:='CASE WHEN t.id=''contract-documents'' THEN jsonb_set(to_jsonb(t),''{allowed_mime_types}'',to_jsonb(array_append(t.allowed_mime_types,''image/png''))) ELSE to_jsonb(t) END';END IF;
  EXECUTE format('INSERT INTO pg_temp.managed_preservation SELECT %L,ARRAY(SELECT attname::text FROM pg_attribute WHERE attrelid=%s AND attnum>0 AND NOT attisdropped ORDER BY attnum),encode(sha256(convert_to((%s)::text,''UTF8'')),''hex'') FROM %I.%I t',r.nspname||'.'||r.relname,r.oid,expression,r.nspname,r.relname);
 END LOOP;
END $managed_preserve$;



DO $sql_editor_d2_authority$ BEGIN
 IF current_setting('contratpro.sql_editor_snapshot_xid',true) IS DISTINCT FROM pg_current_xact_id()::text THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_TRANSACTION_CHANGED';END IF;
 CREATE TEMP TABLE pg_temp.d2_authority(role_name name PRIMARY KEY, own_edge jsonb, create_public boolean, create_private boolean) ON COMMIT DROP;
 IF to_regclass('pg_temp.d2_authority') IS NULL THEN RAISE EXCEPTION 'SQL_EDITOR_TEMP_NOT_VISIBLE';END IF;
 EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION USING ERRCODE=SQLSTATE,MESSAGE='SQL_EDITOR_D2_AUTHORITY_INIT_FAILED: '||SQLERRM;
END $sql_editor_d2_authority$;
CREATE FUNCTION pg_temp.d2_authorize(wanted name) RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $d2$
DECLARE role_oid oid; edge jsonb; BEGIN
 IF wanted::text<>ALL(ARRAY['']::text[]) THEN RAISE EXCEPTION 'D2 role outside manifest';END IF;
 IF EXISTS(SELECT 1 FROM pg_temp.d2_authority WHERE role_name=wanted) THEN RETURN;END IF;
 SELECT oid INTO STRICT role_oid FROM pg_catalog.pg_roles WHERE rolname=wanted
 AND NOT rolcanlogin AND NOT rolsuper AND NOT rolbypassrls AND NOT rolcreaterole AND NOT rolcreatedb AND NOT rolreplication AND NOT rolinherit;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_auth_members WHERE roleid=role_oid AND member='postgres'::regrole AND admin_option) THEN RAISE EXCEPTION 'D2 lacks existing ADMIN authority';END IF;
 SELECT jsonb_build_object('admin',admin_option,'inherit',inherit_option,'set',set_option) INTO edge FROM pg_catalog.pg_auth_members
 WHERE roleid=role_oid AND member='postgres'::regrole AND grantor='postgres'::regrole;
 INSERT INTO pg_temp.d2_authority VALUES(wanted,edge,
 pg_catalog.has_schema_privilege(role_oid,'public','CREATE'),pg_catalog.has_schema_privilege(role_oid,'app_private','CREATE'));
 EXECUTE format('GRANT %I TO postgres WITH INHERIT TRUE, SET TRUE GRANTED BY postgres',wanted);
 IF NOT pg_catalog.has_schema_privilege(role_oid,'public','CREATE') THEN EXECUTE format('GRANT CREATE ON SCHEMA public TO %I',wanted);END IF;
 IF NOT pg_catalog.has_schema_privilege(role_oid,'app_private','CREATE') THEN EXECUTE format('GRANT CREATE ON SCHEMA app_private TO %I',wanted);END IF;
END $d2$;
REVOKE ALL ON FUNCTION pg_temp.d2_authorize(name) FROM PUBLIC;


-- Retained source statements; parser-classified design stop/outer BEGIN/ROLLBACK excluded.
DO $preflight$
BEGIN
 IF session_user<>'postgres' OR current_user<>'postgres'
 OR EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated' AND (rolsuper OR rolbypassrls))
 OR NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='tenancy.vehicles'::pg_catalog.regclass
   AND relrowsecurity AND relforcerowsecurity AND relowner='postgres'::pg_catalog.regrole)
 THEN RAISE EXCEPTION 'Vehicle module prerequisite mismatch'; END IF;
END;
$preflight$;

ALTER TABLE tenancy.vehicles
 ADD COLUMN category text NOT NULL DEFAULT 'unspecified' CHECK(category IN ('unspecified','economy','compact','sedan','suv','van','luxury','other')),
 ADD COLUMN fuel_type text NOT NULL DEFAULT 'unspecified' CHECK(fuel_type IN ('unspecified','petrol','diesel','hybrid','electric','lpg','other')),
 ADD COLUMN transmission text NOT NULL DEFAULT 'unspecified' CHECK(transmission IN ('unspecified','manual','automatic')),
 ADD COLUMN rental_status text NOT NULL DEFAULT 'unknown' CHECK(rental_status IN ('unknown','available','rented','maintenance','unavailable')),
 ADD COLUMN state text NOT NULL DEFAULT 'active' CHECK(state IN ('active','archived'));

INSERT INTO tenancy.permissions(key,description) VALUES ('vehicles.archive','Archive agency vehicles') ON CONFLICT(key) DO NOTHING;

CREATE OR REPLACE FUNCTION app_private.vehicle_allowed(target uuid, capability text) RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT capability IN ('vehicles.read','vehicles.create','vehicles.update','vehicles.archive')
 AND EXISTS(SELECT 1 FROM tenancy.agencies a WHERE a.id=target AND a.state='active')
 AND (app_private.agency_owner(target) OR EXISTS(
   SELECT 1 FROM tenancy.memberships m JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id
   JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id
   WHERE m.agency_id=target AND m.user_id=app_private.canonical_auth_user() AND m.state='active' AND rp.permission_key=capability))
$f$;

CREATE OR REPLACE FUNCTION app_private.vehicle_payload(p tenancy.vehicles) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT jsonb_build_object('registration',p.registration,'make',p.make,'model',p.model,'year',p.model_year::text,'mileage',p.mileage::text,
   'category',p.category,'fuelType',p.fuel_type,'transmission',p.transmission,'rentalStatus',p.rental_status)
$f$;

CREATE FUNCTION app_private.normalize_vehicle(p jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
DECLARE result jsonb;
BEGIN
 IF p IS NULL OR jsonb_typeof(p)<>'object' OR pg_column_size(p)>8192 THEN RAISE EXCEPTION 'Invalid vehicle' USING ERRCODE='22023'; END IF;
 IF NOT(p ?& ARRAY['registration','make','model','year','mileage']) OR EXISTS(SELECT 1 FROM jsonb_each(p) e
   WHERE e.key NOT IN ('registration','make','model','year','mileage','category','fuelType','transmission','rentalStatus')
   OR jsonb_typeof(e.value)<>'string' OR (e.value #>> '{}') ~ '[[:cntrl:]]'
   OR (e.value #>> '{}') ~ U&'[\202A-\202E\2066-\2069]')
 THEN RAISE EXCEPTION 'Invalid vehicle' USING ERRCODE='22023'; END IF;
 result:=jsonb_build_object('category','unspecified','fuelType','unspecified','transmission','unspecified','rentalStatus','unknown')||p;
 result:=result||jsonb_build_object('registration',btrim(p->>'registration'),'make',btrim(p->>'make'),'model',btrim(p->>'model'));
 IF length(result->>'registration') NOT BETWEEN 1 AND 24 OR (result->>'registration') !~ '^[[:alnum:]][[:alnum:] /-]*$'
 OR length(result->>'make') NOT BETWEEN 1 AND 80 OR length(result->>'model') NOT BETWEEN 1 AND 80
 OR (result->>'year') !~ '^[0-9]{4}$' OR (result->>'mileage') !~ '^(0|[1-9][0-9]{0,6})$'
 THEN RAISE EXCEPTION 'Invalid vehicle' USING ERRCODE='22023'; END IF;
 IF (result->>'year')::integer NOT BETWEEN 1900 AND extract(year FROM now() AT TIME ZONE 'UTC')::integer+1
 OR result->>'category' NOT IN ('unspecified','economy','compact','sedan','suv','van','luxury','other')
 OR result->>'fuelType' NOT IN ('unspecified','petrol','diesel','hybrid','electric','lpg','other')
 OR result->>'transmission' NOT IN ('unspecified','manual','automatic')
 OR result->>'rentalStatus' NOT IN ('unknown','available','rented','maintenance','unavailable')
 THEN RAISE EXCEPTION 'Invalid vehicle' USING ERRCODE='22023'; END IF;
 RETURN result;
END;
$f$;

CREATE OR REPLACE FUNCTION app_private.valid_vehicle(p jsonb) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
 PERFORM app_private.normalize_vehicle(p); RETURN true;
EXCEPTION WHEN invalid_parameter_value OR invalid_text_representation OR numeric_value_out_of_range THEN RETURN false;
END;
$f$;

CREATE OR REPLACE FUNCTION app_private.vehicle_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
DECLARE required_capability text;
BEGIN
 required_capability:=CASE WHEN TG_OP='INSERT' THEN 'vehicles.create' WHEN NEW.state IS DISTINCT FROM OLD.state THEN 'vehicles.archive' ELSE 'vehicles.update' END;
 IF app_private.canonical_auth_user() IS NULL OR NOT app_private.vehicle_allowed(NEW.agency_id,'vehicles.read')
 OR NOT app_private.vehicle_allowed(NEW.agency_id,required_capability) THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 IF NOT app_private.valid_vehicle(app_private.vehicle_payload(NEW)) OR NEW.registration<>btrim(NEW.registration)
 OR NEW.make<>btrim(NEW.make) OR NEW.model<>btrim(NEW.model) THEN RAISE EXCEPTION 'Invalid vehicle' USING ERRCODE='22023'; END IF;
 IF TG_OP='INSERT' THEN
   IF NEW.state<>'active' OR NEW.created_by_user_id IS DISTINCT FROM app_private.canonical_auth_user() OR NEW.version<>1
   THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 ELSE
   IF OLD.state<>'active' OR ROW(NEW.id,NEW.agency_id,NEW.creation_key,NEW.created_by_user_id,NEW.created_at)
     IS DISTINCT FROM ROW(OLD.id,OLD.agency_id,OLD.creation_key,OLD.created_by_user_id,OLD.created_at)
   THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
   IF NEW.state IS DISTINCT FROM OLD.state AND (NEW.state<>'archived' OR OLD.rental_status='rented'
     OR app_private.vehicle_payload(NEW) IS DISTINCT FROM app_private.vehicle_payload(OLD))
   THEN RAISE EXCEPTION 'Vehicle archive conflict' USING ERRCODE='40001'; END IF;
   IF OLD.version>=2147483647 THEN RAISE EXCEPTION 'Vehicle version exhausted' USING ERRCODE='40001'; END IF;
   NEW.version:=OLD.version+1;
 END IF;
 NEW.updated_at:=statement_timestamp(); RETURN NEW;
END;
$f$;

ALTER POLICY vehicles_create ON tenancy.vehicles WITH CHECK(state='active' AND app_private.vehicle_allowed(agency_id,'vehicles.read') AND app_private.vehicle_allowed(agency_id,'vehicles.create'));

ALTER POLICY vehicles_update ON tenancy.vehicles
 USING(state='active' AND app_private.vehicle_allowed(agency_id,'vehicles.read')
   AND (app_private.vehicle_allowed(agency_id,'vehicles.update') OR app_private.vehicle_allowed(agency_id,'vehicles.archive')))
 WITH CHECK(app_private.vehicle_allowed(agency_id,'vehicles.read')
   AND ((state='active' AND app_private.vehicle_allowed(agency_id,'vehicles.update')) OR (state='archived' AND app_private.vehicle_allowed(agency_id,'vehicles.archive'))));

GRANT INSERT(category,fuel_type,transmission,rental_status) ON tenancy.vehicles TO authenticated;

GRANT UPDATE(category,fuel_type,transmission,rental_status,state) ON tenancy.vehicles TO authenticated;

CREATE OR REPLACE FUNCTION public.contratpro_vehicles_permissions(p_agency_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT jsonb_build_object('contractVersion',2,'read',app_private.vehicle_allowed(p_agency_id,'vehicles.read'),
 'create',app_private.vehicle_allowed(p_agency_id,'vehicles.read') AND app_private.vehicle_allowed(p_agency_id,'vehicles.create'),
 'update',app_private.vehicle_allowed(p_agency_id,'vehicles.read') AND app_private.vehicle_allowed(p_agency_id,'vehicles.update'),
 'archive',app_private.vehicle_allowed(p_agency_id,'vehicles.read') AND app_private.vehicle_allowed(p_agency_id,'vehicles.archive'))
$f$;

CREATE FUNCTION public.contratpro_vehicles_search(p_agency_id uuid,p_search text,p_page integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
DECLARE result jsonb;
BEGIN
 IF NOT app_private.vehicle_allowed(p_agency_id,'vehicles.read') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 IF p_search IS NULL OR length(p_search)>100 OR p_search ~ '[[:cntrl:]]' OR p_search ~ U&'[\202A-\202E\2066-\2069]'
 OR p_page IS NULL OR p_page NOT BETWEEN 1 AND 10000 THEN RAISE EXCEPTION 'Invalid search' USING ERRCODE='22023'; END IF;
 WITH filtered AS (SELECT v.* FROM tenancy.vehicles v WHERE v.agency_id=p_agency_id AND v.state='active'
   AND (p_search='' OR strpos(lower(v.registration||' '||v.make||' '||v.model),lower(p_search))>0)),
 page AS (SELECT * FROM filtered ORDER BY created_at DESC,id LIMIT 20 OFFSET (p_page-1)*20)
 SELECT jsonb_build_object('total',(SELECT count(*) FROM filtered),'items',COALESCE((SELECT jsonb_agg(
   app_private.vehicle_payload(p)||jsonb_build_object('id',p.id,'agencyId',p.agency_id,'version',p.version,'state',p.state)
   ORDER BY p.created_at DESC,p.id) FROM page p),'[]'::jsonb)) INTO result;
 RETURN result;
END;
$f$;

CREATE OR REPLACE FUNCTION public.contratpro_vehicles_list(p_agency_id uuid,p_page integer) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT public.contratpro_vehicles_search(p_agency_id,'',p_page)
$f$;

CREATE OR REPLACE FUNCTION public.contratpro_vehicle_detail(p_agency_id uuid,p_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT app_private.vehicle_payload(v)||jsonb_build_object('id',v.id,'agencyId',v.agency_id,'version',v.version,'state',v.state)
 FROM tenancy.vehicles v WHERE v.agency_id=p_agency_id AND v.id=p_id AND v.state='active'
$f$;

CREATE OR REPLACE FUNCTION public.contratpro_vehicle_create(p_agency_id uuid,p_key uuid,p_details jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
DECLARE vid uuid; existing tenancy.vehicles; normalized jsonb;
BEGIN
 IF NOT app_private.vehicle_allowed(p_agency_id,'vehicles.read') OR NOT app_private.vehicle_allowed(p_agency_id,'vehicles.create') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 IF p_key IS NULL THEN RAISE EXCEPTION 'Invalid key' USING ERRCODE='22023'; END IF;
 normalized:=app_private.normalize_vehicle(p_details);
 PERFORM pg_advisory_xact_lock(hashtextextended(p_agency_id::text||':'||p_key::text,0));
 SELECT * INTO existing FROM tenancy.vehicles WHERE agency_id=p_agency_id AND creation_key=p_key AND state='active';
 IF FOUND THEN
   IF existing.created_by_user_id IS DISTINCT FROM app_private.canonical_auth_user() OR app_private.vehicle_payload(existing) IS DISTINCT FROM normalized
   THEN RAISE EXCEPTION 'Vehicle changed' USING ERRCODE='40001'; END IF;
   RETURN existing.id;
 END IF;
 BEGIN
   INSERT INTO tenancy.vehicles(agency_id,creation_key,registration,make,model,model_year,mileage,category,fuel_type,transmission,rental_status)
   VALUES(p_agency_id,p_key,normalized->>'registration',normalized->>'make',normalized->>'model',(normalized->>'year')::integer,(normalized->>'mileage')::integer,
     normalized->>'category',normalized->>'fuelType',normalized->>'transmission',normalized->>'rentalStatus') RETURNING id INTO vid;
 EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'Vehicle conflict' USING ERRCODE='40001'; END;
 RETURN vid;
END;
$f$;

CREATE OR REPLACE FUNCTION public.contratpro_vehicle_update(p_agency_id uuid,p_id uuid,p_version integer,p_details jsonb) RETURNS boolean
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
DECLARE normalized jsonb;
BEGIN
 IF NOT app_private.vehicle_allowed(p_agency_id,'vehicles.read') OR NOT app_private.vehicle_allowed(p_agency_id,'vehicles.update') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 IF p_version IS NULL OR p_version<1 OR p_version>=2147483647 THEN RAISE EXCEPTION 'Invalid version' USING ERRCODE='22023'; END IF;
 normalized:=app_private.normalize_vehicle(p_details);
 IF NOT EXISTS(SELECT 1 FROM tenancy.vehicles WHERE agency_id=p_agency_id AND id=p_id AND state='active') THEN RAISE EXCEPTION 'Unavailable' USING ERRCODE='P0002'; END IF;
 BEGIN
   UPDATE tenancy.vehicles SET registration=normalized->>'registration',make=normalized->>'make',model=normalized->>'model',model_year=(normalized->>'year')::integer,
     mileage=(normalized->>'mileage')::integer,category=normalized->>'category',fuel_type=normalized->>'fuelType',transmission=normalized->>'transmission',rental_status=normalized->>'rentalStatus'
   WHERE agency_id=p_agency_id AND id=p_id AND version=p_version AND state='active';
 EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'Vehicle conflict' USING ERRCODE='40001'; END;
 IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle changed' USING ERRCODE='40001'; END IF;
 RETURN true;
END;
$f$;

CREATE FUNCTION public.contratpro_vehicle_archive(p_agency_id uuid,p_id uuid,p_version integer) RETURNS boolean
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
 IF NOT app_private.vehicle_allowed(p_agency_id,'vehicles.read') OR NOT app_private.vehicle_allowed(p_agency_id,'vehicles.archive') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 IF p_version IS NULL OR p_version<1 OR p_version>=2147483647 THEN RAISE EXCEPTION 'Invalid version' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS(SELECT 1 FROM tenancy.vehicles WHERE agency_id=p_agency_id AND id=p_id AND state='active') THEN RAISE EXCEPTION 'Unavailable' USING ERRCODE='P0002'; END IF;
 -- Return only acknowledgement; active-only detail/list hide the archived row.
 UPDATE tenancy.vehicles SET state='archived' WHERE agency_id=p_agency_id AND id=p_id AND version=p_version AND state='active';
 IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle changed' USING ERRCODE='40001'; END IF;
 RETURN true;
END;
$f$;

REVOKE ALL ON FUNCTION app_private.normalize_vehicle(jsonb),public.contratpro_vehicles_search(uuid,text,integer),public.contratpro_vehicle_archive(uuid,uuid,integer)
 FROM PUBLIC,anon,authenticated,service_role,contratpro_runtime,contratpro_platform_runtime,contratpro_agency_writer,contratpro_identity_writer;

GRANT EXECUTE ON FUNCTION app_private.normalize_vehicle(jsonb),public.contratpro_vehicles_search(uuid,text,integer),public.contratpro_vehicle_archive(uuid,uuid,integer) TO authenticated;

DO $postflight$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p,LATERAL pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
   WHERE p.oid IN ('app_private.normalize_vehicle(jsonb)'::pg_catalog.regprocedure,'public.contratpro_vehicles_search(uuid,text,integer)'::pg_catalog.regprocedure,
     'public.contratpro_vehicle_archive(uuid,uuid,integer)'::pg_catalog.regprocedure)
   AND (p.prosecdef OR p.proowner<>'postgres'::pg_catalog.regrole OR (a.grantee<>p.proowner AND NOT(a.grantee='authenticated'::pg_catalog.regrole AND a.privilege_type='EXECUTE' AND NOT a.is_grantable))))
 THEN RAISE EXCEPTION 'Vehicle module ACL mismatch'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='tenancy.vehicles'::pg_catalog.regclass AND relrowsecurity AND relforcerowsecurity)
 THEN RAISE EXCEPTION 'Vehicle RLS mismatch'; END IF;
END;
$postflight$;
-- Postconditions are in the same transaction as source changes and history.

DO $d2_restore$
DECLARE r record; observed jsonb; BEGIN
 FOR r IN SELECT * FROM pg_temp.d2_authority ORDER BY role_name LOOP
  IF NOT r.create_public THEN EXECUTE format('REVOKE CREATE ON SCHEMA public FROM %I',r.role_name);END IF;
  IF NOT r.create_private THEN EXECUTE format('REVOKE CREATE ON SCHEMA app_private FROM %I',r.role_name);END IF;
  IF r.own_edge IS NULL THEN EXECUTE format('REVOKE %I FROM postgres GRANTED BY postgres RESTRICT',r.role_name);
  ELSE EXECUTE format('GRANT %I TO postgres WITH INHERIT %s, SET %s GRANTED BY postgres',r.role_name,r.own_edge->>'inherit',r.own_edge->>'set');END IF;
  SELECT jsonb_build_object('admin',admin_option,'inherit',inherit_option,'set',set_option) INTO observed FROM pg_catalog.pg_auth_members
   WHERE roleid=r.role_name::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole;
  IF observed IS DISTINCT FROM r.own_edge OR pg_catalog.has_schema_privilege(r.role_name,'public','CREATE') IS DISTINCT FROM r.create_public
   OR pg_catalog.has_schema_privilege(r.role_name,'app_private','CREATE') IS DISTINCT FROM r.create_private THEN RAISE EXCEPTION 'D2 authority restoration mismatch';END IF;
 END LOOP;
END $d2_restore$;
DROP FUNCTION pg_temp.d2_authorize(name);


DO $sql_editor_snapshots_ready$ BEGIN
 IF current_setting('contratpro.sql_editor_snapshot_xid',true) IS DISTINCT FROM pg_current_xact_id()::text THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_TRANSACTION_CHANGED';END IF;
 IF to_regclass('pg_temp.managed_memberships') IS NULL OR to_regclass('pg_temp.managed_default_acl') IS NULL OR to_regclass('pg_temp.managed_auth_count') IS NULL OR to_regclass('pg_temp.managed_preservation') IS NULL OR to_regclass('pg_temp.d2_authority') IS NULL THEN RAISE EXCEPTION 'SQL_EDITOR_TEMP_STATE_LOST_BEFORE_POSTCONDITIONS';END IF;
 IF to_regprocedure('pg_temp.d2_authorize(name)') IS NOT NULL THEN RAISE EXCEPTION 'SQL_EDITOR_TEMP_AUTHORITY_FUNCTION_NOT_REMOVED';END IF;
END $sql_editor_snapshots_ready$;
DO $managed_preserve_post$ DECLARE r record; missing boolean; BEGIN
 FOR r IN SELECT DISTINCT relation_name,columns_before FROM pg_temp.managed_preservation LOOP
  EXECUTE format('SELECT EXISTS((SELECT row_hash FROM pg_temp.managed_preservation WHERE relation_name=%L) EXCEPT ALL (SELECT encode(sha256(convert_to((SELECT jsonb_object_agg(e.key,e.value) FROM jsonb_each(to_jsonb(t)) e WHERE e.key=ANY($1))::text,''UTF8'')),''hex'') FROM %s t))',r.relation_name,r.relation_name::regclass) INTO missing USING r.columns_before;
  IF missing THEN RAISE EXCEPTION 'Managed preservation mismatch';END IF;
 END LOOP;
 IF (SELECT count(*) FROM auth.users) IS DISTINCT FROM (SELECT n FROM pg_temp.managed_auth_count) THEN RAISE EXCEPTION 'Managed Auth user cardinality changed';END IF;
END $managed_preserve_post$;

DO $d2_objects_post$ BEGIN


 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace,
 LATERAL pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
 WHERE (n.nspname||'.'||p.proname)=ANY(ARRAY['app_private.vehicle_allowed','app_private.vehicle_payload','app_private.normalize_vehicle','app_private.valid_vehicle','app_private.vehicle_guard','public.contratpro_vehicles_permissions','public.contratpro_vehicles_search','public.contratpro_vehicles_list','public.contratpro_vehicle_detail','public.contratpro_vehicle_create','public.contratpro_vehicle_update','public.contratpro_vehicle_archive']::text[]) AND p.prosecdef AND a.grantee=0 AND a.privilege_type='EXECUTE') THEN RAISE EXCEPTION 'D2 definer PUBLIC execute leak';END IF;
END $d2_objects_post$;

DO $d2_security_post$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=ANY(ARRAY['']::text[])
 AND (rolcanlogin OR rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication OR rolinherit)) THEN RAISE EXCEPTION 'D2 writer role widened';END IF;
END $d2_security_post$;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon,authenticated,service_role;
DO $managed_default_restore$ BEGIN
 IF EXISTS((SELECT defaclrole,defaclnamespace,defaclobjtype,defaclacl::text FROM pg_default_acl EXCEPT SELECT * FROM pg_temp.managed_default_acl) UNION ALL (SELECT * FROM pg_temp.managed_default_acl EXCEPT SELECT defaclrole,defaclnamespace,defaclobjtype,defaclacl::text FROM pg_default_acl)) THEN RAISE EXCEPTION 'Managed exact default ACL restoration failed';END IF;
END $managed_default_restore$;
DO $managed_roles_restore$ BEGIN
 IF EXISTS(SELECT * FROM pg_temp.managed_memberships EXCEPT SELECT roleid,member,grantor,admin_option,inherit_option,set_option FROM pg_auth_members) THEN RAISE EXCEPTION 'Managed previous grantor edge changed';END IF;
 IF EXISTS(SELECT roleid,member,grantor,admin_option,inherit_option,set_option FROM pg_auth_members WHERE roleid NOT IN (SELECT oid FROM pg_roles WHERE rolname=ANY(ARRAY['']::text[])) EXCEPT SELECT * FROM pg_temp.managed_memberships) THEN RAISE EXCEPTION 'Managed unexpected membership edge';END IF;
 IF EXISTS(SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.roleid WHERE r.rolname=ANY(ARRAY['']::text[]) AND (m.member<>'postgres'::regrole OR pg_get_userbyid(m.grantor) NOT IN ('postgres','supabase_admin') OR NOT m.admin_option OR m.inherit_option OR m.set_option)) THEN RAISE EXCEPTION 'Managed unexpected new-role membership';END IF;
END $managed_roles_restore$;
INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261122001400');
DO $d2_post$ BEGIN
 IF ARRAY(SELECT version FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400']::text[]
 THEN RAISE EXCEPTION 'D2 final history mismatch';END IF;
END $d2_post$;
COMMIT;
