-- Prepared offline. Owner-operated SQL Editor migration; select gllsiklbvqpxzucvkehw first.
-- Revised before first application: formatting-only token equivalence and exact membership restoration.
-- The initial unapplied candidate SHA is retained in the runbook; no applied migration is rewritten.
-- This label is not SQL proof of project identity. No Auth user/factor or tenant data is changed.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='30s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
-- BEGIN MANAGED TARGET GUARD (not part of the synthetic in-memory test fixture)
DO $target$ BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION 'Unexpected SQL Editor target/principal/version';END IF;
 IF NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'Migration already in progress';END IF;
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM
 ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800']::text[] THEN RAISE EXCEPTION 'Expected exact 0000-0028 native history; do not retry';END IF;
 IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='postgres' AND NOT rolsuper AND rolbypassrls)
 OR NOT has_table_privilege('postgres','auth.users','SELECT') OR NOT has_table_privilege('postgres','auth.sessions','SELECT') THEN RAISE EXCEPTION 'Managed ownership/Auth read prerequisites missing';END IF;
 IF to_regclass('app_private.platform_email_admins') IS NOT NULL OR to_regclass('app_private.platform_email_sessions') IS NOT NULL THEN RAISE EXCEPTION 'Existing 0029 objects; inspect checkpoint, never blindly replay';END IF;
END $target$;
-- END MANAGED TARGET GUARD

