-- E4.4 forward candidate, synthetic local qualification only. NOT APPLIED TO DEV.
BEGIN;
SET LOCAL statement_timeout='15s'; SET LOCAL lock_timeout='2s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
DO $guard$
DECLARE expected text[]:=ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200','20261208003300','20261208003400','20261209003500'];
BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION '0036_TARGET_MISMATCH'; END IF;
 LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM expected
  OR to_regprocedure('public.contratpro_rental_workflow(uuid,uuid)') IS NOT NULL THEN RAISE EXCEPTION '0036_PREDECESSOR_MISMATCH_NO_REPLAY'; END IF;
 IF NOT EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)'::regprocedure AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='5d402f7a46cba012ddce09d13fa900623f825655450fea053d0f6aebb3086386') THEN RAISE EXCEPTION '0036_COMMAND_PREDECESSOR_MISMATCH'; END IF;
 IF EXISTS(SELECT FROM (VALUES
 ('app_private.a2_fingerprint(uuid,uuid)','f502ecaa45b37e471f548fa1b96188ff97864e9fe6c007a600bbdb40f59ca15d'),
 ('app_private.a2_confirmation_guard()','1872e91992a0a4eb6cf7c287c1bdf50094a5a9af365d6c4106334c6f02b437c1'),
 ('public.contratpro_documents(uuid,text,jsonb)','7b11cd5ec35c726255378aee54ba008e6989b1114d94d10fed5738f3b8781e36'),
 ('app_private.e4_driver_eligibility()','d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552'),
 ('public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb)','88256fd844241130f66f4dfeecd1fa0054187aeffe49cf76e9182647878489b3')
 ) v(signature,sha) LEFT JOIN pg_proc p ON p.oid=to_regprocedure(v.signature) WHERE p.oid IS NULL OR encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')<>v.sha) THEN RAISE EXCEPTION '0036_SOURCE_PREDECESSOR_MISMATCH'; END IF;
 IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='contratpro_rental_writer' AND NOT(rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
  OR has_schema_privilege('contratpro_rental_writer','public','CREATE') OR has_schema_privilege('contratpro_rental_writer','app_private','CREATE') THEN RAISE EXCEPTION '0036_AUTHORITY_MISMATCH'; END IF;
END $guard$;
-- E4.4 IMPLEMENTATION BEGIN
CREATE TEMP TABLE e44_authorities ON COMMIT DROP AS SELECT jsonb_build_object(
 'edges',(SELECT jsonb_agg(to_jsonb(x) ORDER BY oid) FROM pg_auth_members x),
 'policies',(SELECT jsonb_agg(to_jsonb(x) ORDER BY schemaname,tablename,policyname) FROM pg_policies x),
 'schemas',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'acl',nspacl) ORDER BY oid) FROM pg_namespace WHERE nspname IN('public','app_private','tenancy')),
 'functions',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'owner',proowner,'acl',proacl,'definer',prosecdef,'config',proconfig) ORDER BY oid) FROM pg_proc WHERE pronamespace IN('public'::regnamespace,'app_private'::regnamespace))
) AS value;
CREATE TEMP TABLE e44_edges ON COMMIT DROP AS SELECT * FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole;
GRANT contratpro_rental_writer TO postgres WITH INHERIT TRUE, SET TRUE GRANTED BY postgres;

-- All mutable current party/branding data participates in one projection fence.
-- Vehicle edits already use the 0034 vehicle advisory protocol. Rental/ledger/
-- secondary/locations changes already lock the rental. Template archive is fenced
-- by its row, avoiding the documents-advisory -> rental-row reverse lock order.
CREATE FUNCTION app_private.e44_projection_fence() RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path=pg_catalog,pg_temp AS $f$
DECLARE aid uuid;
BEGIN
 IF TG_TABLE_NAME='agencies' THEN aid:=CASE WHEN TG_OP='DELETE' THEN OLD.id ELSE NEW.id END;
 ELSE aid:=CASE WHEN TG_OP='DELETE' THEN OLD.agency_id ELSE NEW.agency_id END; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('e44:projection:'||aid::text,0));
 IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END $f$;
