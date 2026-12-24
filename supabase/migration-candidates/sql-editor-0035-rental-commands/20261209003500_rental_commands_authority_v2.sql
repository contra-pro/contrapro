-- E4.3 forward candidate. LOCAL ONLY; no Dev activation authorized.
BEGIN;
SET LOCAL statement_timeout='15s'; SET LOCAL lock_timeout='2s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
DO $guard$
DECLARE expected text[]:=ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200','20261208003300','20261208003400'];
BEGIN
  IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION '0035_TARGET_MISMATCH'; END IF;
  LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
  IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM expected
    OR to_regclass('app_private.rental_command_receipts') IS NOT NULL THEN RAISE EXCEPTION '0035_PREDECESSOR_MISMATCH_NO_REPLAY'; END IF;
  IF NOT EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_a1(text,text)'::regprocedure AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='b06ae1c432ea85f5b52b71fa53e5967c063338a1b32724bf3e32138b4e26a39a') THEN RAISE EXCEPTION '0035_A1_PREDECESSOR_MISMATCH'; END IF;
  IF NOT EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_rental_set_driver(uuid,uuid,integer,uuid,uuid)'::regprocedure
    AND proowner='contratpro_rental_writer'::regrole AND prosecdef AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='61b6b58f6e2749114983f769ce2b49ba30438d49b9bf91b54b12160402b84ace') THEN RAISE EXCEPTION '0035_DRIVER_PREDECESSOR_MISMATCH'; END IF;
  IF EXISTS(SELECT FROM (VALUES
    ('app_private.e4_driver_eligibility()','d7a367ff392894e09108c34e6d5d5de02e20dec0bd3108cd94a811d0e28c4552'),
    ('app_private.e4_operational_guard()','58d85ba229d2d15af492ed9474cf2780356b906ef04e96296c1ec367e02402a8'),
    ('public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb)','88256fd844241130f66f4dfeecd1fa0054187aeffe49cf76e9182647878489b3'),
    ('app_private.rental_change(uuid,uuid,integer,uuid,text,jsonb)','5cd371c6b204d1c78c19081816e07c1697dc145b23da88a5816557fb103bc761')
  ) v(signature,sha) LEFT JOIN pg_proc p ON p.oid=to_regprocedure(v.signature)
    WHERE p.oid IS NULL OR encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')<>v.sha)
    OR (SELECT count(*) FROM pg_roles WHERE rolname IN('contratpro_rental_writer','contratpro_a1_writer') AND NOT(rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))<>2
    OR has_schema_privilege('contratpro_rental_writer','public','CREATE') OR has_schema_privilege('contratpro_rental_writer','app_private','CREATE')
    OR has_schema_privilege('contratpro_a1_writer','public','CREATE') OR has_schema_privilege('contratpro_a1_writer','app_private','CREATE') THEN RAISE EXCEPTION '0035_SOURCE_OR_AUTHORITY_MISMATCH'; END IF;
END $guard$;
-- E4.3 IMPLEMENTATION BEGIN
CREATE TEMP TABLE e43_authorities ON COMMIT DROP AS SELECT jsonb_build_object(
 'edges',(SELECT jsonb_agg(to_jsonb(x) ORDER BY oid) FROM pg_auth_members x),
 'policies',(SELECT jsonb_agg(to_jsonb(x) ORDER BY schemaname,tablename,policyname) FROM pg_policies x),
 'schemas',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'acl',nspacl) ORDER BY oid) FROM pg_namespace WHERE nspname IN('public','app_private','tenancy')),
 'functions',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'owner',proowner,'acl',proacl,'definer',prosecdef,'config',proconfig) ORDER BY oid) FROM pg_proc WHERE pronamespace IN('public'::regnamespace,'app_private'::regnamespace))
) AS value;
CREATE TABLE app_private.rental_command_receipts(
  agency_id uuid NOT NULL,actor_membership_id uuid NOT NULL,request_id uuid NOT NULL,rental_id uuid NOT NULL,
  command jsonb NOT NULL,result jsonb NOT NULL,recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(agency_id,actor_membership_id,request_id),
  FOREIGN KEY(agency_id,rental_id) REFERENCES tenancy.rental_contracts(agency_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(agency_id,actor_membership_id) REFERENCES tenancy.memberships(agency_id,id) ON DELETE RESTRICT
);
ALTER TABLE app_private.rental_command_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.rental_command_receipts FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.rental_command_receipts FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT,INSERT ON app_private.rental_command_receipts TO contratpro_rental_writer;
CREATE POLICY e43_command_read ON app_private.rental_command_receipts FOR SELECT TO contratpro_rental_writer
  USING(actor_membership_id=app_private.rental_member(agency_id));
CREATE POLICY e43_command_insert ON app_private.rental_command_receipts FOR INSERT TO contratpro_rental_writer
  WITH CHECK(actor_membership_id=app_private.rental_member(agency_id));
DO $inspection_trigger_authority$
DECLARE fn oid:=to_regprocedure('app_private.rental_receipt_immutable()'); saved_acl aclitem[]; saved_edges jsonb; saved_role text:=current_setting('role');
BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres' OR fn IS NULL
  OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=fn AND proowner='contratpro_rental_writer'::regrole AND NOT prosecdef AND prorettype='pg_catalog.trigger'::regtype
    AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='ade070e3a5464bebec31e60f34aa9f656d4faaeb77b5e58ca1b91432a38b2942')
  OR has_function_privilege('postgres',fn,'EXECUTE')
  OR NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole AND member='postgres'::regrole AND admin_option)
  OR EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole)
 THEN RAISE EXCEPTION '0035_TRIGGER_AUTHORITY_PRECONDITION' USING ERRCODE='42501'; END IF;
 SELECT proacl INTO saved_acl FROM pg_proc WHERE oid=fn;
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY oid),'[]') INTO saved_edges FROM pg_auth_members x;
 GRANT contratpro_rental_writer TO postgres WITH ADMIN FALSE, INHERIT FALSE, SET TRUE GRANTED BY postgres;
 -- AUTHORITY_TEST_AFTER_EDGE
 EXECUTE 'SET LOCAL ROLE contratpro_rental_writer';
 GRANT EXECUTE ON FUNCTION app_private.rental_receipt_immutable() TO postgres;
 EXECUTE 'RESET ROLE';
 -- AUTHORITY_TEST_AFTER_EXECUTE
 CREATE TRIGGER e43_receipt_immutable BEFORE UPDATE OR DELETE ON app_private.rental_command_receipts FOR EACH ROW EXECUTE FUNCTION app_private.rental_receipt_immutable();
 -- AUTHORITY_TEST_AFTER_TRIGGER
 EXECUTE 'SET LOCAL ROLE contratpro_rental_writer';
 REVOKE EXECUTE ON FUNCTION app_private.rental_receipt_immutable() FROM postgres;
 EXECUTE 'RESET ROLE';
 REVOKE contratpro_rental_writer FROM postgres GRANTED BY postgres RESTRICT;
 IF (SELECT proacl FROM pg_proc WHERE oid=fn) IS DISTINCT FROM saved_acl
  OR (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY oid),'[]') FROM pg_auth_members x) IS DISTINCT FROM saved_edges
  OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=fn AND proowner='contratpro_rental_writer'::regrole AND NOT prosecdef
    AND encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex')='ade070e3a5464bebec31e60f34aa9f656d4faaeb77b5e58ca1b91432a38b2942')
 THEN RAISE EXCEPTION '0035_TRIGGER_AUTHORITY_NOT_RESTORED'; END IF;
 IF saved_role<>'none' THEN EXECUTE format('SET LOCAL ROLE %I',saved_role); END IF;
