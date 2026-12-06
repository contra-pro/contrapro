-- Diagnostic only. Select project gllsiklbvqpxzucvkehw, role postgres.
-- Replace ONLY the UUID in input. No identifiers, emails, hashes or tokens are returned.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path = pg_catalog, pg_temp;
SET LOCAL row_security = on;
SET LOCAL statement_timeout = '10s';
SET LOCAL lock_timeout = '2s';
SET LOCAL idle_in_transaction_session_timeout = '30s';

WITH
input AS MATERIALIZED (
  SELECT '00000000-0000-0000-0000-000000000000'::uuid AS target,
         clock_timestamp() AS checked_at
),
candidate AS MATERIALIZED (
  SELECT count(*) AS candidate_count,
         count(*) FILTER (WHERE a.enabled) AS enabled_candidate_count
  FROM app_private.platform_email_admins a, input i
  WHERE a.subject = i.target
),
account AS MATERIALIZED (
  SELECT count(*) AS auth_user_count,
         count(*) FILTER (WHERE u.email_confirmed_at IS NOT NULL) AS confirmed_count,
         count(*) FILTER (WHERE u.banned_until IS NULL OR u.banned_until < i.checked_at) AS not_banned_count
  FROM auth.users u, input i
  WHERE u.id = i.target
),
agency AS MATERIALIZED (
  SELECT
    (SELECT count(*) FROM identity.supabase_users l, input i
     WHERE l.supabase_user_id = i.target) AS application_identity_count,
    (SELECT count(*) FROM identity.supabase_users l
     JOIN tenancy.memberships m ON m.user_id = l.user_id AND m.state = 'active'
     CROSS JOIN input i WHERE l.supabase_user_id = i.target) AS active_agency_membership_count,
    (SELECT count(*) FROM identity.supabase_users l
     JOIN tenancy.agencies a ON a.created_by_user_id = l.user_id
     CROSS JOIN input i WHERE l.supabase_user_id = i.target) AS founded_agency_count
),
mappings AS MATERIALIZED (
  SELECT
    (SELECT count(*) FROM platform.admin_identities) AS all_admin_identity_count,
    (SELECT count(*) FROM app_private.billing_admin_subjects) AS all_admin_mapping_count,
    (SELECT count(*) FROM app_private.billing_admin_subjects m, input i
     WHERE m.subject = i.target) AS target_mapping_count,
    (SELECT count(*) FROM app_private.billing_admin_subjects m
     JOIN platform.admin_identities a ON a.id = m.admin_id AND a.state = 'active'
     CROSS JOIN input i WHERE m.subject = i.target) AS target_active_mapping_count
),
proofs AS MATERIALIZED (
  SELECT p.id, p.created_at, p.state,
         p.final_session IS NOT NULL AS final_session_present,
         p.proof_expires_at IS NOT NULL AS proof_expiration_present,
         COALESCE(p.proof_expires_at > i.checked_at, false) AS proof_unexpired,
         EXISTS (SELECT FROM auth.sessions s WHERE s.id = p.final_session) AS auth_session_exists,
         EXISTS (SELECT FROM auth.sessions s
                 WHERE s.id = p.final_session AND s.user_id = p.subject) AS auth_session_subject_matches,
         EXISTS (SELECT FROM auth.sessions s
                 WHERE s.id = p.final_session AND s.user_id = p.subject
                   AND (s.not_after IS NULL OR s.not_after > i.checked_at)) AS auth_session_valid,
         EXISTS (SELECT FROM auth.users u WHERE u.id = p.subject) AS auth_user_exists,
         EXISTS (SELECT FROM auth.users u
                 WHERE u.id = p.subject
                   AND p.email_binding = encode(sha256(convert_to(lower(u.email), 'UTF8')), 'hex')) AS email_binding_matches
  FROM app_private.platform_email_sessions p, input i
  WHERE p.subject = i.target
),
proof_summary AS MATERIALIZED (
  SELECT count(*) AS total_count,
         count(*) FILTER (WHERE state = 'verified') AS verified_count,
         count(*) FILTER (WHERE state = 'verified' AND proof_unexpired) AS unexpired_verified_count,
         count(*) FILTER (WHERE state = 'verified' AND NOT proof_unexpired) AS expired_or_undated_verified_count,
         count(*) FILTER (WHERE state = 'verified' AND auth_session_exists) AS verified_with_session_count,
         count(*) FILTER (WHERE state = 'verified' AND auth_session_subject_matches) AS verified_with_matching_session_count,
         count(*) FILTER (WHERE state = 'verified' AND auth_session_valid) AS verified_with_valid_session_count,
         count(*) FILTER (WHERE state = 'verified' AND auth_user_exists) AS verified_with_auth_user_count,
         count(*) FILTER (WHERE state = 'verified' AND email_binding_matches) AS verified_with_matching_email_count,
         count(*) FILTER (WHERE state = 'verified' AND proof_unexpired
                         AND auth_session_valid AND auth_user_exists AND email_binding_matches) AS complete_valid_proof_count
  FROM proofs
),
eligibility AS MATERIALIZED (
  SELECT app_private.platform_email_eligible(i.target) AS function_result,
         (c.enabled_candidate_count = 1 AND u.auth_user_count = 1
          AND u.confirmed_count = 1 AND u.not_banned_count = 1
          AND a.active_agency_membership_count = 0 AND a.founded_agency_count = 0) AS components_match
  FROM input i CROSS JOIN candidate c CROSS JOIN account u CROSS JOIN agency a
),
checks AS MATERIALIZED (
  SELECT i.target <> '00000000-0000-0000-0000-000000000000'::uuid AS target_supplied,
         (current_user = 'postgres' AND session_user = 'postgres'
          AND current_database() = 'postgres') AS sql_editor_binding_matches,
         c.enabled_candidate_count = 1 AS active_candidate_exists,
         COALESCE(e.function_result, false) AS eligible,
         m.all_admin_identity_count = 0 AS all_admin_identities_empty,
         m.all_admin_mapping_count = 0 AS all_admin_mappings_empty,
         p.complete_valid_proof_count > 0 AS complete_fresh_proof_exists
  FROM input i CROSS JOIN candidate c CROSS JOIN eligibility e
  CROSS JOIN mappings m CROSS JOIN proof_summary p
)
SELECT jsonb_build_object(
  'read_only', current_setting('transaction_read_only') = 'on',
  'checks', to_jsonb(c),
  'all_logical_bootstrap_checks_pass',
    c.target_supplied AND c.sql_editor_binding_matches AND c.active_candidate_exists
    AND c.eligible AND c.all_admin_identities_empty AND c.all_admin_mappings_empty
    AND c.complete_fresh_proof_exists,
  'candidate', to_jsonb(a),
  'eligibility', jsonb_build_object(
    'auth_user_count', u.auth_user_count,
    'email_confirmed', u.confirmed_count = 1,
    'not_banned', u.not_banned_count = 1,
    'application_identity_count', g.application_identity_count,
    'active_agency_membership_count', g.active_agency_membership_count,
    'founded_agency_count', g.founded_agency_count,
    'function_returned_null', e.function_result IS NULL,
    'components_match', e.components_match,
    'function_matches_components', e.function_result IS NOT DISTINCT FROM e.components_match
  ),
  'mappings', to_jsonb(m),
  'proof_counts', to_jsonb(p),
  'latest_challenge_state', COALESCE((
    SELECT state FROM proofs ORDER BY created_at DESC, id DESC LIMIT 1
  ), 'absent'),
  'latest_verified_proof', COALESCE((
    SELECT jsonb_build_object(
      'present', true,
      'state', state,
      'proof_expiration_present', proof_expiration_present,
      'proof_unexpired', proof_unexpired,
      'final_session_present', final_session_present,
      'auth_session_exists', auth_session_exists,
      'auth_session_subject_matches', auth_session_subject_matches,
      'auth_session_valid', auth_session_valid,
      'auth_user_exists', auth_user_exists,
      'email_binding_matches', email_binding_matches
    )
    FROM proofs WHERE state = 'verified'
    ORDER BY created_at DESC, id DESC LIMIT 1
  ), jsonb_build_object('present', false))
) AS bootstrap_diagnostic
FROM checks c CROSS JOIN candidate a CROSS JOIN account u CROSS JOIN agency g
CROSS JOIN eligibility e CROSS JOIN mappings m CROSS JOIN proof_summary p;

ROLLBACK;
