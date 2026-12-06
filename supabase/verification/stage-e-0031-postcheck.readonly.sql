-- Independent postcheck for the 0031 DDL, before any authorized membership repair.
-- Project gllsiklbvqpxzucvkehw. Emits enumerated milestones, counts, and booleans only.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;

WITH expected AS (
  SELECT ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900','20261202003000','20261205003100'] AS versions,
    ARRAY['billing.manage','billing.view','contracts.deliver','sheets.manage','sheets.view'] AS additive_permissions,
    'contratpro_a1_writer'::regrole::oid AS writer
), agency AS MATERIALIZED (
  SELECT id, created_by_user_id FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active'
), founder AS MATERIALIZED (
  SELECT m.id,m.agency_id,m.user_id FROM agency a JOIN tenancy.memberships m ON m.agency_id=a.id
    AND m.user_id=a.created_by_user_id AND m.state='active' JOIN identity.users u ON u.id=m.user_id AND u.state='active'
  WHERE (SELECT count(*) FROM agency)=1
), grants AS MATERIALIZED (
  SELECT r.key,p.permission_key FROM founder f JOIN tenancy.membership_roles mr ON mr.agency_id=f.agency_id AND mr.membership_id=f.id
  JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id
  LEFT JOIN tenancy.role_permissions p ON p.agency_id=r.agency_id AND p.role_id=r.id
), additive AS (
  SELECT r.id,r.agency_id FROM agency a JOIN tenancy.roles r ON r.agency_id=a.id AND r.key='dev_acceptance_operator_v1'
  WHERE r.id='e1000000-0000-4000-8000-000000000001'::uuid
), receipts AS MATERIALIZED (
  SELECT r.input->>'action' AS action,r.input->'input' AS payload,r.result->'revision' AS revision,role.key AS role_key,
    (SELECT count(*) FROM tenancy.audit_events e WHERE e.agency_id=f.agency_id AND e.actor_membership_id=r.actor
      AND e.request_id=r.request_id AND e.action='a1.' || (r.input->>'action') AND e.metadata->>'resourceId'=f.id::text) AS audit_count
  FROM founder f JOIN app_private.a1_receipts r ON r.agency_id=f.agency_id
  LEFT JOIN tenancy.roles role ON role.agency_id=f.agency_id AND role.id::text=r.input->'input'->>'roleId'
  WHERE r.input->>'action' IN ('member-role','member-role-set','member-state','signer-grant')
    AND r.input->'input'->>'membershipId'=f.id::text
), outside_e2 AS (
  -- Serialization from the already accepted incident evidence.
  SELECT a.id AS agency_id,jsonb_build_array('agency',a.id,a.state,a.created_by_user_id) AS line FROM tenancy.agencies a
  UNION ALL SELECT m.agency_id,jsonb_build_array('membership',m.agency_id,m.id,m.user_id,m.state) FROM tenancy.memberships m
  UNION ALL SELECT r.agency_id,jsonb_build_array('role',r.agency_id,r.id,r.key) FROM tenancy.roles r
  UNION ALL SELECT p.agency_id,jsonb_build_array('permission',p.agency_id,p.role_id,p.permission_key) FROM tenancy.role_permissions p
  UNION ALL SELECT r.agency_id,jsonb_build_array('assignment',r.agency_id,r.membership_id,r.role_id) FROM tenancy.membership_roles r
  UNION ALL SELECT i.agency_id,jsonb_build_array('invitation',i.agency_id,i.id,i.state,i.expires_at) FROM tenancy.membership_invitations i
  UNION ALL SELECT s.agency_id,jsonb_build_array('signer',s.agency_id,s.membership_id,s.enabled,s.name) FROM app_private.agency_signers s
  UNION ALL SELECT v.agency_id,jsonb_build_array('revision',v.agency_id,v.membership_id,v.revision) FROM app_private.a1_member_versions v
  UNION ALL SELECT e.agency_id,jsonb_build_array('audit',e.agency_id,e.actor_membership_id,e.action,e.request_id)
    FROM tenancy.audit_events e WHERE e.action='a1.signer-grant'
  UNION ALL SELECT r.agency_id,jsonb_build_array('receipt',r.agency_id,r.actor,r.request_id)
    FROM app_private.a1_receipts r WHERE r.input->>'action'='signer-grant'
), scoped_tables AS (
  SELECT unnest(ARRAY['tenancy.memberships'::regclass,'tenancy.roles'::regclass,'tenancy.membership_roles'::regclass,
    'tenancy.role_permissions'::regclass,'app_private.a1_member_versions'::regclass,'app_private.agency_signers'::regclass,
    'app_private.a1_receipts'::regclass]) AS oid
), history AS (
  SELECT array_agg(version::text ORDER BY version) AS versions FROM supabase_migrations.schema_migrations
), a1 AS MATERIALIZED (
  SELECT p.*,encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex') AS body_hash
  FROM pg_proc p WHERE p.oid='public.contratpro_a1(text,text)'::regprocedure
), checks AS (
  SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
    AND current_setting('server_version_num')='170011' AND current_setting('transaction_read_only')='on' AS sql_editor_binding,
    (SELECT versions FROM history)=e.versions AS exact_history_0000_0031,
    EXISTS(SELECT FROM a1 WHERE body_hash='b06ae1c432ea85f5b52b71fa53e5967c063338a1b32724bf3e32138b4e26a39a') AS corrected_a1_exact_body,
    EXISTS(SELECT FROM a1 WHERE proowner=e.writer AND prosecdef AND prorettype='jsonb'::regtype
      AND cardinality(proconfig)=2 AND replace(proconfig[1],' ','')='search_path=pg_catalog,pg_temp' AND proconfig[2]='row_security=on')
      AND EXISTS(SELECT FROM pg_roles WHERE oid=e.writer AND NOT rolcanlogin AND NOT rolsuper AND NOT rolbypassrls) AS a1_definer_restricted,
    has_function_privilege('authenticated','public.contratpro_a1(text,text)','EXECUTE') AND NOT EXISTS(
      SELECT FROM a1 p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x
      WHERE x.privilege_type='EXECUTE' AND (x.grantee NOT IN (e.writer,'authenticated'::regrole)
        OR (x.grantee='authenticated'::regrole AND x.is_grantable)))
      AND NOT has_function_privilege('anon','public.contratpro_a1(text,text)','EXECUTE')
      AND NOT has_function_privilege('service_role','public.contratpro_a1(text,text)','EXECUTE') AS a1_execute_acl_restricted,
    has_function_privilege(e.writer,'app_private.canonical_auth_user()','EXECUTE')
      AND EXISTS(SELECT FROM pg_proc p WHERE p.oid='app_private.canonical_auth_user()'::regprocedure
        AND p.prorettype='uuid'::regtype AND NOT p.prosecdef AND strpos(lower(p.prosrc),'identity.supabase_users')>0
        AND (strpos(lower(p.prosrc),'auth.uid()')>0 OR (strpos(lower(p.prosrc),'app_private.receipt_auth_uid()')>0
          AND has_function_privilege(e.writer,'app_private.receipt_auth_uid()','EXECUTE')
          AND EXISTS(SELECT FROM pg_proc b WHERE b.oid='app_private.receipt_auth_uid()'::regprocedure
            AND b.proowner='postgres'::regrole AND b.prosecdef AND b.prorettype='uuid'::regtype
            AND btrim(lower(b.prosrc))='select auth.uid()'))))
      AND has_function_privilege(e.writer,'app_private.a1_mac(text)','EXECUTE')
      AND NOT has_function_privilege('authenticated','app_private.a1_mac(text)','EXECUTE') AS jwt_and_gateway_dependencies,
    NOT EXISTS(SELECT FROM scoped_tables t JOIN pg_class c USING (oid)
      WHERE NOT (c.relrowsecurity AND c.relforcerowsecurity) OR NOT EXISTS(
        SELECT FROM pg_policy p WHERE p.polrelid=t.oid AND p.polname IN ('a1_access','a1_scope')
          AND p.polroles=ARRAY[e.writer] AND p.polpermissive AND p.polcmd='*'
          AND pg_get_expr(p.polqual,p.polrelid)=$scope$(agency_id = (NULLIF(current_setting('contratpro.a1_agency'::text, true), ''::text))::uuid)$scope$
          AND pg_get_expr(p.polwithcheck,p.polrelid)=pg_get_expr(p.polqual,p.polrelid))) AS a1_rls_scoped_and_forced,
    NOT EXISTS(SELECT FROM unnest(ARRAY['anon','authenticated']) AS browser(actor)
      WHERE has_table_privilege(actor,'tenancy.membership_roles','DELETE')
        OR has_any_column_privilege(actor,'tenancy.membership_roles','INSERT,UPDATE')
        OR has_any_column_privilege(actor,'app_private.a1_gateway_key','SELECT')) AS browser_cannot_write_roles_or_read_key,
    (SELECT count(*) FROM agency)=1 AND (SELECT count(*) FROM founder)=1 AND (
      SELECT count(*) FROM founder f JOIN identity.supabase_users m ON m.user_id=f.user_id
        JOIN auth.users u ON u.id=m.supabase_user_id AND u.email_confirmed_at IS NOT NULL)=1 AS founder_identity_preserved,
    (SELECT count(*) FROM additive)=1 AND (SELECT array_agg(p.permission_key ORDER BY p.permission_key)
      FROM additive a JOIN tenancy.role_permissions p ON p.agency_id=a.agency_id AND p.role_id=a.id)=e.additive_permissions AS additive_definition_preserved,
    (SELECT array_agg(DISTINCT key ORDER BY key) FROM grants)=ARRAY['authorized_signer','owner']
      AND (SELECT array_agg(DISTINCT permission_key ORDER BY permission_key) FROM grants WHERE permission_key IS NOT NULL)
        =ARRAY['agency.manage','contracts.sign'] AS assignments_preserved_before_repair,
    EXISTS(SELECT FROM founder f JOIN app_private.agency_signers s ON s.agency_id=f.agency_id AND s.membership_id=f.id
      WHERE s.enabled AND s.name='Signataire synthétique E2 01')
      AND EXISTS(SELECT FROM founder f JOIN app_private.a1_member_versions v ON v.agency_id=f.agency_id AND v.membership_id=f.id
        WHERE v.revision=2) AS signer_and_revision_preserved,
    (SELECT count(*) FROM receipts)=2
      AND EXISTS(SELECT FROM receipts WHERE action='member-role' AND role_key='owner' AND payload->'revision'='0'::jsonb AND revision='1'::jsonb AND audit_count=1)
      AND EXISTS(SELECT FROM receipts WHERE action='signer-grant' AND payload->'enabled'='true'::jsonb
        AND payload->>'name'='Signataire synthétique E2 01' AND payload->'revision'='1'::jsonb AND revision='2'::jsonb AND audit_count=1) AS incident_receipts_and_audits_preserved,
    EXISTS(SELECT FROM pg_trigger WHERE tgrelid='app_private.a1_receipts'::regclass AND tgname='a1_receipt_immutable'
      AND NOT tgisinternal AND tgenabled IN ('O','A') AND tgfoid='app_private.rental_receipt_immutable()'::regprocedure) AS receipt_immutability_active,
    (SELECT count(*) FROM agency)=1 AND (SELECT encode(sha256(convert_to(coalesce(string_agg(o.line::text,E'\n'
      ORDER BY o.line::text COLLATE "C"),''),'UTF8')),'hex') FROM outside_e2 o WHERE o.agency_id<>(SELECT id FROM agency))
      ='1b3969125b31531493297a8b2f9efb41c36c57f415c6e021bc5058e5862f7614' AS outside_agency_security_unchanged,
    NOT EXISTS(SELECT FROM agency a JOIN app_private.billing_subscriptions s ON s.agency_id=a.id)
      AND NOT EXISTS(SELECT FROM agency a JOIN app_private.billing_trial_history t ON t.agency_id=a.id) AS no_subscription_or_trial
  FROM expected e
), verdict AS (
  SELECT j AS checks, NOT EXISTS(SELECT FROM jsonb_each(j) WHERE value IS DISTINCT FROM 'true'::jsonb) AS passed
  FROM (SELECT to_jsonb(c) AS j FROM checks c) s
)
SELECT jsonb_build_object(
  'status', CASE WHEN v.passed THEN '0031_POSTCHECK_PASSED_ROLE_REPAIR_PENDING' ELSE '0031_STOP_RECONCILE_NO_REPLAY' END,
  'passed',v.passed,'checks',v.checks,
  'history_rows',(SELECT cardinality(versions) FROM history),
  'fix_history_recorded',(SELECT '20261205003100'=ANY(versions) FROM history),
  'founder_revision',(SELECT v2.revision FROM founder f JOIN app_private.a1_member_versions v2 ON v2.agency_id=f.agency_id AND v2.membership_id=f.id),
  'a1_source_sha256_lf',(SELECT body_hash FROM a1),
  'auth_user_count',(SELECT count(*) FROM auth.users),
  'storage_bucket_count',(SELECT count(*) FROM storage.buckets),
  'storage_object_count',(SELECT count(*) FROM storage.objects)
) AS migration_0031_postcheck FROM verdict v;

ROLLBACK;
