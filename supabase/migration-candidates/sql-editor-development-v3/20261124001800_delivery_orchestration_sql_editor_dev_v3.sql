-- SQL EDITOR DEVELOPMENT ADAPTER V3. OWNER MANUAL CONTINUATION ONLY AFTER CHECKPOINT.
-- Original source comments below retain their historical meaning; see the new decision/manifest.
-- Source: supabase/migration-drafts/20261124001800_delivery_orchestration.sql; raw SHA256 4eb74ced7309cd2398c5d81241f7871f33c25a85a3523e99740441af73219cbe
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
SET LOCAL contratpro.managed_version='0018';

DO $managed_predecessor$ DECLARE name text;BEGIN FOREACH name IN ARRAY ARRAY['tenancy.rental_contracts','app_private.rental_numbers','app_private.rental_creation_receipts','app_private.rental_confirmation_receipts','app_private.rental_drivers','app_private.rental_document_versions','app_private.document_renderer_key','app_private.contract_templates','app_private.contract_template_versions','app_private.contract_objects','app_private.contract_generation_jobs','app_private.contract_artifacts','app_private.rental_template_selections','app_private.signing_gateway_key','app_private.signing_sessions','app_private.signing_invitations','app_private.signing_events','app_private.signing_receipts','app_private.signing_objects','app_private.signing_rate','app_private.signing_provider_operations','app_private.signing_provider_inbox'] LOOP IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(name) AND relowner='postgres'::regrole AND relkind='r') THEN RAISE EXCEPTION 'Managed cumulative predecessor relation missing/owner drift';END IF;END LOOP;END $managed_predecessor$;
DO $managed_functions$ DECLARE name text;BEGIN FOREACH name IN ARRAY ARRAY['app_private.rental_member','app_private.rental_receipt_immutable','app_private.rental_history_guard','app_private.rental_price','app_private.rental_input','app_private.rental_number','app_private.rental_lock','app_private.rental_available','public.contratpro_rental_create','public.contratpro_rental_detail','public.contratpro_rental_list','app_private.rental_change','public.contratpro_rental_update_draft','public.contratpro_rental_confirm','public.contratpro_rental_start','public.contratpro_rental_complete','public.contratpro_rental_cancel','public.contratpro_rental_extend','app_private.vehicle_allowed','app_private.vehicle_payload','app_private.normalize_vehicle','app_private.valid_vehicle','app_private.vehicle_guard','public.contratpro_vehicles_permissions','public.contratpro_vehicles_search','public.contratpro_vehicles_list','public.contratpro_vehicle_detail','public.contratpro_vehicle_create','public.contratpro_vehicle_update','public.contratpro_vehicle_archive','app_private.rental_mvp_guard','app_private.rental_vehicle_archive_lock','app_private.rental_document_capture','app_private.rental_driver_payload','public.contratpro_rental_capabilities','public.contratpro_rental_detail_v2','public.contratpro_rental_document','public.contratpro_rental_set_driver','public.contratpro_rental_choices','app_private.document_renderer_mac','public.contratpro_documents','public.contratpro_document_object_access','public.contratpro_document_cleanup_access','app_private.signing_binding_immutable','app_private.signing_mac','app_private.signing_allowed','app_private.signing_view','app_private.signing_event','app_private.signing_transition','app_private.signing_command','public.contratpro_signing_agency','public.contratpro_signing_public','public.contratpro_signing_object_access','app_private.signing_supersede'] LOOP IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname||'.'||p.proname=name) THEN RAISE EXCEPTION 'Managed cumulative predecessor routine missing';END IF;END LOOP;END $managed_functions$;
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
 IF ARRAY(SELECT version FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700']::text[]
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
 IF wanted::text<>ALL(ARRAY['contratpro_rental_writer','contratpro_delivery_worker']::text[]) THEN RAISE EXCEPTION 'D2 role outside manifest';END IF;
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

CREATE ROLE contratpro_delivery_worker NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT NOCREATEROLE NOCREATEDB NOREPLICATION;

SELECT pg_temp.d2_authorize('contratpro_delivery_worker'::name);

GRANT USAGE ON SCHEMA app_private,tenancy,public TO contratpro_delivery_worker;

INSERT INTO tenancy.permissions(key,description) VALUES('contracts.deliver','Manage contract delivery and recipient access');

CREATE TABLE app_private.delivery_gateway_key(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),secret text NOT NULL CHECK(secret~'^[a-f0-9]{64}$'));

CREATE TABLE app_private.delivery_events(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),agency_id uuid NOT NULL,session_id uuid NOT NULL,event_key text NOT NULL,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN('pending','processing','materialized','failed')),lease uuid,lease_until timestamptz,attempts integer NOT NULL DEFAULT 0,error_code text,expires_at timestamptz NOT NULL DEFAULT clock_timestamp()+interval '7 days',
 UNIQUE(agency_id,event_key),FOREIGN KEY(agency_id,session_id) REFERENCES app_private.signing_sessions(agency_id,id));

CREATE TABLE app_private.delivery_downloads(agency_id uuid NOT NULL,session_id uuid NOT NULL,id uuid NOT NULL,token_hash text NOT NULL UNIQUE CHECK(token_hash~'^[a-f0-9]{64}$'),
 checksum text NOT NULL,client_id uuid NOT NULL,expires_at timestamptz NOT NULL,revoked boolean NOT NULL DEFAULT false,PRIMARY KEY(agency_id,id),FOREIGN KEY(agency_id,session_id) REFERENCES app_private.signing_sessions(agency_id,id));

