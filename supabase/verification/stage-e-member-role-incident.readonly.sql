-- Run only in the dedicated development project gllsiklbvqpxzucvkehw.
-- Returns a single metadata result. No UUID, email, person name or raw payload.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;

WITH agency AS MATERIALIZED (
  SELECT id, created_by_user_id FROM tenancy.agencies WHERE name = 'ContratPro E2 TEST 01' AND state = 'active'
), founder AS MATERIALIZED (
  SELECT m.id, m.agency_id FROM agency a JOIN tenancy.memberships m
    ON m.agency_id = a.id AND m.user_id = a.created_by_user_id AND m.state = 'active'
  WHERE (SELECT count(*) FROM agency) = 1
), actions AS MATERIALIZED (
  SELECT r.input->>'action' AS action, r.input->'input'->'revision' AS requested_revision,
    r.result->'revision' AS resulting_revision, role.key AS selected_role,
    r.input->'input'->'enabled' AS enabled, r.actor = f.id AS by_founder,
    (SELECT count(*) FROM tenancy.audit_events e WHERE e.agency_id = f.agency_id
      AND e.actor_membership_id = r.actor AND e.request_id = r.request_id
      AND e.action = 'a1.' || (r.input->>'action') AND e.metadata->>'resourceId' = f.id::text) AS matching_audit_count
  FROM founder f JOIN app_private.a1_receipts r ON r.agency_id = f.agency_id
  LEFT JOIN tenancy.roles role ON role.agency_id = f.agency_id AND role.id::text = r.input->'input'->>'roleId'
  WHERE r.input->>'action' IN ('member-role', 'member-role-set', 'member-state', 'signer-grant')
    AND r.input->'input'->>'membershipId' = f.id::text
), role_grants AS MATERIALIZED (
  SELECT r.key, p.permission_key FROM founder f
  JOIN tenancy.membership_roles mr ON mr.agency_id = f.agency_id AND mr.membership_id = f.id
  JOIN tenancy.roles r ON r.agency_id = mr.agency_id AND r.id = mr.role_id
  LEFT JOIN tenancy.role_permissions p ON p.agency_id = r.agency_id AND p.role_id = r.id
), role_definition AS MATERIALIZED (
  SELECT r.agency_id, r.id FROM agency a JOIN tenancy.roles r ON r.agency_id = a.id
  WHERE r.key = 'dev_acceptance_operator_v1' AND r.id = 'e1000000-0000-4000-8000-000000000001'::uuid
), tracked_tables AS (
  SELECT unnest(ARRAY['tenancy.membership_roles'::regclass, 'tenancy.memberships'::regclass,
    'tenancy.role_permissions'::regclass, 'app_private.agency_signers'::regclass,
    'app_private.a1_member_versions'::regclass]) AS table_oid
), history AS (
  SELECT array_agg(version::text ORDER BY version) AS versions FROM supabase_migrations.schema_migrations
), other_security AS (
  -- Same serialization as the before/after signer evidence, so the SHA-256 is comparable.
  SELECT a.id AS agency_id, jsonb_build_array('agency', a.id, a.state, a.created_by_user_id) AS line FROM tenancy.agencies a
  UNION ALL SELECT m.agency_id, jsonb_build_array('membership', m.agency_id, m.id, m.user_id, m.state) FROM tenancy.memberships m
  UNION ALL SELECT r.agency_id, jsonb_build_array('role', r.agency_id, r.id, r.key) FROM tenancy.roles r
  UNION ALL SELECT p.agency_id, jsonb_build_array('permission', p.agency_id, p.role_id, p.permission_key) FROM tenancy.role_permissions p
  UNION ALL SELECT r.agency_id, jsonb_build_array('assignment', r.agency_id, r.membership_id, r.role_id) FROM tenancy.membership_roles r
  UNION ALL SELECT i.agency_id, jsonb_build_array('invitation', i.agency_id, i.id, i.state, i.expires_at) FROM tenancy.membership_invitations i
  UNION ALL SELECT s.agency_id, jsonb_build_array('signer', s.agency_id, s.membership_id, s.enabled, s.name) FROM app_private.agency_signers s
  UNION ALL SELECT v.agency_id, jsonb_build_array('revision', v.agency_id, v.membership_id, v.revision) FROM app_private.a1_member_versions v
  UNION ALL SELECT e.agency_id, jsonb_build_array('audit', e.agency_id, e.actor_membership_id, e.action, e.request_id)
    FROM tenancy.audit_events e WHERE e.action = 'a1.signer-grant'
  UNION ALL SELECT r.agency_id, jsonb_build_array('receipt', r.agency_id, r.actor, r.request_id)
    FROM app_private.a1_receipts r WHERE r.input->>'action' = 'signer-grant'
)
SELECT jsonb_build_object(
  'target_agency_count', (SELECT count(*) FROM agency),
  'active_founder_count', (SELECT count(*) FROM founder),
  'revision', (SELECT max(v.revision) FROM founder f JOIN app_private.a1_member_versions v
    ON v.agency_id = f.agency_id AND v.membership_id = f.id),
  'actions', coalesce((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.resulting_revision, a.action) FROM actions a), '[]'::jsonb),
  'role_keys', coalesce((SELECT jsonb_agg(DISTINCT key ORDER BY key) FROM role_grants), '[]'::jsonb),
  'permission_keys', coalesce((SELECT jsonb_agg(DISTINCT permission_key ORDER BY permission_key)
    FROM role_grants WHERE permission_key IS NOT NULL), '[]'::jsonb),
  'additive_role_definition_count', (SELECT count(*) FROM role_definition),
  'additive_role_definition_permissions', coalesce((SELECT jsonb_agg(p.permission_key ORDER BY p.permission_key)
    FROM role_definition r JOIN tenancy.role_permissions p ON p.agency_id = r.agency_id AND p.role_id = r.id), '[]'::jsonb),
  'signer_enabled_name_matches', EXISTS(SELECT FROM founder f JOIN app_private.agency_signers s
    ON s.agency_id = f.agency_id AND s.membership_id = f.id AND s.enabled AND s.name = 'Signataire synthétique E2 01'),
  'subscriptions', (SELECT count(*) FROM agency a JOIN app_private.billing_subscriptions s ON s.agency_id = a.id),
  'prior_trials', (SELECT count(*) FROM agency a JOIN app_private.billing_trial_history t ON t.agency_id = a.id),
  'history_rows', (SELECT cardinality(versions) FROM history),
  'fix_history_recorded', (SELECT '20261205003100' = ANY(versions) FROM history),
  'other_agency_security_sha256', CASE WHEN (SELECT count(*) FROM agency) = 1 THEN (SELECT encode(sha256(convert_to(
    coalesce(string_agg(r.line::text, E'\n' ORDER BY r.line::text COLLATE "C"), ''), 'UTF8')), 'hex')
    FROM other_security r WHERE r.agency_id <> (SELECT id FROM agency)) END,
  'a1_source_sha256_lf', (SELECT encode(sha256(convert_to(replace(prosrc, E'\r\n', E'\n'), 'UTF8')), 'hex')
    FROM pg_proc WHERE oid = 'public.contratpro_a1(text,text)'::regprocedure),
  'sql_editor_binding_matches', current_database() = 'postgres' AND current_user = 'postgres'
    AND session_user = 'postgres' AND current_setting('server_version_num') = '170011',
  'can_replace_with_existing_authority', pg_has_role('postgres', 'contratpro_a1_writer', 'USAGE') OR EXISTS(
    SELECT FROM pg_auth_members WHERE roleid = 'contratpro_a1_writer'::regrole AND member = 'postgres'::regrole
      AND admin_option AND pg_get_userbyid(grantor) IN ('postgres', 'supabase_admin')),
  'non_internal_triggers', coalesce((SELECT jsonb_agg(jsonb_build_object(
    'relation', t.tgrelid::regclass::text, 'trigger', t.tgname, 'enabled', t.tgenabled)
    ORDER BY t.tgrelid::regclass::text, t.tgname) FROM tracked_tables r
    JOIN pg_trigger t ON t.tgrelid = r.table_oid WHERE NOT t.tgisinternal), '[]'::jsonb)
) AS role_incident_metadata;

ROLLBACK;
