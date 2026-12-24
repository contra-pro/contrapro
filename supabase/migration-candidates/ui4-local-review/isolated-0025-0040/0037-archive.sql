-- Forward candidate. LOCAL SYNTHETIC QUALIFICATION ONLY. No keys embedded.
-- Requires separately approved pgcrypto in extensions and separately provisioned
-- attestation-only keys. Application encryption keys NEVER enter PostgreSQL.
BEGIN;
DO $local$ BEGIN IF current_database()<>'postgres' OR session_user<>'postgres' OR current_user<>session_user OR inet_server_addr() IS NOT NULL OR current_setting('listen_addresses')<>'127.0.0.1' OR (SELECT system_identifier::text FROM pg_control_system())<>'7721811552849371183' OR current_setting('server_version_num')<>'170011' OR NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'isolated target required'; END IF; END $local$;

SET LOCAL statement_timeout='20s'; SET LOCAL lock_timeout='2s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
DO $guard$
DECLARE expected text[]:=ARRAY['20261118000900','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200','20261208003300','20261208003400','20261209003500','20261209003600'];
BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION '0037_TARGET_MISMATCH'; END IF;
 LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM expected
  OR to_regclass('app_private.command_journal') IS NOT NULL THEN RAISE EXCEPTION '0037_PREDECESSOR_MISMATCH_NO_REPLAY'; END IF;
 IF to_regprocedure('extensions.hmac(bytea,bytea,text)') IS NULL OR NOT EXISTS(SELECT FROM pg_extension e JOIN pg_depend d ON d.refobjid=e.oid AND d.deptype='e' WHERE e.extname='pgcrypto' AND d.objid='extensions.hmac(bytea,bytea,text)'::regprocedure) THEN RAISE EXCEPTION '0037_PGCRYPTO_REQUIRED_NO_AUTO_INSTALL'; END IF;
 IF EXISTS(SELECT FROM (VALUES
 ('public.contratpro_rental_create(uuid,uuid,jsonb)','712bb2d5aa6472f2b635d816faecfb44ba5d4e87c54d1ce1a0e05771a269805e'),
 ('public.contratpro_rental_start(uuid,uuid,integer,uuid)','a62bf1fb61ac2dc676082c78fc62bce3594d8fc054363cb0f49d6c6dd57ba3f9'),
 ('public.contratpro_rental_complete(uuid,uuid,integer,uuid,boolean)','5d162b90abae2b68a72ac0a39d9d134963677ae92cb886d21b431e56579a8923'),
 ('public.contratpro_archive(uuid,text,jsonb)','475db5ce7383f17902b18271480ccb7fd82abd798cb6876774e6d22caf62a1df'),
 ('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)','5d402f7a46cba012ddce09d13fa900623f825655450fea053d0f6aebb3086386'),
 ('public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb)','88256fd844241130f66f4dfeecd1fa0054187aeffe49cf76e9182647878489b3'),
 ('public.contratpro_a1(text,text)','1fc61e617090d771fa6dde6d3e077c4f824d410e9b91ad716bc5d7ee9f47ab94'),
 ('public.contratpro_documents(uuid,text,jsonb)','4075d2fb23dc5394945d43aa647773b3110ff66362feb5461d409aaf1be478f4')
 ) s(signature,sha) LEFT JOIN pg_proc p ON p.oid=to_regprocedure(s.signature) WHERE p.oid IS NULL OR encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')<>s.sha) THEN RAISE EXCEPTION '0037_SOURCE_PREDECESSOR_MISMATCH'; END IF;
 IF to_regprocedure('public.contratpro_archive(uuid,text,jsonb)') IS NULL OR EXISTS(SELECT FROM pg_roles WHERE rolname IN('contratpro_rental_writer','contratpro_a1_writer') AND (rolcanlogin OR rolsuper OR rolinherit OR rolbypassrls)) THEN RAISE EXCEPTION '0037_AUTHORITY_MISMATCH'; END IF;
END $guard$;
-- PRIVATE JOURNAL IMPLEMENTATION BEGIN
CREATE TEMP TABLE j37_role_edges ON COMMIT DROP AS SELECT * FROM pg_auth_members WHERE roleid IN('contratpro_rental_writer'::regrole,'contratpro_a1_writer'::regrole);

CREATE TABLE app_private.command_journal_keys(key_id text PRIMARY KEY CHECK(key_id~'^[A-Za-z0-9_-]{1,40}$'),secret bytea NOT NULL CHECK(octet_length(secret)=32),enabled boolean NOT NULL DEFAULT true);
REVOKE ALL ON app_private.command_journal_keys FROM PUBLIC,anon,authenticated,service_role,contratpro_rental_writer,contratpro_a1_writer;
CREATE TABLE app_private.command_journal(
 id uuid PRIMARY KEY,agency_id uuid NOT NULL,initiator_user_id uuid NOT NULL,initiator_membership_id uuid NOT NULL,request_id uuid NOT NULL,
 kind text NOT NULL,family text NOT NULL,target_id uuid,vehicle_id uuid,starts_at timestamptz,ends_at timestamptz,
 binding jsonb NOT NULL,envelope jsonb,envelope_digest text NOT NULL CHECK(envelope_digest~'^[a-f0-9]{64}$'),nonce text NOT NULL,encryption_key_id text NOT NULL,
 state text NOT NULL DEFAULT 'prepared' CHECK(state IN('prepared','confirmed','refused','verification_required','abandoned')),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),result jsonb,outcome_code text,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),terminal_at timestamptz,payload_purged_at timestamptz,execution_xid xid8,
 UNIQUE(agency_id,initiator_membership_id,request_id),UNIQUE(encryption_key_id,nonce),
 FOREIGN KEY(agency_id,initiator_membership_id) REFERENCES tenancy.memberships(agency_id,id) ON DELETE RESTRICT,
 CHECK((state IN('prepared','verification_required') AND terminal_at IS NULL AND envelope IS NOT NULL) OR (state IN('confirmed','refused','abandoned') AND terminal_at IS NOT NULL)),
 CHECK(pg_column_size(binding)<4096 AND (envelope IS NULL OR pg_column_size(envelope)<200000))
);
CREATE INDEX command_journal_pending_target ON app_private.command_journal(agency_id,target_id,family) WHERE state IN('prepared','verification_required');
CREATE INDEX command_journal_discovery ON app_private.command_journal(agency_id,initiator_user_id,created_at DESC,id);
CREATE TABLE app_private.command_journal_events(agency_id uuid NOT NULL,journal_id uuid NOT NULL REFERENCES app_private.command_journal(id),revision integer NOT NULL,actor_membership_id uuid,event text NOT NULL,at timestamptz NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(journal_id,revision));
ALTER TABLE app_private.command_journal ENABLE ROW LEVEL SECURITY; ALTER TABLE app_private.command_journal FORCE ROW LEVEL SECURITY;
ALTER TABLE app_private.command_journal_events ENABLE ROW LEVEL SECURITY; ALTER TABLE app_private.command_journal_events FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.command_journal,app_private.command_journal_events FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT,INSERT,UPDATE ON app_private.command_journal TO contratpro_rental_writer;
GRANT SELECT,INSERT ON app_private.command_journal_events TO contratpro_rental_writer;
CREATE POLICY j37_scope ON app_private.command_journal TO contratpro_rental_writer USING(agency_id::text=current_setting('contratpro.j37_agency',true) AND app_private.rental_member(agency_id) IS NOT NULL) WITH CHECK(agency_id::text=current_setting('contratpro.j37_agency',true) AND app_private.rental_member(agency_id) IS NOT NULL);
CREATE POLICY j37_event_scope ON app_private.command_journal_events TO contratpro_rental_writer USING(agency_id::text=current_setting('contratpro.j37_agency',true) AND app_private.rental_member(agency_id) IS NOT NULL) WITH CHECK(agency_id::text=current_setting('contratpro.j37_agency',true) AND app_private.rental_member(agency_id) IS NOT NULL);
CREATE TRIGGER j37_event_immutable BEFORE UPDATE OR DELETE ON app_private.command_journal_events FOR EACH ROW EXECUTE FUNCTION app_private.rental_receipt_immutable();