REVOKE ALL ON FUNCTION app_private.e44_projection_fence() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER a1_e44_client_projection BEFORE UPDATE OR DELETE ON tenancy.clients FOR EACH ROW EXECUTE FUNCTION app_private.e44_projection_fence();
CREATE TRIGGER a1_e44_agency_projection BEFORE UPDATE OR DELETE ON tenancy.agencies FOR EACH ROW EXECUTE FUNCTION app_private.e44_projection_fence();
CREATE TRIGGER a1_e44_branding_projection BEFORE INSERT OR UPDATE OR DELETE ON app_private.agency_branding FOR EACH ROW EXECUTE FUNCTION app_private.e44_projection_fence();
CREATE TRIGGER a1_e44_signer_projection BEFORE INSERT OR UPDATE OR DELETE ON app_private.agency_signers FOR EACH ROW EXECUTE FUNCTION app_private.e44_projection_fence();

CREATE OR REPLACE FUNCTION app_private.a2_fingerprint(aid uuid,rid uuid) RETURNS text LANGUAGE sql VOLATILE SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
 SELECT encode(sha256(convert_to(jsonb_build_object('snapshot',app_private.a2_snapshot(aid,rid),'input',d.input,'template',v.payload)::text,'UTF8')),'hex')
 FROM app_private.contract_draft_inputs d JOIN app_private.contract_template_versions v ON v.agency_id=d.agency_id AND v.id=(d.input->>'templateVersionId')::uuid
 JOIN app_private.contract_templates t ON t.agency_id=v.agency_id AND t.id=v.template_id AND NOT t.archived
 WHERE d.agency_id=aid AND d.rental_id=rid
$f$;
CREATE FUNCTION app_private.e44_document_readiness(aid uuid,rid uuid) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE r tenancy.rental_contracts; selected uuid; binding jsonb; archived boolean; fp text; preview uuid; reason text; ready boolean:=false;
BEGIN
 SELECT * INTO STRICT r FROM tenancy.rental_contracts WHERE agency_id=aid AND id=rid;
 SELECT template_version_id INTO selected FROM app_private.rental_template_selections WHERE agency_id=aid AND rental_id=rid;
 SELECT input INTO binding FROM app_private.contract_draft_inputs WHERE agency_id=aid AND rental_id=rid;
 IF selected IS NOT NULL THEN SELECT t.archived INTO archived FROM app_private.contract_templates t JOIN app_private.contract_template_versions v ON v.agency_id=t.agency_id AND v.template_id=t.id WHERE v.agency_id=aid AND v.id=selected; END IF;
 IF r.state<>'brouillon' THEN reason:='not-draft';
 ELSIF selected IS NULL AND binding IS NULL THEN reason:='no-template';ready:=true;
 ELSIF selected IS NULL OR binding IS NULL OR binding->>'templateVersionId' IS DISTINCT FROM selected::text THEN reason:='binding-conflict';
 ELSE
  IF archived IS DISTINCT FROM false THEN reason:='template-unavailable';
  ELSE
   fp:=app_private.a2_fingerprint(aid,rid);
   SELECT request_id INTO preview FROM app_private.contract_previews WHERE agency_id=aid AND rental_id=rid AND fingerprint=fp AND artifact IS NOT NULL AND expires_at>clock_timestamp() ORDER BY created_at DESC LIMIT 1;
   IF preview IS NOT NULL THEN reason:='preview-ready';ready:=true;
   ELSIF EXISTS(SELECT FROM app_private.contract_previews WHERE agency_id=aid AND rental_id=rid AND artifact IS NOT NULL) THEN reason:='preview-stale';
   ELSE reason:='preview-required'; END IF;
  END IF;
 END IF;
 RETURN jsonb_build_object('mode',CASE WHEN selected IS NULL AND binding IS NULL THEN 'none' ELSE 'preview' END,'ready',ready,'reason',reason,'templateVersionId',selected,'templateArchived',coalesce(archived,false),'previewRequestId',preview);