END $inspection_trigger_authority$;

-- Pin/copy the existing driver implementation before replacing its public wrapper.
DO $copy$
DECLARE source text;
BEGIN
  SELECT prosrc INTO STRICT source FROM pg_proc WHERE oid='public.contratpro_rental_set_driver(uuid,uuid,integer,uuid,uuid)'::regprocedure;
  EXECUTE 'CREATE FUNCTION app_private.e43_driver_change(p_agency_id uuid,p_id uuid,p_version integer,p_request_id uuid,p_client_id uuid) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS '||quote_literal(source);
END $copy$;
REVOKE ALL ON FUNCTION app_private.e43_driver_change(uuid,uuid,integer,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.e43_driver_change(uuid,uuid,integer,uuid,uuid) TO contratpro_rental_writer;

CREATE FUNCTION public.contratpro_rental_command(p_agency_id uuid,p_id uuid,p_version integer,p_request_id uuid,p_operation text,p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE actor uuid; command jsonb; old app_private.rental_command_receipts; result jsonb;
BEGIN
  actor:=app_private.rental_member(p_agency_id);
  IF p_id IS NULL OR p_request_id IS NULL OR p_version IS NULL OR p_version NOT BETWEEN 1 AND 2147483646 OR p_operation IS NULL
    OR p_operation NOT IN('update','driver','confirm','cancel','extend') OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR pg_column_size(p_data)>32768 THEN
    RAISE EXCEPTION 'Invalid command' USING ERRCODE='22023'; END IF;
  IF (p_operation IN('confirm','cancel') AND p_data<>'{}'::jsonb)
    OR (p_operation='driver' AND (NOT(p_data ? 'clientId') OR (SELECT count(*) FROM jsonb_object_keys(p_data))<>1 OR jsonb_typeof(p_data->'clientId') NOT IN('string','null')))
    OR (p_operation='extend' AND ((SELECT count(*) FROM jsonb_object_keys(p_data))<>1 OR jsonb_typeof(p_data->'end') IS DISTINCT FROM 'string')) THEN
    RAISE EXCEPTION 'Invalid command shape' USING ERRCODE='22023'; END IF;
  command:=jsonb_build_object('id',p_id,'operation',p_operation,'version',p_version,'data',p_data);
  PERFORM pg_advisory_xact_lock(hashtextextended('e43:command:'||p_agency_id::text||':'||actor::text||':'||p_request_id::text,0));
  SELECT * INTO old FROM app_private.rental_command_receipts WHERE agency_id=p_agency_id AND actor_membership_id=actor AND request_id=p_request_id;
  IF FOUND THEN
    IF old.command IS DISTINCT FROM command THEN RAISE EXCEPTION 'Command key reused' USING ERRCODE='40001'; END IF;
    RETURN old.result;
  END IF;
  PERFORM 1 FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
  IF p_operation='driver' THEN result:=app_private.e43_driver_change(p_agency_id,p_id,p_version,p_request_id,(p_data->>'clientId')::uuid);
  ELSE result:=app_private.rental_change(p_agency_id,p_id,p_version,p_request_id,p_operation,p_data); END IF;
  INSERT INTO app_private.rental_command_receipts VALUES(p_agency_id,actor,p_request_id,p_id,command,result,clock_timestamp());
  RETURN result;
EXCEPTION WHEN invalid_text_representation THEN RAISE EXCEPTION 'Invalid command input' USING ERRCODE='22023';
END $f$;

CREATE FUNCTION public.contratpro_rental_command_result(p_agency_id uuid,p_id uuid,p_version integer,p_request_id uuid,p_operation text,p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE actor uuid; old app_private.rental_command_receipts; current_version integer;
BEGIN
  actor:=app_private.rental_member(p_agency_id);
  IF p_id IS NULL OR p_request_id IS NULL OR p_version IS NULL OR p_version NOT BETWEEN 1 AND 2147483646 OR p_operation IS NULL
    OR p_operation NOT IN('update','driver','confirm','cancel','extend') OR jsonb_typeof(p_data) IS DISTINCT FROM 'object' OR pg_column_size(p_data)>32768 THEN
    RAISE EXCEPTION 'Invalid reconciliation' USING ERRCODE='22023'; END IF;
  SELECT version INTO current_version FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
  SELECT * INTO old FROM app_private.rental_command_receipts WHERE agency_id=p_agency_id AND actor_membership_id=actor AND request_id=p_request_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('status','not-recorded','currentVersion',current_version); END IF;
  IF old.command IS DISTINCT FROM jsonb_build_object('id',p_id,'operation',p_operation,'version',p_version,'data',p_data) THEN RAISE EXCEPTION 'Command key reused' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('status','confirmed','result',old.result,'currentVersion',current_version);
END $f$;
REVOKE ALL ON FUNCTION public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb),public.contratpro_rental_command_result(uuid,uuid,integer,uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;

-- Same OIDs/ACLs, no stale SQL-function plan can bypass the new command receipt.
CREATE TEMP TABLE e43_rental_edges ON COMMIT DROP AS SELECT * FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole;
GRANT contratpro_rental_writer TO postgres WITH INHERIT TRUE, SET TRUE GRANTED BY postgres;
CREATE OR REPLACE FUNCTION public.contratpro_rental_update_draft(p_agency_id uuid,p_id uuid,p_version integer,p_request_id uuid,p_details jsonb) RETURNS jsonb
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$ SELECT public.contratpro_rental_command(p_agency_id,p_id,p_version,p_request_id,'update',p_details) $f$;
CREATE OR REPLACE FUNCTION public.contratpro_rental_extend(p_agency_id uuid,p_id uuid,p_version integer,p_request_id uuid,p_details jsonb) RETURNS jsonb
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$ SELECT public.contratpro_rental_command(p_agency_id,p_id,p_version,p_request_id,'extend',p_details) $f$;
CREATE OR REPLACE FUNCTION public.contratpro_rental_cancel(p_agency_id uuid,p_id uuid,p_version integer,p_request_id uuid) RETURNS jsonb
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$ SELECT public.contratpro_rental_command(p_agency_id,p_id,p_version,p_request_id,'cancel','{}'::jsonb) $f$;
CREATE OR REPLACE FUNCTION public.contratpro_rental_confirm(p_agency_id uuid,p_id uuid,p_version integer,p_request_id uuid) RETURNS jsonb
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$ SELECT public.contratpro_rental_command(p_agency_id,p_id,p_version,p_request_id,'confirm','{}'::jsonb) $f$;
CREATE OR REPLACE FUNCTION public.contratpro_rental_set_driver(p_agency_id uuid,p_id uuid,p_version integer,p_request_id uuid,p_client_id uuid) RETURNS jsonb
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$ SELECT public.contratpro_rental_command(p_agency_id,p_id,p_version,p_request_id,'driver',jsonb_build_object('clientId',p_client_id)) $f$;

GRANT EXECUTE ON FUNCTION public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb),public.contratpro_rental_command_result(uuid,uuid,integer,uuid,text,jsonb) TO authenticated;
DO $owners$
DECLARE writer oid:='contratpro_rental_writer'::regrole; edges jsonb; edge pg_auth_members%ROWTYPE;
BEGIN
  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.oid),'[]') INTO edges FROM pg_temp.e43_rental_edges e;
  SELECT * INTO edge FROM pg_temp.e43_rental_edges WHERE member='postgres'::regrole AND grantor='postgres'::regrole;
  GRANT contratpro_rental_writer TO postgres WITH INHERIT FALSE, SET TRUE GRANTED BY postgres;
  GRANT CREATE ON SCHEMA public,app_private TO contratpro_rental_writer;
  ALTER FUNCTION public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb) OWNER TO contratpro_rental_writer;
  ALTER FUNCTION public.contratpro_rental_command_result(uuid,uuid,integer,uuid,text,jsonb) OWNER TO contratpro_rental_writer;
  ALTER FUNCTION app_private.e43_driver_change(uuid,uuid,integer,uuid,uuid) OWNER TO contratpro_rental_writer;
  REVOKE CREATE ON SCHEMA public,app_private FROM contratpro_rental_writer;
  IF edge.oid IS NULL THEN REVOKE contratpro_rental_writer FROM postgres GRANTED BY postgres RESTRICT;
  ELSE EXECUTE format('GRANT contratpro_rental_writer TO postgres WITH INHERIT %s, SET %s GRANTED BY postgres',CASE WHEN edge.inherit_option THEN 'TRUE' ELSE 'FALSE' END,CASE WHEN edge.set_option THEN 'TRUE' ELSE 'FALSE' END); END IF;
  IF (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.oid),'[]') FROM pg_auth_members e WHERE e.roleid=writer) IS DISTINCT FROM edges THEN RAISE EXCEPTION '0035_ROLE_EDGES_CHANGED'; END IF;
