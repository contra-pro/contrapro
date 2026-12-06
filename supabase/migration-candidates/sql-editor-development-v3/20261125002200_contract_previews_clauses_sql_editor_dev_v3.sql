-- SQL EDITOR DEVELOPMENT ADAPTER V3. OWNER MANUAL CONTINUATION ONLY AFTER CHECKPOINT.
-- Original source comments below retain their historical meaning; see the new decision/manifest.
-- Source: supabase/migration-drafts/20261125002200_contract_previews_clauses.sql; raw SHA256 3c3d58ddc09df3adee0a16cf060802169b225ffbfbf14ce2c8533c994b78426a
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
SET LOCAL contratpro.managed_version='0022';

DO $managed_predecessor$ DECLARE name text;BEGIN FOREACH name IN ARRAY ARRAY['tenancy.rental_contracts','app_private.rental_numbers','app_private.rental_creation_receipts','app_private.rental_confirmation_receipts','app_private.rental_drivers','app_private.rental_document_versions','app_private.document_renderer_key','app_private.contract_templates','app_private.contract_template_versions','app_private.contract_objects','app_private.contract_generation_jobs','app_private.contract_artifacts','app_private.rental_template_selections','app_private.signing_gateway_key','app_private.signing_sessions','app_private.signing_invitations','app_private.signing_events','app_private.signing_receipts','app_private.signing_objects','app_private.signing_rate','app_private.signing_provider_operations','app_private.signing_provider_inbox','app_private.delivery_gateway_key','app_private.delivery_events','app_private.delivery_downloads','app_private.delivery_jobs','app_private.delivery_payloads','app_private.delivery_inbox','app_private.delivery_rate','app_private.sheets_gateway_key','app_private.sheets_connections','app_private.sheets_oauth','app_private.sheets_heads','app_private.sheets_events','app_private.sheets_jobs','app_private.sheets_rows','app_private.sheets_audit','app_private.billing_admin_subjects','app_private.billing_plans','app_private.billing_subscriptions','app_private.billing_trial_history','app_private.billing_profiles','app_private.billing_payments','app_private.billing_audit','app_private.billing_receipts','app_private.billing_usage','app_private.billing_reservations','app_private.billing_signing_admissions','app_private.billing_provider_events','app_private.billing_provider_operations','app_private.billing_gateway_key','app_private.a1_gateway_key','app_private.a1_receipts','app_private.a1_member_versions','app_private.a1_invitation_acceptances','app_private.agency_branding','app_private.agency_logo_objects','app_private.agency_signers','app_private.rental_operations','app_private.rental_payments'] LOOP IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(name) AND relowner='postgres'::regrole AND relkind='r') THEN RAISE EXCEPTION 'Managed cumulative predecessor relation missing/owner drift';END IF;END LOOP;END $managed_predecessor$;
DO $managed_functions$ DECLARE name text;BEGIN FOREACH name IN ARRAY ARRAY['app_private.rental_member','app_private.rental_receipt_immutable','app_private.rental_history_guard','app_private.rental_price','app_private.rental_input','app_private.rental_number','app_private.rental_lock','app_private.rental_available','public.contratpro_rental_create','public.contratpro_rental_detail','public.contratpro_rental_list','app_private.rental_change','public.contratpro_rental_update_draft','public.contratpro_rental_confirm','public.contratpro_rental_start','public.contratpro_rental_complete','public.contratpro_rental_cancel','public.contratpro_rental_extend','app_private.vehicle_allowed','app_private.vehicle_payload','app_private.normalize_vehicle','app_private.valid_vehicle','app_private.vehicle_guard','public.contratpro_vehicles_permissions','public.contratpro_vehicles_search','public.contratpro_vehicles_list','public.contratpro_vehicle_detail','public.contratpro_vehicle_create','public.contratpro_vehicle_update','public.contratpro_vehicle_archive','app_private.rental_mvp_guard','app_private.rental_vehicle_archive_lock','app_private.rental_document_capture','app_private.rental_driver_payload','public.contratpro_rental_capabilities','public.contratpro_rental_detail_v2','public.contratpro_rental_document','public.contratpro_rental_set_driver','public.contratpro_rental_choices','app_private.document_renderer_mac','public.contratpro_documents','public.contratpro_document_object_access','public.contratpro_document_cleanup_access','app_private.signing_binding_immutable','app_private.signing_mac','app_private.signing_allowed','app_private.signing_view','app_private.signing_event','app_private.signing_transition','app_private.signing_command','public.contratpro_signing_agency','public.contratpro_signing_public','public.contratpro_signing_object_access','app_private.signing_supersede','app_private.delivery_binding_guard','app_private.delivery_mac','app_private.delivery_allowed','app_private.delivery_view','app_private.delivery_context','app_private.delivery_valid','app_private.delivery_observe','app_private.delivery_command','public.contratpro_delivery_agency','public.contratpro_delivery_worker','app_private.delivery_fence','app_private.sheets_source','app_private.sheets_snapshot','app_private.sheets_mac','app_private.sheets_command','public.contratpro_sheets_agency','public.contratpro_sheets_worker','app_private.billing_plan_guard','app_private.billing_member','app_private.billing_reviewer_conflict','app_private.billing_admin','app_private.billing_access','app_private.billing_reserve','app_private.billing_transition','app_private.billing_snapshot','app_private.billing_catalog','public.contratpro_billing_agency','app_private.billing_settle','app_private.billing_refresh','app_private.billing_confirm','public.contratpro_billing_platform','app_private.billing_resource','app_private.billing_feature_write','app_private.billing_sheets','app_private.billing_storage','app_private.billing_email','app_private.billing_subscription_history','app_private.billing_payment_guard','app_private.billing_mac','public.contratpro_billing_gateway','app_private.a1_delivery_binding_guard','app_private.a1_mac','app_private.a1_member','app_private.a1_capability','app_private.a1_owner','app_private.a1_revoke_signer','app_private.a1_payment_summary','public.contratpro_a1','public.contratpro_agency_logo_access','app_private.a1_signer_selection_guard','app_private.a1_rental_guard','app_private.a1_payment_sync','app_private.sheets_snapshot_before_a1','app_private.a1_team_delivery_valid','app_private.a1_team_delivery_audit','app_private.delivery_view_before_a1','app_private.delivery_valid_before_a1','app_private.delivery_observe_before_a1','app_private.delivery_command_before_a1'] LOOP IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname||'.'||p.proname=name) THEN RAISE EXCEPTION 'Managed cumulative predecessor routine missing';END IF;END LOOP;END $managed_functions$;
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
 IF ARRAY(SELECT version FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100']::text[]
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

DO $managed_storage_authority$ DECLARE config jsonb; BEGIN
 IF NOT pg_has_role(current_user,(SELECT relowner FROM pg_class WHERE oid='storage.objects'::regclass),'USAGE') THEN
  BEGIN config:=NULLIF(current_setting('supautils.policy_grants',true),'')::jsonb;EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'Managed Storage policy capability unverified';END;
  IF NOT COALESCE(config->current_user ? 'storage.objects',false) THEN RAISE EXCEPTION 'Managed Storage policy capability unverified; no owner-membership workaround';END IF;
 END IF;
END $managed_storage_authority$;

DO $sql_editor_d2_authority$ BEGIN
 IF current_setting('contratpro.sql_editor_snapshot_xid',true) IS DISTINCT FROM pg_current_xact_id()::text THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_TRANSACTION_CHANGED';END IF;
 CREATE TEMP TABLE pg_temp.d2_authority(role_name name PRIMARY KEY, own_edge jsonb, create_public boolean, create_private boolean) ON COMMIT DROP;
 IF to_regclass('pg_temp.d2_authority') IS NULL THEN RAISE EXCEPTION 'SQL_EDITOR_TEMP_NOT_VISIBLE';END IF;
 EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION USING ERRCODE=SQLSTATE,MESSAGE='SQL_EDITOR_D2_AUTHORITY_INIT_FAILED: '||SQLERRM;
END $sql_editor_d2_authority$;
CREATE FUNCTION pg_temp.d2_authorize(wanted name) RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $d2$
DECLARE role_oid oid; edge jsonb; BEGIN
 IF wanted::text<>ALL(ARRAY['contratpro_rental_writer','contratpro_billing_writer']::text[]) THEN RAISE EXCEPTION 'D2 role outside manifest';END IF;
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
SELECT pg_temp.d2_authorize('contratpro_billing_writer'::name);
-- Retained source statements; parser-classified design stop/outer BEGIN/ROLLBACK excluded.
SET LOCAL search_path=pg_catalog,pg_temp;

SET LOCAL row_security=on;

CREATE TABLE app_private.contract_clause_versions(
 agency_id uuid NOT NULL REFERENCES tenancy.agencies(id),clause_id uuid NOT NULL,id uuid NOT NULL DEFAULT gen_random_uuid(),
 revision integer NOT NULL CHECK(revision>0),payload jsonb NOT NULL CHECK(pg_column_size(payload)<40000),
 PRIMARY KEY(agency_id,id),UNIQUE(agency_id,clause_id,revision));

CREATE TABLE app_private.contract_draft_inputs(
 agency_id uuid NOT NULL,rental_id uuid NOT NULL,revision integer NOT NULL DEFAULT 1,input jsonb NOT NULL CHECK(pg_column_size(input)<100000),
 PRIMARY KEY(agency_id,rental_id),FOREIGN KEY(agency_id,rental_id) REFERENCES tenancy.rental_contracts(agency_id,id));

CREATE TABLE app_private.contract_confirmed_inputs(
 agency_id uuid NOT NULL,rental_id uuid NOT NULL,input jsonb NOT NULL,
 PRIMARY KEY(agency_id,rental_id),FOREIGN KEY(agency_id,rental_id) REFERENCES tenancy.rental_contracts(agency_id,id));

CREATE TABLE app_private.contract_previews(
 agency_id uuid NOT NULL,rental_id uuid NOT NULL,request_id uuid NOT NULL,created_by uuid NOT NULL,input jsonb NOT NULL,snapshot jsonb NOT NULL,template jsonb NOT NULL,
 fingerprint text NOT NULL,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),expires_at timestamptz NOT NULL DEFAULT clock_timestamp()+interval '24 hours',artifact jsonb,
 attempts integer NOT NULL DEFAULT 0,lease uuid,lease_until timestamptz,
 PRIMARY KEY(agency_id,request_id),FOREIGN KEY(agency_id,rental_id) REFERENCES tenancy.rental_contracts(agency_id,id),FOREIGN KEY(agency_id,created_by) REFERENCES tenancy.memberships(agency_id,id));

