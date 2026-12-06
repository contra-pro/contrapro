-- Owner-operated only: select project gllsiklbvqpxzucvkehw in Supabase Dashboard first.
-- One bounded metadata/aggregate snapshot, no IDs, Auth PII, tokens or private payloads emitted.
-- postgres SQL Editor evidence does NOT prove end-user JWT/RLS enforcement.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH binding AS MATERIALIZED (
  SELECT current_database()='postgres' AND current_user='postgres'
    AND session_user='postgres' AND current_setting('transaction_read_only')='on' AS ok
), named AS MATERIALIZED (
  SELECT a.id,a.state,a.created_by_user_id,a.creation_key
  FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.ok AND a.name='ContratPro E2 TEST 01'
), target AS MATERIALIZED (
  SELECT * FROM named WHERE (SELECT count(*) FROM named)=1
), members AS MATERIALIZED (
  SELECT m.* FROM tenancy.memberships m JOIN target a ON a.id=m.agency_id
), owner_edges AS MATERIALIZED (
  SELECT m.id,m.agency_id,m.user_id,m.state,r.id AS role_id
  FROM members m JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id
  JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id AND r.key='owner'
), creator_owner AS MATERIALIZED (
  SELECT o.* FROM owner_edges o JOIN target a ON a.id=o.agency_id
  WHERE o.user_id=a.created_by_user_id AND o.state='active'
)
SELECT
  (SELECT ok FROM binding) AS sql_editor_binding_matches,
  (SELECT count(*) FROM named) AS matching_agency_count,
  (SELECT count(*) FROM target WHERE state='active') AS active_target_count,
  (SELECT count(*) FROM members) AS membership_count,
  (SELECT count(*) FROM owner_edges) AS owner_assignment_count,
  (SELECT count(*) FROM creator_owner) AS active_creator_owner_count,
  (SELECT count(*) FROM members m JOIN target a ON a.id=m.agency_id
    WHERE m.user_id IS DISTINCT FROM a.created_by_user_id) AS non_creator_membership_count,
  (SELECT count(*) FROM target a JOIN identity.users u ON u.id=a.created_by_user_id AND u.state='active'
    JOIN identity.supabase_users l ON l.user_id=u.id JOIN auth.users au ON au.id=l.supabase_user_id) AS active_creator_auth_mapping_count,
  (SELECT count(*) FROM tenancy.agencies a WHERE a.created_by_user_id IN (SELECT created_by_user_id FROM target)) AS creator_agency_count,
  (SELECT count(*) FROM target a JOIN tenancy.agency_settings s ON s.agency_id=a.id
    WHERE s.default_locale='fr' AND s.time_zone='Africa/Casablanca' AND s.currency='MAD') AS expected_settings_count,
  (SELECT count(*) FROM target a JOIN app_private.onboarding_drafts d ON d.user_id=a.created_by_user_id
    WHERE d.request_id=a.creation_key AND d.result->>'agencyId'=a.id::text
      AND d.result->>'userId'=a.created_by_user_id::text) AS completed_onboarding_count,
  (SELECT count(*) FROM target a JOIN app_private.registration_receipts r ON r.user_id=a.created_by_user_id
    WHERE r.request_id=a.creation_key AND r.input->>'action'='finalize'
      AND r.result->>'agencyId'=a.id::text AND r.result->>'userId'=a.created_by_user_id::text) AS matching_finalize_receipt_count,
  (SELECT count(*) FROM target a JOIN tenancy.audit_events e ON e.agency_id=a.id
    JOIN creator_owner o ON o.agency_id=a.id AND o.id=e.actor_membership_id
    WHERE e.action='agency.created' AND e.request_id=a.creation_key) AS matching_creation_event_count,
  COALESCE((SELECT jsonb_agg(p.permission_key ORDER BY p.permission_key)
    FROM (SELECT DISTINCT rp.permission_key FROM creator_owner o
      JOIN tenancy.role_permissions rp ON rp.agency_id=o.agency_id AND rp.role_id=o.role_id) p),'[]'::jsonb) AS owner_explicit_permission_keys;

ROLLBACK;
