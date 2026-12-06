-- SQL EDITOR DEVELOPMENT ADAPTER V3. OWNER MANUAL CONTINUATION ONLY AFTER CHECKPOINT.
-- Original source comments below retain their historical meaning; see the new decision/manifest.
-- Source: supabase/migration-drafts/20261122001500_rental_mvp.sql; raw SHA256 1e1136862b5ebe5dad9894de6695e256f9c8efa03eb08e754744c3d4317cd444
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
SET LOCAL contratpro.managed_version='0015';

DO $managed_predecessor$ DECLARE name text;BEGIN FOREACH name IN ARRAY ARRAY['tenancy.rental_contracts','app_private.rental_numbers','app_private.rental_creation_receipts','app_private.rental_confirmation_receipts'] LOOP IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(name) AND relowner='postgres'::regrole AND relkind='r') THEN RAISE EXCEPTION 'Managed cumulative predecessor relation missing/owner drift';END IF;END LOOP;END $managed_predecessor$;
DO $managed_functions$ DECLARE name text;BEGIN FOREACH name IN ARRAY ARRAY['app_private.rental_member','app_private.rental_receipt_immutable','app_private.rental_history_guard','app_private.rental_price','app_private.rental_input','app_private.rental_number','app_private.rental_lock','app_private.rental_available','public.contratpro_rental_create','public.contratpro_rental_detail','public.contratpro_rental_list','app_private.rental_change','public.contratpro_rental_update_draft','public.contratpro_rental_confirm','public.contratpro_rental_start','public.contratpro_rental_complete','public.contratpro_rental_cancel','public.contratpro_rental_extend','app_private.vehicle_allowed','app_private.vehicle_payload','app_private.normalize_vehicle','app_private.valid_vehicle','app_private.vehicle_guard','public.contratpro_vehicles_permissions','public.contratpro_vehicles_search','public.contratpro_vehicles_list','public.contratpro_vehicle_detail','public.contratpro_vehicle_create','public.contratpro_vehicle_update','public.contratpro_vehicle_archive'] LOOP IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname||'.'||p.proname=name) THEN RAISE EXCEPTION 'Managed cumulative predecessor routine missing';END IF;END LOOP;END $managed_functions$;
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
 IF ARRAY(SELECT version FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400']::text[]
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
 IF wanted::text<>ALL(ARRAY['contratpro_rental_writer']::text[]) THEN RAISE EXCEPTION 'D2 role outside manifest';END IF;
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

SELECT pg_temp.d2_authorize('contratpro_rental_writer'::name);
-- Retained source statements; parser-classified design stop/outer BEGIN/ROLLBACK excluded.
SET LOCAL search_path=pg_catalog,pg_temp;

SET LOCAL row_security=on;

GRANT SELECT(name,ice,if_number,rc,address,city,phone,email) ON tenancy.agencies TO contratpro_rental_writer;

GRANT SELECT(first_name,last_name,phone,email,nationality,identity_type,identity_number,licence_number,licence_issue_date,licence_expiry_date,address,city)
 ON tenancy.clients TO contratpro_rental_writer;

GRANT SELECT(state,registration,make,model,model_year,mileage,category,fuel_type,transmission,rental_status) ON tenancy.vehicles TO contratpro_rental_writer;

CREATE TABLE app_private.rental_drivers (
 agency_id uuid NOT NULL, contract_id uuid NOT NULL, secondary_client_id uuid,
 PRIMARY KEY(agency_id,contract_id),
 FOREIGN KEY(agency_id,contract_id) REFERENCES tenancy.rental_contracts(agency_id,id) ON DELETE RESTRICT,
 FOREIGN KEY(agency_id,secondary_client_id) REFERENCES tenancy.clients(agency_id,id) ON DELETE RESTRICT
);

CREATE TABLE app_private.rental_document_versions (
 agency_id uuid NOT NULL, contract_id uuid NOT NULL, version integer NOT NULL CHECK(version>0), payload jsonb NOT NULL,
 PRIMARY KEY(agency_id,contract_id,version),
 FOREIGN KEY(agency_id,contract_id) REFERENCES tenancy.rental_contracts(agency_id,id) ON DELETE RESTRICT
);

ALTER TABLE app_private.rental_drivers ENABLE ROW LEVEL SECURITY;

ALTER TABLE app_private.rental_drivers FORCE ROW LEVEL SECURITY;

ALTER TABLE app_private.rental_document_versions ENABLE ROW LEVEL SECURITY;

ALTER TABLE app_private.rental_document_versions FORCE ROW LEVEL SECURITY;

REVOKE ALL ON app_private.rental_drivers,app_private.rental_document_versions FROM PUBLIC,anon,authenticated,service_role,contratpro_runtime,contratpro_platform_runtime,contratpro_agency_writer,contratpro_identity_writer;

GRANT SELECT,INSERT,UPDATE ON app_private.rental_drivers TO contratpro_rental_writer;

GRANT SELECT,INSERT ON app_private.rental_document_versions TO contratpro_rental_writer;

CREATE POLICY rental_driver_access ON app_private.rental_drivers TO contratpro_rental_writer
 USING(app_private.rental_member(agency_id) IS NOT NULL) WITH CHECK(app_private.rental_member(agency_id) IS NOT NULL);

CREATE POLICY rental_document_read ON app_private.rental_document_versions FOR SELECT TO contratpro_rental_writer
 USING(app_private.rental_member(agency_id) IS NOT NULL);

CREATE POLICY rental_document_insert ON app_private.rental_document_versions FOR INSERT TO contratpro_rental_writer
 WITH CHECK(app_private.rental_member(agency_id) IS NOT NULL);

CREATE TRIGGER rental_document_immutable BEFORE UPDATE OR DELETE ON app_private.rental_document_versions
 FOR EACH ROW EXECUTE FUNCTION app_private.rental_receipt_immutable();

CREATE FUNCTION app_private.rental_mvp_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE vehicle_state text; driver_id uuid;
BEGIN
 IF TG_OP='UPDATE' THEN
  IF OLD.state IN('termine','annule') OR
   ROW(NEW.id,NEW.agency_id,NEW.client_id,NEW.vehicle_id,NEW.creator_membership_id,NEW.created_at)
    IS DISTINCT FROM ROW(OLD.id,OLD.agency_id,OLD.client_id,OLD.vehicle_id,OLD.creator_membership_id,OLD.created_at)
  THEN RAISE EXCEPTION 'Immutable contract' USING ERRCODE='42501'; END IF;
 END IF;
 IF TG_OP='INSERT' OR (TG_OP='UPDATE' AND NEW.state IN('confirme','en_cours') AND OLD.state<>NEW.state) THEN
  PERFORM pg_advisory_xact_lock(hashtextextended('rental:reference:'||NEW.agency_id::text||':'||NEW.vehicle_id::text,0));
  SELECT state INTO vehicle_state FROM tenancy.vehicles WHERE agency_id=NEW.agency_id AND id=NEW.vehicle_id;
  IF vehicle_state IS DISTINCT FROM 'active' THEN RAISE EXCEPTION 'Inactive vehicle' USING ERRCODE='22023'; END IF;
 END IF;
 IF TG_OP='UPDATE' AND OLD.state='brouillon' AND NEW.state='confirme' THEN
  SELECT secondary_client_id INTO driver_id FROM app_private.rental_drivers WHERE agency_id=NEW.agency_id AND contract_id=NEW.id;
  IF driver_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM tenancy.clients WHERE agency_id=NEW.agency_id AND id=driver_id AND state='active')
  THEN RAISE EXCEPTION 'Inactive driver' USING ERRCODE='22023'; END IF;
 END IF;
 RETURN NEW;
