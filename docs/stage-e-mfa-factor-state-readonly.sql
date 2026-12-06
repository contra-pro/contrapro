-- Owner selects development project gllsiklbvqpxzucvkehw in SQL Editor.
-- Replace ONLY NULL below with the same independent Admin Auth UUID, privately.
-- Never enter a password, API key, JWT, TOTP code, QR URI or MFA secret.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
WITH input AS MATERIALIZED (
 SELECT NULL::uuid /* OWNER_AUTH_SUBJECT */ AS subject
), binding AS MATERIALIZED (
 SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
 AND current_setting('server_version_num')='170011' AND current_setting('transaction_read_only')='on' AS ok
), candidate AS MATERIALIZED (
 SELECT u.id AS subject FROM auth.users u JOIN input i ON i.subject=u.id CROSS JOIN binding b WHERE b.ok
), agency AS MATERIALIZED (
 SELECT id,created_by_user_id FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active'
), factors AS MATERIALIZED (
 SELECT f.factor_type::text AS type,f.status::text AS status FROM auth.mfa_factors f JOIN candidate c ON c.subject=f.user_id
), counts AS MATERIALIZED (
 SELECT
 (SELECT ok FROM binding) AS binding_matches,
 (SELECT count(*) FROM candidate) AS candidate_auth_user_count,
 (SELECT count(*) FROM agency) AS target_agency_count,
 EXISTS(SELECT FROM candidate c JOIN identity.supabase_users l ON l.supabase_user_id=c.subject JOIN agency a ON a.created_by_user_id=l.user_id) AS candidate_is_test_founder,
 (SELECT count(*) FROM candidate c JOIN identity.supabase_users l ON l.supabase_user_id=c.subject JOIN tenancy.memberships m ON m.user_id=l.user_id AND m.state='active') AS candidate_active_membership_count,
 (SELECT count(*) FROM candidate c JOIN app_private.billing_admin_subjects s ON s.subject=c.subject) AS candidate_mapping_count,
 (SELECT count(*) FROM factors) AS factor_count,
 (SELECT count(*) FROM factors WHERE type='totp' AND status='verified') AS verified_totp_count,
 (SELECT count(*) FROM factors WHERE type='totp' AND status='unverified') AS unverified_totp_count,
 (SELECT count(*) FROM factors WHERE type<>'totp') AS other_factor_count
)
SELECT jsonb_build_object(
 'status','READONLY_MFA_STATE_REVIEW_REQUIRED',
 'checks',to_jsonb(n),
 'next_path',CASE
 WHEN NOT binding_matches OR candidate_auth_user_count<>1 OR target_agency_count<>1 OR candidate_is_test_founder OR candidate_active_membership_count<>0 OR candidate_mapping_count<>0 THEN 'STOP_IDENTITY_OR_AUTHORITY'
 WHEN factor_count<>1 OR other_factor_count<>0 THEN 'STOP_FACTOR_INVENTORY'
 WHEN unverified_totp_count=1 AND verified_totp_count=0 THEN 'VERIFY_EXISTING_UNVERIFIED_TOTP_AFTER_AUTHORIZATION'
 WHEN verified_totp_count=1 AND unverified_totp_count=0 THEN 'CHALLENGE_EXISTING_VERIFIED_TOTP_AFTER_AUTHORIZATION'
 ELSE 'STOP_FACTOR_STATE' END,
 'current_jwt_aal2_verified',false,
 'authorization_to_challenge_or_verify',false
) AS mfa_state FROM counts n;
ROLLBACK;