END $owners$;


CREATE FUNCTION app_private.e43_payment_valid(p jsonb) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
  IF jsonb_typeof(p) IS DISTINCT FROM 'object' OR NOT(p ?& ARRAY['kind','amountMinor','method','date','reference','reason','reverses'])
    OR (SELECT count(*) FROM jsonb_object_keys(p))<>7 THEN RETURN false; END IF;
  IF EXISTS(SELECT FROM jsonb_each(p) e WHERE e.key<>'reverses' AND jsonb_typeof(e.value)<>'string')
    OR p->>'kind' NOT IN('advance','payment','deposit-in','deposit-out','reversal')
    OR p->>'method' NOT IN('cash','bank-transfer','card','cheque','other') OR p->>'amountMinor' !~ '^[1-9][0-9]{0,17}$'
    OR p->>'date' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' OR to_char((p->>'date')::date,'YYYY-MM-DD')<>p->>'date'
    OR length(p->>'reference')>120 OR length(p->>'reason')>400 OR p->>'reference' ~ '[[:cntrl:]]' OR p->>'reason' ~ '[[:cntrl:]]'
    OR (p->>'kind'='reversal' AND (jsonb_typeof(p->'reverses') IS DISTINCT FROM 'string' OR nullif(btrim(p->>'reason'),'') IS NULL))
    OR (p->>'kind'<>'reversal' AND p->'reverses'<>'null'::jsonb) THEN RETURN false; END IF;
  IF p->>'kind'='reversal' THEN PERFORM (p->>'reverses')::uuid; END IF;
  RETURN true;