END $f$;
REVOKE ALL ON FUNCTION app_private.e44_document_readiness(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION app_private.a2_confirmation_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE state jsonb; selected uuid;
BEGIN
 IF OLD.state='brouillon' AND NEW.state='confirme' THEN
  IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Unsupported isolation' USING ERRCODE='22023'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('e44:projection:'||NEW.agency_id::text,0));
  SELECT template_version_id INTO selected FROM app_private.rental_template_selections WHERE agency_id=NEW.agency_id AND rental_id=NEW.id;
  IF selected IS NOT NULL THEN
   PERFORM 1 FROM app_private.contract_templates t JOIN app_private.contract_template_versions v ON v.agency_id=t.agency_id AND v.template_id=t.id
    WHERE v.agency_id=NEW.agency_id AND v.id=selected FOR SHARE OF t;
  END IF;
  state:=app_private.e44_document_readiness(NEW.agency_id,NEW.id);
  IF NOT(state->>'ready')::boolean THEN RAISE EXCEPTION 'Document confirmation requirements not met' USING ERRCODE=CASE state->>'reason' WHEN 'template-unavailable' THEN 'P4D02' WHEN 'binding-conflict' THEN 'P4D03' ELSE 'P4D01' END; END IF;
  IF state->>'mode'='preview' THEN
   INSERT INTO app_private.contract_confirmed_inputs SELECT agency_id,rental_id,input FROM app_private.contract_draft_inputs WHERE agency_id=NEW.agency_id AND rental_id=NEW.id;
  END IF;
 END IF;
 RETURN NEW;
END $f$;

CREATE FUNCTION public.contratpro_rental_workflow(p_agency_id uuid,p_id uuid) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE r tenancy.rental_contracts; sn jsonb; doc jsonb; vehicle record; primary_name text; secondary_name text; actor uuid; can_read_signatures boolean;
BEGIN
 actor:=app_private.rental_member(p_agency_id);
 SELECT * INTO r FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
 SELECT registration,make,model,rental_status,state INTO STRICT vehicle FROM tenancy.vehicles WHERE agency_id=p_agency_id AND id=r.vehicle_id;
 IF r.state='brouillon' THEN sn:=app_private.a2_snapshot(p_agency_id,p_id);
 ELSE SELECT payload INTO sn FROM app_private.rental_document_versions WHERE agency_id=p_agency_id AND contract_id=p_id ORDER BY version DESC LIMIT 1; END IF;
 primary_name:=sn->'parties'->'primaryDriver'->>'fullName';secondary_name:=sn->'parties'->'secondaryDriver'->>'fullName';
 doc:=app_private.e44_document_readiness(p_agency_id,p_id);
 SELECT EXISTS(SELECT FROM app_private.agency_signers s WHERE s.agency_id=p_agency_id AND s.membership_id=actor AND s.enabled)
  AND EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id WHERE mr.agency_id=p_agency_id AND mr.membership_id=actor AND rp.permission_key='contracts.sign') INTO can_read_signatures;
 IF can_read_signatures THEN PERFORM set_config('contratpro.signing_agency',p_agency_id::text,true); END IF;
 RETURN jsonb_build_object('rentalVersion',r.version,'document',doc,'primaryLabel',coalesce(primary_name,''),'secondaryLabel',secondary_name,
  'vehicleLabel',vehicle.registration||' · '||vehicle.make||' '||vehicle.model,'vehicleStatus',vehicle.rental_status,'vehicleActive',vehicle.state='active',
  'completedSignatures',CASE WHEN can_read_signatures THEN (SELECT count(*) FROM app_private.signing_sessions WHERE agency_id=p_agency_id AND rental_id=p_id AND state='completed') ELSE NULL END,
  'pendingSignatures',CASE WHEN can_read_signatures THEN (SELECT count(*) FROM app_private.signing_sessions WHERE agency_id=p_agency_id AND rental_id=p_id AND state NOT IN('completed','expired','declined','cancelled','failed') AND expires_at>clock_timestamp()) ELSE NULL END);
