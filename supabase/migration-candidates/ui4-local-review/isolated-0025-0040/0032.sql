-- Candidate for project gllsiklbvqpxzucvkehw. Requires separately authorized execution.
-- V2 reconciles the deployed 0009 validation chain. No validator or client row is changed.
BEGIN;
DO $local$ BEGIN IF current_database()<>'postgres' OR session_user<>'postgres' OR current_user<>session_user OR inet_server_addr() IS NOT NULL OR current_setting('listen_addresses')<>'127.0.0.1' OR (SELECT system_identifier::text FROM pg_control_system())<>'7721811552849371183' OR current_setting('server_version_num')<>'170011' OR NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'isolated target required'; END IF; END $local$;

SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;

DO $guard$
DECLARE expected text[]:=ARRAY['20261118000900','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100'];
  r record;
BEGIN
  IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
    OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION '0032_TARGET_MISMATCH'; END IF;
  IF NOT pg_try_advisory_xact_lock(hashtextextended('contratpro:0032:scoped-client-archive',0)) THEN RAISE EXCEPTION '0032_BUSY_NO_RETRY'; END IF;
  LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
  IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM expected
     OR to_regrole('contratpro_client_archive_writer') IS NOT NULL THEN RAISE EXCEPTION '0032_PREDECESSOR_MISMATCH_NO_REPLAY'; END IF;
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='postgres' AND (rolsuper OR rolcreaterole))
    OR pg_has_role('authenticated','postgres','USAGE') OR pg_has_role('anon','postgres','USAGE')
    THEN RAISE EXCEPTION '0032_EXISTING_OPERATOR_AUTHORITY_REQUIRED'; END IF;
  IF NOT has_schema_privilege('public','CREATE WITH GRANT OPTION')
    OR NOT has_schema_privilege('tenancy','USAGE WITH GRANT OPTION')
    OR NOT has_schema_privilege('identity','USAGE WITH GRANT OPTION')
    OR NOT has_schema_privilege('app_private','USAGE WITH GRANT OPTION')
    OR NOT has_column_privilege('supabase_migrations.schema_migrations','version','INSERT')
    THEN RAISE EXCEPTION '0032_SCHEMA_OR_HISTORY_AUTHORITY_REQUIRED_NO_ESCALATION'; END IF;
  FOR r IN SELECT * FROM (VALUES
    ('public.contratpro_client_archive(uuid,uuid,integer)','d9ad6aff630af0d8876a734ee3e7d7626abf6c1d65ab022c409358bbf655e9fd',false),
    ('app_private.client_guard()','df116584b1c113faac8cf3669d3076b031fe0df0bd34215bcec237c86b050930',false),
    ('app_private.client_allowed(uuid,text)','57e96134e5c783a0b663fb7ac6cb9fab36b00434ee1962767f24729ee0a42941',false),
    ('app_private.client_payload(tenancy.clients)','8b10448da71c83ca0ecca2904387706e690c7788bed82b4665bbdc6d4e100286',false),
    ('app_private.valid_client(jsonb)','5354666632fa4b8843780f5ae7983a0108c5a67d89afdc612e800000955f8fe1',false),
    ('app_private.normalize_client_creation(jsonb)','c3e0e00f8bbd497232deb6e8211ff894d74a310826732b7ef650d41d46f148e3',false),
    ('app_private.client_unicode_case(text,boolean)','8c371d4a2cd067d0753fd9bc19ff80f54a68de9b86056a09457fb474992641c1',false),
    ('app_private.agency_owner(uuid)','1b9a8a5c79b407256bf7c06c314ed26db6ee6236d5b79e2c4d0d798ff22bc4f2',false),
    ('app_private.receipt_auth_uid()','c628b78ce1d2a3b15ddbaf7b0a5838fa26c925d332103e53f34ba73b9b227604',true),
    ('app_private.canonical_auth_user()','735bfdc8b6863b703bb58b1f4ef820c40c66bd3dde2ed12ea41999c963bd9fad',false)
  ) AS sources(signature,sha,definer) LOOP
    IF NOT EXISTS(SELECT FROM pg_proc p WHERE p.oid=to_regprocedure(r.signature) AND p.proowner='postgres'::regrole
      AND p.prosecdef=r.definer AND encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=r.sha) THEN
      RAISE EXCEPTION '0032_DEPLOYED_SOURCE_MISMATCH' USING DETAIL=r.signature;
    END IF;
    IF r.signature IN ('app_private.valid_client(jsonb)','app_private.normalize_client_creation(jsonb)','app_private.client_unicode_case(text,boolean)') AND NOT EXISTS(
      SELECT FROM pg_proc p WHERE p.oid=to_regprocedure(r.signature) AND p.prokind='f' AND p.prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql')
      AND p.provolatile=CASE WHEN r.signature='app_private.client_unicode_case(text,boolean)' THEN 'i'::"char" ELSE 's'::"char" END
      AND NOT p.prosecdef AND NOT p.proleakproof AND NOT p.proisstrict AND NOT p.proretset
      AND p.prorettype=(CASE r.signature WHEN 'app_private.valid_client(jsonb)' THEN 'boolean'::regtype WHEN 'app_private.normalize_client_creation(jsonb)' THEN 'jsonb'::regtype WHEN 'app_private.client_unicode_case(text,boolean)' THEN 'text'::regtype END)
      AND ARRAY(SELECT replace(conf,' ','') FROM unnest(p.proconfig) AS x(conf))=ARRAY['search_path=pg_catalog,pg_temp']
      AND has_function_privilege('authenticated',p.oid,'EXECUTE')
      AND NOT has_function_privilege('anon',p.oid,'EXECUTE')
      AND NOT has_function_privilege('service_role',p.oid,'EXECUTE')
      AND NOT EXISTS(SELECT FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
        WHERE a.grantee<>p.proowner AND (a.is_grantable OR a.grantor<>p.proowner OR NOT coalesce(a.grantee=ANY(ARRAY['authenticated'::regrole::oid]
        || CASE WHEN r.signature='app_private.valid_client(jsonb)' THEN ARRAY[]::oid[] ELSE ARRAY[to_regrole('contratpro_client_receipt_writer')::oid] END),false)))
    ) THEN RAISE EXCEPTION '0032_DEPLOYED_VALIDATOR_CONTRACT_MISMATCH' USING DETAIL=r.signature; END IF;
  END LOOP;
  IF NOT EXISTS(SELECT FROM pg_proc WHERE oid='app_private.receipt_auth_uid()'::regprocedure
      AND proconfig IS NOT NULL AND cardinality(proconfig)=1 AND replace(proconfig[1],' ','')='search_path=pg_catalog,pg_temp')
    OR has_function_privilege('anon','app_private.receipt_auth_uid()','EXECUTE') THEN RAISE EXCEPTION '0032_AUTH_BRIDGE_BOUNDARY'; END IF;
  IF (SELECT count(*) FROM pg_class WHERE oid IN ('identity.supabase_users'::regclass,'identity.users'::regclass,
      'tenancy.agencies'::regclass,'tenancy.memberships'::regclass,'tenancy.membership_roles'::regclass,
      'tenancy.roles'::regclass,'tenancy.role_permissions'::regclass,'tenancy.clients'::regclass)
      AND relrowsecurity AND relforcerowsecurity AND relowner='postgres'::regrole)<>8 THEN RAISE EXCEPTION '0032_RLS_OR_OWNERSHIP_BOUNDARY'; END IF;
  IF NOT EXISTS(SELECT FROM pg_policy WHERE polrelid='tenancy.clients'::regclass AND polname='clients_read'
      AND polcmd='r' AND polpermissive AND polroles=ARRAY['authenticated'::regrole::oid]
      AND pg_get_expr(polqual,polrelid)=$expr$((state = 'active'::text) AND app_private.client_allowed(agency_id, 'clients.read'::text))$expr$)
    OR NOT EXISTS(SELECT FROM pg_policy WHERE polrelid='tenancy.clients'::regclass AND polname='clients_update'
      AND polcmd='w' AND polroles=ARRAY['authenticated'::regrole::oid]
      AND strpos(pg_get_expr(polwithcheck,polrelid),'''archived''')>0)
    OR EXISTS(SELECT FROM pg_policy WHERE polrelid='tenancy.clients'::regclass AND 0=ANY(polroles))
    OR NOT EXISTS(SELECT FROM pg_trigger WHERE tgrelid='tenancy.clients'::regclass AND tgname='clients_guard'
      AND tgfoid='app_private.client_guard()'::regprocedure AND tgenabled IN ('O','A') AND NOT tgisinternal)
    THEN RAISE EXCEPTION '0032_CLIENT_POLICY_OR_TRIGGER_MISMATCH'; END IF;
  IF NOT has_function_privilege('authenticated','public.contratpro_client_archive(uuid,uuid,integer)','EXECUTE')
    OR EXISTS(SELECT FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
       WHERE p.oid='public.contratpro_client_archive(uuid,uuid,integer)'::regprocedure
       AND a.grantee<>p.proowner AND (a.grantee<>'authenticated'::regrole OR a.is_grantable))
    THEN RAISE EXCEPTION '0032_EXISTING_RPC_ACL_MISMATCH'; END IF;
