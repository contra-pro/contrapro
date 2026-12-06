-- Owner-operated additive setup for ContratPro E2 TEST 01 only; current 0029/Email OTP policy.
-- Run only after the current read-only precheck is ready. Never replay after an ambiguous result.
-- Source lineage: immutable scripts/stage-e-hybrid-v1/founder.bootstrap.sql.
BEGIN;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
SET LOCAL contratpro_operator.confirmation='E-APPROVED-ADDITIVE-TEST-AGENCY-ROLE-ONLY';
DO $bootstrap$
DECLARE aid uuid;mid uuid;uid uuid;rid uuid:='e1000000-0000-4000-8000-000000000001';n integer;
 auth_before text;other_roles_before text;
BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')<>'170011'
 OR current_setting('contratpro_operator.confirmation',true) IS DISTINCT FROM 'E-APPROVED-ADDITIVE-TEST-AGENCY-ROLE-ONLY'
 THEN RAISE EXCEPTION 'Operator binding/approval missing';END IF;
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version)
 IS DISTINCT FROM ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900']::text[]
 THEN RAISE EXCEPTION 'Expected exact current history 0000 through 0029';END IF;
 IF (SELECT count(*) FROM app_private.billing_admin_subjects)<>1 OR (SELECT count(*) FROM platform.admin_identities)<>1
 OR NOT EXISTS(SELECT FROM app_private.billing_admin_subjects m
 JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active'
 JOIN app_private.platform_email_sessions p ON p.subject=m.subject
 JOIN auth.sessions s ON s.id=p.final_session AND s.user_id=p.subject
 JOIN auth.users u ON u.id=p.subject
 WHERE app_private.platform_email_eligible(m.subject) AND p.state='verified'
 AND p.proof_expires_at>clock_timestamp() AND (s.not_after IS NULL OR s.not_after>clock_timestamp())
 AND p.email_binding=encode(sha256(convert_to(lower(u.email),'UTF8')),'hex'))
 THEN RAISE EXCEPTION 'Existing independent Admin and fresh real Email OTP proof required';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('contratpro-e-test-founder-role',0));
 SELECT count(*) INTO n FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active';
 IF n<>1 THEN RAISE EXCEPTION 'Unique active synthetic agency required';END IF;
 SELECT id,created_by_user_id INTO STRICT aid,uid FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active' FOR UPDATE;
 IF NOT EXISTS(SELECT FROM identity.users WHERE id=uid AND state='active')
 OR (SELECT count(*) FROM identity.supabase_users WHERE user_id=uid)<>1
 THEN RAISE EXCEPTION 'Active mapped canonical creator required';END IF;
 SELECT id INTO STRICT mid FROM tenancy.memberships WHERE agency_id=aid AND user_id=uid AND state='active' FOR UPDATE;
 IF (SELECT count(*) FROM tenancy.memberships WHERE agency_id=aid)<>1 THEN RAISE EXCEPTION 'Single-membership checkpoint drift';END IF;
 IF (SELECT count(*) FROM tenancy.membership_roles WHERE agency_id=aid AND membership_id=mid)<>1
 OR NOT EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id
 JOIN tenancy.role_permissions p ON p.agency_id=r.agency_id AND p.role_id=r.id AND p.permission_key='agency.manage'
 WHERE mr.agency_id=aid AND mr.membership_id=mid AND r.key='owner')
 THEN RAISE EXCEPTION 'Sole owner/manage checkpoint drift';END IF;
 IF EXISTS(SELECT FROM app_private.billing_subscriptions WHERE agency_id=aid)
 OR EXISTS(SELECT FROM app_private.billing_trial_history WHERE agency_id=aid)
 OR EXISTS(SELECT FROM tenancy.roles WHERE id=rid OR (agency_id=aid AND key='dev_acceptance_operator_v1'))
 THEN RAISE EXCEPTION 'Already initialized or drift; inspect, never replay';END IF;
 IF (SELECT count(*) FROM tenancy.permissions WHERE key=ANY(ARRAY['billing.view','billing.manage','contracts.deliver','sheets.view','sheets.manage']))<>5
 THEN RAISE EXCEPTION 'Required permission keys missing';END IF;
 SELECT md5(COALESCE(string_agg(id::text,',' ORDER BY id),'')) INTO auth_before FROM auth.users;
 SELECT md5(COALESCE(string_agg(to_jsonb(m)::text,',' ORDER BY m.agency_id,m.membership_id,m.role_id),'')) INTO other_roles_before FROM tenancy.membership_roles m WHERE m.agency_id<>aid;
 INSERT INTO tenancy.roles(id,agency_id,key,name) VALUES(rid,aid,'dev_acceptance_operator_v1','Opérateur acceptation TEST UNIQUEMENT');
 INSERT INTO tenancy.role_permissions(agency_id,role_id,permission_key)
 SELECT aid,rid,k FROM unnest(ARRAY['billing.view','billing.manage','contracts.deliver','sheets.view','sheets.manage']) k;
 INSERT INTO tenancy.membership_roles(agency_id,membership_id,role_id) VALUES(aid,mid,rid);
 IF (SELECT count(*) FROM tenancy.role_permissions WHERE agency_id=aid AND role_id=rid)<>5
 OR (SELECT count(*) FROM tenancy.membership_roles WHERE agency_id=aid AND membership_id=mid)<>2
 OR NOT EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id WHERE mr.agency_id=aid AND mr.membership_id=mid AND r.key='owner')
 THEN RAISE EXCEPTION 'Tenant role postcondition failed';END IF;
 IF auth_before IS DISTINCT FROM (SELECT md5(COALESCE(string_agg(id::text,',' ORDER BY id),'')) FROM auth.users)
 OR other_roles_before IS DISTINCT FROM (SELECT md5(COALESCE(string_agg(to_jsonb(m)::text,',' ORDER BY m.agency_id,m.membership_id,m.role_id),'')) FROM tenancy.membership_roles m WHERE m.agency_id<>aid)
 THEN RAISE EXCEPTION 'Preservation check failed';END IF;
END $bootstrap$;
SELECT jsonb_build_object('status','FOUNDER_ADDITIVE_TRANSACTION_CHECKED_INDEPENDENT_POSTCHECK_REQUIRED') AS result;
COMMIT;
