-- Select project gllsiklbvqpxzucvkehw in Dashboard; SQL postgres alone cannot prove its project ref.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
WITH named AS MATERIALIZED (
 SELECT id,created_by_user_id FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active'
), target AS MATERIALIZED (
 SELECT * FROM named WHERE (SELECT count(*) FROM named)=1
), member AS MATERIALIZED (
 SELECT m.id,m.agency_id FROM tenancy.memberships m JOIN target a ON a.id=m.agency_id AND a.created_by_user_id=m.user_id
 JOIN identity.users u ON u.id=m.user_id AND u.state='active'
 WHERE m.state='active' AND (SELECT count(*) FROM identity.supabase_users l WHERE l.user_id=u.id)=1
), checks AS (
 SELECT
 current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
 AND current_setting('server_version_num')='170011' AND current_setting('transaction_read_only')='on' AS binding_matches,
 (SELECT array_agg(version::text ORDER BY version) FROM supabase_migrations.schema_migrations)=ARRAY(SELECT lpad(i::text,4,'0') FROM generate_series(0,28) i) AS history_exact_0000_0028,
 (SELECT count(*) FROM named)=1 AND (SELECT count(*) FROM member)=1 AS target_resolved,
 (SELECT count(*) FROM tenancy.memberships m JOIN target a ON m.agency_id=a.id)=1 AS sole_membership,
 (SELECT count(*) FROM member m JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id)=1 AS sole_owner_role,
 EXISTS(SELECT FROM member m JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id JOIN tenancy.roles r ON r.id=mr.role_id AND r.agency_id=mr.agency_id JOIN tenancy.role_permissions p ON p.role_id=r.id AND p.agency_id=r.agency_id WHERE r.key='owner' AND p.permission_key='agency.manage') AS owner_manage_preserved,
 NOT EXISTS(SELECT FROM app_private.billing_subscriptions s JOIN target a ON a.id=s.agency_id) AS no_subscription,
 NOT EXISTS(SELECT FROM tenancy.roles r WHERE r.id='e1000000-0000-4000-8000-000000000001'::uuid OR (r.agency_id IN(SELECT id FROM target) AND r.key='dev_acceptance_operator_v1')) AS additive_role_absent,
 (SELECT count(*) FROM tenancy.permissions WHERE key=ANY(ARRAY['billing.view','billing.manage','contracts.deliver','sheets.view','sheets.manage']))=5 AS permission_keys_present
)
SELECT jsonb_build_object('status','FOUNDER_PRECHECK_REVIEW_REQUIRED','checks',to_jsonb(c),
 'ready',binding_matches AND history_exact_0000_0028 AND target_resolved AND sole_membership AND sole_owner_role AND owner_manage_preserved AND no_subscription AND additive_role_absent AND permission_keys_present) AS founder_precheck FROM checks c;
ROLLBACK;