CREATE TABLE app_private.delivery_jobs(id uuid PRIMARY KEY,agency_id uuid NOT NULL,session_id uuid NOT NULL,event_key text NOT NULL,purpose text NOT NULL CHECK(purpose IN('invitation','verification-code','reminder','final-document','agency-notification')),
 channel text NOT NULL CHECK(channel IN('email','manual-whatsapp','manual-out-of-band')),state text NOT NULL DEFAULT 'queued' CHECK(state IN('queued','processing','accepted','delivered','failed','bounced','cancelled','uncertain')),
 token_hash text,grant_id uuid,checksum text NOT NULL,intent_hash text NOT NULL,attempts integer NOT NULL DEFAULT 0,not_before timestamptz NOT NULL DEFAULT clock_timestamp(),expires_at timestamptz NOT NULL,
 lease uuid,lease_until timestamptz,armed_at timestamptz,provider_id text UNIQUE,error_code text,retryable boolean NOT NULL DEFAULT false,obsolete boolean NOT NULL DEFAULT false,
 manual_status text NOT NULL DEFAULT 'not-shared' CHECK(manual_status IN('not-shared','copied-link','copied-message','whatsapp-open-requested','reported-sent')),
 FOREIGN KEY(agency_id,session_id) REFERENCES app_private.signing_sessions(agency_id,id),FOREIGN KEY(agency_id,grant_id) REFERENCES app_private.delivery_downloads(agency_id,id),
 CHECK(purpose<>'verification-code' OR channel<>'email'),UNIQUE(agency_id,event_key,purpose,channel));

CREATE TABLE app_private.delivery_payloads(job_id uuid PRIMARY KEY REFERENCES app_private.delivery_jobs(id),agency_id uuid NOT NULL,envelope jsonb NOT NULL CHECK(pg_column_size(envelope)<65536));

CREATE TABLE app_private.delivery_inbox(event_id text PRIMARY KEY,provider_id text NOT NULL,hash text NOT NULL,state text NOT NULL CHECK(state IN('accepted','delivered','failed','bounced')),at timestamptz NOT NULL,received_at timestamptz NOT NULL DEFAULT clock_timestamp());

CREATE TABLE app_private.delivery_rate(bucket text NOT NULL,window_start timestamptz NOT NULL,count integer NOT NULL,PRIMARY KEY(bucket,window_start));

CREATE INDEX delivery_due ON app_private.delivery_jobs(not_before) WHERE state IN('queued','failed','processing');

CREATE INDEX delivery_inbox_provider ON app_private.delivery_inbox(provider_id,at);

CREATE INDEX delivery_rate_expiry ON app_private.delivery_rate(window_start);

DO $tables$ DECLARE t text;BEGIN
 FOREACH t IN ARRAY ARRAY['delivery_gateway_key','delivery_events','delivery_downloads','delivery_jobs','delivery_payloads','delivery_inbox','delivery_rate'] LOOP
  EXECUTE format('ALTER TABLE app_private.%I ENABLE ROW LEVEL SECURITY',t);EXECUTE format('ALTER TABLE app_private.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON app_private.%I FROM PUBLIC,anon,authenticated,service_role',t);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE ON app_private.%I TO contratpro_rental_writer,contratpro_delivery_worker',t);
  EXECUTE format('CREATE POLICY delivery_worker ON app_private.%I TO contratpro_delivery_worker USING(true) WITH CHECK(true)',t);
  IF t NOT IN('delivery_gateway_key','delivery_inbox','delivery_rate') THEN
   EXECUTE format('CREATE POLICY delivery_agency ON app_private.%I TO contratpro_rental_writer USING(agency_id=nullif(current_setting(''contratpro.signing_agency'',true),'''')::uuid) WITH CHECK(agency_id=nullif(current_setting(''contratpro.signing_agency'',true),'''')::uuid)',t);
  ELSE EXECUTE format('CREATE POLICY delivery_internal ON app_private.%I TO contratpro_rental_writer USING(true) WITH CHECK(true)',t);END IF;
 END LOOP;END $tables$;

REVOKE INSERT,UPDATE ON app_private.delivery_gateway_key FROM contratpro_rental_writer,contratpro_delivery_worker;

REVOKE INSERT,UPDATE ON app_private.delivery_inbox FROM contratpro_rental_writer;

REVOKE UPDATE ON app_private.delivery_inbox FROM contratpro_delivery_worker;

GRANT DELETE ON app_private.delivery_payloads,app_private.delivery_rate TO contratpro_rental_writer,contratpro_delivery_worker;

CREATE TRIGGER delivery_inbox_immutable BEFORE UPDATE OR DELETE ON app_private.delivery_inbox FOR EACH ROW EXECUTE FUNCTION app_private.rental_receipt_immutable();

REVOKE UPDATE ON app_private.delivery_payloads FROM contratpro_rental_writer,contratpro_delivery_worker;

CREATE FUNCTION app_private.delivery_binding_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Immutable delivery history' USING ERRCODE='42501';END IF;
 IF TG_TABLE_NAME='delivery_downloads' THEN
  IF ROW(NEW.agency_id,NEW.session_id,NEW.id,NEW.token_hash,NEW.checksum,NEW.client_id,NEW.expires_at) IS DISTINCT FROM ROW(OLD.agency_id,OLD.session_id,OLD.id,OLD.token_hash,OLD.checksum,OLD.client_id,OLD.expires_at) OR (OLD.revoked AND NOT NEW.revoked) THEN RAISE EXCEPTION 'Immutable download binding' USING ERRCODE='42501';END IF;
 ELSE
  IF ROW(NEW.agency_id,NEW.session_id,NEW.id,NEW.event_key,NEW.purpose,NEW.channel,NEW.token_hash,NEW.grant_id,NEW.checksum,NEW.intent_hash,NEW.expires_at) IS DISTINCT FROM ROW(OLD.agency_id,OLD.session_id,OLD.id,OLD.event_key,OLD.purpose,OLD.channel,OLD.token_hash,OLD.grant_id,OLD.checksum,OLD.intent_hash,OLD.expires_at) OR (OLD.provider_id IS NOT NULL AND NEW.provider_id IS DISTINCT FROM OLD.provider_id) OR (OLD.obsolete AND NOT NEW.obsolete) THEN RAISE EXCEPTION 'Immutable delivery binding' USING ERRCODE='42501';END IF;
 END IF;RETURN NEW;END $f$;

CREATE TRIGGER delivery_job_binding BEFORE UPDATE OR DELETE ON app_private.delivery_jobs FOR EACH ROW EXECUTE FUNCTION app_private.delivery_binding_guard();