END $guard$;

CREATE ROLE contratpro_client_archive_writer NOLOGIN NOSUPERUSER NOINHERIT NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT USAGE ON SCHEMA tenancy,identity,app_private TO contratpro_client_archive_writer;
GRANT SELECT(supabase_user_id,user_id) ON identity.supabase_users TO contratpro_client_archive_writer;
GRANT SELECT(id,state) ON identity.users TO contratpro_client_archive_writer;
GRANT SELECT(id,state) ON tenancy.agencies TO contratpro_client_archive_writer;
GRANT SELECT(id,agency_id,user_id,state) ON tenancy.memberships TO contratpro_client_archive_writer;
GRANT SELECT(agency_id,membership_id,role_id) ON tenancy.membership_roles TO contratpro_client_archive_writer;
GRANT SELECT(agency_id,id,key) ON tenancy.roles TO contratpro_client_archive_writer;
GRANT SELECT(agency_id,role_id,permission_key) ON tenancy.role_permissions TO contratpro_client_archive_writer;
GRANT SELECT(agency_id,id,state,version), UPDATE(state) ON tenancy.clients TO contratpro_client_archive_writer;
GRANT EXECUTE ON FUNCTION app_private.receipt_auth_uid(),app_private.canonical_auth_user(),app_private.agency_owner(uuid),
  app_private.client_allowed(uuid,text),app_private.client_payload(tenancy.clients),app_private.valid_client(jsonb),
  app_private.normalize_client_creation(jsonb),app_private.client_unicode_case(text,boolean) TO contratpro_client_archive_writer;

