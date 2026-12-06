-- MUTATING PROPOSAL ONLY: NOT a migration and NOT authorized for execution.
-- Separate owner approval + private operator bound to the exact project/route required.
-- No SQL-role GRANT, no owner-role alteration, no new membership/Auth identity.
-- The operator confirmation GUC below is a human interlock, NOT authentication/project proof.
-- The private operator must set it on its dedicated connection only AFTER explicit approval.
BEGIN;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
DO $bootstrap$
DECLARE aid uuid;mid uuid;uid uuid;rid uuid:='e1000000-0000-4000-8000-000000000001';n integer;
BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
  OR current_setting('contratpro_operator.confirmation',true) IS DISTINCT FROM 'E-APPROVED-ADDITIVE-TEST-AGENCY-ROLE-ONLY'
 THEN RAISE EXCEPTION 'Operator binding/approval missing; stop without retry';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('contratpro-e-test-founder-role',0));
 SELECT count(*) INTO n FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active';
 IF n<>1 THEN RAISE EXCEPTION 'Unique active synthetic agency required';END IF;
 SELECT id,created_by_user_id INTO STRICT aid,uid FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active' FOR UPDATE;
 IF NOT EXISTS(SELECT FROM identity.users WHERE id=uid AND state='active') THEN RAISE EXCEPTION 'Active canonical creator required';END IF;
 SELECT m.id INTO STRICT mid FROM tenancy.memberships m WHERE m.agency_id=aid AND m.user_id=uid AND m.state='active' FOR UPDATE;
 IF (SELECT count(*) FROM tenancy.memberships WHERE agency_id=aid)<>1 THEN RAISE EXCEPTION 'Expected single-membership checkpoint drift';END IF;
 IF (SELECT count(*) FROM tenancy.membership_roles WHERE agency_id=aid AND membership_id=mid)<>1
  OR NOT EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id
   JOIN tenancy.role_permissions p ON p.agency_id=r.agency_id AND p.role_id=r.id AND p.permission_key='agency.manage'
   WHERE mr.agency_id=aid AND mr.membership_id=mid AND r.key='owner')
 THEN RAISE EXCEPTION 'Expected sole owner/manage checkpoint drift';END IF;
 IF EXISTS(SELECT FROM app_private.billing_subscriptions WHERE agency_id=aid)
  OR EXISTS(SELECT FROM tenancy.roles WHERE id=rid OR (agency_id=aid AND key='dev_acceptance_operator_v1'))
 THEN RAISE EXCEPTION 'Already initialized or drift; do not replay';END IF;
 IF (SELECT count(*) FROM tenancy.permissions WHERE key=ANY(ARRAY['billing.view','billing.manage','contracts.deliver','sheets.view','sheets.manage']))<>5
 THEN RAISE EXCEPTION 'Required existing permission keys missing';END IF;
 INSERT INTO tenancy.roles(id,agency_id,key,name) VALUES(rid,aid,'dev_acceptance_operator_v1','Opérateur acceptation TEST UNIQUEMENT');
 INSERT INTO tenancy.role_permissions(agency_id,role_id,permission_key)
 SELECT aid,rid,k FROM unnest(ARRAY['billing.view','billing.manage','contracts.deliver','sheets.view','sheets.manage']) k;
 INSERT INTO tenancy.membership_roles(agency_id,membership_id,role_id) VALUES(aid,mid,rid);
 IF (SELECT count(*) FROM tenancy.role_permissions WHERE agency_id=aid AND role_id=rid)<>5
  OR (SELECT count(*) FROM tenancy.membership_roles WHERE agency_id=aid AND membership_id=mid)<>2
  OR NOT EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id
    WHERE mr.agency_id=aid AND mr.membership_id=mid AND r.key='owner')
 THEN RAISE EXCEPTION 'Postcondition failed';END IF;
END $bootstrap$;
SELECT 'ADDITIVE_TEST_AGENCY_ROLE_PREPARED_CHECKPOINT' AS status;
COMMIT;