CREATE TRIGGER delivery_grant_binding BEFORE UPDATE OR DELETE ON app_private.delivery_downloads FOR EACH ROW EXECUTE FUNCTION app_private.delivery_binding_guard();

GRANT SELECT ON app_private.signing_sessions,app_private.signing_invitations,app_private.rental_document_versions,app_private.signing_events TO contratpro_delivery_worker;

GRANT SELECT(agency_id,session_id,request_id,input,action) ON app_private.signing_receipts TO contratpro_delivery_worker;

GRANT UPDATE(id) ON app_private.signing_sessions TO contratpro_delivery_worker;

GRANT INSERT ON app_private.signing_events TO contratpro_delivery_worker;

CREATE POLICY delivery_signing_read ON app_private.signing_sessions TO contratpro_delivery_worker USING(agency_id=nullif(current_setting('contratpro.signing_agency',true),'')::uuid) WITH CHECK(agency_id=nullif(current_setting('contratpro.signing_agency',true),'')::uuid);

CREATE POLICY delivery_invitation_read ON app_private.signing_invitations FOR SELECT TO contratpro_delivery_worker USING(agency_id=nullif(current_setting('contratpro.signing_agency',true),'')::uuid);

CREATE POLICY delivery_invitation_reference ON app_private.signing_receipts FOR SELECT TO contratpro_delivery_worker USING(agency_id=nullif(current_setting('contratpro.signing_agency',true),'')::uuid);

CREATE POLICY delivery_snapshot_read ON app_private.rental_document_versions FOR SELECT TO contratpro_delivery_worker USING(agency_id=nullif(current_setting('contratpro.signing_agency',true),'')::uuid);

CREATE POLICY delivery_evidence ON app_private.signing_events TO contratpro_delivery_worker USING(agency_id=nullif(current_setting('contratpro.signing_agency',true),'')::uuid) WITH CHECK(agency_id=nullif(current_setting('contratpro.signing_agency',true),'')::uuid);

GRANT EXECUTE ON FUNCTION app_private.signing_event(uuid,uuid,text,jsonb) TO contratpro_delivery_worker;