END $f$;

CREATE TRIGGER rental_mvp_guard BEFORE INSERT OR UPDATE ON tenancy.rental_contracts
 FOR EACH ROW EXECUTE FUNCTION app_private.rental_mvp_guard();

CREATE FUNCTION app_private.rental_vehicle_archive_lock() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
BEGIN
 IF NEW.state IS DISTINCT FROM OLD.state THEN
  PERFORM pg_advisory_xact_lock(hashtextextended('rental:reference:'||NEW.agency_id::text||':'||NEW.id::text,0));
 END IF;
 RETURN NEW;
END $f$;

CREATE TRIGGER rental_vehicle_archive_lock BEFORE UPDATE ON tenancy.vehicles
 FOR EACH ROW EXECUTE FUNCTION app_private.rental_vehicle_archive_lock();

CREATE FUNCTION app_private.rental_document_capture() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE base jsonb; parties jsonb; secondary uuid;
BEGIN
 IF NEW.number_serial IS NULL THEN RETURN NEW; END IF;
 SELECT payload INTO base FROM app_private.rental_document_versions
  WHERE agency_id=NEW.agency_id AND contract_id=NEW.id ORDER BY version DESC LIMIT 1;
 -- Do not invent issuance-time parties for contracts confirmed before this module.
 IF base IS NULL AND TG_OP='UPDATE' AND OLD.number_serial IS NOT NULL THEN RETURN NEW; END IF;
 IF base IS NULL THEN
  SELECT secondary_client_id INTO secondary FROM app_private.rental_drivers WHERE agency_id=NEW.agency_id AND contract_id=NEW.id;
  SELECT jsonb_build_object(
   'agency',jsonb_build_object('name',a.name,'ice',a.ice,'ifNumber',a.if_number,'rc',a.rc,'address',a.address,'city',a.city,'phone',a.phone,'email',a.email),
   'primaryDriver',app_private.rental_driver_payload(NEW.agency_id,NEW.client_id),
   'secondaryDriver',CASE WHEN secondary IS NULL THEN NULL ELSE app_private.rental_driver_payload(NEW.agency_id,secondary) END,
   'vehicle',jsonb_build_object('id',v.id,'registrationNumber',v.registration,'make',v.make,'model',v.model,'year',v.model_year,'mileage',v.mileage))
  INTO parties FROM tenancy.agencies a JOIN tenancy.vehicles v ON v.agency_id=a.id AND v.id=NEW.vehicle_id WHERE a.id=NEW.agency_id;
 ELSE parties:=base->'parties'; END IF;
 INSERT INTO app_private.rental_document_versions VALUES(NEW.agency_id,NEW.id,NEW.version,
  jsonb_build_object('schemaVersion',1,'agencyId',NEW.agency_id,'rentalId',NEW.id,'version',NEW.version,'number',NEW.contract_number,
   'parties',parties,'terms',jsonb_build_object('start',NEW.starts_at,'end',NEW.ends_at,'dailyRateMinor',NEW.daily_rate_minor::text,
    'depositMinor',NEW.deposit_minor::text,'totalMinor',NEW.total_minor::text,'billableDays',NEW.billable_days,'currency',NEW.currency,'state',NEW.state),
   'templateRevision',NULL,'signatures',jsonb_build_object('order',jsonb_build_array('agency','client'),'agency',NULL,'client',NULL),
   'evidence',NULL,'sheets',jsonb_build_object('eventKey',NEW.agency_id::text||':'||NEW.id::text||':'||NEW.version::text)));
 RETURN NEW;
