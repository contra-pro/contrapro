-- LOCAL ONLY; not installation authorized. Coordinated new application required.
BEGIN;
DO $local$ BEGIN IF current_database()<>'postgres' OR session_user<>'postgres' OR current_user<>session_user OR inet_server_addr() IS NOT NULL OR current_setting('listen_addresses')<>'127.0.0.1' OR (SELECT system_identifier::text FROM pg_control_system())<>'7721811552849371183' OR current_setting('server_version_num')<>'170011' OR NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'isolated target required'; END IF; END $local$;
SET LOCAL search_path=pg_catalog;SET LOCAL row_security=on;SET LOCAL lock_timeout='2s';SET LOCAL statement_timeout='30s';
LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
DO $guard$ DECLARE item record;BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres' OR NOT (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) OR NOT(SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION '0040_INSTALLER_MISMATCH';END IF;
 IF (SELECT count(*)<>28 OR max(version)<>'20261213003900' FROM supabase_migrations.schema_migrations) OR EXISTS(SELECT FROM supabase_migrations.schema_migrations WHERE version='20261215004000') THEN RAISE EXCEPTION '0040_PREDECESSOR_HISTORY_NO_REPLAY';END IF;
 IF to_regclass('app_private.upload_tickets') IS NOT NULL OR EXISTS(SELECT FROM storage.objects WHERE bucket_id='contract-documents') THEN RAISE EXCEPTION '0040_PREEXISTING_BYTES_REQUIRE_EXPLICIT_BACKFILL';END IF;
 IF EXISTS(SELECT FROM app_private.contract_template_versions) OR EXISTS(SELECT FROM app_private.contract_artifacts)
  OR EXISTS(SELECT FROM app_private.signing_objects) OR EXISTS(SELECT FROM app_private.agency_logo_objects)
 THEN RAISE EXCEPTION '0040_PUBLISHED_REFERENCES_REQUIRE_EXPLICIT_BACKFILL';END IF;
 IF pg_has_role('authenticated','service_role','SET') OR pg_has_role('anon','service_role','SET') THEN RAISE EXCEPTION '0040_SERVICE_ROLE_IMPERSONATION';END IF;
 FOR item IN SELECT * FROM (VALUES ('public.contratpro_documents(uuid,text,jsonb)','dc6e1a99bb4987f6c27b0103612953b3c554e1cec1c033f93069788ceb387200','contratpro_rental_writer'),('public.contratpro_signing_agency(text,text)','eacb8888432118dd4417a3e23f545a0ecbf2ca491dc1b65faedf467cb5015dc9','contratpro_rental_writer'),('public.contratpro_signing_public(text,text)','ccb7f29a228ebd4119f99424b6ad7710f61eb3e3b3ddd7e8d3e5d30f2d2d0ab1','contratpro_rental_writer'),('public.contratpro_a1(text,text)','505b956089bd924dbda9e3d3c1b1f4ec844e0a1ffb99f897c052e5b8b533b20d','contratpro_a1_writer'),('public.contratpro_maintenance_worker(text,text)','2bce30b02e82f8442c59389e634d2f0564b3a4948d118d41b389571f8280dc59','contratpro_maintenance')) e(signature,sha,owner) LOOP
 IF NOT EXISTS(SELECT FROM pg_proc p WHERE oid=to_regprocedure(item.signature) AND proowner=item.owner::regrole AND prosecdef AND encode(sha256(convert_to(replace(prosrc,chr(13)||chr(10),chr(10)),'UTF8')),'hex')=item.sha) THEN RAISE EXCEPTION '0040_SOURCE_OR_AUTHORITY_MISMATCH: %',item.signature;END IF;END LOOP;
 IF NOT pg_has_role(current_user,(SELECT relowner FROM pg_class WHERE oid='storage.objects'::regclass),'USAGE') AND NOT COALESCE(NULLIF(current_setting('supautils.policy_grants',true),'')::jsonb->current_user ? 'storage.objects',false) THEN RAISE EXCEPTION '0040_MANAGED_POLICY_AUTHORITY_UNVERIFIED';END IF;
END $guard$;
CREATE TEMP TABLE a40_before ON COMMIT DROP AS SELECT (SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY oid),'[]') FROM pg_auth_members m) edges,(SELECT jsonb_object_agg(nspname,to_jsonb(nspacl)) FROM pg_namespace WHERE nspname IN('app_private','public','storage')) schemas;
CREATE TEMP TABLE a40_data ON COMMIT DROP AS SELECT name,hash FROM (VALUES ('storage.objects',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM storage.objects r)),('app_private.billing_usage',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.billing_usage r)),('app_private.billing_reservations',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.billing_reservations r)),('app_private.contract_objects',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.contract_objects r)),('app_private.contract_templates',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.contract_templates r)),('app_private.contract_template_versions',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.contract_template_versions r)),('app_private.signing_objects',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.signing_objects r)),('app_private.agency_logo_objects',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.agency_logo_objects r))) e(name,hash);
DO $temp$ DECLARE role_name text;BEGIN FOREACH role_name IN ARRAY ARRAY['contratpro_rental_writer','contratpro_a1_writer','contratpro_billing_writer','contratpro_maintenance'] LOOP
 IF EXISTS(SELECT FROM pg_auth_members WHERE roleid=role_name::regrole AND member='postgres'::regrole) THEN RAISE EXCEPTION '0040_TEMP_AUTHORITY_BASELINE';END IF;
 IF has_schema_privilege(role_name,'public','CREATE') OR has_schema_privilege(role_name,'app_private','CREATE') THEN RAISE EXCEPTION '0040_UNEXPECTED_EXISTING_WRITER_CREATE';END IF;

 EXECUTE format('GRANT CREATE ON SCHEMA public,app_private TO %I',role_name);
 END LOOP;END $temp$;
-- LOCAL CANDIDATE BODY. Installer supplies exact predecessor/source/authority guards.
-- No Storage record DML. Credentials are outside this migration.
CREATE TABLE app_private.upload_objects(
 agency_id uuid NOT NULL,key text PRIMARY KEY,sha256 text NOT NULL CHECK(sha256~'^[a-f0-9]{64}$'),
 bytes bigint NOT NULL CHECK(bytes BETWEEN 1 AND 10485760),state text NOT NULL CHECK(state IN('reserved','uploading','published','deleting','deleted')),
 ticket_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE app_private.upload_tickets(
 id uuid PRIMARY KEY,agency_id uuid NOT NULL,key text NOT NULL REFERENCES app_private.upload_objects(key),
 fence uuid NOT NULL DEFAULT gen_random_uuid(),state text NOT NULL CHECK(state IN('reserved','uploading','existing','verifying','published','cancelled')),
 facts jsonb NOT NULL,subject uuid,receipt jsonb,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),published_at timestamptz,
 CHECK((state='published')=(published_at IS NOT NULL))
);
ALTER TABLE app_private.upload_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.upload_objects FORCE ROW LEVEL SECURITY;
ALTER TABLE app_private.upload_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.upload_tickets FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.upload_objects,app_private.upload_tickets FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE app_private.upload_deletions(
 id uuid PRIMARY KEY,key text NOT NULL UNIQUE,agency_id uuid NOT NULL,subject uuid,authority jsonb,
 fence uuid NOT NULL DEFAULT gen_random_uuid(),state text NOT NULL CHECK(state IN('planned','claimed','deleted')),
 checksum text NOT NULL,bytes bigint NOT NULL CHECK(bytes BETWEEN 1 AND 10485760),
 storage_identity jsonb,never_claimed boolean NOT NULL,receipt jsonb,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CHECK((subject IS NOT NULL)<>(authority IS NOT NULL)),CHECK(checksum~'^[a-f0-9]{64}$')
);
ALTER TABLE app_private.upload_deletions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.upload_deletions FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.upload_deletions FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION app_private.a40_storage_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE o app_private.upload_objects;
BEGIN
 IF TG_OP='DELETE' THEN
  IF OLD.bucket_id='contract-documents' AND NOT EXISTS(SELECT FROM app_private.upload_deletions d
   WHERE d.key=OLD.name AND d.state='claimed' AND NOT d.never_claimed)
  THEN RAISE EXCEPTION 'Controlled deletion requires reconciliation' USING ERRCODE='42501';END IF;
  RETURN OLD;
 END IF;
 IF TG_OP='UPDATE' AND OLD.bucket_id='contract-documents' AND ROW(NEW.bucket_id,NEW.name) IS DISTINCT FROM ROW(OLD.bucket_id,OLD.name)
 THEN RAISE EXCEPTION 'Immutable object identity' USING ERRCODE='42501';END IF;
 IF NEW.bucket_id<>'contract-documents' THEN RETURN NEW;END IF;
 SELECT * INTO o FROM app_private.upload_objects WHERE key=NEW.name FOR SHARE;
 IF TG_OP='UPDATE' AND o.state='published' AND (to_jsonb(NEW)-'last_accessed_at') IS NOT DISTINCT FROM (to_jsonb(OLD)-'last_accessed_at') THEN RETURN NEW;END IF;
 IF o.key IS NULL OR o.state<>'uploading' OR NOT EXISTS(SELECT FROM app_private.upload_tickets t WHERE t.id=o.ticket_id AND t.state='uploading')
 THEN RAISE EXCEPTION 'Claimed admission required' USING ERRCODE='42501';END IF;
 -- Authorization-only rollback probes may lack measured metadata. Such a row cannot
 -- be published: capacity stays reserved and finalization requires exact metadata+GET.
 IF NEW.metadata ? 'size' AND (jsonb_typeof(NEW.metadata->'size') IS DISTINCT FROM 'number'
  OR NEW.metadata->>'size'!~'^[0-9]+$' OR (NEW.metadata->>'size')::numeric<>o.bytes)
 THEN RAISE EXCEPTION 'Stored size differs from reserved bytes' USING ERRCODE='22023';END IF;
 RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION app_private.a40_storage_guard() FROM PUBLIC,anon,authenticated,service_role;