DO $tables$ DECLARE t text;BEGIN
 FOREACH t IN ARRAY ARRAY['contract_clause_versions','contract_draft_inputs','contract_confirmed_inputs','contract_previews'] LOOP
  EXECUTE format('ALTER TABLE app_private.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE app_private.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON app_private.%I FROM PUBLIC,anon,authenticated,service_role',t);
  EXECUTE format('GRANT SELECT,INSERT ON app_private.%I TO contratpro_rental_writer',t);
  EXECUTE format('CREATE POLICY a2_member ON app_private.%I TO contratpro_rental_writer USING(app_private.rental_member(agency_id) IS NOT NULL) WITH CHECK(app_private.rental_member(agency_id) IS NOT NULL)',t);
 END LOOP;
END $tables$;

GRANT UPDATE ON app_private.contract_draft_inputs,app_private.contract_previews TO contratpro_rental_writer;

CREATE TRIGGER clause_immutable BEFORE UPDATE OR DELETE ON app_private.contract_clause_versions FOR EACH ROW EXECUTE FUNCTION app_private.rental_receipt_immutable();

CREATE TRIGGER confirmed_input_immutable BEFORE UPDATE OR DELETE ON app_private.contract_confirmed_inputs FOR EACH ROW EXECUTE FUNCTION app_private.rental_receipt_immutable();