END $f$;

CREATE FUNCTION app_private.rental_driver_payload(p_agency uuid,p_client uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
 SELECT jsonb_build_object('clientId',id,'fullName',first_name||' '||last_name,'identityType',identity_type,'identityNumber',identity_number,
  'drivingLicenseNumber',licence_number,'licenceIssueDate',licence_issue_date,'licenceExpiryDate',licence_expiry_date,
  'nationality',nationality,'address',address,'city',city,'phone',phone,'email',email)
 FROM tenancy.clients WHERE agency_id=p_agency AND id=p_client
$f$;

CREATE TRIGGER rental_document_capture AFTER INSERT OR UPDATE ON tenancy.rental_contracts
 FOR EACH ROW EXECUTE FUNCTION app_private.rental_document_capture();

CREATE FUNCTION public.contratpro_rental_capabilities(p_agency_id uuid) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
BEGIN
 PERFORM app_private.rental_member(p_agency_id);
 RETURN '{"contractVersion":2,"read":true,"write":true}'::jsonb;
END $f$;

CREATE FUNCTION public.contratpro_rental_detail_v2(p_agency_id uuid,p_id uuid) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE result jsonb;
BEGIN
 result:=public.contratpro_rental_detail(p_agency_id,p_id);
 IF result IS NULL THEN RETURN NULL; END IF;
 RETURN result||jsonb_build_object('daily_rate_minor',result->>'daily_rate_minor','deposit_minor',result->>'deposit_minor',
  'total_minor',result->>'total_minor','number_serial',result->>'number_serial',
  'secondaryClientId',(SELECT secondary_client_id FROM app_private.rental_drivers WHERE agency_id=p_agency_id AND contract_id=p_id));
END $f$;

CREATE FUNCTION public.contratpro_rental_document(p_agency_id uuid,p_id uuid) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
BEGIN
 PERFORM app_private.rental_member(p_agency_id);
 RETURN (SELECT payload FROM app_private.rental_document_versions WHERE agency_id=p_agency_id AND contract_id=p_id ORDER BY version DESC LIMIT 1);
END $f$;

CREATE FUNCTION public.contratpro_rental_set_driver(p_agency_id uuid,p_id uuid,p_version integer,p_request_id uuid,p_client_id uuid) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE r tenancy.rental_contracts; actor uuid;
BEGIN
 actor:=app_private.rental_member(p_agency_id);
 IF p_request_id IS NULL OR p_version IS NULL OR p_version NOT BETWEEN 1 AND 2147483646 THEN RAISE EXCEPTION 'Invalid version' USING ERRCODE='22023'; END IF;
 SELECT * INTO r FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
 IF r.version<>p_version THEN RAISE EXCEPTION 'Stale version' USING ERRCODE='40001'; END IF;
 IF r.state<>'brouillon' THEN RAISE EXCEPTION 'Immutable driver' USING ERRCODE='22023'; END IF;
 IF p_client_id IS NOT NULL AND (p_client_id=r.client_id OR NOT EXISTS(SELECT 1 FROM tenancy.clients WHERE agency_id=p_agency_id AND id=p_client_id AND state='active'))
 THEN RAISE EXCEPTION 'Invalid driver' USING ERRCODE='22023'; END IF;
 INSERT INTO app_private.rental_drivers VALUES(p_agency_id,p_id,p_client_id)
 ON CONFLICT(agency_id,contract_id) DO UPDATE SET secondary_client_id=EXCLUDED.secondary_client_id;
 UPDATE tenancy.rental_contracts SET version=version+1,updated_at=clock_timestamp() WHERE agency_id=p_agency_id AND id=p_id RETURNING * INTO r;
 INSERT INTO tenancy.audit_events(agency_id,actor_membership_id,action,request_id,metadata)
 VALUES(p_agency_id,actor,'rentals.driver',p_request_id,jsonb_build_object('contractId',p_id,'version',r.version));
 RETURN jsonb_build_object('id',r.id,'version',r.version,'state',r.state,'number',r.contract_number);
END $f$;

CREATE FUNCTION public.contratpro_rental_choices(p_agency_id uuid,p_kind text,p_search text,p_page integer) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE result jsonb;
BEGIN
 PERFORM app_private.rental_member(p_agency_id);
 IF p_kind IS NULL OR p_kind NOT IN('client','vehicle') OR p_search IS NULL OR length(p_search)>100
 OR p_search ~ '[[:cntrl:]]' OR p_page IS NULL OR p_page NOT BETWEEN 1 AND 10000 THEN RAISE EXCEPTION 'Invalid choices' USING ERRCODE='22023'; END IF;
 WITH choices AS (
  SELECT id,first_name||' '||last_name AS label FROM tenancy.clients WHERE p_kind='client' AND agency_id=p_agency_id AND state='active'
  UNION ALL SELECT id,registration||' · '||make||' '||model FROM tenancy.vehicles WHERE p_kind='vehicle' AND agency_id=p_agency_id AND state='active'
 ), filtered AS (SELECT * FROM choices WHERE strpos(lower(label),lower(p_search))>0),
 page AS (SELECT * FROM filtered ORDER BY label,id LIMIT 20 OFFSET(p_page-1)*20)
 SELECT jsonb_build_object('items',COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY label,id) FROM page p),'[]'::jsonb),'total',(SELECT count(*) FROM filtered)) INTO result;
 RETURN result;