CREATE POLICY client_archive_identity_map ON identity.supabase_users FOR SELECT TO contratpro_client_archive_writer
  USING(supabase_user_id=(SELECT app_private.receipt_auth_uid()));
CREATE POLICY client_archive_identity_user ON identity.users FOR SELECT TO contratpro_client_archive_writer
  USING(id IN(SELECT l.user_id FROM identity.supabase_users l WHERE l.supabase_user_id=(SELECT app_private.receipt_auth_uid())));
CREATE POLICY client_archive_membership ON tenancy.memberships FOR SELECT TO contratpro_client_archive_writer
  USING(agency_id::text=current_setting('contratpro.client_archive_agency',true)
    AND user_id=app_private.canonical_auth_user() AND state='active');
CREATE POLICY client_archive_agency ON tenancy.agencies FOR SELECT TO contratpro_client_archive_writer
  USING(id::text=current_setting('contratpro.client_archive_agency',true) AND state='active'
    AND EXISTS(SELECT FROM tenancy.memberships m WHERE m.agency_id=tenancy.agencies.id AND m.state='active'));
CREATE POLICY client_archive_assignments ON tenancy.membership_roles FOR SELECT TO contratpro_client_archive_writer
  USING(agency_id::text=current_setting('contratpro.client_archive_agency',true)
    AND EXISTS(SELECT FROM tenancy.memberships m WHERE m.id=membership_id AND m.agency_id=tenancy.membership_roles.agency_id));