CREATE FUNCTION app_private.j37_family(kind text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $f$
 SELECT CASE WHEN kind='create' THEN 'creation' WHEN kind IN('update','driver','locations','signer-select','select','draft-configure') THEN 'draft' WHEN kind='payment' THEN 'finance' WHEN kind='return' THEN 'return' WHEN kind='archive-mark' THEN 'archive' WHEN kind IN('confirm','cancel','departure','extend') THEN 'lifecycle' END
$f$;
CREATE FUNCTION app_private.j37_conflicts(a text,b text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $f$
 SELECT NOT ((a='return' AND b IN('finance','archive','extend')) OR (b='return' AND a IN('finance','archive','extend')) OR (a='finance' AND b='archive') OR (b='finance' AND a='archive'))
$f$;

-- Explicit current authority; locks serialize revocation without impersonation.
CREATE FUNCTION app_private.j37_authority(aid uuid,kind text,take_lock boolean) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE uid uuid;mid uuid;manage boolean;
BEGIN
 IF current_setting('role',true) IS DISTINCT FROM 'authenticated' THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 uid:=app_private.canonical_auth_user();
 IF take_lock THEN
  PERFORM 1 FROM identity.users u WHERE u.id=uid ORDER BY u.id FOR SHARE;
  PERFORM 1 FROM tenancy.agencies a WHERE a.id=aid ORDER BY a.id FOR SHARE;
  PERFORM 1 FROM tenancy.memberships m WHERE m.agency_id=aid AND m.user_id=uid ORDER BY m.id FOR SHARE;
  PERFORM 1 FROM tenancy.membership_roles mr JOIN tenancy.memberships m ON m.agency_id=mr.agency_id AND m.id=mr.membership_id WHERE m.agency_id=aid AND m.user_id=uid ORDER BY mr.role_id FOR SHARE OF mr;
  PERFORM 1 FROM tenancy.role_permissions rp JOIN tenancy.membership_roles mr ON mr.agency_id=rp.agency_id AND mr.role_id=rp.role_id JOIN tenancy.memberships m ON m.agency_id=mr.agency_id AND m.id=mr.membership_id WHERE m.agency_id=aid AND m.user_id=uid ORDER BY rp.role_id,rp.permission_key FOR SHARE OF rp;
 END IF;
 SELECT m.id INTO mid FROM tenancy.memberships m JOIN tenancy.agencies a ON a.id=m.agency_id JOIN identity.users u ON u.id=m.user_id WHERE m.agency_id=aid AND m.user_id=uid AND m.state='active' AND a.state='active' AND u.state='active';
 IF mid IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 manage:=app_private.a1_capability(aid,mid,'agency.manage');
 IF kind='payment' AND NOT(app_private.a1_owner(aid,mid) OR app_private.a1_capability(aid,mid,'rentals.payments')) THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 IF kind IN('departure','return') AND NOT(app_private.vehicle_allowed(aid,'vehicles.read') AND app_private.vehicle_allowed(aid,'vehicles.update')) THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 IF kind='archive-mark' AND NOT manage THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('userId',uid,'memberId',mid,'canManage',manage);
END $f$;

CREATE FUNCTION app_private.j37_can_view(aid uuid,kind text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
BEGIN PERFORM app_private.j37_authority(aid,kind,false);RETURN true;EXCEPTION WHEN insufficient_privilege THEN RETURN false;END $f$;

CREATE FUNCTION app_private.j37_binding(b jsonb) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $f$
 SELECT concat_ws('|',b->>'id',b->>'agencyId',b->>'userId',b->>'memberId',b->>'requestId',b->>'kind',b->>'family',coalesce(b->>'targetId','-'),coalesce(b->>'vehicleId','-'),coalesce(b->>'startsAt','-'),coalesce(b->>'endsAt','-'),'1',b->>'encryptionKeyId',b->>'attestationKeyId',b->>'commandDigest')
$f$;
CREATE FUNCTION app_private.j37_envelope_digest(e jsonb) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $f$
 SELECT encode(sha256(convert_to(concat_ws('|','1',e->>'keyId',e->>'nonce',e->>'tag',e->>'ciphertext'),'UTF8')),'hex')
$f$;
CREATE FUNCTION app_private.j37_attested(purpose text,b jsonb,ed text,key_id text,revision integer,valid_until bigint,mac text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
DECLARE k bytea;expected bytea;actual bytea;delta integer:=0;i integer;message text;
BEGIN
 IF mac IS NULL OR key_id IS NULL OR valid_until IS NULL OR revision IS NULL OR purpose NOT IN('prepare','execute','resolve') OR mac!~'^[a-f0-9]{64}$' OR valid_until<extract(epoch FROM clock_timestamp()) OR valid_until>extract(epoch FROM clock_timestamp())+180 OR key_id!~'^[A-Za-z0-9_-]{1,40}$' THEN RETURN false; END IF;
 SELECT secret INTO k FROM app_private.command_journal_keys WHERE command_journal_keys.key_id=j37_attested.key_id AND enabled FOR SHARE;
 IF k IS NULL THEN RETURN false; END IF;
 message:=concat_ws('|','CPJ1',purpose,app_private.j37_binding(b),ed,key_id,revision::text,valid_until::text);
 expected:=extensions.hmac(convert_to(message,'UTF8'),k,'sha256');actual:=decode(mac,'hex');
 FOR i IN 0..31 LOOP delta:=delta | (get_byte(expected,i)#get_byte(actual,i)); END LOOP;
 RETURN delta=0;
END $f$;

-- No caller-set GUC or journal UUID is execution authority.
CREATE FUNCTION app_private.j37_require(aid uuid,request uuid,kinds text[],target uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
 IF NOT EXISTS(SELECT FROM app_private.command_journal j WHERE j.agency_id=aid AND j.execution_xid=pg_current_xact_id_if_assigned() AND j.state='prepared' AND j.kind=ANY(kinds) AND (request IS NULL OR j.request_id=request) AND (target IS NULL OR j.target_id=target) AND j.initiator_user_id=app_private.canonical_auth_user()) THEN RAISE EXCEPTION 'Durable command required' USING ERRCODE='P3701'; END IF;
END $f$;
CREATE FUNCTION app_private.j37_invariant() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
 IF EXISTS(SELECT FROM app_private.command_journal WHERE id=NEW.id AND execution_xid IS NOT NULL) THEN RAISE EXCEPTION 'Execution not finalized' USING ERRCODE='P3799'; END IF;RETURN NULL;
END $f$;
CREATE CONSTRAINT TRIGGER j37_no_dangling_execution AFTER INSERT OR UPDATE ON app_private.command_journal DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION app_private.j37_invariant();
CREATE FUNCTION app_private.j37_immutable() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $f$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Journal identity immutable'; END IF;
 IF (to_jsonb(NEW)-ARRAY['state','revision','result','outcome_code','terminal_at','payload_purged_at','execution_xid','envelope']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['state','revision','result','outcome_code','terminal_at','payload_purged_at','execution_xid','envelope']) OR (NEW.envelope IS DISTINCT FROM OLD.envelope AND NOT(NEW.envelope IS NULL AND OLD.state IN('confirmed','refused','abandoned'))) THEN RAISE EXCEPTION 'Journal command immutable'; END IF;
 IF OLD.state IN('confirmed','refused','abandoned') AND (NEW.state<>OLD.state OR NEW.result IS DISTINCT FROM OLD.result OR NEW.outcome_code IS DISTINCT FROM OLD.outcome_code OR NEW.terminal_at IS DISTINCT FROM OLD.terminal_at) THEN RAISE EXCEPTION 'Journal outcome immutable'; END IF;
 RETURN NEW;
END $f$;
CREATE TRIGGER j37_command_immutable BEFORE UPDATE OR DELETE ON app_private.command_journal FOR EACH ROW EXECUTE FUNCTION app_private.j37_immutable();

-- Narrow cross-owner bridge. Neither the A1 table nor its gateway key is granted
-- to the rental writer. The existing MAC and transaction-local journal claim
-- remain mandatory; this helper exposes only the already-authorized result.
CREATE FUNCTION app_private.j37_a1_effect(aid uuid,mid uuid,req uuid,kind text,legacy text,mac text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE value jsonb;
BEGIN
 PERFORM app_private.j37_authority(aid,kind,true);
 PERFORM app_private.j37_require(aid,req,ARRAY[kind]);
 IF (legacy::jsonb->>'agencyId')::uuid IS DISTINCT FROM aid OR (legacy::jsonb->'input'->>'requestId')::uuid IS DISTINCT FROM req OR legacy::jsonb->>'action' IS DISTINCT FROM (CASE WHEN kind='create' THEN 'rental-create' ELSE kind END) OR mid IS DISTINCT FROM app_private.rental_member(aid) THEN RAISE EXCEPTION 'Bridge binding mismatch' USING ERRCODE='P3702'; END IF;
 value:=public.contratpro_a1(legacy,mac);
 IF NOT EXISTS(SELECT FROM app_private.a1_receipts r WHERE r.agency_id=aid AND r.actor=mid AND r.request_id=req AND r.input=legacy::jsonb AND r.result=value) THEN RAISE EXCEPTION 'Receipt binding missing' USING ERRCODE='P3799'; END IF;
 RETURN value;
END $f$;
CREATE FUNCTION app_private.j37_has_receipt(aid uuid,jid uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
DECLARE j app_private.command_journal;a jsonb;
BEGIN
 SELECT * INTO STRICT j FROM app_private.command_journal WHERE agency_id=aid AND id=jid;
 a:=app_private.j37_authority(aid,j.kind,true);
 IF (a->>'memberId')::uuid<>j.initiator_membership_id AND NOT(a->>'canManage')::boolean THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 RETURN EXISTS(SELECT FROM app_private.rental_command_receipts r WHERE r.agency_id=aid AND r.actor_membership_id=j.initiator_membership_id AND r.request_id=j.request_id)
 OR EXISTS(SELECT FROM app_private.a1_receipts r WHERE r.agency_id=aid AND r.actor=j.initiator_membership_id AND r.request_id=j.request_id)
 OR EXISTS(SELECT FROM app_private.rental_inspections r WHERE r.agency_id=aid AND r.actor_membership_id=j.initiator_membership_id AND r.request_id=j.request_id)
 OR EXISTS(SELECT FROM app_private.rental_creation_receipts r WHERE r.agency_id=aid AND r.creator_user_id=j.initiator_user_id AND r.creation_key=j.request_id)
 OR EXISTS(SELECT FROM app_private.archive_mark_receipts r WHERE r.agency_id=aid AND r.actor=j.initiator_membership_id AND r.request_id=j.request_id);
END $f$;

CREATE FUNCTION public.contratpro_command_journal(p_agency_id uuid,p_action text,p_input jsonb) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $f$
<<contratpro_command_journal>>
DECLARE j app_private.command_journal;b jsonb;e jsonb;auth jsonb;current_auth jsonb;args jsonb;cmd jsonb;value jsonb;proof boolean:=false;code text;msg text;req uuid;rid uuid;kind text;family text;ed text;payload text;action text;legacy text;page integer;operator boolean:=false;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR jsonb_typeof(p_input) IS DISTINCT FROM 'object' OR pg_column_size(p_input)>450000 THEN RAISE EXCEPTION 'Invalid journal input' USING ERRCODE='22023'; END IF;
 PERFORM set_config('contratpro.j37_agency',p_agency_id::text,true);
 auth:=app_private.j37_authority(p_agency_id,'',false);
 IF p_action='list' THEN
  IF coalesce((p_input->>'includeOthers')::boolean,false) AND NOT(auth->>'canManage')::boolean THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
  page:=coalesce((p_input->>'page')::integer,1);IF page NOT BETWEEN 1 AND 10000 THEN RAISE EXCEPTION 'Invalid page' USING ERRCODE='22023'; END IF;
  RETURN jsonb_build_object('canReconcileOthers',(auth->>'canManage')::boolean,'items',coalesce((SELECT jsonb_agg(v.value ORDER BY v.created_at DESC,v.id) FROM (SELECT x.id,x.created_at,jsonb_build_object('id',x.id,'kind',x.kind,'targetId',x.target_id,'state',x.state,'revision',x.revision,'createdAt',x.created_at,'canExecute',x.initiator_user_id=(auth->>'userId')::uuid AND x.initiator_membership_id=(auth->>'memberId')::uuid,'result',x.result,'code',x.outcome_code) AS value FROM app_private.command_journal x WHERE x.agency_id=p_agency_id AND (coalesce((p_input->>'includeOthers')::boolean,false) OR (x.initiator_user_id=(auth->>'userId')::uuid AND x.initiator_membership_id=(auth->>'memberId')::uuid)) AND app_private.j37_can_view(x.agency_id,x.kind) AND (NOT coalesce((p_input->>'unresolvedOnly')::boolean,true) OR x.state IN('prepared','verification_required')) ORDER BY x.created_at DESC,x.id LIMIT 20 OFFSET (page-1)*20) v),'[]'::jsonb));
 END IF;
 IF p_action='prepare' THEN
  b:=p_input->'binding';e:=p_input->'envelope';kind:=b->>'kind';family:=app_private.j37_family(kind);
  IF jsonb_typeof(b) IS DISTINCT FROM 'object' OR jsonb_typeof(e) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(b))<>15 OR NOT(b ?& ARRAY['id','agencyId','userId','memberId','requestId','kind','family','targetId','vehicleId','startsAt','endsAt','formatVersion','encryptionKeyId','attestationKeyId','commandDigest']) OR (SELECT count(*) FROM jsonb_object_keys(e))<>5 OR NOT(e ?& ARRAY['version','keyId','nonce','tag','ciphertext']) OR EXISTS(SELECT FROM jsonb_each(b) x WHERE x.key NOT IN('targetId','vehicleId','startsAt','endsAt') AND (x.value='null'::jsonb OR jsonb_typeof(x.value) NOT IN('string','number'))) THEN RAISE EXCEPTION 'Invalid admission shape' USING ERRCODE='22023'; END IF;
  IF family IS NULL OR family IS DISTINCT FROM b->>'family' OR b->>'agencyId' IS DISTINCT FROM p_agency_id::text OR b->>'userId' IS DISTINCT FROM auth->>'userId' OR b->>'memberId' IS DISTINCT FROM auth->>'memberId' OR b->>'formatVersion'<>'1' OR b->>'commandDigest'!~'^[a-f0-9]{64}$' OR b->>'encryptionKeyId'!~'^[A-Za-z0-9_-]{1,40}$' OR b->>'attestationKeyId'!~'^[A-Za-z0-9_-]{1,40}$' OR e->>'version'<>'1' OR e->>'keyId' IS DISTINCT FROM b->>'encryptionKeyId' OR length(e->>'nonce')<>16 OR octet_length(decode(e->>'nonce','base64'))<>12 OR octet_length(decode(e->>'tag','base64'))<>16 OR e->>'ciphertext' IS NULL THEN RAISE EXCEPTION 'Invalid admission' USING ERRCODE='22023'; END IF;
  IF b->'formatVersion' IS DISTINCT FROM '1'::jsonb OR e->'version' IS DISTINCT FROM '1'::jsonb OR EXISTS(SELECT FROM jsonb_each(b) x WHERE x.key NOT IN('formatVersion','targetId','vehicleId','startsAt','endsAt') AND jsonb_typeof(x.value) IS DISTINCT FROM 'string') OR EXISTS(SELECT FROM jsonb_each(b) x WHERE x.key IN('targetId','vehicleId','startsAt','endsAt') AND jsonb_typeof(x.value) NOT IN('string','null')) OR EXISTS(SELECT FROM jsonb_each(e) x WHERE x.key<>'version' AND jsonb_typeof(x.value) IS DISTINCT FROM 'string') OR EXISTS(SELECT FROM jsonb_each_text(e) x WHERE x.key IN('nonce','tag','ciphertext') AND (x.value!~'^[A-Za-z0-9+/]+={0,2}$' OR replace(encode(decode(x.value,'base64'),'base64'),E'\n','')<>x.value)) THEN RAISE EXCEPTION 'Invalid canonical envelope' USING ERRCODE='22023'; END IF;
  auth:=app_private.j37_authority(p_agency_id,kind,true);req:=(b->>'requestId')::uuid;rid:=(b->>'targetId')::uuid;
  IF req IS NULL OR (b->>'id')::uuid IS NULL OR (kind<>'create' AND rid IS NULL) OR (kind='create' AND ((b->>'vehicleId')::uuid IS NULL OR (b->>'startsAt')::timestamptz>=(b->>'endsAt')::timestamptz)) THEN RAISE EXCEPTION 'Invalid scope' USING ERRCODE='22023'; END IF;
  IF (kind='create' AND (rid IS NOT NULL OR b->>'startsAt' IS NULL OR b->>'endsAt' IS NULL)) OR (kind<>'create' AND (b->>'vehicleId' IS NOT NULL OR b->>'startsAt' IS NOT NULL OR b->>'endsAt' IS NOT NULL)) THEN RAISE EXCEPTION 'Invalid scope metadata' USING ERRCODE='22023'; END IF;
  IF (kind='create' AND NOT EXISTS(SELECT FROM tenancy.vehicles v WHERE v.agency_id=p_agency_id AND v.id=(b->>'vehicleId')::uuid)) OR (kind<>'create' AND NOT EXISTS(SELECT FROM tenancy.rental_contracts r WHERE r.agency_id=p_agency_id AND r.id=rid)) THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
  ed:=app_private.j37_envelope_digest(e);
  IF p_input->>'keyId' IS DISTINCT FROM b->>'attestationKeyId' OR NOT app_private.j37_attested('prepare',b,ed,p_input->>'keyId',0,(p_input->>'validUntil')::bigint,p_input->>'mac') THEN RAISE EXCEPTION 'Invalid attestation' USING ERRCODE='P3702'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('j37:key:'||p_agency_id::text||':'||(auth->>'memberId')||':'||req::text,0));
  SELECT * INTO j FROM app_private.command_journal WHERE agency_id=p_agency_id AND initiator_membership_id=(auth->>'memberId')::uuid AND request_id=req;
  IF FOUND THEN
   -- A lost T1 response may cause the server to seal the identical command
   -- again. Keep the FIRST identity/envelope/nonce; never overwrite its bytes.
   IF (j.binding-ARRAY['id','encryptionKeyId','attestationKeyId']) IS DISTINCT FROM (b-ARRAY['id','encryptionKeyId','attestationKeyId']) THEN RAISE EXCEPTION 'Command key reused' USING ERRCODE='40001'; END IF;
   RETURN jsonb_build_object('id',j.id,'state',j.state,'revision',j.revision);
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('j37:scope:'||p_agency_id::text||':'||coalesce(rid::text,b->>'vehicleId'),0));
  IF EXISTS(SELECT FROM app_private.command_journal x WHERE x.agency_id=p_agency_id AND x.state IN('prepared','verification_required') AND ((contratpro_command_journal.kind='create' AND x.kind='create' AND x.vehicle_id=(b->>'vehicleId')::uuid AND tstzrange(x.starts_at,x.ends_at,'[)') && tstzrange((b->>'startsAt')::timestamptz,(b->>'endsAt')::timestamptz,'[)')) OR (rid IS NOT NULL AND x.target_id=rid AND app_private.j37_conflicts(CASE WHEN contratpro_command_journal.kind='extend' THEN contratpro_command_journal.kind ELSE contratpro_command_journal.family END,CASE WHEN x.kind='extend' THEN x.kind ELSE x.family END)))) THEN RAISE EXCEPTION 'Command needs reconciliation' USING ERRCODE='P3703'; END IF;
  INSERT INTO app_private.command_journal(id,agency_id,initiator_user_id,initiator_membership_id,request_id,kind,family,target_id,vehicle_id,starts_at,ends_at,binding,envelope,envelope_digest,nonce,encryption_key_id) VALUES((b->>'id')::uuid,p_agency_id,(auth->>'userId')::uuid,(auth->>'memberId')::uuid,req,kind,family,rid,(b->>'vehicleId')::uuid,(b->>'startsAt')::timestamptz,(b->>'endsAt')::timestamptz,b,e,ed,e->>'nonce',b->>'encryptionKeyId') RETURNING * INTO j;
  INSERT INTO app_private.command_journal_events VALUES(p_agency_id,j.id,1,(auth->>'memberId')::uuid,'prepared',clock_timestamp());
  RETURN jsonb_build_object('id',j.id,'state',j.state,'revision',j.revision);
 END IF;
 IF p_action NOT IN('status','material','execute','resolve','abandon') THEN RAISE EXCEPTION 'Unknown journal action' USING ERRCODE='22023'; END IF;
 IF p_action IN('execute','resolve','abandon') THEN SELECT * INTO j FROM app_private.command_journal WHERE agency_id=p_agency_id AND id=(p_input->>'id')::uuid FOR UPDATE NOWAIT;
 ELSE SELECT * INTO j FROM app_private.command_journal WHERE agency_id=p_agency_id AND id=(p_input->>'id')::uuid; END IF;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
 current_auth:=app_private.j37_authority(p_agency_id,j.kind,p_action IN('execute','resolve','abandon'));
 operator:=j.initiator_user_id<>(current_auth->>'userId')::uuid OR j.initiator_membership_id<>(current_auth->>'memberId')::uuid;
 IF operator AND (p_action NOT IN('resolve','material') OR NOT(current_auth->>'canManage')::boolean) THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
 IF p_action='material' THEN RETURN jsonb_build_object('binding',j.binding,'envelope',j.envelope,'envelopeDigest',j.envelope_digest,'state',j.state,'revision',j.revision,'result',j.result,'code',j.outcome_code); END IF;
 IF p_action='status' OR j.state IN('confirmed','refused','abandoned') THEN RETURN jsonb_build_object('id',j.id,'state',j.state,'revision',j.revision,'result',j.result,'code',j.outcome_code); END IF;
 IF j.state='verification_required' THEN RETURN jsonb_build_object('id',j.id,'state',j.state,'revision',j.revision); END IF;
 IF j.revision IS DISTINCT FROM (p_input->>'revision')::integer THEN RAISE EXCEPTION 'Journal changed' USING ERRCODE='40001'; END IF;
 payload:=p_input->>'payload';
 IF payload IS NULL OR encode(sha256(convert_to(payload,'UTF8')),'hex') IS DISTINCT FROM j.binding->>'commandDigest' OR NOT app_private.j37_attested(CASE WHEN p_action IN('resolve','abandon') THEN 'resolve' ELSE 'execute' END,j.binding,j.envelope_digest,p_input->>'keyId',j.revision,(p_input->>'validUntil')::bigint,p_input->>'mac') THEN RAISE EXCEPTION 'Invalid execution binding' USING ERRCODE='P3702'; END IF;
 cmd:=payload::jsonb;args:=cmd->'arguments';kind:=j.kind;req:=j.request_id;rid:=j.target_id;
 IF cmd->>'kind' IS DISTINCT FROM kind OR jsonb_typeof(args) IS DISTINCT FROM 'object' OR args->>'requestId' IS DISTINCT FROM req::text OR (kind<>'create' AND coalesce(args->>'id',args->>'rentalId') IS DISTINCT FROM rid::text) THEN RAISE EXCEPTION 'Command binding mismatch' USING ERRCODE='P3702'; END IF;
 IF kind='create' AND (args->'details'->>'vehicleId' IS DISTINCT FROM j.vehicle_id::text OR (args->'details'->>'start')::timestamptz IS DISTINCT FROM j.starts_at OR (args->'details'->>'end')::timestamptz IS DISTINCT FROM j.ends_at) THEN RAISE EXCEPTION 'Creation scope mismatch' USING ERRCODE='P3702'; END IF;
 -- Under the row lock, the only permitted effect path is T2 below. Existing
 -- receipts are inspected without impersonating a revoked initiator.
 IF p_action IN('resolve','abandon') THEN
  proof:=app_private.j37_has_receipt(p_agency_id,j.id);
  UPDATE app_private.command_journal SET state=CASE WHEN proof THEN 'verification_required' ELSE 'abandoned' END,terminal_at=CASE WHEN proof THEN NULL ELSE clock_timestamp() END,revision=revision+1 WHERE id=j.id RETURNING * INTO j;
  INSERT INTO app_private.command_journal_events VALUES(p_agency_id,j.id,j.revision,(auth->>'memberId')::uuid,j.state,clock_timestamp());
  RETURN jsonb_build_object('id',j.id,'state',j.state,'revision',j.revision);
 END IF;
 IF operator THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 UPDATE app_private.command_journal SET execution_xid=pg_current_xact_id() WHERE id=j.id;
 BEGIN
  IF kind IN('update','driver','confirm','cancel','extend') THEN
   value:=public.contratpro_rental_command(p_agency_id,rid,(args->>'version')::integer,req,kind,args->'data');
   proof:=EXISTS(SELECT FROM app_private.rental_command_receipts WHERE agency_id=p_agency_id AND actor_membership_id=j.initiator_membership_id AND request_id=req AND rental_id=rid AND result=value);
  ELSIF kind IN('departure','return') THEN
   value:=public.contratpro_rental_inspect(p_agency_id,rid,(args->>'version')::integer,req,(args->>'vehicleVersion')::integer,kind,args->'inspection');
   proof:=EXISTS(SELECT FROM app_private.rental_inspections WHERE agency_id=p_agency_id AND rental_id=rid AND stage=kind AND request_id=req AND actor_membership_id=j.initiator_membership_id AND result=value);
  ELSIF kind IN('create','payment','locations','signer-select') THEN
   IF kind='create' AND NOT(args ? 'locations') THEN
    value:=public.contratpro_rental_create(p_agency_id,req,args->'details');
    proof:=EXISTS(SELECT FROM app_private.rental_creation_receipts r WHERE r.agency_id=p_agency_id AND r.creator_user_id=j.initiator_user_id AND r.creation_key=req AND r.result=value AND r.payload=app_private.rental_input(args->'details'));
   ELSE
    action:=CASE WHEN kind='create' THEN 'rental-create' ELSE kind END;legacy:=p_input->>'a1Payload';
    IF legacy IS NULL OR legacy::jsonb IS DISTINCT FROM jsonb_build_object('agencyId',p_agency_id,'action',action,'input',args) THEN RAISE EXCEPTION 'A1 binding mismatch' USING ERRCODE='P3702'; END IF;
    value:=app_private.j37_a1_effect(p_agency_id,j.initiator_membership_id,req,kind,legacy,p_input->>'a1Mac');
    proof:=true; -- checked inside the private cross-owner bridge
   END IF;
  ELSIF kind IN('select','draft-configure') THEN
   value:=public.contratpro_documents(p_agency_id,kind,args-'requestId');
   value:=jsonb_build_object('id',rid,'documentRevision',(SELECT revision FROM app_private.contract_draft_inputs WHERE agency_id=p_agency_id AND rental_id=rid));proof:=true;
  ELSIF kind='archive-mark' THEN
   value:=public.contratpro_archive(p_agency_id,'mark',args);proof:=EXISTS(SELECT FROM app_private.archive_mark_receipts WHERE agency_id=p_agency_id AND actor=j.initiator_membership_id AND request_id=req AND input=args);
   value:=jsonb_build_object('id',rid,'archived',args->'archived');
  ELSE RAISE EXCEPTION 'Unsupported command' USING ERRCODE='22023'; END IF;
  IF NOT proof THEN RAISE EXCEPTION 'Receipt binding missing' USING ERRCODE='P3799'; END IF;
 EXCEPTION WHEN OTHERS THEN
  GET STACKED DIAGNOSTICS code=RETURNED_SQLSTATE,msg=MESSAGE_TEXT;
  IF code NOT IN('23P01','22023','22003','22007','22008','22P02','23514','P0002','PBL01','PBL02','P4L01','P4L02','P4L03','P4L04','P4L05','P4L06','P4L07','P4L08','P4V01','P4V02','P4I01','P4I03','P4I04','P4D01','P4D02','P4D03') AND NOT(code='40001' AND msg IN('Stale version','Rental changed','Command key reused','Conflict','Vehicle changed','Inspection already recorded','Replay conflict','Only completed/cancelled rentals may be archived')) THEN RAISE; END IF;
 END;
 UPDATE app_private.command_journal SET state=CASE WHEN code IS NULL THEN 'confirmed' ELSE 'refused' END,result=CASE WHEN code IS NULL THEN value ELSE NULL END,outcome_code=code,terminal_at=clock_timestamp(),execution_xid=NULL,revision=revision+1 WHERE id=j.id RETURNING * INTO j;
 INSERT INTO app_private.command_journal_events VALUES(p_agency_id,j.id,j.revision,(auth->>'memberId')::uuid,j.state,clock_timestamp());
 RETURN jsonb_build_object('id',j.id,'state',j.state,'revision',j.revision,'result',j.result,'code',j.outcome_code);
EXCEPTION WHEN lock_not_available THEN RETURN jsonb_build_object('state','pending-verification');
END $f$;

-- Guard actual existing public mutation paths, including legacy aliases. No
-- second implementation of rental/payment/inspection/document/archive effects.
DO $gates$
DECLARE item record;body text;definition text;
BEGIN
 FOR item IN SELECT * FROM (VALUES
 ('public.contratpro_rental_create(uuid,uuid,jsonb)','PERFORM app_private.j37_require(p_agency_id,p_key,ARRAY[''create'']);'),
 ('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)','PERFORM app_private.j37_require(p_agency_id,p_request_id,ARRAY[p_operation],p_id);'),
 ('public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb)','PERFORM app_private.j37_require(p_agency_id,p_request_id,ARRAY[p_stage],p_id);'),
 ('public.contratpro_rental_start(uuid,uuid,integer,uuid)','PERFORM app_private.j37_require(p_agency_id,p_request_id,ARRAY[''departure''],p_id);'),
 ('public.contratpro_rental_complete(uuid,uuid,integer,uuid,boolean)','PERFORM app_private.j37_require(p_agency_id,p_request_id,ARRAY[''return''],p_id);'),
 ('public.contratpro_a1(text,text)','IF p_payload::jsonb->>''action'' IN(''rental-create'',''payment'',''locations'',''signer-select'') THEN PERFORM app_private.j37_require((p_payload::jsonb->>''agencyId'')::uuid,(p_payload::jsonb->''input''->>''requestId'')::uuid,ARRAY[CASE WHEN p_payload::jsonb->>''action''=''rental-create'' THEN ''create'' ELSE p_payload::jsonb->>''action'' END]); END IF;'),
 ('public.contratpro_documents(uuid,text,jsonb)','IF p_action IN(''select'',''draft-configure'') THEN PERFORM app_private.j37_require(p_agency_id,NULL,ARRAY[''select'',''draft-configure''],(p_input->>''rentalId'')::uuid); END IF;'),
 ('public.contratpro_archive(uuid,text,jsonb)','IF p_action=''mark'' THEN PERFORM app_private.j37_require(p_agency_id,(p_input->>''requestId'')::uuid,ARRAY[''archive-mark''],(p_input->>''rentalId'')::uuid); END IF;')
 ) v(signature,gate) LOOP
  SELECT prosrc,pg_get_functiondef(oid) INTO STRICT body,definition FROM pg_proc WHERE oid=to_regprocedure(item.signature);
  IF body !~ '\mBEGIN\M' THEN
   -- SQL legacy wrappers are replaced with a guard then their identical SQL expression.
   IF item.signature NOT IN('public.contratpro_rental_start(uuid,uuid,integer,uuid)','public.contratpro_rental_complete(uuid,uuid,integer,uuid,boolean)') THEN RAISE EXCEPTION '0037_GATE_SOURCE_MISMATCH'; END IF;
   definition:=replace(definition,'LANGUAGE sql','LANGUAGE plpgsql');body:='BEGIN '||item.gate||' RETURN ('||regexp_replace(body,';\s*$','')||'); END';
   EXECUTE replace(definition,(SELECT prosrc FROM pg_proc WHERE oid=to_regprocedure(item.signature)),body);
  ELSE EXECUTE replace(definition,body,regexp_replace(body,'\mBEGIN\M','BEGIN '||item.gate)); END IF;
 END LOOP;
END $gates$;

CREATE FUNCTION app_private.j37_cleanup(maximum integer DEFAULT 100) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
DECLARE item record;n integer:=0;changed app_private.command_journal;
BEGIN
 IF maximum NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Invalid cleanup bound'; END IF;
 FOR item IN SELECT id FROM app_private.command_journal WHERE state IN('confirmed','refused','abandoned') AND terminal_at<=clock_timestamp()-interval '30 days' AND envelope IS NOT NULL AND execution_xid IS NULL ORDER BY terminal_at,id LIMIT maximum FOR UPDATE SKIP LOCKED LOOP
  UPDATE app_private.command_journal SET envelope=NULL,payload_purged_at=clock_timestamp(),revision=revision+1 WHERE id=item.id AND state IN('confirmed','refused','abandoned') AND terminal_at<=clock_timestamp()-interval '30 days' AND execution_xid IS NULL RETURNING * INTO changed;
  IF FOUND THEN INSERT INTO app_private.command_journal_events VALUES(changed.agency_id,changed.id,changed.revision,NULL,'payload-purged',clock_timestamp());n:=n+1;END IF;
 END LOOP;RETURN n;
END $f$;

-- Private helpers have no direct caller grants. Narrow SQL-owner grants only.
DO $acl$
DECLARE p record;
BEGIN
 FOR p IN SELECT oid::regprocedure signature FROM pg_proc WHERE pronamespace='app_private'::regnamespace AND proname LIKE 'j37\_%' ESCAPE '\' LOOP
  EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated,service_role',p.signature);
 END LOOP;
END $acl$;
REVOKE ALL ON FUNCTION public.contratpro_command_journal(uuid,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.j37_family(text),app_private.j37_conflicts(text,text),app_private.j37_authority(uuid,text,boolean),app_private.j37_can_view(uuid,text),app_private.j37_binding(jsonb),app_private.j37_envelope_digest(jsonb),app_private.j37_attested(text,jsonb,text,text,integer,bigint,text) TO contratpro_rental_writer;
GRANT EXECUTE ON FUNCTION app_private.j37_require(uuid,uuid,text[],uuid) TO contratpro_rental_writer,contratpro_a1_writer;
GRANT EXECUTE ON FUNCTION app_private.j37_a1_effect(uuid,uuid,uuid,text,text,text),app_private.j37_has_receipt(uuid,uuid) TO contratpro_rental_writer;
DO $owner$
DECLARE before jsonb;edge pg_auth_members%ROWTYPE;
BEGIN
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY oid),'[]') INTO before FROM pg_auth_members x WHERE roleid='contratpro_rental_writer'::regrole;
 SELECT * INTO edge FROM pg_auth_members WHERE roleid='contratpro_rental_writer'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole;

 GRANT CREATE ON SCHEMA public TO contratpro_rental_writer;
 ALTER FUNCTION public.contratpro_command_journal(uuid,text,jsonb) OWNER TO contratpro_rental_writer;
 REVOKE CREATE ON SCHEMA public FROM contratpro_rental_writer;

 IF (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY oid),'[]') FROM pg_auth_members x WHERE roleid='contratpro_rental_writer'::regrole) IS DISTINCT FROM before THEN RAISE EXCEPTION '0037_ROLE_EDGES_CHANGED'; END IF;
END $owner$;
GRANT EXECUTE ON FUNCTION public.contratpro_command_journal(uuid,text,jsonb) TO authenticated;
DO $restore$
DECLARE role_name text;edge pg_auth_members%ROWTYPE;
BEGIN
 FOREACH role_name IN ARRAY ARRAY['contratpro_rental_writer','contratpro_a1_writer'] LOOP
  SELECT * INTO edge FROM pg_temp.j37_role_edges WHERE roleid=role_name::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole;

 END LOOP;
 IF (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY oid),'[]') FROM pg_auth_members x WHERE roleid IN('contratpro_rental_writer'::regrole,'contratpro_a1_writer'::regrole)) IS DISTINCT FROM (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY oid),'[]') FROM pg_temp.j37_role_edges x) THEN RAISE EXCEPTION '0037_EXISTING_ROLE_EDGES_CHANGED';END IF;
