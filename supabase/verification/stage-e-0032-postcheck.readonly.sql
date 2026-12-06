-- 0032 postcheck, exclusively on development project gllsiklbvqpxzucvkehw.
-- Independent snapshot. No business RPC or identifiers are returned.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;

WITH binding AS (
  SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
    AND current_setting('server_version_num')='170011' AND current_setting('transaction_read_only')='on' AS ok,
    EXISTS(SELECT FROM unnest(ARRAY['tenancy.clients'::regclass,'app_private.client_creation_receipts'::regclass,
      'tenancy.audit_events'::regclass,'tenancy.memberships'::regclass,'tenancy.membership_roles'::regclass,
      'tenancy.roles'::regclass,'tenancy.role_permissions'::regclass,'app_private.agency_signers'::regclass,
      'app_private.billing_subscriptions'::regclass]) AS t(rel) WHERE row_security_active(t.rel)) AS preservation_rls_applies_to_reader
), expected AS (
  SELECT ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100','20261206003200'] AS versions,to_regrole('contratpro_client_archive_writer')::oid AS writer
), sources(signature,expected_sha,is_definer) AS (VALUES
  ('app_private.client_guard()','df116584b1c113faac8cf3669d3076b031fe0df0bd34215bcec237c86b050930',false),
  ('app_private.client_allowed(uuid,text)','57e96134e5c783a0b663fb7ac6cb9fab36b00434ee1962767f24729ee0a42941',false),
  ('app_private.client_payload(tenancy.clients)','8b10448da71c83ca0ecca2904387706e690c7788bed82b4665bbdc6d4e100286',false),
  ('app_private.valid_client(jsonb)','25306fe011362ec2f9a0162b5067dc69ee3ca7440e352df2574fa94a8c04edd6',false),
  ('app_private.agency_owner(uuid)','1b9a8a5c79b407256bf7c06c314ed26db6ee6236d5b79e2c4d0d798ff22bc4f2',false),
  ('app_private.receipt_auth_uid()','c628b78ce1d2a3b15ddbaf7b0a5838fa26c925d332103e53f34ba73b9b227604',true),
  ('app_private.canonical_auth_user()','735bfdc8b6863b703bb58b1f4ef820c40c66bd3dde2ed12ea41999c963bd9fad',false),
  ('public.contratpro_client_archive(uuid,uuid,integer)','2be878edb870fde586f33c56ada3e8695afe16f817f08b9b8445220017acc748',true)
), observed AS (
  SELECT s.signature,p.proowner,p.prosecdef,s.is_definer,s.expected_sha,
    encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex') AS observed_sha
  FROM sources s LEFT JOIN pg_proc p ON p.oid=to_regprocedure(s.signature)
), live_history AS (
  SELECT array_agg(version::text ORDER BY version) AS versions FROM supabase_migrations.schema_migrations
), named AS MATERIALIZED (
  SELECT a.id,a.state FROM tenancy.agencies a CROSS JOIN binding b WHERE b.ok AND a.name='ContratPro E2 TEST 01'
), agency AS MATERIALIZED (
  SELECT id FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), data_before_any_archive AS (
  SELECT 'client' AS kind,to_jsonb(c) AS row_value FROM agency a JOIN tenancy.clients c ON c.agency_id=a.id
  UNION ALL SELECT 'receipt',to_jsonb(r) FROM agency a JOIN app_private.client_creation_receipts r ON r.agency_id=a.id
  UNION ALL SELECT 'audit',to_jsonb(e) FROM agency a JOIN tenancy.audit_events e ON e.agency_id=a.id
  UNION ALL SELECT 'membership',to_jsonb(m) FROM agency a JOIN tenancy.memberships m ON m.agency_id=a.id
  UNION ALL SELECT 'assignment',to_jsonb(m) FROM agency a JOIN tenancy.membership_roles m ON m.agency_id=a.id
  UNION ALL SELECT 'role',to_jsonb(r) FROM agency a JOIN tenancy.roles r ON r.agency_id=a.id
  UNION ALL SELECT 'permission',to_jsonb(p) FROM agency a JOIN tenancy.role_permissions p ON p.agency_id=a.id
  UNION ALL SELECT 'signer',to_jsonb(s) FROM agency a JOIN app_private.agency_signers s ON s.agency_id=a.id
  UNION ALL SELECT 'trial',to_jsonb(s) FROM agency a JOIN app_private.billing_subscriptions s ON s.agency_id=a.id
), checks AS (
  SELECT b.ok AS sql_editor_binding, NOT b.preservation_rls_applies_to_reader AS state_independent_snapshot_available,
    (SELECT versions FROM live_history)=e.versions AS exact_migration_history,
    (SELECT count(*) FROM agency)=1 AS e2_unique_active,
    NOT EXISTS(SELECT FROM observed o WHERE o.observed_sha IS DISTINCT FROM o.expected_sha OR o.prosecdef IS DISTINCT FROM o.is_definer
      OR o.proowner IS DISTINCT FROM CASE WHEN o.signature='public.contratpro_client_archive(uuid,uuid,integer)' THEN e.writer ELSE 'postgres'::regrole::oid END) AS known_sources_and_owners,
    EXISTS(SELECT FROM pg_proc WHERE oid='app_private.receipt_auth_uid()'::regprocedure AND cardinality(proconfig)=1
      AND replace(proconfig[1],' ','')='search_path=pg_catalog,pg_temp')
      AND NOT has_function_privilege('anon','app_private.receipt_auth_uid()','EXECUTE') AS auth_bridge_restricted,
    (SELECT count(*) FROM pg_class WHERE oid IN ('identity.supabase_users'::regclass,'identity.users'::regclass,
      'tenancy.agencies'::regclass,'tenancy.memberships'::regclass,'tenancy.membership_roles'::regclass,
      'tenancy.roles'::regclass,'tenancy.role_permissions'::regclass,'tenancy.clients'::regclass)
      AND relrowsecurity AND relforcerowsecurity AND relowner='postgres'::regrole)=8 AS forced_rls_and_owners,
    EXISTS(SELECT FROM pg_policy WHERE polrelid='tenancy.clients'::regclass AND polname='clients_read'
      AND polcmd='r' AND polpermissive AND polroles=ARRAY['authenticated'::regrole::oid]
      AND pg_get_expr(polqual,polrelid)=$expr$((state = 'active'::text) AND app_private.client_allowed(agency_id, 'clients.read'::text))$expr$)
      AND EXISTS(SELECT FROM pg_policy WHERE polrelid='tenancy.clients'::regclass AND polname='clients_update'
        AND polcmd='w' AND polroles=ARRAY['authenticated'::regrole::oid] AND strpos(pg_get_expr(polwithcheck,polrelid),'''archived''')>0)
      AND NOT EXISTS(SELECT FROM pg_policy WHERE polrelid='tenancy.clients'::regclass AND 0=ANY(polroles))
      AND EXISTS(SELECT FROM pg_trigger WHERE tgrelid='tenancy.clients'::regclass AND tgname='clients_guard'
        AND tgfoid='app_private.client_guard()'::regprocedure AND tgenabled IN ('O','A') AND NOT tgisinternal) AS original_client_policies_and_guard,
    has_function_privilege('authenticated','public.contratpro_client_archive(uuid,uuid,integer)','EXECUTE')
      AND NOT EXISTS(SELECT FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
        WHERE p.oid='public.contratpro_client_archive(uuid,uuid,integer)'::regprocedure
        AND a.grantee<>p.proowner AND (a.grantee<>'authenticated'::regrole OR a.is_grantable)) AS archive_rpc_acl,
    EXISTS(SELECT FROM pg_roles WHERE oid=e.writer AND NOT (rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
      AND NOT EXISTS(SELECT FROM pg_auth_members WHERE member=e.writer OR (roleid=e.writer AND (member<>'postgres'::regrole OR inherit_option OR set_option))) AS restricted_writer,
    NOT has_schema_privilege(e.writer,'public','CREATE') AND NOT has_schema_privilege(e.writer,'app_private','CREATE')
      AND NOT has_schema_privilege(e.writer,'auth','USAGE') AND NOT has_any_column_privilege(e.writer,'tenancy.clients','INSERT')
      AND NOT has_table_privilege(e.writer,'tenancy.clients','SELECT,UPDATE,DELETE,TRUNCATE,TRIGGER')
      AND (SELECT array_agg(attname::text ORDER BY attname) FROM pg_attribute WHERE attrelid='tenancy.clients'::regclass AND attnum>0
           AND NOT attisdropped AND has_column_privilege(e.writer,'tenancy.clients',attnum,'SELECT'))=ARRAY['agency_id','id','state','version']
      AND (SELECT array_agg(attname::text ORDER BY attname) FROM pg_attribute WHERE attrelid='tenancy.clients'::regclass AND attnum>0
           AND NOT attisdropped AND has_column_privilege(e.writer,'tenancy.clients',attnum,'UPDATE'))=ARRAY['state'] AS exact_archive_column_privileges,
    EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_client_archive(uuid,uuid,integer)'::regprocedure AND proowner=e.writer AND prosecdef
      AND cardinality(proconfig)=2 AND replace(proconfig[1],' ','')='search_path=pg_catalog,pg_temp' AND proconfig[2]='row_security=on') AS archive_exec_context,
    (SELECT count(*) FROM pg_policy WHERE polroles=ARRAY[e.writer])=9
      AND EXISTS(SELECT FROM pg_policy WHERE polrelid='tenancy.clients'::regclass AND polroles=ARRAY[e.writer] AND polcmd='r'
        AND polname='client_archive_target_read'
        AND strpos(pg_get_expr(polqual,polrelid),'contratpro.client_archive_agency')>0
        AND strpos(pg_get_expr(polqual,polrelid),'contratpro.client_archive_target')>0)
      AND EXISTS(SELECT FROM pg_policy WHERE polrelid='tenancy.clients'::regclass AND polroles=ARRAY[e.writer] AND polcmd='w'
        AND polname='client_archive_target_update'
        AND strpos(pg_get_expr(polqual,polrelid),'contratpro.client_archive_version')>0
        AND strpos(pg_get_expr(polwithcheck,polrelid),'contratpro.client_archive_version')>0
        AND strpos(pg_get_expr(polwithcheck,polrelid),'''archived''')>0) AS scoped_archive_policies
  FROM binding b CROSS JOIN expected e
), verdict AS (
  SELECT j AS checks, NOT EXISTS(SELECT FROM jsonb_each(j) WHERE value IS DISTINCT FROM 'true'::jsonb) AS passed
  FROM (SELECT to_jsonb(c) AS j FROM checks c) q
)
SELECT jsonb_build_object(
  'status',CASE WHEN passed THEN '0032_POSTCHECK_PASSED_ARCHIVE_RETEST_PENDING' ELSE '0032_STOP_RECONCILE_NO_RETRY' END,
  'passed',passed,'checks',checks,'history_rows',(SELECT cardinality(versions) FROM live_history),
  'fix_history_recorded',coalesce((SELECT '20261206003200'=ANY(versions) FROM live_history),false),
  'source_matches',(SELECT jsonb_agg(jsonb_build_object('routine',signature,'matches',observed_sha=expected_sha) ORDER BY signature) FROM observed),
  'e2_preservation_sha256',CASE WHEN (SELECT count(*) FROM agency)=1 AND NOT (SELECT preservation_rls_applies_to_reader FROM binding) THEN
    (SELECT encode(sha256(convert_to(coalesce(string_agg(kind||':'||row_value::text,E'\n' ORDER BY kind COLLATE "C",row_value::text COLLATE "C"),''),'UTF8')),'hex')
      FROM data_before_any_archive) END
) AS migration_0032_postcheck FROM verdict;

ROLLBACK;
