-- Independent after-mutation check. No state from the SQL Editor's prior request is reused.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
WITH named AS MATERIALIZED (
 SELECT id,created_by_user_id FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active'
), member AS MATERIALIZED (
 SELECT m.id,m.agency_id FROM tenancy.memberships m JOIN named a ON a.id=m.agency_id AND a.created_by_user_id=m.user_id
 JOIN identity.users u ON u.id=m.user_id AND u.state='active'
 WHERE m.state='active' AND (SELECT count(*) FROM named)=1 AND (SELECT count(*) FROM identity.supabase_users l WHERE l.user_id=u.id)=1
), custom AS MATERIALIZED (
 SELECT r.id,r.agency_id FROM tenancy.roles r JOIN member m ON m.agency_id=r.agency_id
 WHERE r.id='e1000000-0000-4000-8000-000000000001'::uuid AND r.key='dev_acceptance_operator_v1'
), checks AS MATERIALIZED (
 SELECT
 current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
 AND current_setting('server_version_num')='170011' AND current_setting('transaction_read_only')='on' AS binding_matches,
 ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version)=
 ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900']::text[] AS history_exact_0000_0029,
 (SELECT count(*) FROM member)=1 AND (SELECT count(*) FROM custom)=1 AS target_resolved,
 (SELECT count(*) FROM tenancy.memberships WHERE agency_id IN(SELECT agency_id FROM member))=1 AS sole_membership,
 (SELECT count(*) FROM tenancy.membership_roles WHERE agency_id IN(SELECT agency_id FROM member) AND membership_id IN(SELECT id FROM member))=2 AS exactly_owner_and_additive_role,
 EXISTS(SELECT FROM member m JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id
 JOIN tenancy.roles r ON r.id=mr.role_id AND r.agency_id=mr.agency_id
 JOIN tenancy.role_permissions p ON p.role_id=r.id AND p.agency_id=r.agency_id
 WHERE r.key='owner' AND p.permission_key='agency.manage') AS owner_manage_preserved,
 (SELECT array_agg(p.permission_key::text ORDER BY p.permission_key) FROM custom r
 JOIN tenancy.role_permissions p ON p.agency_id=r.agency_id AND p.role_id=r.id)
 =ARRAY['billing.manage','billing.view','contracts.deliver','sheets.manage','sheets.view'] AS exact_additive_permissions,
 (SELECT count(*) FROM custom r JOIN tenancy.membership_roles mr ON mr.agency_id=r.agency_id AND mr.role_id=r.id)=1
 AND EXISTS(SELECT FROM custom r JOIN tenancy.membership_roles mr ON mr.agency_id=r.agency_id AND mr.role_id=r.id
 JOIN member m ON m.id=mr.membership_id AND m.agency_id=mr.agency_id) AS founder_only_assignment,
 NOT EXISTS(SELECT FROM app_private.billing_subscriptions WHERE agency_id IN(SELECT agency_id FROM member))
 AND NOT EXISTS(SELECT FROM app_private.billing_trial_history WHERE agency_id IN(SELECT agency_id FROM member)) AS no_subscription_or_trial
)
SELECT jsonb_build_object('status','CURRENT_FOUNDER_POSTCHECK_REVIEW_REQUIRED','checks',to_jsonb(c),
 'passed',binding_matches AND history_exact_0000_0029 AND target_resolved AND sole_membership
 AND exactly_owner_and_additive_role AND owner_manage_preserved AND exact_additive_permissions AND founder_only_assignment AND no_subscription_or_trial,
 'jwt_rls_acceptance','NOT_ESTABLISHED_BY_SQL_ADMIN_METADATA') AS founder_postcheck FROM checks c;
ROLLBACK;