CREATE FUNCTION app_private.delivery_mac(message text) RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE secret_hex text;k bytea;a bytea;b bytea;i integer;BEGIN
 SELECT secret INTO secret_hex FROM app_private.delivery_gateway_key WHERE singleton;IF secret_hex IS NULL THEN RAISE EXCEPTION 'Delivery unavailable' USING ERRCODE='55000';END IF;
 k:=decode(secret_hex||repeat('00',32),'hex');a:=k;b:=k;FOR i IN 0..63 LOOP a:=set_byte(a,i,get_byte(k,i)#54);b:=set_byte(b,i,get_byte(k,i)#92);END LOOP;
 RETURN encode(sha256(b||sha256(a||convert_to(message,'UTF8'))),'hex');END $f$;

CREATE FUNCTION app_private.delivery_allowed(aid uuid) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE actor uuid;BEGIN actor:=app_private.rental_member(aid);
 IF NOT EXISTS(SELECT 1 FROM tenancy.membership_roles mr JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id WHERE mr.agency_id=aid AND mr.membership_id=actor AND rp.permission_key='contracts.deliver') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;RETURN actor;END $f$;

CREATE FUNCTION app_private.delivery_view(j app_private.delivery_jobs) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $f$
 SELECT jsonb_build_object('id',j.id,'agencyId',j.agency_id,'sessionId',j.session_id,'purpose',j.purpose,'channel',j.channel,'state',j.state,'attempts',j.attempts,'notBefore',j.not_before,'expiresAt',j.expires_at,'providerId',j.provider_id,'errorCode',j.error_code,'manualStatus',j.manual_status,'retryable',j.retryable,'obsolete',j.obsolete)
$f$;

CREATE FUNCTION app_private.delivery_context(aid uuid,sid uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE s app_private.signing_sessions;inv app_private.signing_invitations;parties jsonb;doc jsonb;ref uuid;ev app_private.delivery_events;BEGIN
 SELECT * INTO STRICT s FROM app_private.signing_sessions WHERE agency_id=aid AND id=sid;
 SELECT payload INTO doc FROM app_private.rental_document_versions WHERE agency_id=aid AND contract_id=s.rental_id AND version=(s.original->>'rentalVersion')::integer;parties:=doc->'parties';
 SELECT * INTO inv FROM app_private.signing_invitations WHERE agency_id=aid AND session_id=sid AND NOT revoked AND NOT consumed AND failures<5 AND expires_at>clock_timestamp() ORDER BY expires_at DESC LIMIT 1;
 IF inv.token_hash IS NOT NULL THEN SELECT request_id INTO ref FROM app_private.signing_receipts WHERE agency_id=aid AND session_id=sid AND input->>'tokenHash'=inv.token_hash AND action IN('invite','renew') LIMIT 1;END IF;
 SELECT * INTO ev FROM app_private.delivery_events WHERE agency_id=aid AND session_id=sid AND event_key='completed:'||sid::text;
 RETURN jsonb_build_object('agencyId',aid,'sessionId',sid,'rentalId',s.rental_id,'state',s.state,'locale',s.locale,'agencyName',parties->'agency'->>'name','agencyEmail',COALESCE(parties->'agency'->>'email',''),'clientEmail',COALESCE(parties->'primaryDriver'->>'email',''),'clientPhone',COALESCE(parties->'primaryDriver'->>'phone',''),'reference',doc->>'number','originalChecksum',s.original->>'checksum',
 'invitation',CASE WHEN inv.token_hash IS NULL THEN NULL ELSE jsonb_build_object('hash',inv.token_hash,'requestId',ref,'expiresAt',inv.expires_at) END,'final',s.final,'eventId',ev.id,'eventExpiresAt',ev.expires_at);
END $f$;

CREATE FUNCTION app_private.delivery_valid(j app_private.delivery_jobs) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE s app_private.signing_sessions;BEGIN
 SELECT * INTO s FROM app_private.signing_sessions WHERE agency_id=j.agency_id AND id=j.session_id;
 IF j.obsolete OR j.expires_at<=clock_timestamp() THEN RETURN false;END IF;
 IF j.purpose IN('invitation','verification-code','reminder') THEN RETURN s.state='awaiting_client' AND s.expires_at>clock_timestamp() AND s.original->>'checksum'=j.checksum AND EXISTS(SELECT 1 FROM app_private.signing_invitations WHERE agency_id=j.agency_id AND session_id=j.session_id AND token_hash=j.token_hash AND NOT revoked AND NOT consumed AND failures<5 AND expires_at>clock_timestamp() AND expires_at>=j.expires_at);END IF;
 RETURN s.state='completed' AND s.final->>'checksum'=j.checksum AND (j.purpose='agency-notification' OR EXISTS(SELECT 1 FROM app_private.delivery_downloads WHERE agency_id=j.agency_id AND session_id=j.session_id AND client_id=s.client_id AND id=j.grant_id AND NOT revoked AND expires_at>clock_timestamp() AND expires_at>=j.expires_at AND checksum=j.checksum));
END $f$;

CREATE FUNCTION app_private.delivery_observe(jid uuid,target text,event_ref text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE j app_private.delivery_jobs;rank_old integer;rank_new integer;BEGIN
 SELECT * INTO j FROM app_private.delivery_jobs WHERE id=jid FOR UPDATE;
 rank_old:=CASE j.state WHEN 'accepted' THEN 1 WHEN 'delivered' THEN 2 WHEN 'failed' THEN 3 WHEN 'bounced' THEN 4 ELSE 0 END;
 rank_new:=CASE target WHEN 'accepted' THEN 1 WHEN 'delivered' THEN 2 WHEN 'failed' THEN 3 WHEN 'bounced' THEN 4 ELSE 0 END;
 IF rank_new>=rank_old AND j.state<>'cancelled' THEN UPDATE app_private.delivery_jobs SET state=target,retryable=false,error_code=CASE WHEN target IN('failed','bounced') THEN 'provider-'||target ELSE NULL END WHERE id=jid;END IF;
 PERFORM app_private.signing_event(j.agency_id,j.session_id,'delivery-provider-observation',jsonb_build_object('jobId',j.id,'state',target,'eventRef',event_ref));
END $f$;

CREATE FUNCTION app_private.delivery_command(aid uuid,actor uuid,action text,p jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE s app_private.signing_sessions;j app_private.delivery_jobs;g app_private.delivery_downloads;ev app_private.delivery_events;v jsonb;item jsonb;result jsonb;payload jsonb;x record;sid uuid;jid uuid;n integer;finger text;request_state text;
BEGIN
 IF jsonb_typeof(p)<>'object' OR pg_column_size(p)>250000 THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
 IF action='claim-event' THEN
  UPDATE app_private.delivery_events SET state='failed',error_code='materialization-retry-exhausted' WHERE state='processing' AND lease_until<clock_timestamp() AND attempts>=5;
  SELECT * INTO ev FROM app_private.delivery_events WHERE expires_at>clock_timestamp() AND attempts<5 AND (state='pending' OR state='processing' AND lease_until<clock_timestamp()) ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 1;
  IF ev.id IS NULL THEN RETURN 'null';END IF;
  UPDATE app_private.delivery_events SET state='processing',lease=gen_random_uuid(),lease_until=clock_timestamp()+interval '2 minutes',attempts=attempts+1 WHERE id=ev.id RETURNING * INTO ev;
  PERFORM set_config('contratpro.signing_agency',ev.agency_id::text,true);
  RETURN jsonb_build_object('id',ev.id,'lease',ev.lease,'context',app_private.delivery_context(ev.agency_id,ev.session_id));
 END IF;
 IF action='claim' THEN
  FOR x IN SELECT id,agency_id,session_id FROM app_private.delivery_jobs WHERE channel='email' AND ((state='queued' OR state='failed' AND retryable AND attempts<5) AND not_before<=clock_timestamp() OR state='processing' AND lease_until<clock_timestamp()) ORDER BY not_before,id LIMIT 30 LOOP
   PERFORM set_config('contratpro.signing_agency',x.agency_id::text,true);
   PERFORM 1 FROM app_private.signing_sessions WHERE agency_id=x.agency_id AND id=x.session_id FOR UPDATE SKIP LOCKED;IF NOT FOUND THEN CONTINUE;END IF;
   SELECT * INTO j FROM app_private.delivery_jobs WHERE id=x.id AND (((state='queued' OR state='failed' AND retryable AND attempts<5) AND not_before<=clock_timestamp()) OR state='processing' AND lease_until<clock_timestamp()) FOR UPDATE SKIP LOCKED;IF j.id IS NULL THEN CONTINUE;END IF;
   IF j.state='processing' AND j.armed_at IS NOT NULL THEN UPDATE app_private.delivery_jobs SET state='uncertain',retryable=false,error_code='lease-expired-after-dispatch' WHERE id=j.id;
    PERFORM app_private.signing_event(j.agency_id,j.session_id,'delivery-uncertain',jsonb_build_object('jobId',j.id,'reason','expired-dispatch-lease'));CONTINUE;END IF;
   IF NOT app_private.delivery_valid(j) OR j.attempts>=5 THEN UPDATE app_private.delivery_jobs SET state=CASE WHEN attempts>=5 THEN 'failed' ELSE 'cancelled' END,retryable=false,error_code='expired-or-exhausted' WHERE id=j.id;DELETE FROM app_private.delivery_payloads WHERE job_id=j.id;CONTINUE;END IF;
   UPDATE app_private.delivery_jobs SET state='processing',lease=gen_random_uuid(),lease_until=clock_timestamp()+interval '2 minutes',armed_at=NULL,attempts=attempts+1 WHERE id=j.id RETURNING * INTO j;
   SELECT envelope INTO payload FROM app_private.delivery_payloads WHERE job_id=j.id;
   RETURN jsonb_build_object('job',app_private.delivery_view(j),'lease',j.lease,'envelope',payload);
  END LOOP;RETURN 'null';
 END IF;
 IF action='webhook' THEN
  SELECT hash INTO finger FROM app_private.delivery_inbox WHERE event_id=p->>'eventId';
  IF finger IS NOT NULL THEN IF finger<>p->>'hash' THEN RAISE EXCEPTION 'Conflicting event' USING ERRCODE='40001';END IF;RETURN '{"duplicate":true}';END IF;
  IF p->>'state' NOT IN('accepted','delivered','failed','bounced') OR p->>'hash' !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
  INSERT INTO app_private.delivery_inbox(event_id,provider_id,hash,state,at) VALUES(p->>'eventId',p->>'providerId',p->>'hash',p->>'state',(p->>'at')::timestamptz);
  SELECT * INTO j FROM app_private.delivery_jobs WHERE provider_id=p->>'providerId';
  IF j.id IS NOT NULL THEN PERFORM set_config('contratpro.signing_agency',j.agency_id::text,true);PERFORM 1 FROM app_private.signing_sessions WHERE agency_id=j.agency_id AND id=j.session_id FOR UPDATE;
   PERFORM app_private.delivery_observe(j.id,p->>'state',p->>'eventId');END IF;RETURN '{"admitted":true}';
 END IF;
 IF action='download' THEN
  INSERT INTO app_private.delivery_rate VALUES('download-global',date_trunc('minute',clock_timestamp()),1) ON CONFLICT(bucket,window_start) DO UPDATE SET count=delivery_rate.count+1 RETURNING count INTO n;
  IF n>300 THEN RETURN '{"denied":"rate-limited"}';END IF;
  SELECT * INTO g FROM app_private.delivery_downloads WHERE token_hash=p->>'tokenHash' AND NOT revoked AND expires_at>clock_timestamp();IF g.id IS NULL THEN RETURN '{"denied":"not-found"}';END IF;
  PERFORM set_config('contratpro.signing_agency',g.agency_id::text,true);SELECT * INTO s FROM app_private.signing_sessions WHERE agency_id=g.agency_id AND id=g.session_id;
  INSERT INTO app_private.delivery_rate VALUES(p->>'tokenHash',date_trunc('minute',clock_timestamp()),1) ON CONFLICT(bucket,window_start) DO UPDATE SET count=delivery_rate.count+1 RETURNING count INTO n;
  IF n>30 THEN RETURN '{"denied":"rate-limited"}';END IF;
  IF s.state<>'completed' OR s.final->>'checksum' IS DISTINCT FROM g.checksum OR s.client_id<>g.client_id THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
  RETURN s.final;
 END IF;
 IF action='purge-expired' THEN
  DELETE FROM app_private.delivery_payloads WHERE job_id IN(SELECT q.id FROM app_private.delivery_jobs q JOIN app_private.delivery_payloads d ON d.job_id=q.id WHERE q.expires_at<=clock_timestamp() OR q.state IN('delivered','bounced','cancelled') LIMIT 1000);RETURN 'true';
 END IF;
 IF action='dashboard' THEN
  IF COALESCE((p->>'page')::integer,0) NOT BETWEEN 1 AND 10000 OR COALESCE(p->>'filter','') NOT IN('all','queued','processing','accepted','delivered','failed','bounced','cancelled','uncertain') THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
  PERFORM set_config('contratpro.signing_agency',aid::text,true);
  RETURN jsonb_build_object('items',(SELECT COALESCE(jsonb_agg(v),'[]'::jsonb) FROM (SELECT app_private.delivery_view(q)||jsonb_build_object('rentalId',s.rental_id) AS v FROM app_private.delivery_jobs q JOIN app_private.signing_sessions s ON s.agency_id=q.agency_id AND s.id=q.session_id WHERE q.agency_id=aid AND (p->>'filter'='all' OR q.state=p->>'filter') ORDER BY q.not_before DESC,q.id LIMIT 20 OFFSET ((p->>'page')::integer-1)*20) page),
   'total',(SELECT count(*) FROM app_private.delivery_jobs WHERE agency_id=aid AND (p->>'filter'='all' OR state=p->>'filter')));
 END IF;
 IF p ? 'jobId' THEN
  SELECT * INTO j FROM app_private.delivery_jobs WHERE id=(p->>'jobId')::uuid AND (aid IS NULL OR agency_id=aid);IF j.id IS NULL THEN RAISE EXCEPTION 'Missing' USING ERRCODE='P0002';END IF;aid:=j.agency_id;sid:=j.session_id;
 ELSE sid:=(p->>'sessionId')::uuid;END IF;
 PERFORM set_config('contratpro.signing_agency',aid::text,true);
 SELECT * INTO s FROM app_private.signing_sessions WHERE agency_id=aid AND id=sid FOR UPDATE;IF s.id IS NULL THEN RAISE EXCEPTION 'Missing' USING ERRCODE='P0002';END IF;
 IF j.id IS NOT NULL THEN SELECT * INTO j FROM app_private.delivery_jobs WHERE id=j.id FOR UPDATE;END IF;
 IF action='context' THEN RETURN app_private.delivery_context(aid,sid);END IF;
 IF action='list' THEN
  SELECT COALESCE(jsonb_agg(app_private.delivery_view(d) ORDER BY d.not_before,d.id),'[]'::jsonb) INTO result FROM app_private.delivery_jobs d WHERE agency_id=aid AND session_id=sid;
  RETURN jsonb_build_object('jobs',result,'events',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',id,'state',state,'errorCode',error_code)),'[]'::jsonb) FROM app_private.delivery_events WHERE agency_id=aid AND session_id=sid),
    'downloads',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',id,'expiresAt',expires_at,'revoked',revoked)),'[]'::jsonb) FROM app_private.delivery_downloads WHERE agency_id=aid AND session_id=sid));
 ELSIF action='prepare-final' THEN
  IF s.state<>'completed' OR s.final IS NULL OR p->>'tokenHash' !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
  SELECT * INTO g FROM app_private.delivery_downloads WHERE agency_id=aid AND id=(p->>'grantId')::uuid;
  IF g.id IS NULL THEN
   INSERT INTO app_private.delivery_downloads VALUES(aid,sid,(p->>'grantId')::uuid,p->>'tokenHash',s.final->>'checksum',s.client_id,clock_timestamp()+interval '48 hours',false) RETURNING * INTO g;
   PERFORM app_private.signing_event(aid,sid,'download-access-created',jsonb_build_object('grantId',g.id,'expiresAt',g.expires_at,'actor',actor));
  END IF;
  IF g.session_id<>sid OR g.token_hash IS DISTINCT FROM p->>'tokenHash' OR g.revoked OR g.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
  RETURN jsonb_build_object('id',g.id,'expiresAt',g.expires_at,'checksum',g.checksum);
 ELSIF action='queue' THEN
  IF jsonb_typeof(p->'jobs')<>'array' OR jsonb_array_length(p->'jobs') NOT BETWEEN 1 AND 3 THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
  IF EXISTS(SELECT 1 FROM jsonb_array_elements(p->'jobs') a JOIN jsonb_array_elements(p->'jobs') b ON a->>'purpose'='verification-code' AND b->>'purpose' IN('invitation','reminder') WHERE a->>'channel'=b->>'channel') THEN RAISE EXCEPTION 'Separate channels required' USING ERRCODE='22023';END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(p->'jobs') LOOP
   IF item->>'purpose' IN('invitation','reminder','verification-code') AND EXISTS(SELECT 1 FROM app_private.delivery_jobs WHERE agency_id=aid AND token_hash=item->>'tokenHash' AND channel=item->>'channel' AND
    ((purpose='verification-code' AND item->>'purpose' IN('invitation','reminder')) OR (purpose IN('invitation','reminder') AND item->>'purpose'='verification-code'))) THEN RAISE EXCEPTION 'Separate channels required' USING ERRCODE='22023';END IF;
   IF item->>'purpose' IN('invitation','reminder') AND EXISTS(SELECT 1 FROM app_private.delivery_jobs WHERE agency_id=aid AND token_hash=item->>'tokenHash' AND purpose='invitation' AND channel<>item->>'channel') THEN RAISE EXCEPTION 'Renew before changing channels' USING ERRCODE='40001';END IF;
   IF item->>'purpose'='verification-code' AND EXISTS(SELECT 1 FROM app_private.delivery_jobs WHERE agency_id=aid AND token_hash=item->>'tokenHash' AND purpose='verification-code' AND channel<>item->>'channel') THEN RAISE EXCEPTION 'Renew before changing channels' USING ERRCODE='40001';END IF;
   jid:=(item->>'id')::uuid;SELECT * INTO j FROM app_private.delivery_jobs WHERE id=jid;
   IF j.id IS NOT NULL THEN IF j.agency_id<>aid OR j.session_id<>sid OR j.intent_hash IS DISTINCT FROM item->>'intentHash' THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;CONTINUE;END IF;
   SELECT count(*) INTO n FROM app_private.delivery_jobs WHERE agency_id=aid AND not_before>clock_timestamp()-interval '1 hour';IF n>=100 THEN RAISE EXCEPTION 'Queue rate exceeded' USING ERRCODE='22023';END IF;
   IF item->>'purpose'='reminder' AND (SELECT count(*) FROM app_private.delivery_jobs WHERE agency_id=aid AND token_hash=item->>'tokenHash' AND purpose='reminder')>=3 THEN RAISE EXCEPTION 'Reminder limit' USING ERRCODE='22023';END IF;
   IF (item->'envelope'->>'expiresAt')::timestamptz IS DISTINCT FROM (item->>'expiresAt')::timestamptz OR item->>'intentHash' !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
   INSERT INTO app_private.delivery_jobs(id,agency_id,session_id,event_key,purpose,channel,token_hash,grant_id,checksum,intent_hash,not_before,expires_at)
    VALUES(jid,aid,sid,item->>'eventKey',item->>'purpose',item->>'channel',item->>'tokenHash',(item->>'grantId')::uuid,item->>'checksum',item->>'intentHash',clock_timestamp()+make_interval(mins=>LEAST(1080,GREATEST(0,COALESCE((item->>'delayMinutes')::integer,0)))),(item->>'expiresAt')::timestamptz) RETURNING * INTO j;
   IF NOT app_private.delivery_valid(j) THEN RAISE EXCEPTION 'Expired or obsolete' USING ERRCODE='22023';END IF;
   INSERT INTO app_private.delivery_payloads VALUES(jid,aid,item->'envelope');
   PERFORM app_private.signing_event(aid,sid,'delivery-queued',jsonb_build_object('jobId',jid,'purpose',j.purpose,'channel',j.channel,'actor',actor));
  END LOOP;RETURN app_private.delivery_command(aid,actor,'list',jsonb_build_object('sessionId',sid));
 ELSIF action='materialize-done' OR action='materialize-failed' THEN
  UPDATE app_private.delivery_events SET state=CASE action WHEN 'materialize-done' THEN 'materialized' ELSE 'failed' END,error_code=CASE action WHEN 'materialize-failed' THEN 'recipient-or-payload-unavailable' ELSE NULL END WHERE id=(p->>'eventId')::uuid AND agency_id=aid AND lease=(p->>'lease')::uuid AND state='processing';IF NOT FOUND THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;RETURN 'true';
 ELSIF action='revoke' THEN
  UPDATE app_private.delivery_downloads SET revoked=true WHERE agency_id=aid AND session_id=sid AND id=(p->>'grantId')::uuid;
  PERFORM app_private.signing_event(aid,sid,'download-access-revoked',jsonb_build_object('grantId',p->>'grantId','actor',actor));RETURN 'true';
 ELSIF action='manual' OR action='material' THEN
  IF j.channel='email' OR NOT app_private.delivery_valid(j) THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
  IF action='material' THEN SELECT envelope INTO payload FROM app_private.delivery_payloads WHERE job_id=j.id;RETURN jsonb_build_object('job',app_private.delivery_view(j),'envelope',payload);END IF;
  IF p->>'observed' NOT IN('copied-link','copied-message','whatsapp-open-requested','reported-sent') OR (p->>'observed'='whatsapp-open-requested' AND j.channel<>'manual-whatsapp') OR (p->>'observed'='copied-link' AND j.purpose='verification-code') THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
  UPDATE app_private.delivery_jobs SET manual_status=p->>'observed' WHERE id=j.id;
  PERFORM app_private.signing_event(aid,sid,'manual-sharing-action',jsonb_build_object('jobId',j.id,'observed',p->>'observed','actor',actor,'deliveryConfirmed',false));
 ELSIF action='cancel' THEN
  UPDATE app_private.delivery_jobs SET obsolete=true,state=CASE WHEN armed_at IS NOT NULL AND state='processing' THEN 'uncertain' WHEN state IN('queued','failed','processing') THEN 'cancelled' ELSE state END,retryable=false WHERE id=j.id;
 ELSIF action='retry' THEN
  IF j.state<>'failed' OR NOT j.retryable OR j.attempts>=5 OR j.provider_id IS NOT NULL OR j.not_before>clock_timestamp() OR NOT app_private.delivery_valid(j) THEN RAISE EXCEPTION 'Unsafe retry' USING ERRCODE='40001';END IF;
  UPDATE app_private.delivery_jobs SET state='queued' WHERE id=j.id;
 ELSIF action='reconcile-context' THEN RETURN app_private.delivery_view(j);
 ELSIF action='reconciled' THEN
  IF j.provider_id IS NULL OR p->>'state' NOT IN('accepted','delivered','failed','bounced') THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
  PERFORM app_private.delivery_observe(j.id,p->>'state','reconciliation');
 ELSIF action='arm' THEN
  IF j.state<>'processing' OR j.lease IS DISTINCT FROM (p->>'lease')::uuid OR j.lease_until<=clock_timestamp() OR j.armed_at IS NOT NULL OR NOT app_private.delivery_valid(j) THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
  UPDATE app_private.delivery_jobs SET armed_at=clock_timestamp() WHERE id=j.id;
 ELSIF action='result' THEN
  IF j.lease IS DISTINCT FROM (p->>'lease')::uuid OR j.armed_at IS NULL OR j.state NOT IN('processing','uncertain') THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
  request_state:=p->>'state';IF request_state NOT IN('accepted','failed','uncertain') THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
  UPDATE app_private.delivery_jobs SET state=request_state,provider_id=CASE WHEN request_state='accepted' THEN p->>'providerId' ELSE provider_id END,retryable=request_state='failed' AND p->>'errorCode'='rate-limit' AND attempts<5 AND NOT obsolete,
   error_code=CASE WHEN request_state='failed' THEN CASE WHEN p->>'errorCode'='rate-limit' THEN 'rate-limit' ELSE 'rejected' END WHEN request_state='uncertain' THEN 'transport-unknown' ELSE NULL END,
   not_before=clock_timestamp()+make_interval(secs=>LEAST(3600,30*power(2,LEAST(attempts,7)))::integer) WHERE id=j.id RETURNING * INTO j;
  PERFORM app_private.signing_event(aid,sid,'delivery-result',jsonb_build_object('jobId',j.id,'state',j.state,'providerId',j.provider_id));
  IF j.provider_id IS NOT NULL THEN FOR x IN SELECT * FROM app_private.delivery_inbox WHERE provider_id=j.provider_id ORDER BY at,event_id LOOP PERFORM app_private.delivery_observe(j.id,x.state,x.event_id);END LOOP;END IF;
 ELSIF action='purge' THEN
  DELETE FROM app_private.delivery_payloads d USING app_private.delivery_jobs q WHERE d.job_id=q.id AND q.agency_id=aid AND q.session_id=sid AND (q.expires_at<=clock_timestamp() OR q.state IN('delivered','bounced','cancelled'));
 ELSE RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
 IF j.id IS NOT NULL THEN SELECT * INTO j FROM app_private.delivery_jobs WHERE id=j.id;RETURN app_private.delivery_view(j);END IF;RETURN 'true';
END $f$;

CREATE FUNCTION public.contratpro_delivery_agency(p_payload text,p_mac text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE p jsonb;aid uuid;actor uuid;BEGIN
 IF octet_length(p_payload)>250000 OR p_mac IS DISTINCT FROM app_private.delivery_mac(p_payload) THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
 p:=p_payload::jsonb;aid:=(p->>'agencyId')::uuid;actor:=app_private.delivery_allowed(aid);
 IF p->>'action' NOT IN('context','list','dashboard','prepare-final','queue','material','manual','retry','cancel','revoke','purge') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
 PERFORM set_config('contratpro.signing_agency',aid::text,true);RETURN app_private.delivery_command(aid,actor,p->>'action',p->'input');END $f$;

CREATE FUNCTION public.contratpro_delivery_worker(p_payload text,p_mac text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE p jsonb;BEGIN
 IF octet_length(p_payload)>250000 OR p_mac IS DISTINCT FROM app_private.delivery_mac(p_payload) THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
 p:=p_payload::jsonb;IF p->>'action' NOT IN('claim-event','claim','arm','result','reconcile-context','reconciled','webhook','prepare-final','queue','context','materialize-done','materialize-failed','download','purge','purge-expired') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
 RETURN app_private.delivery_command((p->>'agencyId')::uuid,NULL,p->>'action',p->'input');END $f$;

CREATE FUNCTION app_private.delivery_fence() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE aid uuid;sid uuid;gid uuid;BEGIN
 aid:=NEW.agency_id;IF TG_TABLE_NAME='signing_sessions' THEN sid:=NEW.id;ELSE sid:=NEW.session_id;END IF;
 IF TG_TABLE_NAME='signing_sessions' THEN
  IF NEW.state='completed' AND OLD.state<>'completed' THEN INSERT INTO app_private.delivery_events(agency_id,session_id,event_key) VALUES(aid,sid,'completed:'||sid::text) ON CONFLICT DO NOTHING;END IF;
  IF NEW.state='awaiting_client' THEN RETURN NEW;END IF;
 ELSIF TG_TABLE_NAME='signing_invitations' THEN IF NOT NEW.revoked THEN RETURN NEW;END IF;
 END IF;
 PERFORM set_config('contratpro.signing_agency',aid::text,true);
 IF TG_TABLE_NAME='delivery_downloads' THEN gid:=NEW.id;END IF;
 UPDATE app_private.delivery_jobs SET obsolete=true,retryable=false,state=CASE WHEN state='processing' AND armed_at IS NOT NULL THEN 'uncertain' WHEN state IN('queued','processing','failed') THEN 'cancelled' ELSE state END WHERE agency_id=aid AND session_id=sid
  AND ((gid IS NOT NULL AND grant_id=gid) OR (gid IS NULL AND purpose IN('invitation','verification-code','reminder')));
 RETURN NEW;END $f$;

CREATE TRIGGER delivery_session_events AFTER UPDATE OF state ON app_private.signing_sessions FOR EACH ROW WHEN(OLD.state IS DISTINCT FROM NEW.state) EXECUTE FUNCTION app_private.delivery_fence();

CREATE TRIGGER delivery_invitation_fence AFTER UPDATE OF revoked ON app_private.signing_invitations FOR EACH ROW WHEN(NOT OLD.revoked AND NEW.revoked) EXECUTE FUNCTION app_private.delivery_fence();

CREATE TRIGGER delivery_access_fence AFTER UPDATE OF revoked ON app_private.delivery_downloads FOR EACH ROW WHEN(NOT OLD.revoked AND NEW.revoked) EXECUTE FUNCTION app_private.delivery_fence();

INSERT INTO app_private.delivery_events(agency_id,session_id,event_key) SELECT agency_id,id,'completed:'||id::text FROM app_private.signing_sessions WHERE state='completed' ON CONFLICT DO NOTHING;

DO $acl$ DECLARE f regprocedure;BEGIN
 FOR f IN SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname IN('delivery_mac','delivery_allowed','delivery_view','delivery_context','delivery_valid','delivery_observe','delivery_command','delivery_fence','delivery_binding_guard') OR n.nspname='public' AND p.proname IN('contratpro_delivery_agency','contratpro_delivery_worker') LOOP
  EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated,service_role',f);EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO contratpro_rental_writer,contratpro_delivery_worker',f);
 END LOOP;END $acl$;

ALTER FUNCTION public.contratpro_delivery_agency(text,text) OWNER TO contratpro_rental_writer;

ALTER FUNCTION public.contratpro_delivery_worker(text,text) OWNER TO contratpro_delivery_worker;

GRANT EXECUTE ON FUNCTION public.contratpro_delivery_agency(text,text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.contratpro_delivery_worker(text,text) TO anon,authenticated;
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
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.delivery_gateway_key'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.delivery_events'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.delivery_downloads'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.delivery_jobs'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.delivery_payloads'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.delivery_inbox'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.delivery_rate'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;

 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace,
 LATERAL pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
 WHERE (n.nspname||'.'||p.proname)=ANY(ARRAY['app_private.delivery_binding_guard','app_private.delivery_mac','app_private.delivery_allowed','app_private.delivery_view','app_private.delivery_context','app_private.delivery_valid','app_private.delivery_observe','app_private.delivery_command','public.contratpro_delivery_agency','public.contratpro_delivery_worker','app_private.delivery_fence']::text[]) AND p.prosecdef AND a.grantee=0 AND a.privilege_type='EXECUTE') THEN RAISE EXCEPTION 'D2 definer PUBLIC execute leak';END IF;
END $d2_objects_post$;

DO $d2_security_post$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=ANY(ARRAY['contratpro_rental_writer','contratpro_delivery_worker']::text[])
 AND (rolcanlogin OR rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication OR rolinherit)) THEN RAISE EXCEPTION 'D2 writer role widened';END IF;
END $d2_security_post$;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon,authenticated,service_role;
DO $managed_default_restore$ BEGIN
 IF EXISTS((SELECT defaclrole,defaclnamespace,defaclobjtype,defaclacl::text FROM pg_default_acl EXCEPT SELECT * FROM pg_temp.managed_default_acl) UNION ALL (SELECT * FROM pg_temp.managed_default_acl EXCEPT SELECT defaclrole,defaclnamespace,defaclobjtype,defaclacl::text FROM pg_default_acl)) THEN RAISE EXCEPTION 'Managed exact default ACL restoration failed';END IF;
END $managed_default_restore$;
DO $managed_roles_restore$ BEGIN
 IF EXISTS(SELECT * FROM pg_temp.managed_memberships EXCEPT SELECT roleid,member,grantor,admin_option,inherit_option,set_option FROM pg_auth_members) THEN RAISE EXCEPTION 'Managed previous grantor edge changed';END IF;
 IF EXISTS(SELECT roleid,member,grantor,admin_option,inherit_option,set_option FROM pg_auth_members WHERE roleid NOT IN (SELECT oid FROM pg_roles WHERE rolname=ANY(ARRAY['contratpro_delivery_worker']::text[])) EXCEPT SELECT * FROM pg_temp.managed_memberships) THEN RAISE EXCEPTION 'Managed unexpected membership edge';END IF;
 IF EXISTS(SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.roleid WHERE r.rolname=ANY(ARRAY['contratpro_delivery_worker']::text[]) AND (m.member<>'postgres'::regrole OR pg_get_userbyid(m.grantor) NOT IN ('postgres','supabase_admin') OR NOT m.admin_option OR m.inherit_option OR m.set_option)) THEN RAISE EXCEPTION 'Managed unexpected new-role membership';END IF;
END $managed_roles_restore$;
INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261124001800');
DO $d2_post$ BEGIN
 IF ARRAY(SELECT version FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800']::text[]
 THEN RAISE EXCEPTION 'D2 final history mismatch';END IF;
END $d2_post$;
COMMIT;
