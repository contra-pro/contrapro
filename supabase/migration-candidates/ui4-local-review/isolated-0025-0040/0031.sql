-- 0031 v2 review candidate for gllsiklbvqpxzucvkehw. Require independent reconciliation and fresh approval.
-- This migration changes the A1 function and records history. It does not repair any membership.
BEGIN;
DO $local$ BEGIN IF current_database()<>'postgres' OR session_user<>'postgres' OR current_user<>session_user OR inet_server_addr() IS NOT NULL OR current_setting('listen_addresses')<>'127.0.0.1' OR (SELECT system_identifier::text FROM pg_control_system())<>'7721811552849371183' OR current_setting('server_version_num')<>'170011' OR NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'isolated target required'; END IF; END $local$;

SET LOCAL statement_timeout = '10s';
SET LOCAL lock_timeout = '2s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

DO $migration$
DECLARE
  history_expected text[] := ARRAY['20261118000900','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000'];
  routine oid := 'public.contratpro_a1(text,text)'::regprocedure;
  writer oid := 'contratpro_a1_writer'::regrole;
  original text;
  updated text;
  definition text;
  original_properties jsonb;
  original_edges jsonb;
  own_edge pg_auth_members%ROWTYPE;
  needs_inherit boolean;
  patch record;
  before_sql text;
  after_sql text;
  anchor_matches integer;