END $restore$;
-- PRIVATE JOURNAL IMPLEMENTATION END
DO $$BEGIN IF (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.contratpro_archive(uuid,text,jsonb)'::regprocedure AND proowner='contratpro_rental_writer'::regrole AND prosecdef) IS DISTINCT FROM 'aba189297a9138892f031f9e34d7a68c76c6869f557eab8a437efc7ae96d7fa9' THEN RAISE EXCEPTION 'archive source';END IF;END $$;
CREATE OR REPLACE FUNCTION public.contratpro_archive(p_agency_id uuid, p_action text, p_input jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
 SET row_security TO 'on'
AS $function$
<<archive_scope>>
DECLARE prior_scope text;actor uuid;result jsonb;q text;pg integer;cutoff timestamptz;rid uuid;receipt jsonb;BEGIN IF p_action='mark' THEN PERFORM app_private.j37_require(p_agency_id,(p_input->>'requestId')::uuid,ARRAY['archive-mark'],(p_input->>'rentalId')::uuid); END IF;
 actor:=app_private.rental_member(p_agency_id);
 IF jsonb_typeof(p_input) IS DISTINCT FROM 'object' OR pg_column_size(p_input)>4096 THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
 IF p_action='mark' THEN
  rid:=(p_input->>'rentalId')::uuid;
  IF jsonb_typeof(p_input->'archived') IS DISTINCT FROM 'boolean' THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
  PERFORM 1 FROM tenancy.rental_contracts WHERE agency_id=p_agency_id AND id=rid AND state IN('termine','annule') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Only completed/cancelled rentals may be archived' USING ERRCODE='23P01';END IF;
  IF NOT EXISTS(SELECT 1 FROM tenancy.membership_roles mr JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id WHERE mr.agency_id=p_agency_id AND mr.membership_id=actor AND rp.permission_key='agency.manage') THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
  SELECT input INTO receipt FROM app_private.archive_mark_receipts WHERE agency_id=p_agency_id AND archive_mark_receipts.actor=archive_scope.actor AND request_id=(p_input->>'requestId')::uuid;
  IF receipt IS NOT NULL THEN IF receipt IS DISTINCT FROM p_input THEN RAISE EXCEPTION 'Replay conflict' USING ERRCODE='23P01';END IF;RETURN 'true';END IF;
  INSERT INTO app_private.rental_archive_marks VALUES(p_agency_id,rid,(p_input->>'archived')::boolean,1) ON CONFLICT(agency_id,rental_id) DO UPDATE SET archived=EXCLUDED.archived,revision=rental_archive_marks.revision+1;
  INSERT INTO tenancy.audit_events(agency_id,actor_membership_id,action,request_id,metadata) VALUES(p_agency_id,actor,'rental.archive-mark',(p_input->>'requestId')::uuid,jsonb_build_object('rentalId',rid,'archived',p_input->'archived'));
  INSERT INTO app_private.archive_mark_receipts VALUES(p_agency_id,actor,(p_input->>'requestId')::uuid,p_input);
  RETURN 'true';
 ELSIF p_action<>'search' THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
 pg:=(p_input->>'page')::integer;q:=btrim(p_input->>'query');cutoff:=COALESCE((p_input->>'asOf')::timestamptz,clock_timestamp());
 IF pg IS NULL OR pg NOT BETWEEN 1 AND 10000 OR q IS NULL OR length(q)>120 OR q~'[\x01-\x1f\x7f]' OR cutoff>clock_timestamp()+interval '1 minute' OR
  COALESCE(p_input->>'state','all') NOT IN('all','brouillon','confirme','en_cours','termine','annule') OR COALESCE(p_input->>'signature','all') NOT IN('all','none','agency','client','completed','issued') OR COALESCE(p_input->>'payment','all') NOT IN('all','unpaid','partial','paid') OR COALESCE(p_input->>'archived','all') NOT IN('all','yes','no') THEN RAISE EXCEPTION 'Invalid' USING ERRCODE='22023';END IF;
 prior_scope:=current_setting('contratpro.signing_agency',true); PERFORM set_config('contratpro.signing_agency',p_agency_id::text,true);
 WITH source AS (
  SELECT r.*,COALESCE(mark.archived,false) archive_mark,COALESCE(d.payload->'parties',jsonb_build_object('primaryDriver',app_private.rental_driver_payload(r.agency_id,r.client_id),'secondaryDriver',CASE WHEN rd.secondary_client_id IS NULL THEN NULL ELSE app_private.rental_driver_payload(r.agency_id,rd.secondary_client_id) END,'vehicle',jsonb_build_object('registrationNumber',v.registration,'make',v.make,'model',v.model))) parties,
   EXISTS(SELECT 1 FROM app_private.signing_sessions s WHERE s.agency_id=r.agency_id AND s.rental_id=r.id AND s.agency_signature IS NOT NULL) agency_signed,
   EXISTS(SELECT 1 FROM app_private.signing_sessions s WHERE s.agency_id=r.agency_id AND s.rental_id=r.id AND s.client_signature IS NOT NULL) client_signed,
   EXISTS(SELECT 1 FROM app_private.signing_sessions s WHERE s.agency_id=r.agency_id AND s.rental_id=r.id AND s.state='completed') completed,
   EXISTS(SELECT 1 FROM app_private.contract_artifacts a WHERE a.agency_id=r.agency_id AND a.rental_id=r.id AND a.payload->>'status'='issued') issued,
   COALESCE((SELECT sum(paid_delta) FROM app_private.rental_payments p WHERE p.agency_id=r.agency_id AND p.rental_id=r.id),0) paid
  FROM tenancy.rental_contracts r JOIN tenancy.vehicles v ON v.agency_id=r.agency_id AND v.id=r.vehicle_id
  LEFT JOIN app_private.rental_drivers rd ON rd.agency_id=r.agency_id AND rd.contract_id=r.id
  LEFT JOIN app_private.rental_archive_marks mark ON mark.agency_id=r.agency_id AND mark.rental_id=r.id
  LEFT JOIN LATERAL(SELECT payload FROM app_private.rental_document_versions dv WHERE dv.agency_id=r.agency_id AND dv.contract_id=r.id ORDER BY version LIMIT 1) d ON true
  WHERE r.agency_id=p_agency_id AND r.created_at<=cutoff
 ),filtered AS (
  SELECT *,CASE WHEN paid>=total_minor THEN 'paid' WHEN paid>0 THEN 'partial' ELSE 'unpaid' END pay_status FROM source
  WHERE (COALESCE(p_input->>'state','all')='all' OR state=p_input->>'state')
   AND (COALESCE(p_input->>'archived','all')='all' OR archive_mark=(p_input->>'archived'='yes'))
   AND (NULLIF(p_input->>'from','') IS NULL OR ends_at>=((p_input->>'from')::date::timestamp AT TIME ZONE 'Africa/Casablanca'))
   AND (NULLIF(p_input->>'to','') IS NULL OR starts_at<(((p_input->>'to')::date+1)::timestamp AT TIME ZONE 'Africa/Casablanca'))
   AND (NULLIF(p_input->>'createdFrom','') IS NULL OR created_at>=((p_input->>'createdFrom')::date::timestamp AT TIME ZONE 'Africa/Casablanca'))
   AND (NULLIF(p_input->>'createdTo','') IS NULL OR created_at<(((p_input->>'createdTo')::date+1)::timestamp AT TIME ZONE 'Africa/Casablanca'))
   AND (q='' OR EXISTS(SELECT 1 FROM jsonb_each_text(jsonb_build_object('reference',contract_number)||COALESCE(parties->'primaryDriver','{}')||jsonb_build_object('secondary',parties->'secondaryDriver')||COALESCE(parties->'vehicle','{}')) e WHERE strpos(lower(e.value),lower(q))>0))
   AND (COALESCE(p_input->>'signature','all')='all' OR CASE p_input->>'signature' WHEN 'none' THEN NOT agency_signed AND NOT client_signed WHEN 'agency' THEN agency_signed WHEN 'client' THEN client_signed WHEN 'completed' THEN completed WHEN 'issued' THEN issued END)
 ),matched AS (SELECT * FROM filtered WHERE COALESCE(p_input->>'payment','all')='all' OR pay_status=p_input->>'payment')
 SELECT jsonb_build_object('asOf',cutoff,'total',(SELECT count(*) FROM matched),
 'collections',CASE WHEN p_input->'collections'='true'::jsonb AND EXISTS(
 SELECT FROM tenancy.membership_roles mr JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id
 WHERE mr.agency_id=p_agency_id AND mr.membership_id=actor AND rp.permission_key IN ('agency.manage','rentals.payments'))
 THEN (SELECT jsonb_build_object('paid',count(*) FILTER(WHERE pay_status='paid'),
 'partial',count(*) FILTER(WHERE pay_status='partial'),'unpaid',count(*) FILTER(WHERE pay_status='unpaid'),
 'receivedMinor',COALESCE(sum(paid),0)::text,'dueMinor',COALESCE(sum(greatest(0,total_minor-paid)),0)::text)
 FROM matched WHERE state IN('confirme','en_cours','termine')) END,'items',COALESCE((SELECT jsonb_agg(x ORDER BY x.created DESC,x.uid DESC) FROM (
  SELECT id uid,created_at created,jsonb_build_object('id',id,'reference',contract_number,'state',state,'version',version,'createdAt',created_at,'start',starts_at,'end',ends_at,'client',parties->'primaryDriver'->>'fullName','vehicle',concat_ws(' ',parties->'vehicle'->>'registrationNumber',parties->'vehicle'->>'make',parties->'vehicle'->>'model'),'archived',archive_mark,'agencySigned',agency_signed,'clientSigned',client_signed,'completed',completed,'payment',pay_status) payload FROM matched ORDER BY created_at DESC,id DESC LIMIT 20 OFFSET (pg-1)*20
 ) x),'[]')) INTO result;
 -- Strip ordering-only projection keys; return only the minimal payload.
 PERFORM set_config('contratpro.signing_agency',coalesce(prior_scope,''),true);
 RETURN jsonb_set(result,'{items}',COALESCE((SELECT jsonb_agg(e->'payload') FROM jsonb_array_elements(result->'items') e),'[]'));
END $function$;
DO $$BEGIN IF (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.contratpro_archive(uuid,text,jsonb)'::regprocedure AND proowner='contratpro_rental_writer'::regrole AND prosecdef) IS DISTINCT FROM '2ba8a5612b7273d472ccb8271e4fb67778ee5874d5023bafc5ae95f37ceeae57' THEN RAISE EXCEPTION 'archive source';END IF;END $$;
INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261209003700');
COMMIT;