EXCEPTION WHEN invalid_text_representation OR invalid_datetime_format OR datetime_field_overflow THEN RETURN false;
END $f$;
REVOKE ALL ON FUNCTION app_private.e43_payment_valid(jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.e43_payment_valid(jsonb) TO contratpro_a1_writer;

CREATE FUNCTION app_private.e43_a1_result(aid uuid,p jsonb) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE v_actor uuid; old app_private.a1_receipts; command text; v_input jsonb;
BEGIN
  v_actor:=app_private.a1_member(aid); command:=p->>'command'; v_input:=p->'input';
  IF command IS NULL OR command NOT IN('rental-create','locations','signer-select','payment') OR jsonb_typeof(v_input) IS DISTINCT FROM 'object'
    OR v_input->>'requestId' IS NULL THEN RAISE EXCEPTION 'Invalid reconciliation' USING ERRCODE='22023'; END IF;
  IF command='payment' AND NOT(app_private.a1_owner(aid,v_actor) OR app_private.a1_capability(aid,v_actor,'rentals.payments')) THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
  IF command<>'rental-create' AND NOT EXISTS(SELECT FROM tenancy.rental_contracts WHERE agency_id=aid AND id=(v_input->>'rentalId')::uuid) THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
  SELECT * INTO old FROM app_private.a1_receipts WHERE agency_id=aid AND actor=v_actor AND request_id=(v_input->>'requestId')::uuid;
  IF NOT FOUND THEN RETURN '{"status":"not-recorded"}'::jsonb; END IF;
  IF old.input IS DISTINCT FROM jsonb_build_object('agencyId',aid,'action',command,'input',v_input) THEN RAISE EXCEPTION 'Command key reused' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('status','confirmed','result',old.result);
END $f$;
REVOKE ALL ON FUNCTION app_private.e43_a1_result(uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.e43_a1_result(uuid,jsonb) TO contratpro_a1_writer;

-- Adapt only exact, pinned anchors of the current 0031 gateway. Old receipt
-- lookup stays BEFORE the stricter validation, preserving historical replays.
DO $a1$
DECLARE source text; definition text; before_sql text; after_sql text; edges jsonb; edge pg_auth_members%ROWTYPE; writer oid:='contratpro_a1_writer'::regrole;
BEGIN
  SELECT prosrc,pg_get_functiondef(oid) INTO STRICT source,definition FROM pg_proc WHERE oid='public.contratpro_a1(text,text)'::regprocedure;
  before_sql:=' req:=(p->>''requestId'')::uuid;';
  IF (length(source)-length(replace(source,before_sql,'')))/length(before_sql)<>1 THEN RAISE EXCEPTION '0035_A1_RECONCILIATION_ANCHOR'; END IF;
  source:=replace(source,before_sql,' IF action=''rental-command-result'' THEN RETURN app_private.e43_a1_result(aid,p); END IF;'||E'\n'||before_sql);
  before_sql:='IF p->''payment''->>''amountMinor''!~'; after_sql:='IF NOT app_private.e43_payment_valid(p->''payment'') OR p->''payment''->>''amountMinor''!~';
  IF (length(source)-length(replace(source,before_sql,'')))/length(before_sql)<>1 THEN RAISE EXCEPTION '0035_A1_PAYMENT_ANCHOR'; END IF;
  source:=replace(source,before_sql,after_sql);
  before_sql:='''totalMinor'',r.total_minor::text,'; after_sql:='''totalMinor'',r.total_minor::text,''depositPlannedMinor'',r.deposit_minor::text,';
  IF (length(source)-length(replace(source,before_sql,'')))/length(before_sql)<>1 THEN RAISE EXCEPTION '0035_A1_TOTAL_ANCHOR'; END IF;
  source:=replace(source,before_sql,after_sql);
  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.oid),'[]') INTO edges FROM pg_auth_members e WHERE e.roleid=writer;
  SELECT * INTO edge FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole AND grantor='postgres'::regrole;
  GRANT contratpro_a1_writer TO postgres WITH INHERIT TRUE GRANTED BY postgres;
  EXECUTE replace(definition,(SELECT prosrc FROM pg_proc WHERE oid='public.contratpro_a1(text,text)'::regprocedure),source);
  IF edge.oid IS NULL THEN REVOKE contratpro_a1_writer FROM postgres GRANTED BY postgres RESTRICT;
  ELSE EXECUTE format('GRANT contratpro_a1_writer TO postgres WITH INHERIT %s, SET %s GRANTED BY postgres',CASE WHEN edge.inherit_option THEN 'TRUE' ELSE 'FALSE' END,CASE WHEN edge.set_option THEN 'TRUE' ELSE 'FALSE' END); END IF;
  IF (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.oid),'[]') FROM pg_auth_members e WHERE e.roleid=writer) IS DISTINCT FROM edges THEN RAISE EXCEPTION '0035_A1_ROLE_EDGES_CHANGED'; END IF;