BEGIN
  IF current_database() <> 'postgres' OR current_user <> 'postgres' OR session_user <> 'postgres'
    OR current_setting('server_version_num') <> '170011' THEN
    RAISE EXCEPTION '0031_TARGET_BINDING_MISMATCH';
  END IF;
  IF NOT pg_try_advisory_xact_lock(hashtextextended('contratpro:0031:preserve-member-roles', 0)) THEN
    RAISE EXCEPTION '0031_BUSY_NO_RETRY';
  END IF;
  LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
  IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM history_expected THEN
    RAISE EXCEPTION '0031_HISTORY_MISMATCH_INSPECT_NO_REPLAY';
  END IF;
  SELECT replace(p.prosrc, E'\r\n', E'\n'), to_jsonb(p) - 'prosrc'
    INTO STRICT original, original_properties FROM pg_proc p
    WHERE p.oid = routine AND p.proowner = writer AND p.prosecdef
      AND replace(p.proconfig[1], ' ', '') = 'search_path=pg_catalog,pg_temp'
      AND p.proconfig[2] = 'row_security=on' AND cardinality(p.proconfig) = 2;
  IF encode(sha256(convert_to(original, 'UTF8')), 'hex') <> '9cf121c476b0ada84a34100ac85abfb1a9b0e8a97e61a29f54c9d3ec90d99381'
    OR NOT EXISTS(SELECT FROM pg_roles WHERE oid = writer AND NOT rolcanlogin AND NOT rolsuper AND NOT rolbypassrls)
    OR NOT has_function_privilege('authenticated', routine, 'EXECUTE')
    OR has_function_privilege('anon', routine, 'EXECUTE')
    OR NOT EXISTS(SELECT FROM pg_class WHERE oid = 'tenancy.membership_roles'::regclass AND relrowsecurity AND relforcerowsecurity) THEN
    RAISE EXCEPTION '0031_A1_SOURCE_OR_SECURITY_CONTRACT_MISMATCH';
  END IF;

  updated := original;
  FOR patch IN SELECT * FROM (VALUES
    ('role_changed_declaration', $old$n bigint;pd bigint;dd bigint;paid bigint;held bigint;x record;digest text;$old$,
     $new$n bigint;pd bigint;dd bigint;paid bigint;held bigint;x record;digest text;role_changed boolean:=true;$new$),
    ('member_actions_dispatch', $old$ ELSIF action IN('member-state','member-role','signer-grant') THEN$old$,
     $new$ ELSIF action IN('member-state','member-role-set','signer-grant') THEN$new$),
    ('role_action_dispatch', $old$  ELSIF action='member-role' THEN$old$,
     $new$  ELSIF action='member-role-set' THEN$new$),
    ('member_revocation_signer_scope', $old$   IF p->>'state'='revoked' THEN UPDATE app_private.agency_signers SET enabled=false WHERE agency_id=aid AND membership_id=target;PERFORM app_private.a1_revoke_signer(aid,target);END IF;$old$,
     $new$   IF p->>'state'='revoked' THEN
    UPDATE app_private.agency_signers SET enabled=false WHERE agency_id=aid AND membership_id=target;
    DELETE FROM tenancy.membership_roles mr USING tenancy.roles q
     WHERE mr.agency_id=aid AND mr.membership_id=target AND q.agency_id=aid AND q.id=mr.role_id AND q.key='authorized_signer';
    PERFORM app_private.a1_revoke_signer(aid,target);
   END IF;$new$),
    ('member_role_replacement', $old$   DELETE FROM tenancy.membership_roles mr USING tenancy.roles q WHERE mr.agency_id=aid AND mr.membership_id=target AND q.agency_id=aid AND q.id=mr.role_id AND q.key<>'authorized_signer';
   INSERT INTO tenancy.membership_roles VALUES(aid,target,role_id) ON CONFLICT DO NOTHING;$old$,
     $new$   IF jsonb_typeof(p->'enabled') IS DISTINCT FROM 'boolean' THEN RAISE EXCEPTION 'Explicit role action required' USING ERRCODE='22023';END IF;
   IF (p->>'enabled')::boolean THEN
    INSERT INTO tenancy.membership_roles VALUES(aid,target,role_id) ON CONFLICT DO NOTHING;
   ELSE
    DELETE FROM tenancy.membership_roles mr WHERE mr.agency_id=aid AND mr.membership_id=target AND mr.role_id=cmd.role_id;
   END IF;
   role_changed:=FOUND;$new$),
    ('membership_revision_update', $old$  UPDATE app_private.a1_member_versions SET revision=revision+1 WHERE agency_id=aid AND membership_id=target RETURNING revision INTO rev;result:=jsonb_build_object('revision',rev);$old$,
     $new$  IF role_changed THEN
   UPDATE app_private.a1_member_versions SET revision=revision+1 WHERE agency_id=aid AND membership_id=target RETURNING revision INTO rev;
  END IF;
  result:=jsonb_build_object('revision',rev);$new$)
  ) AS replacements(anchor_name, before_sql, after_sql) LOOP
    -- Preserve exact matching across Windows clipboard / LF transport.
    before_sql := replace(patch.before_sql, E'\r\n', E'\n');
    after_sql := replace(patch.after_sql, E'\r\n', E'\n');
    anchor_matches := (length(updated)-length(replace(updated,before_sql,'')))/length(before_sql);
    IF anchor_matches <> 1 THEN
      RAISE EXCEPTION '0031_EXACT_ADAPTATION_ANCHOR_MISMATCH'
        USING DETAIL = format('anchor=%s matches=%s', patch.anchor_name, anchor_matches);
    END IF;
    updated := replace(updated, before_sql, after_sql);
  END LOOP;
  IF encode(sha256(convert_to(updated, 'UTF8')), 'hex') <> '13f05b027ca98ec53bc28997140bd0a7b0a9b0b5895a3cc2093c257421be17b8' THEN
    RAISE EXCEPTION '0031_ADAPTED_SOURCE_MISMATCH';
  END IF;
  definition := replace(pg_get_functiondef(routine), E'\r\n', E'\n');
  IF length(definition)-length(replace(definition,'$function$'||original||'$function$','')) <> length(original)+20
    OR strpos(definition, 'CREATE OR REPLACE FUNCTION public.contratpro_a1(') <> 1 THEN
    RAISE EXCEPTION '0031_DEFINITION_ANCHOR_MISMATCH';
  END IF;

  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.oid), '[]') INTO original_edges
    FROM pg_auth_members e WHERE e.roleid = writer;
  needs_inherit := NOT pg_has_role('postgres'::regrole, writer, 'USAGE');
  IF needs_inherit THEN
    IF NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole
      AND admin_option AND pg_get_userbyid(grantor) IN ('postgres','supabase_admin')) THEN
      RAISE EXCEPTION '0031_EXISTING_RESTORABLE_OWNER_AUTHORITY_REQUIRED';
    END IF;
    SELECT * INTO own_edge FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole AND grantor='postgres'::regrole;
    GRANT contratpro_a1_writer TO postgres WITH INHERIT TRUE GRANTED BY postgres;
  END IF;
  EXECUTE replace(definition, '$function$'||original||'$function$', '$function$'||updated||'$function$');
  IF needs_inherit THEN
    IF own_edge.oid IS NULL THEN
      REVOKE contratpro_a1_writer FROM postgres GRANTED BY postgres RESTRICT;
    ELSE
      EXECUTE format('GRANT contratpro_a1_writer TO postgres WITH INHERIT %s GRANTED BY postgres',
        CASE WHEN own_edge.inherit_option THEN 'TRUE' ELSE 'FALSE' END);
    END IF;
  END IF;
  IF (SELECT to_jsonb(p)-'prosrc' FROM pg_proc p WHERE p.oid=routine) IS DISTINCT FROM original_properties
    OR (SELECT prosrc FROM pg_proc WHERE oid=routine) IS DISTINCT FROM updated
    OR (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.oid), '[]') FROM pg_auth_members e WHERE e.roleid=writer) IS DISTINCT FROM original_edges THEN
    RAISE EXCEPTION '0031_SECURITY_PRESERVATION_FAILED_ROLLBACK';
  END IF;
  INSERT INTO supabase_migrations.schema_migrations(version) VALUES ('20261205003100');
  IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version)
    IS DISTINCT FROM history_expected||'20261205003100'::text THEN
    RAISE EXCEPTION '0031_ATOMIC_HISTORY_FAILED';
  END IF;
END $migration$;

COMMIT;