END $f$;

GRANT CREATE ON SCHEMA app_private,public TO contratpro_rental_writer;

DO $owners$
DECLARE signature text;
BEGIN
 FOREACH signature IN ARRAY ARRAY[
  'app_private.rental_mvp_guard()', 'app_private.rental_vehicle_archive_lock()', 'app_private.rental_document_capture()', 'app_private.rental_driver_payload(uuid,uuid)',
  'public.contratpro_rental_capabilities(uuid)', 'public.contratpro_rental_detail_v2(uuid,uuid)',
  'public.contratpro_rental_document(uuid,uuid)', 'public.contratpro_rental_set_driver(uuid,uuid,integer,uuid,uuid)',
  'public.contratpro_rental_choices(uuid,text,text,integer)'] LOOP
  EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated,service_role,contratpro_runtime,contratpro_platform_runtime,contratpro_agency_writer,contratpro_identity_writer',signature);
  EXECUTE format('ALTER FUNCTION %s OWNER TO contratpro_rental_writer',signature);
  IF signature LIKE 'public.%' THEN EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated',signature); END IF;
 END LOOP;
END $owners$;

REVOKE CREATE ON SCHEMA app_private,public FROM contratpro_rental_writer;

DO $acl$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_class c,
  LATERAL pg_catalog.aclexplode(COALESCE(c.relacl,pg_catalog.acldefault('r',c.relowner))) a
  WHERE c.oid IN('app_private.rental_drivers'::regclass,'app_private.rental_document_versions'::regclass)
   AND (NOT c.relrowsecurity OR NOT c.relforcerowsecurity OR c.relowner<>'postgres'::regrole
    OR (a.grantee<>c.relowner AND NOT(a.grantee='contratpro_rental_writer'::regrole AND NOT a.is_grantable
      AND (a.privilege_type IN('SELECT','INSERT') OR (c.oid='app_private.rental_drivers'::regclass AND a.privilege_type='UPDATE'))))))
 OR EXISTS(SELECT 1 FROM pg_catalog.pg_proc p,
  LATERAL pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
  WHERE p.oid IN('app_private.rental_mvp_guard()'::regprocedure,'app_private.rental_vehicle_archive_lock()'::regprocedure,
   'app_private.rental_document_capture()'::regprocedure,'app_private.rental_driver_payload(uuid,uuid)'::regprocedure,
   'public.contratpro_rental_capabilities(uuid)'::regprocedure,'public.contratpro_rental_detail_v2(uuid,uuid)'::regprocedure,
   'public.contratpro_rental_document(uuid,uuid)'::regprocedure,'public.contratpro_rental_set_driver(uuid,uuid,integer,uuid,uuid)'::regprocedure,
   'public.contratpro_rental_choices(uuid,text,text,integer)'::regprocedure)
   AND (p.proowner<>'contratpro_rental_writer'::regrole OR (a.grantee<>p.proowner AND NOT(p.pronamespace='public'::regnamespace
    AND a.grantee='authenticated'::regrole AND a.privilege_type='EXECUTE' AND NOT a.is_grantable))))
 THEN RAISE EXCEPTION 'Rental MVP ACL mismatch'; END IF;