CREATE POLICY client_archive_roles ON tenancy.roles FOR SELECT TO contratpro_client_archive_writer
  USING(agency_id::text=current_setting('contratpro.client_archive_agency',true)
    AND EXISTS(SELECT FROM tenancy.membership_roles mr WHERE mr.agency_id=tenancy.roles.agency_id AND mr.role_id=tenancy.roles.id));
CREATE POLICY client_archive_permissions ON tenancy.role_permissions FOR SELECT TO contratpro_client_archive_writer
  USING(agency_id::text=current_setting('contratpro.client_archive_agency',true)
    AND EXISTS(SELECT FROM tenancy.membership_roles mr WHERE mr.agency_id=tenancy.role_permissions.agency_id AND mr.role_id=tenancy.role_permissions.role_id));

CREATE POLICY client_archive_target_read ON tenancy.clients FOR SELECT TO contratpro_client_archive_writer
  USING(agency_id::text=current_setting('contratpro.client_archive_agency',true)
    AND id::text=current_setting('contratpro.client_archive_target',true)
    AND app_private.client_allowed(agency_id,'clients.read') AND app_private.client_allowed(agency_id,'clients.archive'));
CREATE POLICY client_archive_target_update ON tenancy.clients FOR UPDATE TO contratpro_client_archive_writer
  USING(agency_id::text=current_setting('contratpro.client_archive_agency',true)
    AND id::text=current_setting('contratpro.client_archive_target',true) AND state='active'
    AND version::text=current_setting('contratpro.client_archive_version',true)
    AND app_private.client_allowed(agency_id,'clients.read') AND app_private.client_allowed(agency_id,'clients.archive'))
  WITH CHECK(agency_id::text=current_setting('contratpro.client_archive_agency',true)
    AND id::text=current_setting('contratpro.client_archive_target',true) AND state='archived'
    AND version=nullif(current_setting('contratpro.client_archive_version',true),'')::integer+1
    AND app_private.client_allowed(agency_id,'clients.read') AND app_private.client_allowed(agency_id,'clients.archive'));

CREATE OR REPLACE FUNCTION public.contratpro_client_archive(p_agency_id uuid,p_id uuid,p_version integer) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET row_security=on AS $archive$
DECLARE current_version integer;
BEGIN
  IF session_user<>'authenticator' OR current_setting('role',true) IS DISTINCT FROM 'authenticated'
    OR app_private.receipt_auth_uid() IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
  IF p_agency_id IS NULL OR p_id IS NULL OR p_version IS NULL OR p_version<1 OR p_version>=2147483647 THEN
    RAISE EXCEPTION 'Invalid archive input' USING ERRCODE='22023';
  END IF;
  PERFORM set_config('contratpro.client_archive_agency',p_agency_id::text,true);
  PERFORM set_config('contratpro.client_archive_target',p_id::text,true);
  PERFORM set_config('contratpro.client_archive_version',p_version::text,true);
  IF NOT app_private.client_allowed(p_agency_id,'clients.read') OR NOT app_private.client_allowed(p_agency_id,'clients.archive') THEN
    RAISE EXCEPTION 'Denied' USING ERRCODE='42501';
  END IF;
  SELECT version INTO current_version FROM tenancy.clients WHERE agency_id=p_agency_id AND id=p_id AND state='active';
  IF NOT FOUND THEN RAISE EXCEPTION 'Client unavailable' USING ERRCODE='P0002'; END IF;
  IF current_version<>p_version THEN RAISE EXCEPTION 'Client changed' USING ERRCODE='40001'; END IF;
  UPDATE tenancy.clients SET state='archived' WHERE agency_id=p_agency_id AND id=p_id AND state='active' AND version=p_version;
  IF NOT FOUND THEN RAISE EXCEPTION 'Client changed' USING ERRCODE='40001'; END IF;
  PERFORM set_config('contratpro.client_archive_agency','',true);
  PERFORM set_config('contratpro.client_archive_target','',true);
  PERFORM set_config('contratpro.client_archive_version','',true);
  RETURN true;