-- All new ledger functions below are owned by the existing non-superuser postgres
-- installer (BYPASSRLS is explicitly prechecked); no historical helpers are granted to it.
CREATE FUNCTION app_private.a40_context(p_kind text,p_args jsonb) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
 SELECT current_setting('role')='service_role' AND EXISTS(
 SELECT FROM app_private.upload_tickets t WHERE t.id::text=current_setting('contratpro.upload_publication',true)
 AND t.state='verifying' AND t.facts->'publication'->>'kind'=p_kind
 AND CASE WHEN p_kind='documents' THEN jsonb_build_object('agencyId',t.agency_id,'action',t.facts->'publication'->>'action','input',t.facts->'publication'->'input')=p_args
 ELSE t.facts->'publication'->>'payload'=p_args->>'payload' AND t.facts->'publication'->>'mac'=p_args->>'mac' END)
$f$;
REVOKE ALL ON FUNCTION app_private.a40_context(text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.a40_context(text,jsonb) TO contratpro_rental_writer,contratpro_a1_writer;

CREATE FUNCTION app_private.a40_admitted(p_key text) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
 SELECT EXISTS(SELECT FROM app_private.upload_objects o JOIN tenancy.memberships m ON m.agency_id=o.agency_id
  JOIN tenancy.agencies a ON a.id=m.agency_id WHERE o.key=p_key AND o.state='published' AND m.state='active' AND a.state='active'
  AND m.user_id=app_private.canonical_auth_user())
$f$;
REVOKE ALL ON FUNCTION app_private.a40_admitted(text) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION app_private.a40_admitted(text) TO authenticated;

CREATE FUNCTION app_private.a40_reference_fence() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE d app_private.upload_deletions;
BEGIN
 SELECT * INTO d FROM app_private.upload_deletions WHERE agency_id=NEW.agency_id AND to_jsonb(NEW)::text LIKE '%'||key||'%' LIMIT 1;
 IF d.id IS NULL THEN RETURN NEW;END IF;
 IF TG_TABLE_NAME='contract_objects' AND TG_OP='UPDATE' THEN
  IF current_setting('role')='service_role' AND current_setting('contratpro.upload_deletion',true)=d.id::text AND d.state='planned'
   AND NEW.state='deleting' AND (to_jsonb(NEW)-'state') IS NOT DISTINCT FROM (to_jsonb(OLD)-'state') THEN RETURN NEW;END IF;
 END IF;
 RAISE EXCEPTION 'Object fenced against resurrection or new references' USING ERRCODE='40001';
END $f$;
REVOKE ALL ON FUNCTION app_private.a40_reference_fence() FROM PUBLIC,anon,authenticated,service_role;

-- Billing bridge is transferred to billing_writer by the installer. Only the new
-- postgres-owned admission gateway can invoke it; no broad historical EXECUTE grant.
CREATE FUNCTION app_private.a40_billing(aid uuid,p_key text,p_bytes bigint,p_consume boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE logical text:='contract-documents:'||p_key;prior app_private.billing_reservations;admitted boolean;
BEGIN
 PERFORM set_config('contratpro.billing_agency',aid::text,true);
 PERFORM 1 FROM app_private.billing_subscriptions WHERE agency_id=aid FOR UPDATE;
 SELECT * INTO prior FROM app_private.billing_reservations WHERE agency_id=aid AND metric='storage' AND logical_key=logical;
 IF prior.state IN('reserved','consumed') THEN
  IF prior.units<>p_bytes THEN RAISE EXCEPTION 'Admission size conflict' USING ERRCODE='40001';END IF;
 ELSE
  SELECT split_part(p_key,'/',2)='issued' AND EXISTS(SELECT FROM app_private.billing_reservations WHERE agency_id=aid AND metric='signatures' AND logical_key=split_part(p_key,'/',3) AND state='consumed') INTO admitted;
  IF admitted THEN
   INSERT INTO app_private.billing_usage(agency_id,metric,bucket,used,reserved) VALUES(aid,'storage','current',0,p_bytes)
    ON CONFLICT(agency_id,metric,bucket) DO UPDATE SET reserved=billing_usage.reserved+p_bytes;
   INSERT INTO app_private.billing_reservations VALUES(aid,'storage',logical,'current',p_bytes,'reserved')
    ON CONFLICT(agency_id,metric,logical_key) DO UPDATE SET bucket='current',units=p_bytes,state='reserved';
  ELSE PERFORM app_private.billing_reserve(aid,'storage',logical,p_bytes);END IF;
 END IF;
 IF p_consume THEN PERFORM app_private.billing_settle(aid,'storage',logical,true);END IF;
END $f$;
REVOKE ALL ON FUNCTION app_private.a40_billing(uuid,text,bigint,boolean) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION app_private.a40_template_reserve(aid uuid,tid uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
BEGIN
 PERFORM app_private.billing_reserve(aid,'templates',tid::text,1);
END $f$;
REVOKE ALL ON FUNCTION app_private.a40_template_reserve(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.contratpro_upload_admission(p_action text,p_input jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE t app_private.upload_tickets;o app_private.upload_objects;aid uuid;key_value text;subject_value uuid;
 f jsonb;pub jsonb;args jsonb;result jsonb;domain text;action_value text;oldclaims text;oldsub text;oldrole text;
BEGIN
 IF current_setting('role')<>'service_role' THEN RAISE EXCEPTION 'Server admission authority required' USING ERRCODE='42501';END IF;
 IF p_input IS NULL OR jsonb_typeof(p_input)<>'object' OR pg_column_size(p_input)>1048576 THEN RAISE EXCEPTION 'Invalid admission input' USING ERRCODE='22023';END IF;
 IF p_action='version' THEN RETURN '{"contractVersion":40,"admissionVersion":1}'::jsonb;END IF;
 IF p_action='worker-cleanup-claim' THEN
  IF (p_input->>'payload')::jsonb->>'action' IS DISTINCT FROM 'cleanup-claim' THEN RAISE EXCEPTION 'Cleanup claim required' USING ERRCODE='42501';END IF;
  RETURN app_private.a40_worker(p_input,'call');
 END IF;
 IF p_action IN('maintenance-list','maintenance-begin','maintenance-claim','maintenance-finish','maintenance-status')
 THEN RETURN app_private.a40_maintenance(p_action,p_input);END IF;
 IF p_action='stage' THEN
  IF NOT(p_input ?& ARRAY['publication','subject']) OR jsonb_typeof(p_input->'publication') IS DISTINCT FROM 'object'
   OR NOT((p_input->'publication') ?& ARRAY['kind','action','agencyId','input'])
   OR jsonb_typeof(p_input->'publication'->'input') IS DISTINCT FROM 'object'
   OR EXISTS(SELECT FROM jsonb_each(p_input->'publication') e WHERE e.key IN('kind','action','agencyId','input') AND e.value='null'::jsonb)
   THEN RAISE EXCEPTION 'Invalid stage shape' USING ERRCODE='22023';END IF;
  pub:=p_input->'publication';domain:=pub->>'kind';action_value:=pub->>'action';aid:=(pub->>'agencyId')::uuid;subject_value:=(p_input->>'subject')::uuid;
  IF NOT((domain='documents' AND action_value IN('reserve','preview-reserve')) OR(domain='a1' AND action_value='logo-reserve') OR(domain='generation-worker' AND action_value='reserve') OR(domain IN('signing-agency','signing-public') AND action_value IN('stage-agency','stage-final','external-stage'))) OR(domain NOT IN('signing-public','generation-worker') AND subject_value IS NULL) THEN RAISE EXCEPTION 'Stage denied' USING ERRCODE='42501';END IF;
  IF domain='generation-worker' THEN
   IF (pub->>'payload')::jsonb->>'action' IS DISTINCT FROM 'generation-step' OR (pub->>'payload')::jsonb->'input'->>'step' IS DISTINCT FROM action_value
    OR (pub->>'payload')::jsonb->'input'->'input' IS DISTINCT FROM pub->'input' OR (pub->>'payload')::jsonb->'input'->>'agencyId' IS DISTINCT FROM aid::text THEN RAISE EXCEPTION 'Generation envelope mismatch' USING ERRCODE='22023';END IF;
   RETURN app_private.a40_worker(pub,'call');
  END IF;
  IF domain<>'documents' AND (pub->>'payload' IS NULL OR pub->>'mac' IS NULL OR (pub->>'payload')::jsonb->>'action' IS DISTINCT FROM action_value OR (pub->>'payload')::jsonb->'input' IS DISTINCT FROM pub->'input' OR pub->>'mac'!~'^[a-f0-9]{64}$'
   OR (domain<>'signing-public' AND (pub->>'payload')::jsonb->>'agencyId' IS DISTINCT FROM aid::text)) THEN RAISE EXCEPTION 'Stage envelope mismatch' USING ERRCODE='22023';END IF;
  oldclaims:=current_setting('request.jwt.claims',true);oldsub:=current_setting('request.jwt.claim.sub',true);oldrole:=current_setting('request.jwt.claim.role',true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',subject_value,'role',CASE WHEN subject_value IS NULL THEN 'anon' ELSE 'authenticated' END)::text,true);
  PERFORM set_config('request.jwt.claim.sub',COALESCE(subject_value::text,''),true);PERFORM set_config('request.jwt.claim.role',CASE WHEN subject_value IS NULL THEN 'anon' ELSE 'authenticated' END,true);
  IF domain='a1' THEN result:=app_private.a40_publish_a1(pub);ELSE result:=app_private.a40_publish_documents(pub);END IF;
  PERFORM set_config('request.jwt.claims',COALESCE(oldclaims,''),true);PERFORM set_config('request.jwt.claim.sub',COALESCE(oldsub,''),true);PERFORM set_config('request.jwt.claim.role',COALESCE(oldrole,''),true);
  RETURN result;
 END IF;
 IF p_action='begin' THEN
  IF NOT(p_input ?& ARRAY['operationId','publication','subject','key','mime','bytes','sha256'])
   OR jsonb_typeof(p_input->'publication') IS DISTINCT FROM 'object'
   OR NOT((p_input->'publication') ?& ARRAY['kind','agencyId','action','input'])
   OR jsonb_typeof(p_input->'publication'->'input') IS DISTINCT FROM 'object'
   OR EXISTS(SELECT FROM jsonb_each(p_input-'subject') e WHERE e.value='null'::jsonb)
   OR EXISTS(SELECT FROM jsonb_each(p_input->'publication') e WHERE e.key IN('kind','agencyId','action','input') AND e.value='null'::jsonb)
   THEN RAISE EXCEPTION 'Invalid upload shape' USING ERRCODE='22023';END IF;
  aid:=(p_input->'publication'->>'agencyId')::uuid;key_value:=p_input->>'key';subject_value:=(p_input->>'subject')::uuid;
 ELSE
  SELECT * INTO t FROM app_private.upload_tickets WHERE id=(p_input->>'id')::uuid;
  IF t.id IS NULL THEN RAISE EXCEPTION 'Missing admission' USING ERRCODE='P0002';END IF;aid:=t.agency_id;key_value:=t.key;
 END IF;
 -- Match existing document/signature/logo lock order before subscription/ticket rows.
 PERFORM pg_advisory_xact_lock(hashtextextended('documents:'||aid::text,0));
 IF EXISTS(SELECT FROM app_private.upload_deletions WHERE key=key_value) THEN RAISE EXCEPTION 'Object fenced by maintenance' USING ERRCODE='40001';END IF;
 IF p_action='begin' THEN
  f:=p_input-'subject';pub:=f->'publication';domain:=pub->>'kind';action_value:=pub->>'action';args:=pub->'input';
  IF (f->>'bytes')::bigint NOT BETWEEN 1 AND 10485760 OR f->>'sha256'!~'^[a-f0-9]{64}$'
   OR key_value!~('^'||aid::text||'/(originals|drafts|issued)/[a-f0-9-]{36}/'||(f->>'sha256')||'\.(pdf|docx|png)$')
   OR f->>'mime' NOT IN('application/pdf','image/png','application/vnd.openxmlformats-officedocument.wordprocessingml.document')
   OR NOT ((domain='documents' AND action_value IN('save','finish','preview-finish')) OR(domain='generation-worker' AND action_value='finish')
    OR (domain IN('signing-agency','signing-public') AND action_value IN('agency-sign','complete','external-complete'))
    OR (domain='a1' AND action_value='logo-set')) THEN RAISE EXCEPTION 'Invalid upload facts' USING ERRCODE='22023';END IF;
  IF domain NOT IN('signing-public','generation-worker') AND subject_value IS NULL THEN RAISE EXCEPTION 'Missing actor' USING ERRCODE='42501';END IF;
  IF COALESCE(args->>'originalKey',args->>'key','')<>key_value OR args->>'checksum' IS DISTINCT FROM f->>'sha256' THEN RAISE EXCEPTION 'Publication identity mismatch' USING ERRCODE='22023';END IF;
  IF domain='generation-worker' THEN
   IF (pub->>'payload')::jsonb->>'action' IS DISTINCT FROM 'generation-step' OR (pub->>'payload')::jsonb->'input'->>'step' IS DISTINCT FROM action_value
    OR (pub->>'payload')::jsonb->'input'->'input' IS DISTINCT FROM args OR (pub->>'payload')::jsonb->'input'->>'agencyId' IS DISTINCT FROM aid::text THEN RAISE EXCEPTION 'Generation envelope mismatch' USING ERRCODE='22023';END IF;
   PERFORM app_private.a40_worker(pub,'authorize-generation');
  END IF;
  IF domain NOT IN('documents','generation-worker') AND (pub->>'payload' IS NULL OR pub->>'mac' IS NULL OR (pub->>'payload')::jsonb->>'action' IS DISTINCT FROM action_value OR (pub->>'payload')::jsonb->'input' IS DISTINCT FROM args
   OR pub->>'mac'!~'^[a-f0-9]{64}$' OR (domain<>'signing-public' AND (pub->>'payload')::jsonb->>'agencyId' IS DISTINCT FROM aid::text)) THEN RAISE EXCEPTION 'Publication MAC envelope mismatch' USING ERRCODE='22023';END IF;
  IF NOT (CASE WHEN domain IN('documents','generation-worker') THEN EXISTS(SELECT FROM app_private.contract_objects r WHERE r.agency_id=aid AND r.key=key_value AND r.checksum=f->>'sha256' AND r.state IN('pending','retained'))
   WHEN domain='a1' THEN EXISTS(SELECT FROM app_private.agency_logo_objects r WHERE r.agency_id=aid AND r.key=key_value AND r.checksum=f->>'sha256' AND r.state IN('reserved','attached'))
   ELSE EXISTS(SELECT FROM app_private.signing_objects r WHERE r.agency_id=aid AND r.key=key_value AND r.checksum=f->>'sha256') END)
   THEN RAISE EXCEPTION 'Original staged reservation required' USING ERRCODE='42501';END IF;
  SELECT * INTO t FROM app_private.upload_tickets WHERE id=(f->>'operationId')::uuid FOR UPDATE;
  IF t.id IS NOT NULL THEN
   IF t.facts IS DISTINCT FROM f OR t.subject IS DISTINCT FROM subject_value THEN RAISE EXCEPTION 'Admission replay conflict' USING ERRCODE='40001';END IF;
   RETURN jsonb_build_object('id',t.id,'fence',t.fence,'state',t.state,'receipt',t.receipt);
  END IF;
  SELECT * INTO o FROM app_private.upload_objects WHERE key=key_value FOR UPDATE;
  IF o.key IS NOT NULL AND (o.agency_id<>aid OR o.sha256<>f->>'sha256' OR o.bytes<>(f->>'bytes')::bigint) THEN RAISE EXCEPTION 'Object conflict' USING ERRCODE='40001';END IF;
  IF o.key IS NOT NULL AND o.state<>'published' THEN RAISE EXCEPTION 'Object outcome requires reconciliation' USING ERRCODE='40001';END IF;
  IF o.key IS NULL THEN
   PERFORM app_private.a40_billing(aid,key_value,(f->>'bytes')::bigint,false);
   INSERT INTO app_private.upload_objects VALUES(aid,key_value,f->>'sha256',(f->>'bytes')::bigint,'reserved',(f->>'operationId')::uuid,clock_timestamp());
  END IF;
  IF domain='documents' AND action_value='save' AND (args->>'expectedRevision')::integer=0
   AND NOT EXISTS(SELECT FROM app_private.contract_templates WHERE agency_id=aid AND id=(args->>'templateId')::uuid) THEN
   PERFORM app_private.a40_template_reserve(aid,(args->>'templateId')::uuid);
  END IF;
  INSERT INTO app_private.upload_tickets(id,agency_id,key,state,facts,subject) VALUES((f->>'operationId')::uuid,aid,key_value,CASE WHEN o.state='published' THEN 'existing' ELSE 'reserved' END,f,subject_value) RETURNING * INTO t;
  RETURN jsonb_build_object('id',t.id,'fence',t.fence,'state',t.state);
 END IF;
 SELECT * INTO STRICT t FROM app_private.upload_tickets WHERE id=t.id FOR UPDATE;
 IF t.fence IS DISTINCT FROM (p_input->>'fence')::uuid THEN RAISE EXCEPTION 'Stale admission fence' USING ERRCODE='40001';END IF;
 IF p_action='status' THEN RETURN jsonb_build_object('id',t.id,'state',t.state,'receipt',t.receipt);END IF;
 IF p_action='claim' THEN
  IF t.state<>'reserved' THEN RAISE EXCEPTION 'No second upload' USING ERRCODE='40001';END IF;
  UPDATE app_private.upload_tickets SET state='uploading' WHERE id=t.id;
  UPDATE app_private.upload_objects SET state='uploading' WHERE key=t.key AND ticket_id=t.id AND state='reserved';
  RETURN 'true'::jsonb;
 END IF;
 IF p_action<>'finalize' OR t.state NOT IN('uploading','existing','published') THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='40001';END IF;
 IF (p_input->>'bytes')::bigint IS DISTINCT FROM (t.facts->>'bytes')::bigint OR p_input->>'sha256' IS DISTINCT FROM t.facts->>'sha256' THEN RAISE EXCEPTION 'Verified bytes mismatch' USING ERRCODE='40001';END IF;
 IF t.state='published' THEN RETURN t.receipt;END IF;
 -- SQL metadata corroborates existence/size; it never replaces the backend's raw-byte proof.
 -- Ordinary SQL roles cannot call this gateway. A client Content-Length is not consulted.
 IF NOT EXISTS(SELECT FROM storage.objects s WHERE s.bucket_id='contract-documents' AND s.name=t.key
  AND jsonb_typeof(s.metadata->'size')='number' AND s.metadata->>'size'~'^[0-9]+$'
  AND (s.metadata->>'size')::numeric=(t.facts->>'bytes')::numeric)
 THEN RAISE EXCEPTION 'Stored metadata requires reconciliation' USING ERRCODE='40001';END IF;
 pub:=t.facts->'publication';
 UPDATE app_private.upload_tickets SET state='verifying' WHERE id=t.id;
 oldclaims:=current_setting('request.jwt.claims',true);oldsub:=current_setting('request.jwt.claim.sub',true);oldrole:=current_setting('request.jwt.claim.role',true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',t.subject,'role',CASE WHEN t.subject IS NULL THEN 'anon' ELSE 'authenticated' END)::text,true);
 PERFORM set_config('request.jwt.claim.sub',COALESCE(t.subject::text,''),true);
 PERFORM set_config('request.jwt.claim.role',CASE WHEN t.subject IS NULL THEN 'anon' ELSE 'authenticated' END,true);
 PERFORM set_config('contratpro.upload_publication',t.id::text,true);
 PERFORM app_private.a40_billing(aid,t.key,(t.facts->>'bytes')::bigint,true);
 IF pub->>'kind'='generation-worker' THEN result:=app_private.a40_worker(pub,'call');
 ELSIF pub->>'kind'='a1' THEN result:=app_private.a40_publish_a1(pub);
 ELSE result:=app_private.a40_publish_documents(pub);END IF;
 IF result IS NULL OR (jsonb_typeof(result)='object' AND result ? 'ok' AND result->'ok'<>'true'::jsonb) THEN RAISE EXCEPTION 'Publication unconfirmed' USING ERRCODE='40001';END IF;
 PERFORM set_config('contratpro.upload_publication','',true);
 PERFORM set_config('request.jwt.claims',COALESCE(oldclaims,''),true);PERFORM set_config('request.jwt.claim.sub',COALESCE(oldsub,''),true);PERFORM set_config('request.jwt.claim.role',COALESCE(oldrole,''),true);
 UPDATE app_private.upload_objects SET state='published' WHERE key=t.key;
 UPDATE app_private.upload_tickets SET state='published',receipt=result,published_at=clock_timestamp() WHERE id=t.id;
 RETURN result;
END $f$;
REVOKE ALL ON FUNCTION public.contratpro_upload_admission(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.contratpro_upload_admission(text,jsonb) TO service_role;

-- Application-owned transitions only; all physical deletion is through Storage API.
CREATE FUNCTION app_private.a40_cleanup_owner(aid uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE mid uuid;
BEGIN
 mid:=app_private.rental_member(aid);
 IF NOT EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id
  JOIN tenancy.role_permissions rp ON rp.agency_id=r.agency_id AND rp.role_id=r.id
  WHERE mr.agency_id=aid AND mr.membership_id=mid AND r.key='owner' AND rp.permission_key='agency.manage')
 THEN RAISE EXCEPTION 'Maintenance owner required' USING ERRCODE='42501';END IF;
END $f$;
REVOKE ALL ON FUNCTION app_private.a40_cleanup_owner(uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION app_private.a40_release(aid uuid,p_key text,p_template uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
BEGIN
 PERFORM app_private.billing_settle(aid,'storage','contract-documents:'||p_key,false);
 IF p_template IS NOT NULL THEN PERFORM app_private.billing_settle(aid,'templates',p_template::text,false);END IF;
END $f$;
REVOKE ALL ON FUNCTION app_private.a40_release(uuid,text,uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION app_private.a40_unreferenced(aid uuid,p_key text) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
 SELECT NOT EXISTS(SELECT FROM app_private.contract_template_versions WHERE agency_id=aid AND payload->>'originalKey'=p_key)
 AND NOT EXISTS(SELECT FROM app_private.contract_artifacts WHERE agency_id=aid AND payload->>'key'=p_key)
 AND NOT EXISTS(SELECT FROM app_private.signing_objects WHERE agency_id=aid AND key=p_key)
 AND NOT EXISTS(SELECT FROM app_private.agency_logo_objects WHERE agency_id=aid AND key=p_key)
$f$;
REVOKE ALL ON FUNCTION app_private.a40_unreferenced(uuid,text) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION app_private.a40_maintenance(p_action text,p_input jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE aid uuid;actor uuid;oldclaims text;oldsub text;oldrole text;d app_private.upload_deletions;
 o app_private.upload_objects;r app_private.contract_objects;t app_private.upload_tickets;stored jsonb;answer jsonb;
 template_value uuid;candidate_template uuid;worker jsonb;worker_input jsonb;
BEGIN
 IF current_setting('role') IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Server maintenance required' USING ERRCODE='42501';END IF;
 aid:=(p_input->>'agencyId')::uuid;actor:=(p_input->>'subject')::uuid;worker:=p_input->'worker';
 IF aid IS NULL OR actor IS NULL AND worker IS NULL THEN RAISE EXCEPTION 'Maintenance identity required' USING ERRCODE='42501';END IF;
 IF worker IS NOT NULL THEN
  IF actor IS NOT NULL OR p_action='maintenance-list' THEN RAISE EXCEPTION 'Worker scope denied' USING ERRCODE='42501';END IF;
  worker_input:=app_private.a40_worker(worker,CASE WHEN p_action IN('maintenance-begin','maintenance-claim') THEN 'authorize' ELSE 'observe' END);
  IF (worker_input->>'agencyId')::uuid IS DISTINCT FROM aid THEN RAISE EXCEPTION 'Worker agency mismatch' USING ERRCODE='42501';END IF;
 ELSE
 oldclaims:=current_setting('request.jwt.claims',true);oldsub:=current_setting('request.jwt.claim.sub',true);oldrole:=current_setting('request.jwt.claim.role',true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated')::text,true);
 PERFORM set_config('request.jwt.claim.sub',actor::text,true);PERFORM set_config('request.jwt.claim.role','authenticated',true);
 PERFORM app_private.a40_cleanup_owner(aid);
 PERFORM set_config('request.jwt.claims',COALESCE(oldclaims,''),true);PERFORM set_config('request.jwt.claim.sub',COALESCE(oldsub,''),true);PERFORM set_config('request.jwt.claim.role',COALESCE(oldrole,''),true);
 END IF;
 IF p_action='maintenance-list' THEN
  SELECT COALESCE(jsonb_agg(key ORDER BY key),'[]'::jsonb) INTO answer FROM(SELECT c.key FROM app_private.contract_objects c
   WHERE c.agency_id=aid AND c.kind='originals' AND (c.state='pending' OR c.state='deleting' AND EXISTS(SELECT FROM app_private.upload_deletions existing_deletion WHERE existing_deletion.key=c.key AND existing_deletion.state<>'deleted')) AND c.created_at<clock_timestamp()-interval '7 days'
   AND app_private.a40_unreferenced(aid,c.key) ORDER BY c.key LIMIT 100)x;
  RETURN answer;
 END IF;
 IF p_action='maintenance-status' THEN
  SELECT * INTO d FROM app_private.upload_deletions WHERE id=(p_input->>'id')::uuid;
  IF d.id IS NULL OR d.agency_id IS DISTINCT FROM aid OR d.subject IS DISTINCT FROM actor OR d.authority IS DISTINCT FROM worker OR d.fence IS DISTINCT FROM (p_input->>'fence')::uuid
  THEN RAISE EXCEPTION 'Maintenance fence or identity mismatch' USING ERRCODE='42501';END IF;
  RETURN jsonb_build_object('id',d.id,'fence',d.fence,'state',d.state,'key',d.key,'bytes',d.bytes,'sha256',d.checksum,'receipt',d.receipt,
   'metadataPresent',EXISTS(SELECT FROM storage.objects WHERE bucket_id='contract-documents' AND name=d.key),'physicalCleanupVerified',d.never_claimed AND d.state='deleted');
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('documents:'||aid::text,0));
 IF p_action='maintenance-begin' THEN
  SELECT * INTO d FROM app_private.upload_deletions WHERE key=p_input->>'key' FOR UPDATE;
  IF d.id IS NOT NULL THEN
   IF d.agency_id IS DISTINCT FROM aid OR d.subject IS DISTINCT FROM actor OR d.authority IS DISTINCT FROM worker THEN RAISE EXCEPTION 'Maintenance binding conflict' USING ERRCODE='42501';END IF;
   RETURN jsonb_build_object('id',d.id,'fence',d.fence,'state',d.state,'key',d.key,'bytes',d.bytes,'sha256',d.checksum,'receipt',d.receipt);
  END IF;
  SELECT * INTO r FROM app_private.contract_objects WHERE agency_id=aid AND key=p_input->>'key' FOR UPDATE;
  IF worker IS NOT NULL AND worker_input->>'key' IS DISTINCT FROM p_input->>'key' THEN RAISE EXCEPTION 'Worker key mismatch' USING ERRCODE='42501';END IF;
  IF r.key IS NULL OR (worker IS NULL AND (r.kind<>'originals' OR r.state<>'pending' OR r.created_at>=clock_timestamp()-interval '7 days'))
   OR (worker IS NOT NULL AND (r.kind<>'drafts' OR r.state NOT IN('pending','retained')))
   OR NOT app_private.a40_unreferenced(aid,r.key) THEN RAISE EXCEPTION 'Not an eligible orphan' USING ERRCODE='42501';END IF;
  -- Storage row lock precedes ledger row locks, matching immediate Storage DML.
  SELECT to_jsonb(s) INTO stored FROM storage.objects s WHERE bucket_id='contract-documents' AND name=r.key FOR UPDATE;
  SELECT * INTO o FROM app_private.upload_objects WHERE key=r.key FOR UPDATE;
  IF o.key IS NULL OR o.agency_id IS DISTINCT FROM aid OR o.sha256 IS DISTINCT FROM r.checksum OR o.state NOT IN('reserved','uploading','published')
  THEN RAISE EXCEPTION 'Legacy or unknown physical exposure requires provider reconciliation' USING ERRCODE='40001';END IF;
  SELECT * INTO t FROM app_private.upload_tickets WHERE id=o.ticket_id FOR UPDATE;
  IF o.state='reserved' AND (t.state IS DISTINCT FROM 'reserved' OR stored IS NOT NULL)
   OR o.state='uploading' AND (t.state IS DISTINCT FROM 'uploading' OR stored IS NULL)
   OR stored IS NOT NULL AND ((stored->'metadata'->>'size')::numeric IS DISTINCT FROM o.bytes::numeric)
  THEN RAISE EXCEPTION 'Ambiguous in-flight exposure is retained' USING ERRCODE='40001';END IF;
  INSERT INTO app_private.upload_deletions(id,key,agency_id,subject,authority,state,checksum,bytes,storage_identity,never_claimed)
   VALUES((p_input->>'operationId')::uuid,r.key,aid,actor,worker,'planned',o.sha256,o.bytes,stored,o.state='reserved') RETURNING * INTO d;
  IF worker IS NULL THEN
   PERFORM set_config('contratpro.upload_deletion',d.id::text,true);UPDATE app_private.contract_objects SET state='deleting' WHERE agency_id=aid AND key=r.key;PERFORM set_config('contratpro.upload_deletion','',true);
  END IF;
  UPDATE app_private.upload_objects SET state='deleting' WHERE key=r.key;
  UPDATE app_private.upload_tickets SET state='cancelled' WHERE key=r.key AND state<>'published';
 ELSIF p_action IN('maintenance-claim','maintenance-finish','maintenance-status') THEN
  SELECT * INTO d FROM app_private.upload_deletions WHERE id=(p_input->>'id')::uuid FOR UPDATE;
  IF d.id IS NULL OR d.agency_id IS DISTINCT FROM aid OR d.subject IS DISTINCT FROM actor OR d.authority IS DISTINCT FROM worker OR d.fence IS DISTINCT FROM (p_input->>'fence')::uuid
  THEN RAISE EXCEPTION 'Maintenance fence or identity mismatch' USING ERRCODE='42501';END IF;
 ELSE RAISE EXCEPTION 'Invalid maintenance action' USING ERRCODE='22023';END IF;
 IF p_action='maintenance-status' THEN
  RETURN jsonb_build_object('id',d.id,'fence',d.fence,'state',d.state,'key',d.key,'bytes',d.bytes,'sha256',d.checksum,'receipt',d.receipt,
   'metadataPresent',EXISTS(SELECT FROM storage.objects WHERE bucket_id='contract-documents' AND name=d.key),'physicalCleanupVerified',false);
 END IF;
 IF d.state='deleted' THEN RETURN jsonb_build_object('state','deleted','receipt',d.receipt);END IF;
 IF p_action='maintenance-claim' THEN
  IF d.state<>'planned' OR d.never_claimed THEN RAISE EXCEPTION 'No repeated provider deletion' USING ERRCODE='40001';END IF;
  UPDATE app_private.upload_deletions SET state='claimed' WHERE id=d.id;d.state:='claimed';
 END IF;
 IF d.never_claimed OR p_action='maintenance-finish' THEN
  IF NOT d.never_claimed AND (d.state<>'claimed' OR p_input->'deleteAcknowledged' IS DISTINCT FROM 'true'::jsonb
    OR p_input->'absenceVerified' IS DISTINCT FROM 'true'::jsonb)
   THEN RAISE EXCEPTION 'Unacknowledged deletion retains reservation' USING ERRCODE='40001';END IF;
  IF EXISTS(SELECT FROM storage.objects WHERE bucket_id='contract-documents' AND name=d.key) OR NOT app_private.a40_unreferenced(aid,d.key)
   OR NOT EXISTS(SELECT FROM app_private.contract_objects WHERE agency_id=aid AND key=d.key AND (state='deleting' OR worker IS NOT NULL AND kind='drafts'))
   THEN RAISE EXCEPTION 'Deletion reconciliation conflict' USING ERRCODE='40001';END IF;
  SELECT DISTINCT (facts->'publication'->'input'->>'templateId')::uuid INTO candidate_template FROM app_private.upload_tickets
   WHERE key=d.key AND facts->'publication'->>'kind'='documents' AND facts->'publication'->>'action'='save';
  IF candidate_template IS NOT NULL AND NOT EXISTS(SELECT FROM app_private.contract_templates WHERE agency_id=aid AND id=candidate_template)
   AND NOT EXISTS(SELECT FROM app_private.upload_tickets WHERE agency_id=aid AND state<>'cancelled'
    AND facts->'publication'->>'kind'='documents' AND facts->'publication'->>'action'='save'
    AND facts->'publication'->'input'->>'templateId'=candidate_template::text) THEN template_value:=candidate_template;END IF;
  IF worker IS NOT NULL THEN
   PERFORM set_config('contratpro.upload_deletion',d.id::text,true);PERFORM app_private.a40_worker(worker,'finish');PERFORM set_config('contratpro.upload_deletion','',true);
  END IF;
  PERFORM app_private.a40_release(aid,d.key,template_value);
  DELETE FROM app_private.contract_objects WHERE agency_id=aid AND key=d.key AND (state='deleting' OR worker IS NOT NULL AND kind='drafts');
  UPDATE app_private.upload_objects SET state='deleted' WHERE key=d.key;
  answer:=jsonb_build_object('id',d.id,'logicalDeleted',true,'neverUploaded',d.never_claimed,'physicalCleanupVerified',d.never_claimed,
   'providerCleanupObservation',CASE WHEN d.never_claimed THEN 'NO_PUT_WAS_CLAIMED' ELSE 'API_ACK_ONLY_NOT_RAW_PROVIDER_PROOF' END);
  UPDATE app_private.upload_deletions SET state='deleted',receipt=answer WHERE id=d.id;
  RETURN jsonb_build_object('state','deleted','receipt',answer);
 END IF;
 RETURN jsonb_build_object('id',d.id,'fence',d.fence,'state',d.state,'key',d.key,'bytes',d.bytes,'sha256',d.checksum);
END $f$;
REVOKE ALL ON FUNCTION app_private.a40_maintenance(text,jsonb) FROM PUBLIC,anon,authenticated,service_role;

-- Existing maintenance HMAC and lease authority remains the worker trust boundary.
CREATE FUNCTION app_private.a40_worker_context(p_payload text,p_mac text) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
 SELECT current_setting('role')='service_role' AND current_setting('contratpro.upload_worker',true)=encode(sha256(convert_to(p_payload||'|'||p_mac,'UTF8')),'hex')
 AND ((p_payload::jsonb->>'action')<>'generation-step' OR (p_payload::jsonb->'input'->>'step')<>'finish'
  OR EXISTS(SELECT FROM app_private.upload_tickets t WHERE t.id::text=current_setting('contratpro.upload_publication',true)
   AND t.state='verifying' AND t.facts->'publication'->>'kind'='generation-worker'
   AND t.facts->'publication'->>'payload'=p_payload AND t.facts->'publication'->>'mac'=p_mac))
$f$;
REVOKE ALL ON FUNCTION app_private.a40_worker_context(text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.a40_worker_context(text,text) TO contratpro_maintenance;

CREATE FUNCTION app_private.a40_worker(p jsonb,p_mode text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE secret_hex text;b bytea;ip bytea;op bytea;i integer;body jsonb;envelope_input jsonb;old_context text;answer jsonb;j app_private.contract_generation_jobs;
BEGIN
 IF current_setting('role') IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Service worker required' USING ERRCODE='42501';END IF;
 IF length(p->>'payload')>131072 THEN RAISE EXCEPTION 'Invalid worker envelope' USING ERRCODE='22023';END IF;
 SELECT secret INTO secret_hex FROM app_private.maintenance_key;
 IF secret_hex IS NULL THEN RAISE EXCEPTION 'Worker unavailable' USING ERRCODE='55000';END IF;
 b:=decode(secret_hex||repeat('00',32),'hex');ip:=b;op:=b;FOR i IN 0..63 LOOP ip:=set_byte(ip,i,get_byte(b,i)#54);op:=set_byte(op,i,get_byte(b,i)#92);END LOOP;
 IF p->>'mac' IS NULL OR p->>'mac'!~'^[a-f0-9]{64}$' OR p->>'payload' IS NULL
  OR p->>'mac'<>encode(sha256(op||sha256(ip||convert_to(p->>'payload','UTF8'))),'hex')
 THEN RAISE EXCEPTION 'Worker denied' USING ERRCODE='42501';END IF;
 body:=(p->>'payload')::jsonb;envelope_input:=body->'input';
 IF p_mode='authorize-generation' THEN
  IF body->>'action' IS DISTINCT FROM 'generation-step' OR envelope_input->>'step' IS DISTINCT FROM 'finish' THEN RAISE EXCEPTION 'Generation finish required' USING ERRCODE='42501';END IF;
  SELECT * INTO j FROM app_private.contract_generation_jobs WHERE agency_id=(envelope_input->>'agencyId')::uuid AND request_id=(envelope_input->>'requestId')::uuid;
  IF j.request_id IS NULL THEN RAISE EXCEPTION 'Generation job missing' USING ERRCODE='40001';END IF;
  PERFORM app_private.maintenance_document('generation-step',envelope_input||jsonb_build_object('step','begin','input',j.input));RETURN 'true'::jsonb;
 END IF;
 IF p_mode='call' THEN
  IF body->>'action' NOT IN('cleanup-claim','generation-step') OR body->>'action'='generation-step' AND envelope_input->>'step' NOT IN('reserve','finish')
  THEN RAISE EXCEPTION 'Worker operation denied' USING ERRCODE='42501';END IF;
  old_context:=current_setting('contratpro.upload_worker',true);
  PERFORM set_config('contratpro.upload_worker',encode(sha256(convert_to((p->>'payload')||'|'||(p->>'mac'),'UTF8')),'hex'),true);
  answer:=public.contratpro_maintenance_worker(p->>'payload',p->>'mac');
  PERFORM set_config('contratpro.upload_worker',COALESCE(old_context,''),true);RETURN answer;
 END IF;
 IF body->>'action' IS DISTINCT FROM 'cleanup-finish' THEN RAISE EXCEPTION 'Cleanup binding required' USING ERRCODE='42501';END IF;
 IF p_mode='observe' THEN RETURN envelope_input;END IF;
 IF p_mode='authorize' THEN
  IF NOT EXISTS(SELECT FROM app_private.maintenance_inventory m JOIN app_private.maintenance_policies policy USING(agency_id)
   WHERE m.agency_id=(envelope_input->>'agencyId')::uuid AND m.key=envelope_input->>'key' AND m.lease=(envelope_input->>'lease')::uuid
   AND m.state='deleting' AND m.lease_until>clock_timestamp() AND policy.delete_enabled
   AND app_private.maintenance_classify(m.agency_id,m.key)='expired-preview')
  THEN RAISE EXCEPTION 'Cleanup lease lost or object retained' USING ERRCODE='40001';END IF;
  RETURN envelope_input;
 END IF;
 IF p_mode='finish' THEN
  IF NOT app_private.a40_delete_context(p) THEN RAISE EXCEPTION 'Deletion admission required' USING ERRCODE='42501';END IF;
  -- A previously admitted DELETE can settle after lease expiry; it cannot issue a new DELETE.
  UPDATE app_private.maintenance_inventory SET state='deleted',deleted_at=clock_timestamp(),lease=NULL,lease_until=NULL
   WHERE agency_id=(envelope_input->>'agencyId')::uuid AND key=envelope_input->>'key' AND state='deleting' AND lease=(envelope_input->>'lease')::uuid;
  IF NOT FOUND THEN RAISE EXCEPTION 'Cleanup inventory binding changed' USING ERRCODE='40001';END IF;
  INSERT INTO app_private.maintenance_audit(action,detail) VALUES('cleanup.deleted',jsonb_build_object('agencyId',envelope_input->>'agencyId','keyHash',encode(sha256(convert_to(envelope_input->>'key','UTF8')),'hex')));
  RETURN 'true'::jsonb;
 END IF;
 RAISE EXCEPTION 'Invalid worker mode' USING ERRCODE='22023';
END $f$;
REVOKE ALL ON FUNCTION app_private.a40_worker(jsonb,text) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION app_private.a40_delete_context(p jsonb) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
 SELECT current_setting('role')='service_role' AND EXISTS(SELECT FROM app_private.upload_deletions d
  WHERE d.id::text=current_setting('contratpro.upload_deletion',true) AND (d.state='claimed' OR d.never_claimed AND d.state='planned') AND d.authority=p
  AND NOT EXISTS(SELECT FROM storage.objects WHERE bucket_id='contract-documents' AND name=d.key))
$f$;
REVOKE ALL ON FUNCTION app_private.a40_delete_context(jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.a40_delete_context(jsonb) TO contratpro_maintenance;

ALTER FUNCTION public.contratpro_documents(uuid,text,jsonb) RENAME TO a40_contratpro_documents_v39;
REVOKE ALL ON FUNCTION public.a40_contratpro_documents_v39(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.contratpro_documents(p_agency_id uuid,p_action text,p_input jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $wrap$
BEGIN IF p_action='capabilities' THEN RETURN public.a40_contratpro_documents_v39(p_agency_id,p_action,p_input)||'{"contractVersion":40,"storageAdmission":1}'::jsonb;END IF;
IF (p_action IN('save','finish','preview-finish','reserve','preview-reserve','cleanup','cleanup-finish')) AND NOT app_private.a40_context('documents',jsonb_build_object('agencyId',p_agency_id,'action',p_action,'input',p_input)) THEN RAISE EXCEPTION 'Admission publication required' USING ERRCODE='42501';END IF;
RETURN public.a40_contratpro_documents_v39(p_agency_id,p_action,p_input);END $wrap$;
REVOKE ALL ON FUNCTION public.contratpro_documents(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION public.contratpro_documents(uuid,text,jsonb) OWNER TO contratpro_rental_writer;
GRANT EXECUTE ON FUNCTION public.contratpro_documents(uuid,text,jsonb) TO authenticated;
ALTER FUNCTION public.contratpro_signing_agency(text,text) RENAME TO a40_contratpro_signing_agency_v39;
REVOKE ALL ON FUNCTION public.a40_contratpro_signing_agency_v39(text,text) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.contratpro_signing_agency(p_payload text,p_mac text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $wrap$
BEGIN 
IF ((p_payload::jsonb->>'action') IN('agency-sign','complete','external-complete','stage-agency','stage-final','external-stage')) AND NOT app_private.a40_context('signing-agency',jsonb_build_object('payload',p_payload,'mac',p_mac)) THEN RAISE EXCEPTION 'Admission publication required' USING ERRCODE='42501';END IF;
RETURN public.a40_contratpro_signing_agency_v39(p_payload,p_mac);END $wrap$;
REVOKE ALL ON FUNCTION public.contratpro_signing_agency(text,text) FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION public.contratpro_signing_agency(text,text) OWNER TO contratpro_rental_writer;
GRANT EXECUTE ON FUNCTION public.contratpro_signing_agency(text,text) TO authenticated;
ALTER FUNCTION public.contratpro_signing_public(text,text) RENAME TO a40_contratpro_signing_public_v39;
REVOKE ALL ON FUNCTION public.a40_contratpro_signing_public_v39(text,text) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.contratpro_signing_public(p_payload text,p_mac text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $wrap$
BEGIN 
IF ((p_payload::jsonb->>'action') IN('agency-sign','complete','external-complete','stage-agency','stage-final','external-stage')) AND NOT app_private.a40_context('signing-public',jsonb_build_object('payload',p_payload,'mac',p_mac)) THEN RAISE EXCEPTION 'Admission publication required' USING ERRCODE='42501';END IF;
RETURN public.a40_contratpro_signing_public_v39(p_payload,p_mac);END $wrap$;
REVOKE ALL ON FUNCTION public.contratpro_signing_public(text,text) FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION public.contratpro_signing_public(text,text) OWNER TO contratpro_rental_writer;
GRANT EXECUTE ON FUNCTION public.contratpro_signing_public(text,text) TO anon,authenticated;
ALTER FUNCTION public.contratpro_a1(text,text) RENAME TO a40_contratpro_a1_v39;
REVOKE ALL ON FUNCTION public.a40_contratpro_a1_v39(text,text) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.contratpro_a1(p_payload text,p_mac text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $wrap$
BEGIN 
IF ((p_payload::jsonb->>'action') IN('logo-set','logo-reserve')) AND NOT app_private.a40_context('a1',jsonb_build_object('payload',p_payload,'mac',p_mac)) THEN RAISE EXCEPTION 'Admission publication required' USING ERRCODE='42501';END IF;
RETURN public.a40_contratpro_a1_v39(p_payload,p_mac);END $wrap$;
REVOKE ALL ON FUNCTION public.contratpro_a1(text,text) FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION public.contratpro_a1(text,text) OWNER TO contratpro_a1_writer;
GRANT EXECUTE ON FUNCTION public.contratpro_a1(text,text) TO authenticated;
ALTER FUNCTION public.contratpro_maintenance_worker(text,text) RENAME TO a40_contratpro_maintenance_worker_v39;
REVOKE ALL ON FUNCTION public.a40_contratpro_maintenance_worker_v39(text,text) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.contratpro_maintenance_worker(payload text,mac text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $wrap$
BEGIN 
IF ((payload::jsonb->>'action') IN('cleanup-claim','cleanup-finish') OR ((payload::jsonb->>'action')='generation-step' AND (payload::jsonb->'input'->>'step') IN('reserve','finish'))) AND NOT app_private.a40_worker_context(payload,mac) THEN RAISE EXCEPTION 'Admission publication required' USING ERRCODE='42501';END IF;
RETURN public.a40_contratpro_maintenance_worker_v39(payload,mac);END $wrap$;
REVOKE ALL ON FUNCTION public.contratpro_maintenance_worker(text,text) FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION public.contratpro_maintenance_worker(text,text) OWNER TO contratpro_maintenance;
GRANT EXECUTE ON FUNCTION public.contratpro_maintenance_worker(text,text) TO anon,authenticated;
CREATE FUNCTION app_private.a40_publish_documents(p jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $b$
BEGIN
 IF current_setting('role')<>'service_role' THEN RAISE EXCEPTION 'Service required' USING ERRCODE='42501';END IF;
 CASE p->>'kind' WHEN 'documents' THEN IF p->>'action' IN('reserve','preview-reserve') THEN RETURN public.a40_contratpro_documents_v39((p->>'agencyId')::uuid,p->>'action',p->'input');END IF;RETURN public.contratpro_documents((p->>'agencyId')::uuid,p->>'action',p->'input');
 WHEN 'signing-agency' THEN IF p->>'action' IN('stage-agency','stage-final','external-stage') THEN RETURN public.a40_contratpro_signing_agency_v39(p->>'payload',p->>'mac');END IF;RETURN public.contratpro_signing_agency(p->>'payload',p->>'mac');
 WHEN 'signing-public' THEN IF p->>'action' IN('stage-agency','stage-final','external-stage') THEN RETURN public.a40_contratpro_signing_public_v39(p->>'payload',p->>'mac');END IF;RETURN public.contratpro_signing_public(p->>'payload',p->>'mac');
 ELSE RAISE EXCEPTION 'Unknown publication' USING ERRCODE='42501';END CASE;END $b$;
REVOKE ALL ON FUNCTION app_private.a40_publish_documents(jsonb) FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION app_private.a40_publish_documents(jsonb) OWNER TO contratpro_rental_writer;
GRANT EXECUTE ON FUNCTION app_private.a40_publish_documents(jsonb) TO postgres;
CREATE FUNCTION app_private.a40_publish_a1(p jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $b$
BEGIN IF current_setting('role')<>'service_role' OR p->>'kind'<>'a1' OR p->>'action' NOT IN('logo-set','logo-reserve') THEN RAISE EXCEPTION 'Unknown publication' USING ERRCODE='42501';END IF;IF p->>'action'='logo-reserve' THEN RETURN public.a40_contratpro_a1_v39(p->>'payload',p->>'mac');END IF;RETURN public.contratpro_a1(p->>'payload',p->>'mac');END $b$;
REVOKE ALL ON FUNCTION app_private.a40_publish_a1(jsonb) FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION app_private.a40_publish_a1(jsonb) OWNER TO contratpro_a1_writer;
GRANT EXECUTE ON FUNCTION app_private.a40_publish_a1(jsonb) TO postgres;
ALTER FUNCTION app_private.a40_billing(uuid,text,bigint,boolean) OWNER TO contratpro_billing_writer;
GRANT EXECUTE ON FUNCTION app_private.a40_billing(uuid,text,bigint,boolean) TO postgres;
ALTER FUNCTION app_private.a40_template_reserve(uuid,uuid) OWNER TO contratpro_billing_writer;
GRANT EXECUTE ON FUNCTION app_private.a40_template_reserve(uuid,uuid) TO postgres;
ALTER FUNCTION app_private.a40_cleanup_owner(uuid) OWNER TO contratpro_rental_writer;
GRANT EXECUTE ON FUNCTION app_private.a40_cleanup_owner(uuid) TO postgres;
ALTER FUNCTION app_private.a40_release(uuid,text,uuid) OWNER TO contratpro_billing_writer;
GRANT EXECUTE ON FUNCTION app_private.a40_release(uuid,text,uuid) TO postgres;
ALTER FUNCTION app_private.a40_worker(jsonb,text) OWNER TO contratpro_maintenance;
GRANT EXECUTE ON FUNCTION app_private.a40_worker(jsonb,text) TO postgres;
-- Ordinary write paths are closed in the same transaction that retires app accounting triggers.
CREATE POLICY a40_no_direct_insert ON storage.objects AS RESTRICTIVE FOR INSERT TO anon,authenticated WITH CHECK(bucket_id<>'contract-documents');
CREATE POLICY a40_no_direct_update ON storage.objects AS RESTRICTIVE FOR UPDATE TO anon,authenticated USING(bucket_id<>'contract-documents') WITH CHECK(bucket_id<>'contract-documents');
CREATE POLICY a40_no_direct_delete ON storage.objects AS RESTRICTIVE FOR DELETE TO anon,authenticated USING(bucket_id<>'contract-documents');
CREATE POLICY a40_admitted_read ON storage.objects AS RESTRICTIVE FOR SELECT TO authenticated USING(bucket_id<>'contract-documents' OR app_private.a40_admitted(name));
CREATE POLICY a40_no_anonymous_read ON storage.objects AS RESTRICTIVE FOR SELECT TO anon USING(bucket_id<>'contract-documents');
DROP TRIGGER billing_storage ON storage.objects;
DROP TRIGGER billing_storage_commit ON storage.objects;
CREATE TRIGGER a40_storage_guard BEFORE INSERT OR UPDATE OR DELETE ON storage.objects FOR EACH ROW EXECUTE FUNCTION app_private.a40_storage_guard();
CREATE TRIGGER a40_reference_fence BEFORE INSERT OR UPDATE ON app_private.contract_objects FOR EACH ROW EXECUTE FUNCTION app_private.a40_reference_fence();
CREATE TRIGGER a40_reference_fence BEFORE INSERT OR UPDATE ON app_private.contract_template_versions FOR EACH ROW EXECUTE FUNCTION app_private.a40_reference_fence();
CREATE TRIGGER a40_reference_fence BEFORE INSERT OR UPDATE ON app_private.contract_artifacts FOR EACH ROW EXECUTE FUNCTION app_private.a40_reference_fence();
CREATE TRIGGER a40_reference_fence BEFORE INSERT OR UPDATE ON app_private.contract_previews FOR EACH ROW EXECUTE FUNCTION app_private.a40_reference_fence();
CREATE TRIGGER a40_reference_fence BEFORE INSERT OR UPDATE ON app_private.agency_logo_objects FOR EACH ROW EXECUTE FUNCTION app_private.a40_reference_fence();
CREATE TRIGGER a40_reference_fence BEFORE INSERT OR UPDATE ON app_private.signing_objects FOR EACH ROW EXECUTE FUNCTION app_private.a40_reference_fence();
DO $restore$ DECLARE role_name text;item record;actual text;BEGIN FOREACH role_name IN ARRAY ARRAY['contratpro_rental_writer','contratpro_a1_writer','contratpro_billing_writer','contratpro_maintenance'] LOOP
 EXECUTE format('REVOKE CREATE ON SCHEMA public,app_private FROM %I',role_name);END LOOP;
 IF (SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY oid),'[]') FROM pg_auth_members m) IS DISTINCT FROM (SELECT edges FROM a40_before) THEN RAISE EXCEPTION '0040_MEMBERSHIPS_NOT_RESTORED';END IF;
 IF (SELECT jsonb_object_agg(nspname,to_jsonb(nspacl)) FROM pg_namespace WHERE nspname IN('app_private','public','storage')) IS DISTINCT FROM (SELECT schemas FROM a40_before) THEN RAISE EXCEPTION '0040_SCHEMA_ACL_NOT_RESTORED';END IF;
 FOR item IN SELECT * FROM a40_data LOOP EXECUTE format('SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),''[]'')::text,''UTF8'')),''hex'') FROM %s r',item.name::regclass) INTO actual;IF actual<>item.hash THEN RAISE EXCEPTION '0040_DATA_CHANGED';END IF;END LOOP;
END $restore$;
INSERT INTO supabase_migrations.schema_migrations(version,name,statements) VALUES('20261215004000','application_storage_admission_v1',ARRAY[]::text[]);
COMMIT;