END $acl$;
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
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.rental_drivers'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.rental_document_versions'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.rental_drivers'::regclass AND relrowsecurity) THEN RAISE EXCEPTION 'D2 declared RLS invariant missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.rental_drivers'::regclass AND relforcerowsecurity) THEN RAISE EXCEPTION 'D2 declared RLS invariant missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.rental_document_versions'::regclass AND relrowsecurity) THEN RAISE EXCEPTION 'D2 declared RLS invariant missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.rental_document_versions'::regclass AND relforcerowsecurity) THEN RAISE EXCEPTION 'D2 declared RLS invariant missing';END IF;
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace,
 LATERAL pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
 WHERE (n.nspname||'.'||p.proname)=ANY(ARRAY['app_private.rental_mvp_guard','app_private.rental_vehicle_archive_lock','app_private.rental_document_capture','app_private.rental_driver_payload','public.contratpro_rental_capabilities','public.contratpro_rental_detail_v2','public.contratpro_rental_document','public.contratpro_rental_set_driver','public.contratpro_rental_choices']::text[]) AND p.prosecdef AND a.grantee=0 AND a.privilege_type='EXECUTE') THEN RAISE EXCEPTION 'D2 definer PUBLIC execute leak';END IF;
END $d2_objects_post$;

DO $d2_security_post$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=ANY(ARRAY['contratpro_rental_writer']::text[])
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
INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261122001500');
DO $d2_post$ BEGIN
 IF ARRAY(SELECT version FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500']::text[]
 THEN RAISE EXCEPTION 'D2 final history mismatch';END IF;
END $d2_post$;
COMMIT;