END $archive$;

DO $owner$
DECLARE writer oid:='contratpro_client_archive_writer'::regrole; initial_edges jsonb; edge pg_auth_members%ROWTYPE;
BEGIN
  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.oid),'[]'::jsonb) INTO initial_edges FROM pg_auth_members e WHERE e.roleid=writer;
  SELECT * INTO edge FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole AND grantor='postgres'::regrole;
  GRANT contratpro_client_archive_writer TO postgres WITH INHERIT FALSE, SET TRUE GRANTED BY postgres;
  GRANT CREATE ON SCHEMA public TO contratpro_client_archive_writer;
  ALTER FUNCTION public.contratpro_client_archive(uuid,uuid,integer) OWNER TO contratpro_client_archive_writer;
  REVOKE CREATE ON SCHEMA public FROM contratpro_client_archive_writer;
  IF edge.oid IS NULL THEN
    REVOKE contratpro_client_archive_writer FROM postgres GRANTED BY postgres RESTRICT;
  ELSE
    EXECUTE format('GRANT contratpro_client_archive_writer TO postgres WITH INHERIT %s, SET %s GRANTED BY postgres',
      CASE WHEN edge.inherit_option THEN 'TRUE' ELSE 'FALSE' END, CASE WHEN edge.set_option THEN 'TRUE' ELSE 'FALSE' END);
  END IF;
  IF (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.oid),'[]'::jsonb) FROM pg_auth_members e WHERE e.roleid=writer) IS DISTINCT FROM initial_edges
    OR EXISTS(SELECT FROM pg_auth_members WHERE member=writer OR (roleid=writer AND (member<>'postgres'::regrole OR inherit_option OR set_option)))
    OR NOT EXISTS(SELECT FROM pg_roles WHERE oid=writer AND NOT (rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
    OR NOT has_function_privilege(writer,'app_private.valid_client(jsonb)','EXECUTE')
    OR NOT has_function_privilege(writer,'app_private.normalize_client_creation(jsonb)','EXECUTE')
    OR NOT has_function_privilege(writer,'app_private.client_unicode_case(text,boolean)','EXECUTE')
    OR has_schema_privilege(writer,'public','CREATE') OR has_schema_privilege(writer,'app_private','CREATE')
    OR has_schema_privilege(writer,'auth','USAGE') OR has_any_column_privilege(writer,'tenancy.clients','INSERT')
    OR has_table_privilege(writer,'tenancy.clients','SELECT,UPDATE,DELETE,TRUNCATE,TRIGGER')
    OR (SELECT count(*) FROM pg_attribute WHERE attrelid='tenancy.clients'::regclass AND attnum>0 AND NOT attisdropped
        AND has_column_privilege(writer,'tenancy.clients',attnum,'UPDATE'))<>1
    OR NOT has_column_privilege(writer,'tenancy.clients','state','UPDATE')
    OR (SELECT count(*) FROM pg_attribute WHERE attrelid='tenancy.clients'::regclass AND attnum>0 AND NOT attisdropped
        AND has_column_privilege(writer,'tenancy.clients',attnum,'SELECT'))<>4
    OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_client_archive(uuid,uuid,integer)'::regprocedure
      AND proowner=writer AND prosecdef AND cardinality(proconfig)=2
      AND replace(proconfig[1],' ','')='search_path=pg_catalog,pg_temp' AND proconfig[2]='row_security=on')
    OR NOT has_function_privilege('authenticated','public.contratpro_client_archive(uuid,uuid,integer)','EXECUTE')
    OR EXISTS(SELECT FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
       WHERE p.oid='public.contratpro_client_archive(uuid,uuid,integer)'::regprocedure
       AND a.grantee<>p.proowner AND (a.grantee<>'authenticated'::regrole OR a.is_grantable))
    THEN RAISE EXCEPTION '0032_EXECUTION_BOUNDARY_MISMATCH_ROLLBACK'; END IF;
  INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261206003200');
END $owner$;

COMMIT;