END $f$;
REVOKE ALL ON FUNCTION public.contratpro_rental_workflow(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

DO $documents$
DECLARE source text; definition text; anchor text;
BEGIN
 SELECT prosrc,pg_get_functiondef(oid) INTO STRICT source,definition FROM pg_proc WHERE oid='public.contratpro_documents(uuid,text,jsonb)'::regprocedure;
 anchor:='  SELECT input INTO binding FROM app_private.contract_draft_inputs WHERE agency_id=p_agency_id AND rental_id=rid;';
 IF (length(source)-length(replace(source,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION '0036_DOCUMENT_SOURCE_ANCHOR'; END IF;
 source:=replace(source,anchor,'  PERFORM pg_advisory_xact_lock(hashtextextended(''e44:projection:''||p_agency_id::text,0));'||E'\n'||anchor);
 EXECUTE replace(definition,(SELECT prosrc FROM pg_proc WHERE oid='public.contratpro_documents(uuid,text,jsonb)'::regprocedure),source);
END $documents$;
GRANT EXECUTE ON FUNCTION public.contratpro_rental_workflow(uuid,uuid) TO authenticated;
DO $owners$
DECLARE edge pg_auth_members%ROWTYPE; before jsonb;
BEGIN
 SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY oid),'[]') INTO before FROM pg_temp.e44_edges e;
 SELECT * INTO edge FROM pg_temp.e44_edges WHERE member='postgres'::regrole AND grantor='postgres'::regrole;
 GRANT CREATE ON SCHEMA public,app_private TO contratpro_rental_writer;
 ALTER FUNCTION app_private.e44_document_readiness(uuid,uuid) OWNER TO contratpro_rental_writer;
 ALTER FUNCTION public.contratpro_rental_workflow(uuid,uuid) OWNER TO contratpro_rental_writer;
 REVOKE CREATE ON SCHEMA public,app_private FROM contratpro_rental_writer;
 IF edge.oid IS NULL THEN REVOKE contratpro_rental_writer FROM postgres GRANTED BY postgres RESTRICT;
 ELSE EXECUTE format('GRANT contratpro_rental_writer TO postgres WITH INHERIT %s, SET %s GRANTED BY postgres',CASE WHEN edge.inherit_option THEN 'TRUE' ELSE 'FALSE' END,CASE WHEN edge.set_option THEN 'TRUE' ELSE 'FALSE' END); END IF;
 IF (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY oid),'[]') FROM pg_auth_members e WHERE roleid='contratpro_rental_writer'::regrole) IS DISTINCT FROM before THEN RAISE EXCEPTION '0036_ROLE_EDGES_CHANGED'; END IF;
END $owners$;

DO $post$
DECLARE before jsonb; after jsonb;
BEGIN
 SELECT value INTO before FROM pg_temp.e44_authorities;
 SELECT jsonb_build_object('edges',(SELECT jsonb_agg(to_jsonb(x) ORDER BY oid) FROM pg_auth_members x),
 'policies',(SELECT jsonb_agg(to_jsonb(x) ORDER BY schemaname,tablename,policyname) FROM pg_policies x),
 'schemas',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'acl',nspacl) ORDER BY oid) FROM pg_namespace WHERE nspname IN('public','app_private','tenancy')),
 'functions',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'owner',proowner,'acl',proacl,'definer',prosecdef,'config',proconfig) ORDER BY oid) FROM pg_proc WHERE oid IN(SELECT (x->>'oid')::oid FROM jsonb_array_elements(before->'functions') x))) INTO after;
 IF before IS DISTINCT FROM after THEN RAISE EXCEPTION '0036_EXISTING_AUTHORITY_CHANGED'; END IF;
 IF EXISTS(SELECT FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
  WHERE p.oid IN('public.contratpro_rental_workflow(uuid,uuid)'::regprocedure,'app_private.e44_document_readiness(uuid,uuid)'::regprocedure,'app_private.e44_projection_fence()'::regprocedure)
  AND a.grantee<>p.proowner AND (p.proname<>'contratpro_rental_workflow' OR a.grantee<>'authenticated'::regrole OR a.privilege_type<>'EXECUTE' OR a.is_grantable)) THEN RAISE EXCEPTION '0036_NEW_ACL_INVALID'; END IF;
END $post$;
-- E4.4 IMPLEMENTATION END
INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261209003600');
COMMIT;
