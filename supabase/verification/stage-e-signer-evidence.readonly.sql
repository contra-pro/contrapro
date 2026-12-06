-- Project gllsiklbvqpxzucvkehw. Run before and after the single authorized E2 UI action.
-- Fixed target, metadata only. No identifier, email, signature content or secret is emitted.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH named AS MATERIALIZED (
  SELECT a.id, a.state, a.created_by_user_id FROM tenancy.agencies a
  WHERE a.name = 'ContratPro E2 TEST 01' AND current_database() = 'postgres'
    AND current_user = 'postgres' AND session_user = 'postgres' AND current_setting('transaction_read_only') = 'on'
), target AS MATERIALIZED (
  SELECT * FROM named WHERE (SELECT count(*) FROM named) = 1
), founder AS MATERIALIZED (
  SELECT m.id, m.agency_id, m.state = 'active' AND u.state = 'active' AND a.state = 'active'
    AND au.email_confirmed_at IS NOT NULL AS active_confirmed
  FROM target a JOIN tenancy.memberships m ON m.agency_id = a.id AND m.user_id = a.created_by_user_id
  JOIN identity.users u ON u.id = m.user_id
  LEFT JOIN identity.supabase_users l ON l.user_id = u.id
  LEFT JOIN auth.users au ON au.id = l.supabase_user_id
), grants AS MATERIALIZED (
  SELECT r.key AS role_key, p.permission_key
  FROM founder f JOIN tenancy.membership_roles mr ON mr.agency_id = f.agency_id AND mr.membership_id = f.id
  JOIN tenancy.roles r ON r.agency_id = mr.agency_id AND r.id = mr.role_id
  LEFT JOIN tenancy.role_permissions p ON p.agency_id = r.agency_id AND p.role_id = r.id
), receipts AS MATERIALIZED (
  SELECT r.result->>'revision' AS revision, EXISTS(
    SELECT FROM tenancy.audit_events e WHERE e.agency_id = f.agency_id AND e.actor_membership_id = f.id
      AND e.action = 'a1.signer-grant' AND e.request_id = r.request_id AND e.metadata->>'resourceId' = f.id::text
  ) AS matching_audit
  FROM founder f JOIN app_private.a1_receipts r ON r.agency_id = f.agency_id AND r.actor = f.id
  WHERE r.input->>'action' = 'signer-grant' AND r.input->'input'->>'membershipId' = f.id::text
    AND r.input->'input'->'enabled' = 'true'::jsonb
    AND r.input->'input'->>'name' = 'Signataire synthétique E2 01'
), scoped_rows AS (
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
), state AS (
  SELECT (SELECT count(*) FROM target) = 1 AS target_resolved,
    coalesce((SELECT active_confirmed FROM founder), false) AS founder_active_confirmed,
    EXISTS(SELECT FROM grants WHERE role_key = 'owner') AS founder_owner,
    EXISTS(SELECT FROM grants WHERE permission_key = 'agency.manage') AS founder_agency_manage,
    EXISTS(SELECT FROM grants WHERE role_key = 'authorized_signer' AND permission_key = 'contracts.sign') AS dedicated_sign_permission,
    EXISTS(SELECT FROM grants WHERE permission_key = 'contracts.sign') AS any_sign_permission,
    EXISTS(SELECT FROM founder f JOIN app_private.agency_signers s ON s.agency_id = f.agency_id
      AND s.membership_id = f.id WHERE s.enabled) AS founder_signer_enabled,
    EXISTS(SELECT FROM founder f JOIN app_private.agency_signers s ON s.agency_id = f.agency_id
      AND s.membership_id = f.id WHERE s.enabled AND s.name = 'Signataire synthétique E2 01') AS signer_name_matches,
    coalesce((SELECT v.revision FROM founder f JOIN app_private.a1_member_versions v
      ON v.agency_id = f.agency_id AND v.membership_id = f.id), 0) AS founder_revision,
    (SELECT count(*) FROM receipts) AS matching_receipts,
    (SELECT count(*) FROM receipts WHERE matching_audit) AS matching_audits,
    (SELECT count(*) FROM target a JOIN tenancy.membership_invitations i ON i.agency_id = a.id
      WHERE i.state = 'pending' AND i.expires_at <= statement_timestamp()) AS pending_expired_invitations,
    (SELECT count(*) FROM target a JOIN app_private.billing_subscriptions s ON s.agency_id = a.id) AS subscriptions,
    (SELECT count(*) FROM target a JOIN app_private.billing_trial_history t ON t.agency_id = a.id) AS prior_trials
)
SELECT jsonb_build_object(
  'state', to_jsonb(s),
  'founder_role_keys', coalesce((SELECT jsonb_agg(DISTINCT role_key ORDER BY role_key) FROM grants), '[]'::jsonb),
  'founder_permission_keys', coalesce((SELECT jsonb_agg(DISTINCT permission_key ORDER BY permission_key)
    FROM grants WHERE permission_key IS NOT NULL), '[]'::jsonb),
  'other_agency_security_sha256', CASE WHEN s.target_resolved THEN (SELECT encode(sha256(convert_to(
    coalesce(string_agg(r.line::text, E'\n' ORDER BY r.line::text COLLATE "C"), ''), 'UTF8')), 'hex')
    FROM scoped_rows r WHERE r.agency_id <> (SELECT id FROM target)) END,
  'other_agency_security_rows', (SELECT count(*) FROM scoped_rows r CROSS JOIN target a WHERE r.agency_id <> a.id),
  'before_ready', s.target_resolved AND s.founder_active_confirmed AND s.founder_owner
    AND s.founder_agency_manage AND NOT s.founder_signer_enabled AND NOT s.any_sign_permission
    AND s.pending_expired_invitations = 0,
  'after_signer_metadata_ready', s.target_resolved AND s.founder_active_confirmed AND s.founder_owner
    AND s.founder_agency_manage AND s.signer_name_matches AND s.dedicated_sign_permission
    AND EXISTS(SELECT FROM receipts r WHERE r.matching_audit AND r.revision = s.founder_revision::text)
) AS e2_signer_evidence
FROM state s;

ROLLBACK;