-- BEGIN EMAIL POLICY CORE
CREATE TABLE app_private.platform_email_admins(
 subject uuid PRIMARY KEY, enabled boolean NOT NULL DEFAULT true,
 window_at timestamptz NOT NULL DEFAULT clock_timestamp(), login_attempts integer NOT NULL DEFAULT 0 CHECK(login_attempts BETWEEN 0 AND 5),
 sends integer NOT NULL DEFAULT 0 CHECK(sends BETWEEN 0 AND 3), attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE app_private.platform_email_sessions(
 id uuid PRIMARY KEY, subject uuid NOT NULL REFERENCES app_private.platform_email_admins(subject),
 password_session uuid NOT NULL, browser_hash text NOT NULL CHECK(browser_hash ~ '^[a-f0-9]{64}$'),email_binding text NOT NULL CHECK(email_binding ~ '^[a-f0-9]{64}$'),
 state text NOT NULL CHECK(state IN('sending','waiting','verifying','verified','failed','revoked')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(), expires_at timestamptz NOT NULL,
 resend_at timestamptz NOT NULL, final_session uuid, proof_expires_at timestamptz,
 CHECK((state='verified' AND final_session IS NOT NULL AND proof_expires_at IS NOT NULL) OR state<>'verified')
);
CREATE INDEX platform_email_session_subject ON app_private.platform_email_sessions(subject);
CREATE UNIQUE INDEX platform_email_verified_session ON app_private.platform_email_sessions(subject,final_session) WHERE state='verified';
ALTER TABLE app_private.platform_email_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.platform_email_admins FORCE ROW LEVEL SECURITY;
ALTER TABLE app_private.platform_email_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.platform_email_sessions FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.platform_email_admins,app_private.platform_email_sessions FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION app_private.platform_email_eligible(who uuid) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $fn$
 SELECT EXISTS(SELECT FROM app_private.platform_email_admins a JOIN auth.users u ON u.id=a.subject
 WHERE a.subject=who AND a.enabled AND u.email_confirmed_at IS NOT NULL AND (u.banned_until IS NULL OR u.banned_until<clock_timestamp()))
 AND NOT EXISTS(SELECT FROM identity.supabase_users l JOIN tenancy.memberships m ON m.user_id=l.user_id AND m.state='active' WHERE l.supabase_user_id=who)
 AND NOT EXISTS(SELECT FROM identity.supabase_users l JOIN tenancy.agencies a ON a.created_by_user_id=l.user_id WHERE l.supabase_user_id=who)
$fn$;
REVOKE ALL ON FUNCTION app_private.platform_email_eligible(uuid) FROM PUBLIC,anon,authenticated,service_role;

-- Only the private backend issuer may start/count password attempts or issue a proof.
CREATE FUNCTION public.contratpro_platform_email_login(p_email_hash text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $fn$
DECLARE a app_private.platform_email_admins;t timestamptz:=clock_timestamp();BEGIN
 IF p_email_hash IS NULL OR p_email_hash !~ '^[a-f0-9]{64}$' THEN RETURN jsonb_build_object('ok',false,'code','credentials');END IF;
 SELECT x.* INTO a FROM app_private.platform_email_admins x JOIN auth.users u ON u.id=x.subject
 WHERE encode(sha256(convert_to(lower(u.email),'UTF8')),'hex')=p_email_hash FOR UPDATE OF x;
 IF a.subject IS NULL OR NOT app_private.platform_email_eligible(a.subject) THEN RETURN jsonb_build_object('ok',false,'code','credentials');END IF;
 IF a.window_at+interval '15 minutes'<=t THEN
  UPDATE app_private.platform_email_admins SET window_at=t,login_attempts=0,sends=0,attempts=0 WHERE subject=a.subject;
  a.login_attempts:=0;
 END IF;
 IF a.login_attempts>=5 THEN RETURN jsonb_build_object('ok',false,'code','rate-limited');END IF;
 UPDATE app_private.platform_email_admins SET login_attempts=login_attempts+1 WHERE subject=a.subject;
 RETURN jsonb_build_object('ok',true,'subject',a.subject);
END $fn$;
REVOKE ALL ON FUNCTION public.contratpro_platform_email_login(text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.contratpro_platform_email_login(text) TO service_role;

CREATE FUNCTION public.contratpro_platform_email_command(p_action text,p_subject uuid,p_session uuid,
 p_challenge uuid DEFAULT NULL,p_browser_hash text DEFAULT NULL,p_next_hash text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $fn$
DECLARE a app_private.platform_email_admins;s app_private.platform_email_sessions;t timestamptz:=clock_timestamp();BEGIN
 IF p_action IS NULL OR p_action<>ALL(ARRAY['begin','peek','resend','sent','failed','claim','invalid','complete']) THEN RETURN jsonb_build_object('ok',false,'code','forbidden');END IF;
 SELECT * INTO a FROM app_private.platform_email_admins WHERE subject=p_subject FOR UPDATE;
 IF a.subject IS NULL OR NOT app_private.platform_email_eligible(p_subject)
 OR NOT EXISTS(SELECT FROM auth.sessions WHERE id=p_session AND user_id=p_subject AND (not_after IS NULL OR not_after>t))
 THEN RETURN jsonb_build_object('ok',false,'code','forbidden');END IF;
 IF p_browser_hash IS NULL OR p_browser_hash !~ '^[a-f0-9]{64}$' OR p_challenge IS NULL THEN RETURN jsonb_build_object('ok',false,'code','expired');END IF;
 IF a.window_at+interval '15 minutes'<=t THEN
  UPDATE app_private.platform_email_admins SET window_at=t,login_attempts=0,sends=0,attempts=0 WHERE subject=p_subject;
  a.sends:=0;a.attempts:=0;
 END IF;
 IF p_action='begin' THEN
  IF a.sends>=3 OR a.attempts>=5 THEN RETURN jsonb_build_object('ok',false,'code','rate-limited');END IF;
  IF EXISTS(SELECT FROM app_private.platform_email_sessions WHERE subject=p_subject AND resend_at>t) THEN RETURN jsonb_build_object('ok',false,'code','rate-limited');END IF;
  UPDATE app_private.platform_email_sessions SET state='revoked' WHERE subject=p_subject AND state IN('sending','waiting','verifying','verified');
  INSERT INTO app_private.platform_email_sessions(id,subject,password_session,browser_hash,email_binding,state,expires_at,resend_at)
  VALUES(p_challenge,p_subject,p_session,p_browser_hash,(SELECT encode(sha256(convert_to(lower(email),'UTF8')),'hex') FROM auth.users WHERE id=p_subject),'sending',t+interval '5 minutes',t+interval '60 seconds') RETURNING * INTO s;
  UPDATE app_private.platform_email_admins SET sends=sends+1 WHERE subject=p_subject;
 ELSE
  SELECT * INTO s FROM app_private.platform_email_sessions WHERE id=p_challenge AND subject=p_subject AND browser_hash=p_browser_hash FOR UPDATE;
  IF s.id IS NULL OR s.expires_at<=t OR (p_action<>'complete' AND s.password_session<>p_session)
   OR s.email_binding IS DISTINCT FROM (SELECT encode(sha256(convert_to(lower(email),'UTF8')),'hex') FROM auth.users WHERE id=p_subject) THEN RETURN jsonb_build_object('ok',false,'code','expired');END IF;
  IF p_action='peek' THEN
   IF s.state='failed' AND a.attempts>=5 THEN RETURN jsonb_build_object('ok',false,'code','attempts');END IF;
   RETURN jsonb_build_object('ok',true,'state',s.state,'expiresAt',floor(extract(epoch FROM s.expires_at)*1000)::bigint,'resendAt',floor(extract(epoch FROM s.resend_at)*1000)::bigint);
  END IF;
  IF p_action='resend' THEN
   IF s.state<>'waiting' THEN RETURN jsonb_build_object('ok',false,'code','unknown');END IF;
   IF a.sends>=3 OR a.attempts>=5 OR s.resend_at>t THEN RETURN jsonb_build_object('ok',false,'code','rate-limited');END IF;
   IF p_next_hash IS NULL OR p_next_hash !~ '^[a-f0-9]{64}$' OR p_next_hash=s.browser_hash THEN RETURN jsonb_build_object('ok',false,'code','forbidden');END IF;
   UPDATE app_private.platform_email_sessions SET browser_hash=p_next_hash,state='sending',expires_at=t+interval '5 minutes',resend_at=t+interval '60 seconds' WHERE id=s.id RETURNING * INTO s;
   UPDATE app_private.platform_email_admins SET sends=sends+1 WHERE subject=p_subject;
  ELSIF p_action IN('sent','failed') THEN
   IF s.state<>'sending' THEN RETURN jsonb_build_object('ok',false,'code','unknown');END IF;
   UPDATE app_private.platform_email_sessions SET state=CASE WHEN p_action='sent' THEN 'waiting' ELSE 'failed' END WHERE id=s.id;
  ELSIF p_action='claim' THEN
   IF a.attempts>=5 AND s.state='failed' THEN RETURN jsonb_build_object('ok',false,'code','attempts');END IF;
   IF s.state<>'waiting' THEN RETURN jsonb_build_object('ok',false,'code','unknown');END IF;
   IF a.attempts>=5 THEN UPDATE app_private.platform_email_sessions SET state='failed' WHERE id=s.id;RETURN jsonb_build_object('ok',false,'code','attempts');END IF;
   UPDATE app_private.platform_email_admins SET attempts=attempts+1 WHERE subject=p_subject;
   UPDATE app_private.platform_email_sessions SET state='verifying' WHERE id=s.id;
  ELSIF p_action='invalid' THEN
   IF s.state<>'verifying' THEN RETURN jsonb_build_object('ok',false,'code','unknown');END IF;
   UPDATE app_private.platform_email_sessions SET state=CASE WHEN a.attempts>=5 THEN 'failed' ELSE 'waiting' END WHERE id=s.id;
   IF a.attempts>=5 THEN RETURN jsonb_build_object('ok',false,'code','attempts');END IF;
  ELSIF p_action='complete' THEN
   IF s.state<>'verifying' THEN RETURN jsonb_build_object('ok',false,'code','unknown');END IF;
   UPDATE app_private.platform_email_sessions SET state='revoked' WHERE subject=p_subject AND final_session=p_session AND id<>s.id AND state='verified';
   UPDATE app_private.platform_email_sessions SET state='verified',final_session=p_session,proof_expires_at=t+interval '10 minutes' WHERE id=s.id;
  END IF;
 END IF;
 RETURN jsonb_build_object('ok',true,'expiresAt',floor(extract(epoch FROM s.expires_at)*1000)::bigint,'resendAt',floor(extract(epoch FROM s.resend_at)*1000)::bigint);
END $fn$;
REVOKE ALL ON FUNCTION public.contratpro_platform_email_command(text,uuid,uuid,uuid,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.contratpro_platform_email_command(text,uuid,uuid,uuid,text,text) TO service_role;

CREATE FUNCTION app_private.platform_email_authorized() RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $fn$
 SELECT COALESCE(auth.jwt()->>'role'='authenticated' AND auth.jwt()->>'iss'='https://gllsiklbvqpxzucvkehw.supabase.co/auth/v1'
 AND auth.jwt()->>'aud'='authenticated' AND auth.jwt()->>'aal' IN('aal1','aal2')
 AND app_private.platform_email_eligible(auth.uid()) AND EXISTS(
 SELECT FROM app_private.platform_email_sessions s JOIN auth.sessions a ON a.id=s.final_session AND a.user_id=s.subject JOIN auth.users u ON u.id=s.subject
 WHERE s.subject=auth.uid() AND s.final_session::text=auth.jwt()->>'session_id' AND s.state='verified'
 AND s.proof_expires_at>clock_timestamp() AND (a.not_after IS NULL OR a.not_after>clock_timestamp())
 AND s.email_binding=encode(sha256(convert_to(lower(u.email),'UTF8')),'hex')
 AND (auth.jwt()->>'exp')::numeric>extract(epoch FROM clock_timestamp())),false)
$fn$;
REVOKE ALL ON FUNCTION app_private.platform_email_authorized() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION app_private.platform_email_authorized() TO contratpro_billing_writer;

CREATE FUNCTION public.contratpro_platform_email_status() RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $fn$
 SELECT jsonb_build_object('verified',app_private.platform_email_authorized(),
 'platformReady',app_private.platform_email_authorized() AND EXISTS(SELECT FROM app_private.billing_admin_subjects m JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active' WHERE m.subject=auth.uid()),
 'expiresAt',CASE WHEN app_private.platform_email_authorized() THEN (SELECT floor(extract(epoch FROM proof_expires_at)*1000)::bigint FROM app_private.platform_email_sessions WHERE subject=auth.uid() AND final_session::text=auth.jwt()->>'session_id' AND state='verified') ELSE NULL END)
$fn$;
REVOKE ALL ON FUNCTION public.contratpro_platform_email_status() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.contratpro_platform_email_status() TO authenticated;

CREATE FUNCTION public.contratpro_platform_email_revoke() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $fn$
BEGIN
 IF auth.uid() IS NULL OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated' THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;
 UPDATE app_private.platform_email_sessions SET state='revoked' WHERE subject=auth.uid()
 AND (password_session::text=auth.jwt()->>'session_id' OR final_session::text=auth.jwt()->>'session_id') AND state IN('sending','waiting','verifying','verified');
 RETURN jsonb_build_object('ok',true);
END $fn$;
REVOKE ALL ON FUNCTION public.contratpro_platform_email_revoke() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.contratpro_platform_email_revoke() TO authenticated;

-- Preserve the existing billing function owner, ACL, role grantor/options and unrelated default ACLs.
-- No temporary tables/functions: avoids SQL Editor post-COMMIT temporary-object lifecycles.
DO $replace$ DECLARE edge record;own_edge boolean;old_acl aclitem[];old_owner oid;old_defaults jsonb;old_memberships jsonb;expected_tokens text[];observed_tokens text[];BEGIN
 SELECT proacl,proowner INTO STRICT old_acl,old_owner FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure AND NOT prosecdef AND prorettype='uuid'::regtype;
 IF old_owner<>'contratpro_billing_writer'::regrole THEN RAISE EXCEPTION 'Unexpected billing_admin owner';END IF;
 -- Account for external whitespace, unquoted token case and a final END semicolon only.
 -- Every other character is tokenized; quoted strings are compared byte-for-byte.
 SELECT array_agg(CASE WHEN left(m.part[1],1)='''' THEN m.part[1] ELSE lower(m.part[1]) END ORDER BY m.ord)
 INTO expected_tokens FROM regexp_matches(regexp_replace(btrim($old$
DECLARE actor uuid;BEGIN
 IF auth.jwt()->>'aal' IS DISTINCT FROM 'aal2' THEN RAISE EXCEPTION 'MFA required' USING ERRCODE='42501';END IF;
 SELECT a.id INTO actor FROM app_private.billing_admin_subjects s JOIN platform.admin_identities a ON a.id=s.admin_id WHERE s.subject=auth.uid() AND a.state='active';
 IF actor IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;RETURN actor;
END
$old$,E' \r\n\t'),';[[:space:]]*$',''),$tokens$'(?:[^']|'')*'|[A-Za-z_][A-Za-z_0-9]*|->>|:=|<>|[^[:space:]]$tokens$,'g') WITH ORDINALITY AS m(part,ord);
 SELECT array_agg(CASE WHEN left(m.part[1],1)='''' THEN m.part[1] ELSE lower(m.part[1]) END ORDER BY m.ord)
 INTO observed_tokens FROM pg_proc p,LATERAL regexp_matches(regexp_replace(btrim(p.prosrc,E' \r\n\t'),';[[:space:]]*$',''),$tokens$'(?:[^']|'')*'|[A-Za-z_][A-Za-z_0-9]*|->>|:=|<>|[^[:space:]]$tokens$,'g') WITH ORDINALITY AS m(part,ord)
 WHERE p.oid='app_private.billing_admin()'::regprocedure;
 IF observed_tokens IS DISTINCT FROM expected_tokens THEN RAISE EXCEPTION 'billing_admin source drift: inspect before changing authorization';END IF;
 IF NOT EXISTS(SELECT FROM pg_proc p JOIN pg_language l ON l.oid=p.prolang WHERE p.oid='app_private.billing_admin()'::regprocedure
 AND l.lanname='plpgsql' AND p.pronargs=0 AND NOT p.proretset AND NOT p.proleakproof AND NOT p.proisstrict
 AND p.provolatile='v' AND p.proparallel='u' AND p.prokind='f'
 AND cardinality(p.proconfig)=2 AND replace(p.proconfig[1],' ','')='search_path=pg_catalog,pg_temp' AND p.proconfig[2]='row_security=on')
 THEN RAISE EXCEPTION 'billing_admin function contract differs';END IF;
 SELECT COALESCE(jsonb_agg(to_jsonb(d) ORDER BY d.oid),'[]') INTO old_defaults FROM pg_default_acl d;
 SELECT COALESCE(jsonb_agg(to_jsonb(m) ORDER BY roleid,member,grantor),'[]') INTO old_memberships FROM pg_auth_members m;
 IF NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid=old_owner AND member='postgres'::regrole AND admin_option AND pg_get_userbyid(grantor) IN('postgres','supabase_admin'))
 OR EXISTS(SELECT FROM pg_auth_members WHERE roleid=old_owner AND member='postgres'::regrole AND pg_get_userbyid(grantor) NOT IN('postgres','supabase_admin'))
 THEN RAISE EXCEPTION 'Existing reviewed ADMIN authority required; no new ADMIN grant';END IF;
 SELECT * INTO edge FROM pg_auth_members WHERE roleid=old_owner AND member='postgres'::regrole AND grantor='postgres'::regrole;
 own_edge:=FOUND;
 GRANT contratpro_billing_writer TO postgres WITH INHERIT TRUE, SET TRUE GRANTED BY postgres;
 EXECUTE $sql$CREATE OR REPLACE FUNCTION app_private.billing_admin() RETURNS uuid LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp SET row_security=on AS $body$
 DECLARE actor uuid;BEGIN
  IF NOT app_private.platform_email_authorized() THEN RAISE EXCEPTION 'Password and email verification required' USING ERRCODE='42501';END IF;
  SELECT a.id INTO actor FROM app_private.billing_admin_subjects s JOIN platform.admin_identities a ON a.id=s.admin_id WHERE s.subject=auth.uid() AND a.state='active';
  IF actor IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;RETURN actor;
 END $body$$sql$;
 IF own_edge THEN
  EXECUTE format('GRANT contratpro_billing_writer TO postgres WITH INHERIT %s, SET %s GRANTED BY postgres',CASE WHEN edge.inherit_option THEN 'TRUE' ELSE 'FALSE' END,CASE WHEN edge.set_option THEN 'TRUE' ELSE 'FALSE' END);
 ELSE
  REVOKE contratpro_billing_writer FROM postgres GRANTED BY postgres RESTRICT;
 END IF;
 IF EXISTS(SELECT FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure AND (proowner<>old_owner OR proacl IS DISTINCT FROM old_acl))
 OR old_memberships IS DISTINCT FROM (SELECT COALESCE(jsonb_agg(to_jsonb(m) ORDER BY roleid,member,grantor),'[]') FROM pg_auth_members m)
 OR old_defaults IS DISTINCT FROM (SELECT COALESCE(jsonb_agg(to_jsonb(d) ORDER BY d.oid),'[]') FROM pg_default_acl d) THEN RAISE EXCEPTION 'Authority/ACL restoration failed';END IF;
END $replace$;
-- END EMAIL POLICY CORE

INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261201002900');
DO $post$ BEGIN
 IF (SELECT count(*) FROM supabase_migrations.schema_migrations)<>30 OR NOT EXISTS(SELECT FROM supabase_migrations.schema_migrations WHERE version='20261201002900')
 OR EXISTS(SELECT FROM app_private.platform_email_admins) OR EXISTS(SELECT FROM app_private.platform_email_sessions)
 THEN RAISE EXCEPTION '0029 history/empty initial policy state mismatch';END IF;
END $post$;
COMMIT;
