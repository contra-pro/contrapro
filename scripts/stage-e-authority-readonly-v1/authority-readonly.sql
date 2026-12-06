-- Supplemental authority metadata only; does not change the pinned V2 operator.
-- Owner must select project gllsiklbvqpxzucvkehw in SQL Editor.
-- Replace ONLY the marked NULL with the privately selected existing Auth UUID.
-- Never enter a password, token, e-mail, MFA secret or recovery code here.
-- MFA metadata contract: supabase/auth migrations/20221003041349_add_mfa_schema.up.sql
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
 SELECT i.subject FROM input i CROSS JOIN binding b WHERE b.ok AND i.subject IS NOT NULL
), named AS MATERIALIZED (
 SELECT id,created_by_user_id FROM tenancy.agencies
 WHERE name='ContratPro E2 TEST 01' AND state='active'
), target AS MATERIALIZED (
 SELECT * FROM named WHERE (SELECT count(*) FROM named)=1
), mappings AS MATERIALIZED (
 SELECT s.subject,a.state,u.id IS NOT NULL AS auth_exists
 FROM app_private.billing_admin_subjects s
 JOIN platform.admin_identities a ON a.id=s.admin_id
 LEFT JOIN auth.users u ON u.id=s.subject
), members AS MATERIALIZED (
 SELECT m.id FROM candidate c JOIN identity.supabase_users l ON l.supabase_user_id=c.subject
 JOIN tenancy.memberships m ON m.user_id=l.user_id AND m.state='active'
), factors AS MATERIALIZED (
 SELECT f.factor_type::text AS type,f.status::text AS status
 FROM auth.mfa_factors f JOIN candidate c ON c.subject=f.user_id
), counts AS MATERIALIZED (
 SELECT
  (SELECT count(*) FROM platform.admin_identities) AS platform_identities,
  (SELECT count(*) FROM platform.admin_identities a WHERE NOT EXISTS(SELECT FROM app_private.billing_admin_subjects s WHERE s.admin_id=a.id)) AS unmapped_platform_identities,
  (SELECT count(*) FROM mappings) AS all_mappings,
  (SELECT count(*) FROM mappings WHERE state='active') AS active_mappings,
  (SELECT count(*) FROM mappings WHERE state='active' AND NOT auth_exists) AS active_mappings_without_auth,
  (SELECT count(*) FROM mappings m JOIN candidate c ON c.subject=m.subject) AS candidate_mappings,
  (SELECT count(*) FROM mappings m JOIN candidate c ON c.subject=m.subject WHERE m.state='active' AND m.auth_exists) AS candidate_active_mappings,
  (SELECT count(*) FROM candidate c JOIN auth.users u ON u.id=c.subject) AS candidate_auth_users,
  (SELECT count(*) FROM members) AS candidate_active_memberships,
  (SELECT count(*) FROM factors) AS candidate_factors,
  (SELECT count(*) FROM factors WHERE type='totp' AND status='verified') AS candidate_verified_totp
)
SELECT jsonb_build_object(
 'status','AUTHORITY_METADATA_READONLY_REVIEW_REQUIRED',
 'binding_matches',(SELECT ok FROM binding),
 'candidate_selected',(SELECT count(*)=1 FROM candidate),
 'target_agency_count',(SELECT count(*) FROM named),
 'candidate_auth_user_count',n.candidate_auth_users,
 'platform_identity_count',n.platform_identities,
 'unmapped_platform_identity_count',n.unmapped_platform_identities,
 'all_mapping_count',n.all_mappings,
 'active_mapping_count',n.active_mappings,
 'active_mapping_without_auth_count',n.active_mappings_without_auth,
 'candidate_mapping_count',n.candidate_mappings,
 'candidate_active_mapping_count',n.candidate_active_mappings,
 'candidate_active_agency_membership_count',n.candidate_active_memberships,
 'candidate_is_test_founder',EXISTS(SELECT FROM candidate c JOIN identity.supabase_users l ON l.supabase_user_id=c.subject JOIN target t ON t.created_by_user_id=l.user_id),
 'candidate_factor_count',n.candidate_factors,
 'candidate_verified_totp_count',n.candidate_verified_totp,
 'candidate_pending_factor_count',(SELECT count(*) FROM factors WHERE status='unverified'),
 'current_jwt_aal2_verified',false,
 'authorization_to_bootstrap_or_provision',false
) AS authority_readiness
FROM counts n;
ROLLBACK;