END $a1$;
DO $post$
DECLARE before jsonb; after jsonb;
BEGIN
 SELECT value INTO before FROM pg_temp.e43_authorities;
 SELECT jsonb_build_object(
 'edges',(SELECT jsonb_agg(to_jsonb(x) ORDER BY oid) FROM pg_auth_members x),
 'policies',(SELECT jsonb_agg(to_jsonb(x) ORDER BY schemaname,tablename,policyname) FROM pg_policies x WHERE tablename<>'rental_command_receipts'),
 'schemas',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'acl',nspacl) ORDER BY oid) FROM pg_namespace WHERE nspname IN('public','app_private','tenancy')),
 'functions',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'owner',proowner,'acl',proacl,'definer',prosecdef,'config',proconfig) ORDER BY oid) FROM pg_proc WHERE oid IN(SELECT (x->>'oid')::oid FROM jsonb_array_elements(before->'functions') x))
 ) INTO after;
 IF before IS DISTINCT FROM after THEN RAISE EXCEPTION '0035_EXISTING_AUTHORITY_CHANGED'; END IF;
 IF NOT EXISTS(SELECT FROM pg_class WHERE oid='app_private.rental_command_receipts'::regclass AND relrowsecurity AND relforcerowsecurity)
   OR has_table_privilege('authenticated','app_private.rental_command_receipts','SELECT,INSERT,UPDATE,DELETE')
   OR has_table_privilege('contratpro_rental_writer','app_private.rental_command_receipts','UPDATE,DELETE')
   OR has_function_privilege('anon','public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)','EXECUTE')
   OR has_function_privilege('authenticated','app_private.e43_driver_change(uuid,uuid,integer,uuid,uuid)','EXECUTE') THEN RAISE EXCEPTION '0035_NEW_AUTHORITY_INVALID'; END IF;
 IF (SELECT encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex') FROM pg_proc WHERE oid='public.contratpro_a1(text,text)'::regprocedure)<>'c962561152a9b16d85714ed0ed84dd3c866f7e4db7a16014e905715fd5ce57e9' THEN RAISE EXCEPTION '0035_A1_RESULT_MISMATCH'; END IF;
 IF EXISTS(SELECT FROM pg_class c CROSS JOIN LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) x
   WHERE c.oid='app_private.rental_command_receipts'::regclass AND x.grantee<>c.relowner
     AND (x.grantee<>'contratpro_rental_writer'::regrole OR x.privilege_type NOT IN('SELECT','INSERT') OR x.is_grantable))
   OR EXISTS(SELECT FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x
    WHERE p.oid IN('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)'::regprocedure,'public.contratpro_rental_command_result(uuid,uuid,integer,uuid,text,jsonb)'::regprocedure,
      'app_private.e43_driver_change(uuid,uuid,integer,uuid,uuid)'::regprocedure,'app_private.e43_payment_valid(jsonb)'::regprocedure,'app_private.e43_a1_result(uuid,jsonb)'::regprocedure)
     AND x.grantee<>p.proowner AND (x.is_grantable OR x.privilege_type<>'EXECUTE' OR x.grantee<>CASE
      WHEN p.proname IN('contratpro_rental_command','contratpro_rental_command_result') THEN 'authenticated'::regrole
      WHEN p.proname='e43_driver_change' THEN 'contratpro_rental_writer'::regrole ELSE 'contratpro_a1_writer'::regrole END)) THEN RAISE EXCEPTION '0035_UNEXPECTED_DEFAULT_ACL'; END IF;
END $post$;
-- E4.3 IMPLEMENTATION END
INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261209003500');
COMMIT;