CREATE TRIGGER a2_preview_admission BEFORE INSERT ON app_private.contract_previews FOR EACH ROW EXECUTE FUNCTION app_private.billing_feature_write('documents');

CREATE FUNCTION app_private.a2_snapshot(aid uuid,rid uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE r tenancy.rental_contracts;o app_private.rental_operations;b app_private.agency_branding;secondary uuid;parties jsonb;pay jsonb;BEGIN
 SELECT * INTO STRICT r FROM tenancy.rental_contracts WHERE agency_id=aid AND id=rid;
 SELECT * INTO o FROM app_private.rental_operations WHERE agency_id=aid AND rental_id=rid;
 SELECT * INTO b FROM app_private.agency_branding WHERE agency_id=aid;
 SELECT secondary_client_id INTO secondary FROM app_private.rental_drivers WHERE agency_id=aid AND contract_id=rid;
 SELECT jsonb_build_object('agency',jsonb_build_object('name',a.name,'ice',a.ice,'ifNumber',a.if_number,'rc',a.rc,'address',a.address,'city',a.city,'phone',a.phone,'email',a.email)||COALESCE(b.profile,'{}')||jsonb_build_object('logoData',b.logo_data,'brandingRevision',b.revision),
 'primaryDriver',app_private.rental_driver_payload(aid,r.client_id),'secondaryDriver',CASE WHEN secondary IS NULL THEN NULL ELSE app_private.rental_driver_payload(aid,secondary) END,
 'vehicle',jsonb_build_object('id',v.id,'registrationNumber',v.registration,'make',v.make,'model',v.model,'year',v.model_year,'mileage',v.mileage)) INTO parties
 FROM tenancy.agencies a JOIN tenancy.vehicles v ON v.agency_id=a.id AND v.id=r.vehicle_id WHERE a.id=aid;
 SELECT jsonb_build_object('paidMinor',COALESCE(sum(paid_delta),0)::text,'remainingMinor',(r.total_minor-COALESCE(sum(paid_delta),0))::text,'depositHeldMinor',COALESCE(sum(deposit_delta),0)::text,
 'lastOperation',(SELECT jsonb_build_object('kind',q.kind,'amountMinor',q.amount_minor::text,'method',q.method,'date',q.payment_date,'reference',q.reference) FROM app_private.rental_payments q WHERE q.agency_id=aid AND q.rental_id=rid ORDER BY sequence DESC LIMIT 1)) INTO pay FROM app_private.rental_payments WHERE agency_id=aid AND rental_id=rid;
 parties:=jsonb_set(parties,'{agency}',(parties->'agency')||jsonb_build_object('signerName',(SELECT name FROM app_private.agency_signers WHERE agency_id=aid AND membership_id=o.signer_id AND enabled)));
 RETURN jsonb_build_object('schemaVersion',1,'agencyId',aid,'rentalId',rid,'version',r.version,'number',COALESCE(r.contract_number,''),'parties',parties,'operationsRevision',o.revision,'signerId',o.signer_id,
 'terms',jsonb_build_object('start',r.starts_at,'end',r.ends_at,'dailyRateMinor',r.daily_rate_minor::text,'depositMinor',r.deposit_minor::text,'totalMinor',r.total_minor::text,'billableDays',r.billable_days,'currency',r.currency,
 'pickup',o.pickup,'returnLocation',o.return_location,'payment',pay::text,'paidMinor',pay->>'paidMinor','remainingMinor',pay->>'remainingMinor','depositHeldMinor',pay->>'depositHeldMinor','paymentMethod',pay->'lastOperation'->>'method','paymentDate',pay->'lastOperation'->>'date','paymentReference',pay->'lastOperation'->>'reference'));
END $f$;

CREATE OR REPLACE FUNCTION app_private.rental_document_capture() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE base jsonb;sn jsonb;BEGIN
 IF NEW.number_serial IS NULL THEN RETURN NEW;END IF;
 SELECT payload INTO base FROM app_private.rental_document_versions WHERE agency_id=NEW.agency_id AND contract_id=NEW.id ORDER BY version DESC LIMIT 1;
 IF base IS NULL AND TG_OP='UPDATE' AND OLD.number_serial IS NOT NULL THEN RETURN NEW;END IF;
 sn:=app_private.a2_snapshot(NEW.agency_id,NEW.id);
 IF base IS NOT NULL THEN sn:=jsonb_set(sn,'{parties}',base->'parties');END IF;
 sn:=jsonb_set(sn,'{terms}',(sn->'terms')||jsonb_build_object('state',NEW.state));
 INSERT INTO app_private.rental_document_versions VALUES(NEW.agency_id,NEW.id,NEW.version,sn||jsonb_build_object('templateRevision',NULL,'signatures',jsonb_build_object('order',jsonb_build_array('agency','client'),'agency',NULL,'client',NULL),'evidence',NULL,'sheets',jsonb_build_object('eventKey',NEW.agency_id::text||':'||NEW.id::text||':'||NEW.version::text)));
 RETURN NEW;
END $f$;

CREATE FUNCTION app_private.a2_fingerprint(aid uuid,rid uuid) RETURNS text LANGUAGE sql SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
 SELECT encode(sha256(convert_to(jsonb_build_object('snapshot',app_private.a2_snapshot(aid,rid),'input',d.input,'template',v.payload)::text,'UTF8')),'hex')
 FROM app_private.contract_draft_inputs d JOIN app_private.contract_template_versions v ON v.agency_id=d.agency_id AND v.id=(d.input->>'templateVersionId')::uuid
 WHERE d.agency_id=aid AND d.rental_id=rid
$f$;

ALTER FUNCTION public.contratpro_documents(uuid,text,jsonb) RENAME TO contratpro_documents_before_a2;

REVOKE ALL ON FUNCTION public.contratpro_documents_before_a2(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.contratpro_documents(p_agency_id uuid,p_action text,p_input jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE actor uuid;rid uuid;req uuid;rev integer;v jsonb;c jsonb;result jsonb;sn jsonb;fp text;job app_private.contract_previews;binding jsonb;official app_private.contract_generation_jobs;BEGIN
 actor:=app_private.rental_member(p_agency_id);
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Unsupported isolation' USING ERRCODE='22023';END IF;
 IF jsonb_typeof(p_input) IS DISTINCT FROM 'object' OR pg_column_size(p_input)>524288 THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
 -- Same agency lock as the existing library. Rental row lock below fences lifecycle changes.
 PERFORM pg_advisory_xact_lock(hashtextextended('documents:'||p_agency_id::text,0));
 IF p_action='clauses' THEN
  SELECT COALESCE(jsonb_agg(payload ORDER BY clause_id,revision DESC),'[]') INTO result FROM app_private.contract_clause_versions WHERE agency_id=p_agency_id;RETURN result;
 ELSIF p_action='clause-save' THEN
  IF NOT EXISTS(SELECT 1 FROM tenancy.membership_roles mr JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id JOIN tenancy.role_permissions rp ON rp.agency_id=r.agency_id AND rp.role_id=r.id WHERE mr.agency_id=p_agency_id AND mr.membership_id=actor AND r.key='owner' AND rp.permission_key='agency.manage') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
  IF NOT(p_input ?& ARRAY['id','expectedRevision','title','fr','ar','enabled']) OR jsonb_typeof(p_input->'enabled')<>'boolean' OR EXISTS(SELECT 1 FROM unnest(ARRAY['title','fr','ar']) k WHERE jsonb_typeof(p_input->k)<>'string' OR length(btrim(p_input->>k)) NOT BETWEEN 1 AND CASE WHEN k='title' THEN 120 ELSE 8000 END OR (p_input->>k)~'[\x01-\x08\x0b\x0c\x0e-\x1f]') THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
  SELECT COALESCE(max(revision),0) INTO rev FROM app_private.contract_clause_versions WHERE agency_id=p_agency_id AND clause_id=(p_input->>'id')::uuid;
  IF rev IS DISTINCT FROM (p_input->>'expectedRevision')::integer THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
  result:=(p_input-'expectedRevision'-'id')||jsonb_build_object('agencyId',p_agency_id,'clauseId',p_input->>'id','id',gen_random_uuid(),'revision',rev+1);
  INSERT INTO app_private.contract_clause_versions VALUES(p_agency_id,(p_input->>'id')::uuid,(result->>'id')::uuid,rev+1,result);
  INSERT INTO tenancy.audit_events(agency_id,actor_membership_id,action,request_id,metadata) VALUES(p_agency_id,actor,'contract.clause.version',gen_random_uuid(),jsonb_build_object('id',result->>'id','revision',rev+1));RETURN result;
 ELSIF p_action='save' THEN
  c:=p_input->'config';
  IF c ? 'clauseVersions' THEN
   IF jsonb_typeof(c->'clauseVersions')<>'array' OR jsonb_array_length(c->'clauseVersions')>40 OR (SELECT count(*)<>count(DISTINCT x) FROM jsonb_array_elements_text(c->'clauseVersions') x) THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
   SELECT COALESCE(jsonb_agg(cv.payload ORDER BY s.n),'[]') INTO v FROM jsonb_array_elements_text(c->'clauseVersions') WITH ORDINALITY s(id,n) JOIN app_private.contract_clause_versions cv ON cv.agency_id=p_agency_id AND cv.id=s.id::uuid;
   IF jsonb_array_length(v)<>jsonb_array_length(c->'clauseVersions') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
  ELSE v:='[]';END IF;
  RETURN public.contratpro_documents_before_a2(p_agency_id,p_action,jsonb_set(p_input,'{config}',(c-'clauses')||jsonb_build_object('clauses',v)));
 ELSIF p_action IN('draft-input','draft-configure','preview-begin','preview-finish','preview-artifact','preview-state','preview-reserve') THEN
  rid:=(p_input->>'rentalId')::uuid;
  PERFORM 1 FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=rid AND state='brouillon' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
  SELECT input INTO binding FROM app_private.contract_draft_inputs WHERE agency_id=p_agency_id AND rental_id=rid;
  IF p_action='draft-input' THEN RETURN binding||jsonb_build_object('revision',(SELECT revision FROM app_private.contract_draft_inputs WHERE agency_id=p_agency_id AND rental_id=rid));END IF;
  IF p_action='draft-configure' THEN
   SELECT payload INTO v FROM app_private.contract_template_versions WHERE agency_id=p_agency_id AND id=(p_input->>'templateVersionId')::uuid AND template_id IN(SELECT id FROM app_private.contract_templates WHERE agency_id=p_agency_id AND NOT archived);
   IF v IS NULL THEN RAISE EXCEPTION 'Missing' USING ERRCODE='P0002';END IF;
   PERFORM (p_input->>'issueDate')::date;
   IF jsonb_typeof(p_input->'custom') IS DISTINCT FROM 'object' OR pg_column_size(p_input->'custom')>90000 OR p_input->>'issueDate' !~ '^\d{4}-\d{2}-\d{2}$' OR EXISTS(SELECT 1 FROM jsonb_each(p_input->'custom') e WHERE NOT(v->'config'->'custom' ? e.key) OR jsonb_typeof(e.value)<>'string' OR length(e.value#>>'{}')>2000 OR (e.value#>>'{}')~'[\x01-\x1f]') THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
   IF COALESCE((SELECT revision FROM app_private.contract_draft_inputs WHERE agency_id=p_agency_id AND rental_id=rid),0) IS DISTINCT FROM (p_input->>'expectedRevision')::integer THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
   binding:=p_input-'expectedRevision'-'clauses';
   IF binding ? 'clauseVersions' THEN
    IF jsonb_typeof(binding->'clauseVersions')<>'array' OR jsonb_array_length(binding->'clauseVersions')>40 OR (SELECT count(*)<>count(DISTINCT x) FROM jsonb_array_elements_text(binding->'clauseVersions') x) THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
    SELECT COALESCE(jsonb_agg(cv.payload ORDER BY s.n),'[]') INTO c FROM jsonb_array_elements_text(binding->'clauseVersions') WITH ORDINALITY s(id,n) JOIN app_private.contract_clause_versions cv ON cv.agency_id=p_agency_id AND cv.id=s.id::uuid;
    IF jsonb_array_length(c)<>jsonb_array_length(binding->'clauseVersions') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
    binding:=binding||jsonb_build_object('clauses',c);
   END IF;
   INSERT INTO app_private.contract_draft_inputs VALUES(p_agency_id,rid,1,binding) ON CONFLICT(agency_id,rental_id) DO UPDATE SET revision=contract_draft_inputs.revision+1,input=EXCLUDED.input;
   PERFORM public.contratpro_documents_before_a2(p_agency_id,'select',jsonb_build_object('rentalId',rid,'templateVersionId',binding->>'templateVersionId'));
   INSERT INTO tenancy.audit_events(agency_id,actor_membership_id,action,request_id,metadata) VALUES(p_agency_id,actor,'contract.draft.configure',gen_random_uuid(),jsonb_build_object('rentalId',rid));
   RETURN binding;
  END IF;
  fp:=app_private.a2_fingerprint(p_agency_id,rid);
  IF p_action='preview-state' THEN
   SELECT artifact||jsonb_build_object('stale',fingerprint IS DISTINCT FROM fp OR expires_at<clock_timestamp()) INTO result FROM app_private.contract_previews WHERE agency_id=p_agency_id AND rental_id=rid AND artifact IS NOT NULL ORDER BY created_at DESC LIMIT 1;
   RETURN COALESCE(result,'null');
  END IF;
  req:=(p_input->>'requestId')::uuid;
  SELECT * INTO job FROM app_private.contract_previews WHERE agency_id=p_agency_id AND request_id=req;
  IF p_action='preview-begin' THEN
   IF binding IS NULL OR fp IS NULL THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
   IF job.request_id IS NULL THEN
    IF (SELECT count(*) FROM app_private.contract_previews WHERE agency_id=p_agency_id AND created_at>clock_timestamp()-interval '1 hour')>=30 THEN RAISE EXCEPTION 'Preview rate limit' USING ERRCODE='PBL01';END IF;
    sn:=app_private.a2_snapshot(p_agency_id,rid);
    SELECT payload INTO STRICT v FROM app_private.contract_template_versions WHERE agency_id=p_agency_id AND id=(binding->>'templateVersionId')::uuid;
    IF binding ? 'clauses' THEN v:=jsonb_set(v,'{config,clauses}',binding->'clauses');END IF;
    INSERT INTO app_private.contract_previews(agency_id,rental_id,request_id,created_by,input,snapshot,template,fingerprint) VALUES(p_agency_id,rid,req,actor,binding,sn,v,fp) RETURNING * INTO job;
   END IF;
   IF job.rental_id<>rid OR job.fingerprint IS DISTINCT FROM fp OR job.expires_at<clock_timestamp() THEN RAISE EXCEPTION 'Stale preview' USING ERRCODE='40001';END IF;
   IF job.artifact IS NULL THEN
    IF job.attempts>=5 THEN RAISE EXCEPTION 'Preview retry limit' USING ERRCODE='PBL01';END IF;
    IF job.lease_until>clock_timestamp() THEN RAISE EXCEPTION 'Rendering in progress' USING ERRCODE='55000';END IF;
    UPDATE app_private.contract_previews SET attempts=attempts+1,lease=gen_random_uuid(),lease_until=clock_timestamp()+interval '60 seconds' WHERE agency_id=p_agency_id AND request_id=req RETURNING * INTO job;
   END IF;
   RETURN jsonb_build_object('artifact',job.artifact,'snapshot',job.snapshot,'template',job.template,'input',job.input,'fingerprint',job.fingerprint,'lease',job.lease);
  END IF;
  IF job.request_id IS NULL OR job.rental_id<>rid OR job.fingerprint IS DISTINCT FROM fp OR job.expires_at<clock_timestamp() THEN RAISE EXCEPTION 'Stale preview' USING ERRCODE='40001';END IF;
  IF p_action IN('preview-reserve','preview-finish') AND (job.lease IS DISTINCT FROM (p_input->>'lease')::uuid OR job.lease_until<clock_timestamp()) THEN RAISE EXCEPTION 'Lost rendering lease' USING ERRCODE='40001';END IF;
  IF p_action='preview-reserve' THEN
   IF p_input->>'key' IS DISTINCT FROM p_agency_id::text||'/drafts/'||req::text||'/'||(p_input->>'checksum')||'.pdf' OR p_input->>'checksum' !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
   IF NOT EXISTS(SELECT 1 FROM app_private.contract_objects WHERE agency_id=p_agency_id AND key=p_input->>'key') AND (SELECT count(*) FROM app_private.contract_objects WHERE agency_id=p_agency_id AND key LIKE p_agency_id::text||'/drafts/'||req::text||'/%')>=5 THEN RAISE EXCEPTION 'Preview object limit' USING ERRCODE='PBL01';END IF;
   INSERT INTO app_private.contract_objects(agency_id,key,checksum,kind) VALUES(p_agency_id,p_input->>'key',p_input->>'checksum','drafts') ON CONFLICT DO NOTHING;RETURN 'true';
  ELSIF p_action='preview-artifact' THEN RETURN job.artifact;
  ELSIF p_action='preview-finish' THEN
   IF p_input->>'attestation' IS DISTINCT FROM app_private.document_renderer_mac(concat_ws('|',p_agency_id::text,req::text,p_input->>'key',p_input->>'checksum',job.template->>'checksum',job.fingerprint)) THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
   IF job.artifact IS NOT NULL THEN RETURN job.artifact;END IF;
   IF NOT EXISTS(SELECT 1 FROM app_private.contract_objects WHERE agency_id=p_agency_id AND key=p_input->>'key' AND checksum=p_input->>'checksum' AND kind='drafts' AND state='pending') OR p_input->>'key' NOT LIKE p_agency_id::text||'/drafts/'||req::text||'/%' THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
   result:=jsonb_build_object('id',req,'requestId',req,'agencyId',p_agency_id,'rentalId',rid,'rentalVersion',job.snapshot->'version','templateVersionId',job.template->>'id','key',p_input->>'key','checksum',p_input->>'checksum','fingerprint',fp,'status','preview','expiresAt',job.expires_at,'stale',false);
   UPDATE app_private.contract_previews SET artifact=result WHERE agency_id=p_agency_id AND request_id=req;
   UPDATE app_private.contract_objects SET state='retained' WHERE agency_id=p_agency_id AND key=p_input->>'key';
   INSERT INTO tenancy.audit_events(agency_id,actor_membership_id,action,request_id,metadata) VALUES(p_agency_id,actor,'document.preview',req,jsonb_build_object('rentalId',rid,'fingerprint',fp,'checksum',p_input->>'checksum'));
   RETURN result;
  END IF;
 ELSIF p_action='preview-fail' THEN
  UPDATE app_private.contract_previews SET lease_until=NULL WHERE agency_id=p_agency_id AND request_id=(p_input->>'requestId')::uuid AND lease=(p_input->>'lease')::uuid AND artifact IS NULL;RETURN 'true';
 ELSIF p_action='confirmed-input' THEN
  SELECT input INTO result FROM app_private.contract_confirmed_inputs WHERE agency_id=p_agency_id AND rental_id=(p_input->>'rentalId')::uuid;RETURN result;
 ELSIF p_action='select' THEN
  SELECT input INTO binding FROM app_private.contract_draft_inputs WHERE agency_id=p_agency_id AND rental_id=(p_input->>'rentalId')::uuid;
  IF binding IS NOT NULL AND binding->>'templateVersionId' IS DISTINCT FROM p_input->>'templateVersionId' THEN RAISE EXCEPTION 'Configure draft inputs before changing selection' USING ERRCODE='40001';END IF;
 ELSIF p_action='begin' THEN
  SELECT input INTO binding FROM app_private.contract_confirmed_inputs WHERE agency_id=p_agency_id AND rental_id=(p_input->>'rentalId')::uuid;
  IF binding IS NOT NULL AND (binding->>'templateVersionId' IS DISTINCT FROM p_input->>'templateVersionId' OR binding->'custom' IS DISTINCT FROM p_input->'custom' OR binding->>'issueDate' IS DISTINCT FROM p_input->>'issueDate') THEN RAISE EXCEPTION 'Confirmed inputs differ' USING ERRCODE='40001';END IF;
  IF binding IS NOT NULL THEN
   -- Archival prevents new selection, not issuance of a version already confirmed.
   req:=(p_input->>'requestId')::uuid;rid:=(p_input->>'rentalId')::uuid;
   SELECT * INTO official FROM app_private.contract_generation_jobs WHERE agency_id=p_agency_id AND request_id=req;
   IF official.request_id IS NOT NULL THEN
    IF official.input IS DISTINCT FROM p_input THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
   ELSE
    IF COALESCE(p_input->>'status','') NOT IN('draft','issued') OR NOT EXISTS(SELECT 1 FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=rid AND version=(p_input->>'rentalVersion')::integer AND state IN('confirme','en_cours','termine')) THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='40001';END IF;
    SELECT payload INTO STRICT sn FROM app_private.rental_document_versions WHERE agency_id=p_agency_id AND contract_id=rid AND version=(p_input->>'rentalVersion')::integer;
    INSERT INTO app_private.contract_generation_jobs VALUES(p_agency_id,req,rid,(p_input->>'rentalVersion')::integer,(binding->>'templateVersionId')::uuid,p_input,sn) RETURNING * INTO official;
   END IF;
   SELECT payload INTO STRICT v FROM app_private.contract_template_versions WHERE agency_id=p_agency_id AND id=official.template_version_id;
   SELECT payload INTO result FROM app_private.contract_artifacts WHERE agency_id=p_agency_id AND request_id=req;
   result:=jsonb_build_object('artifact',result,'snapshot',official.snapshot,'template',v,'fingerprint',official.request_id);
  ELSE result:=public.contratpro_documents_before_a2(p_agency_id,p_action,p_input);END IF;
  IF binding ? 'clauses' THEN result:=jsonb_set(result,'{template,config,clauses}',binding->'clauses');END IF;
  RETURN result;
 END IF;
 RETURN public.contratpro_documents_before_a2(p_agency_id,p_action,p_input);
END $f$;

CREATE FUNCTION app_private.a2_confirmation_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE binding jsonb;fp text;BEGIN
 IF OLD.state='brouillon' AND NEW.state='confirme' THEN
  IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Unsupported isolation' USING ERRCODE='22023';END IF;
  SELECT input INTO binding FROM app_private.contract_draft_inputs WHERE agency_id=NEW.agency_id AND rental_id=NEW.id;
  IF EXISTS(SELECT 1 FROM app_private.rental_template_selections WHERE agency_id=NEW.agency_id AND rental_id=NEW.id) THEN
   fp:=app_private.a2_fingerprint(NEW.agency_id,NEW.id);
   IF binding IS NULL OR NOT EXISTS(SELECT 1 FROM app_private.contract_previews WHERE agency_id=NEW.agency_id AND rental_id=NEW.id AND fingerprint=fp AND artifact IS NOT NULL AND expires_at>clock_timestamp()) THEN RAISE EXCEPTION 'Regenerate and review preview before confirmation' USING ERRCODE='40001';END IF;
   INSERT INTO app_private.contract_confirmed_inputs VALUES(NEW.agency_id,NEW.id,binding);
  END IF;
 END IF;RETURN NEW;
END $f$;

CREATE TRIGGER a2_confirmation_guard BEFORE UPDATE ON tenancy.rental_contracts FOR EACH ROW EXECUTE FUNCTION app_private.a2_confirmation_guard();

ALTER FUNCTION public.contratpro_document_object_access(text,boolean) RENAME TO contratpro_document_object_access_before_a2;

REVOKE ALL ON FUNCTION public.contratpro_document_object_access_before_a2(text,boolean) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.contratpro_document_object_access(p_key text,p_write boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE j app_private.contract_previews;BEGIN
 IF NOT public.contratpro_document_object_access_before_a2(p_key,p_write) THEN RETURN false;END IF;
 IF split_part(p_key,'/',2)<>'drafts' THEN RETURN true;END IF;
 SELECT * INTO j FROM app_private.contract_previews WHERE agency_id=split_part(p_key,'/',1)::uuid AND request_id=split_part(p_key,'/',3)::uuid;
 IF j.request_id IS NOT NULL THEN
  RETURN j.expires_at>clock_timestamp() AND j.fingerprint=app_private.a2_fingerprint(j.agency_id,j.rental_id) AND EXISTS(SELECT 1 FROM tenancy.rental_contracts WHERE agency_id=j.agency_id AND id=j.rental_id AND state='brouillon');
 END IF;RETURN true;
END $f$;

ALTER FUNCTION public.contratpro_document_object_access(text,boolean) OWNER TO contratpro_rental_writer;

REVOKE ALL ON FUNCTION public.contratpro_document_object_access(text,boolean) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.contratpro_document_object_access(text,boolean) TO authenticated;

DROP POLICY contract_object_read ON storage.objects;

DROP POLICY contract_object_insert ON storage.objects;

CREATE POLICY contract_object_read ON storage.objects FOR SELECT TO authenticated USING(bucket_id='contract-documents' AND public.contratpro_document_object_access(name,false));

CREATE POLICY contract_object_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='contract-documents' AND public.contratpro_document_object_access(name,true));

DO $owners$ DECLARE r record;BEGIN
 FOR r IN SELECT p.oid::regprocedure fn FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname IN('a2_snapshot','a2_fingerprint','a2_confirmation_guard') LOOP
  EXECUTE format('ALTER FUNCTION %s OWNER TO contratpro_rental_writer',r.fn);
  EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated,service_role',r.fn);
 END LOOP;
END $owners$;

ALTER FUNCTION public.contratpro_documents(uuid,text,jsonb) OWNER TO contratpro_rental_writer;

REVOKE ALL ON FUNCTION public.contratpro_documents(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;

GRANT EXECUTE ON FUNCTION public.contratpro_documents(uuid,text,jsonb) TO authenticated;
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
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.contract_clause_versions'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.contract_draft_inputs'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.contract_confirmed_inputs'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid='app_private.contract_previews'::regclass AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'D2 expected relation/owner missing';END IF;

 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace,
 LATERAL pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
 WHERE (n.nspname||'.'||p.proname)=ANY(ARRAY['app_private.a2_snapshot','app_private.rental_document_capture','app_private.a2_fingerprint','public.contratpro_documents_before_a2','public.contratpro_documents','app_private.a2_confirmation_guard','public.contratpro_document_object_access_before_a2','public.contratpro_document_object_access']::text[]) AND p.prosecdef AND a.grantee=0 AND a.privilege_type='EXECUTE') THEN RAISE EXCEPTION 'D2 definer PUBLIC execute leak';END IF;
END $d2_objects_post$;

DO $d2_security_post$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=ANY(ARRAY['contratpro_rental_writer','contratpro_billing_writer']::text[])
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
INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261125002200');
DO $d2_post$ BEGIN
 IF ARRAY(SELECT version FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200']::text[]
 THEN RAISE EXCEPTION 'D2 final history mismatch';END IF;
END $d2_post$;
COMMIT;
