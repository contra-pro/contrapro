-- One sanitized readback for the E3 archive failure. Development project gllsiklbvqpxzucvkehw.
-- This checks SQL metadata. It does not impersonate the founder or invoke an archive RPC.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH binding AS (
  SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
    AND current_setting('transaction_read_only')='on' AS ok
), named AS MATERIALIZED (
  SELECT a.id,a.created_by_user_id,a.state FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.ok AND a.name='ContratPro E2 TEST 01'
), agency AS MATERIALIZED (
  SELECT id,created_by_user_id FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), founder AS MATERIALIZED (
  SELECT m.id,m.agency_id FROM agency a JOIN tenancy.memberships m
    ON m.agency_id=a.id AND m.user_id=a.created_by_user_id AND m.state='active'
  JOIN identity.users u ON u.id=m.user_id AND u.state='active'
), grants AS MATERIALIZED (
  SELECT r.key,p.permission_key FROM founder f
  JOIN tenancy.membership_roles m ON m.agency_id=f.agency_id AND m.membership_id=f.id
  JOIN tenancy.roles r ON r.agency_id=m.agency_id AND r.id=m.role_id
  LEFT JOIN tenancy.role_permissions p ON p.agency_id=r.agency_id AND p.role_id=r.id
), target AS MATERIALIZED (
  SELECT c.state,c.version,c.created_by_user_id=a.created_by_user_id AS created_by_founder,
    c.phone='+12025550125' AND c.city='Rabat' AND c.identity_type='none' AND c.notes='SRS-E3-ARCHIVE-03' AS matches_fixture
  FROM tenancy.clients c JOIN agency a ON a.id=c.agency_id
  WHERE c.first_name='Nora' AND c.last_name='Acceptation E3 Archive 03'
), policies AS MATERIALIZED (
  SELECT p.polrelid::regclass::text AS relation,p.polname AS name,p.polcmd AS command,p.polpermissive AS permissive,
    strpos(coalesce(pg_get_expr(p.polqual,p.polrelid),''),'state = ''active''')>0 AS using_requires_active,
    strpos(coalesce(pg_get_expr(p.polwithcheck,p.polrelid),''),'''archived''')>0 AS check_mentions_archived
  FROM pg_policy p WHERE p.polrelid IN ('tenancy.clients'::regclass,'tenancy.vehicles'::regclass)
    AND p.polcmd IN ('r','w','*') AND EXISTS(SELECT FROM unnest(p.polroles) AS x(role_oid)
      WHERE CASE WHEN x.role_oid=0 THEN true ELSE pg_has_role('authenticated'::regrole,x.role_oid,'USAGE') END)
)
SELECT jsonb_build_object(
  'sql_editor_binding_matches',(SELECT ok FROM binding),
  'target_agency_count',(SELECT count(*) FROM agency),
  'archive03_count',(SELECT count(*) FROM target),
  'archive03',coalesce((SELECT jsonb_agg(to_jsonb(t) ORDER BY t.state,t.version) FROM target t),'[]'::jsonb),
  'founder_active_count',(SELECT count(*) FROM founder),
  'founder_owner_with_agency_manage',EXISTS(SELECT FROM grants WHERE key='owner' AND permission_key='agency.manage'),
  'founder_role_keys',coalesce((SELECT jsonb_agg(DISTINCT key ORDER BY key) FROM grants),'[]'::jsonb),
  'founder_permission_keys',coalesce((SELECT jsonb_agg(DISTINCT permission_key ORDER BY permission_key) FROM grants WHERE permission_key IS NOT NULL),'[]'::jsonb),
  'founder_signature_grant_active',EXISTS(SELECT FROM founder f JOIN app_private.agency_signers s
    ON s.agency_id=f.agency_id AND s.membership_id=f.id WHERE s.enabled AND s.name='Signataire synthétique E2 01'),
  'trial_active',EXISTS(SELECT FROM agency a JOIN app_private.billing_subscriptions s ON s.agency_id=a.id
    WHERE s.state='trialing' AND s.trial_end>statement_timestamp()),
  'authenticated_exec_client_archive',has_function_privilege('authenticated','public.contratpro_client_archive(uuid,uuid,integer)','EXECUTE'),
  'authenticated_update_client_state',has_column_privilege('authenticated','tenancy.clients','state','UPDATE'),
  'scoped_owner_fallback_present',EXISTS(SELECT FROM pg_proc WHERE oid='app_private.client_allowed(uuid,text)'::regprocedure
    AND strpos(prosrc,'app_private.agency_owner(target)')>0 AND strpos(prosrc,'''clients.archive''')>0),
  'client_archive_invoker_with_state_update',EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_client_archive(uuid,uuid,integer)'::regprocedure
    AND NOT prosecdef AND strpos(prosrc,'UPDATE tenancy.clients SET state=''archived''')>0 AND strpos(prosrc,'AND version=p_version')>0),
  'rls_flags',(SELECT jsonb_agg(jsonb_build_object('relation',oid::regclass::text,'enabled',relrowsecurity,'forced',relforcerowsecurity)
    ORDER BY oid::regclass::text) FROM pg_class WHERE oid IN ('tenancy.clients'::regclass,'tenancy.vehicles'::regclass)),
  'policies',coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.relation,p.name) FROM policies p),'[]'::jsonb),
  'client_before_update_triggers',coalesce((SELECT jsonb_agg(tgname ORDER BY tgname) FROM pg_trigger
    WHERE tgrelid='tenancy.clients'::regclass AND NOT tgisinternal AND tgenabled IN ('O','A')
      AND (tgtype::integer & 2)<>0 AND (tgtype::integer & 16)<>0),'[]'::jsonb)
) AS e3_client_archive_incident;

ROLLBACK;
