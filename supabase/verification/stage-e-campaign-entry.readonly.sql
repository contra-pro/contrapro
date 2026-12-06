-- Project gllsiklbvqpxzucvkehw, owner SQL Editor only.
-- Fixed E2 agency and technical plan; no account input, RPC, PII, or secrets.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH binding AS (
  SELECT current_database() = 'postgres' AND session_user = 'postgres'
    AND current_user = 'postgres' AND current_setting('transaction_read_only') = 'on' AS ok
), named AS MATERIALIZED (
  SELECT a.id, a.state, a.created_by_user_id
  FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.ok AND a.name = 'ContratPro E2 TEST 01'
), agency AS MATERIALIZED (
  SELECT * FROM named WHERE (SELECT count(*) FROM named) = 1
), founder AS MATERIALIZED (
  SELECT m.id, m.agency_id, m.state AS membership_state, u.state AS canonical_state,
    au.id IS NOT NULL AS auth_link_present, au.email_confirmed_at IS NOT NULL AS email_confirmed
  FROM agency a JOIN tenancy.memberships m ON m.agency_id = a.id AND m.user_id = a.created_by_user_id
  JOIN identity.users u ON u.id = m.user_id
  LEFT JOIN identity.supabase_users l ON l.user_id = u.id
  LEFT JOIN auth.users au ON au.id = l.supabase_user_id
), grants AS MATERIALIZED (
  SELECT r.key AS role_key, p.permission_key,
    r.id = 'e1000000-0000-4000-8000-000000000001'::uuid AND r.key = 'dev_acceptance_operator_v1' AS expected_additive_role
  FROM founder f JOIN tenancy.membership_roles mr ON mr.agency_id = f.agency_id AND mr.membership_id = f.id
  JOIN tenancy.roles r ON r.agency_id = mr.agency_id AND r.id = mr.role_id
  LEFT JOIN tenancy.role_permissions p ON p.agency_id = r.agency_id AND p.role_id = r.id
), plan AS MATERIALIZED (
  SELECT p.plan_key, p.version, p.interval, p.currency, p.amount_minor, p.trial_days, p.archived, p.limits, p.features
  FROM app_private.billing_plans p CROSS JOIN binding b
  WHERE b.ok AND p.plan_key = 'contratpro_dev_acceptance_v1' AND p.version = 1
), checks AS (
  SELECT (SELECT ok FROM binding) AS binding_matches,
    (SELECT count(*) FROM named) AS e2_agency_count,
    coalesce((SELECT state = 'active' FROM agency), false) AS e2_active,
    (SELECT count(*) FROM agency a JOIN tenancy.memberships m ON m.agency_id = a.id) AS membership_count,
    (SELECT count(*) FROM agency a JOIN tenancy.memberships m ON m.agency_id = a.id
      JOIN identity.users u ON u.id = m.user_id WHERE m.state = 'active' AND u.state = 'active') AS active_membership_count,
    (SELECT count(*) FROM founder WHERE membership_state = 'active' AND canonical_state = 'active'
      AND auth_link_present AND email_confirmed) = 1 AS founder_active_and_confirmed,
    EXISTS(SELECT FROM grants WHERE role_key = 'owner') AS founder_owner,
    EXISTS(SELECT FROM grants WHERE permission_key = 'agency.manage') AS founder_agency_manage,
    (SELECT array_agg(DISTINCT permission_key ORDER BY permission_key) FROM grants WHERE expected_additive_role)
      IS NOT DISTINCT FROM ARRAY['billing.manage','billing.view','contracts.deliver','sheets.manage','sheets.view']::text[]
      AS founder_additive_permissions_match,
    EXISTS(SELECT FROM grants WHERE permission_key = 'billing.view') AS founder_billing_view,
    EXISTS(SELECT FROM grants WHERE permission_key = 'billing.manage') AS founder_billing_manage,
    EXISTS(SELECT FROM grants WHERE permission_key = 'contracts.sign') AS founder_sign_permission,
    EXISTS(SELECT FROM founder f JOIN app_private.agency_signers s ON s.agency_id = f.agency_id
      AND s.membership_id = f.id WHERE s.enabled) AS founder_signer_enabled,
    (SELECT count(*) FROM agency a JOIN tenancy.membership_invitations i ON i.agency_id = a.id
      WHERE i.state = 'pending' AND i.expires_at <= statement_timestamp()) AS pending_expired_invitations,
    (SELECT count(*) FROM agency a JOIN app_private.billing_subscriptions s ON s.agency_id = a.id) AS subscriptions,
    (SELECT count(*) FROM agency a JOIN app_private.billing_trial_history t ON t.agency_id = a.id) AS prior_trials,
    coalesce((SELECT NOT archived AND currency = 'MAD' AND amount_minor = 0 AND interval = 'month'
      AND trial_days = 14
      AND limits = '{"contracts":"50","vehicles":"20","team":"6","templates":"12","documents":"200","signatures":"100","email":"50","sheets":"1","storage":"268435456"}'::jsonb
      AND CASE WHEN jsonb_typeof(features) = 'array'
        THEN features @> '["contracts","vehicles","team","templates","documents","signatures","email","sheets","storage"]'::jsonb
          AND jsonb_array_length(features) = 9 ELSE false END FROM plan), false) AS plan_matches
)
SELECT jsonb_build_object(
  'checks', to_jsonb(c),
  'founder_roles', coalesce((SELECT jsonb_agg(DISTINCT role_key ORDER BY role_key) FROM grants), '[]'::jsonb),
  'founder_permission_keys', coalesce((SELECT jsonb_agg(DISTINCT permission_key ORDER BY permission_key)
    FROM grants WHERE permission_key IS NOT NULL), '[]'::jsonb),
  'catalogue', (SELECT to_jsonb(p) FROM plan p),
  'signer_metadata_ready', c.binding_matches AND c.e2_active AND c.founder_active_and_confirmed
    AND c.founder_owner AND c.founder_agency_manage AND NOT c.founder_signer_enabled AND NOT c.founder_sign_permission,
  'trial_metadata_eligible', c.binding_matches AND c.e2_active AND c.founder_active_and_confirmed
    AND c.founder_billing_manage AND c.plan_matches AND c.subscriptions = 0 AND c.prior_trials = 0,
  'permission_evidence', 'METADATA_ONLY_NOT_AUTHENTICATED_RPC_OR_RLS'
) AS e2_campaign_entry
FROM checks c;

ROLLBACK;
