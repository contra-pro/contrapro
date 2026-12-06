-- Owner-operated in SQL Editor for project gllsiklbvqpxzucvkehw.
-- Replace only the NULL::uuid below with the Auth user UUID identified privately
-- by matching the verified email shown in /fr/app/account to Authentication → Users.
-- No email, UUID, token, account record or customer data is returned.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH input AS (
  SELECT NULL::uuid AS session_auth_id
), binding AS (
  SELECT current_database() = 'postgres' AND current_user = 'postgres'
    AND session_user = 'postgres' AND current_setting('transaction_read_only') = 'on' AS ok
), e2_candidates AS MATERIALIZED (
  SELECT a.id, a.name, a.state, a.created_by_user_id,
    EXISTS (
      SELECT FROM tenancy.roles r
      WHERE r.agency_id = a.id AND r.id = 'e1000000-0000-4000-8000-000000000001'::uuid
        AND r.key = 'dev_acceptance_operator_v1'
    ) AS anchored
  FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.ok AND (
    a.name = 'ContratPro E2 TEST 01'
    OR a.id IN (
      SELECT r.agency_id FROM tenancy.roles r
      WHERE r.id = 'e1000000-0000-4000-8000-000000000001'::uuid AND r.key = 'dev_acceptance_operator_v1'
    )
  )
), e2 AS (
  SELECT * FROM e2_candidates WHERE (SELECT count(*) FROM e2_candidates) = 1
), accounts AS MATERIALIZED (
  SELECT 'e2_founder'::text AS account, a.created_by_user_id AS user_id, au.id AS auth_id,
    u.state AS canonical_state, au.email_confirmed_at IS NOT NULL AS email_confirmed
  FROM e2 a
  LEFT JOIN identity.users u ON u.id = a.created_by_user_id
  LEFT JOIN identity.supabase_users l ON l.user_id = u.id
  LEFT JOIN auth.users au ON au.id = l.supabase_user_id
  UNION ALL
  SELECT 'current_session', u.id, au.id, u.state, au.email_confirmed_at IS NOT NULL
  FROM input i CROSS JOIN binding b
  JOIN auth.users au ON b.ok AND au.id = i.session_auth_id
  LEFT JOIN identity.supabase_users l ON l.supabase_user_id = au.id
  LEFT JOIN identity.users u ON u.id = l.user_id
), scoped_agencies AS MATERIALIZED (
  SELECT 'e2'::text AS agency, id, state FROM e2
  UNION ALL
  SELECT 'observed', a.id, a.state
  FROM accounts u JOIN tenancy.memberships m ON m.user_id = u.user_id
  JOIN tenancy.agencies a ON a.id = m.agency_id
  WHERE u.account = 'current_session' AND a.name = 'fhjklm'
), scoped_memberships AS (
  SELECT u.account, a.agency, a.state AS agency_state, coalesce(m.state, 'absent') AS membership_state,
    coalesce(u.canonical_state = 'active' AND m.state = 'active' AND a.state = 'active', false) AS eligible_for_choices,
    roles.role_keys, roles.permission_keys, roles.owner_with_agency_manage
  FROM accounts u CROSS JOIN scoped_agencies a
  LEFT JOIN tenancy.memberships m ON m.agency_id = a.id AND m.user_id = u.user_id
  CROSS JOIN LATERAL (
    SELECT coalesce(jsonb_agg(DISTINCT r.key ORDER BY r.key), '[]'::jsonb) AS role_keys,
      coalesce(jsonb_agg(DISTINCT p.permission_key ORDER BY p.permission_key)
        FILTER (WHERE p.permission_key IS NOT NULL), '[]'::jsonb) AS permission_keys,
      coalesce(bool_or(r.key = 'owner' AND p.permission_key = 'agency.manage'), false) AS owner_with_agency_manage
    FROM tenancy.membership_roles mr
    JOIN tenancy.roles r ON r.agency_id = mr.agency_id AND r.id = mr.role_id
    LEFT JOIN tenancy.role_permissions p ON p.agency_id = r.agency_id AND p.role_id = r.id
    WHERE mr.agency_id = m.agency_id AND mr.membership_id = m.id
  ) roles
), checks AS (
  SELECT
    (SELECT ok FROM binding) AS binding_matches,
    (SELECT session_auth_id IS NOT NULL FROM input) AS current_auth_input_provided,
    (SELECT count(*) FROM e2_candidates) AS e2_candidate_count,
    (SELECT coalesce(bool_or(anchored), false) FROM e2) AS e2_anchor_matched,
    (SELECT state FROM e2) AS e2_agency_state,
    (SELECT name = 'ContratPro E2 TEST 01' FROM e2) AS e2_name_preserved,
    (SELECT name = 'fhjklm' FROM e2) AS observed_name_is_same_e2,
    (SELECT count(*) FROM accounts WHERE account = 'e2_founder' AND auth_id IS NOT NULL) = 1 AS e2_founder_auth_resolved,
    (SELECT count(*) FROM accounts WHERE account = 'current_session') = 1 AS current_auth_resolved,
    (SELECT s.auth_id = f.auth_id FROM accounts s CROSS JOIN accounts f
      WHERE s.account = 'current_session' AND f.account = 'e2_founder') AS session_is_e2_founder,
    (SELECT count(*) FROM accounts u JOIN tenancy.memberships m ON m.user_id = u.user_id
      JOIN tenancy.agencies a ON a.id = m.agency_id
      WHERE u.account = 'current_session' AND u.canonical_state = 'active' AND m.state = 'active' AND a.state = 'active')
      AS current_active_agency_count
)
SELECT jsonb_build_object(
  'checks', to_jsonb(c),
  'accounts', coalesce((SELECT jsonb_agg(jsonb_build_object(
    'account', a.account, 'auth_link_present', a.auth_id IS NOT NULL,
    'canonical_state', a.canonical_state, 'email_confirmed', a.email_confirmed
  ) ORDER BY a.account) FROM accounts a), '[]'::jsonb),
  'memberships', coalesce((SELECT jsonb_agg(to_jsonb(m) ORDER BY m.account, m.agency) FROM scoped_memberships m), '[]'::jsonb),
  'authorization_mode', 'SQL_EDITOR_METADATA_ONLY'
) AS agency_identity_diagnostic
FROM checks c;

ROLLBACK;
