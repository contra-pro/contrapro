-- Supabase Dev project gllsiklbvqpxzucvkehw. Run before the A02 archive test.
-- Returns counts, revision and booleans for the synthetic A02 record only.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH binding AS (
  SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
    AND current_setting('transaction_read_only')='on' AS matches,
    NOT (row_security_active('tenancy.agencies'::regclass) OR row_security_active('tenancy.vehicles'::regclass)) AS complete_read
), named AS MATERIALIZED (
  SELECT a.id,a.state,a.created_by_user_id FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.matches AND b.complete_read AND a.name='ContratPro E2 TEST 01'
), agency AS (
  SELECT id,created_by_user_id FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), target AS MATERIALIZED (
  SELECT v.state,v.version,v.creation_key IS NOT NULL AS creation_key_present,
    v.created_by_user_id=a.created_by_user_id AS created_by_founder,
    v.registration='E3-VEH-A02' AND v.make='Renault' AND v.model='Clio' AND v.model_year=2021
      AND v.mileage=36000 AND v.category='economy' AND v.fuel_type='diesel'
      AND v.transmission='manual' AND v.rental_status='maintenance' AS fixture_fields_match
  FROM tenancy.vehicles v JOIN agency a ON a.id=v.agency_id WHERE v.registration_key='E3-VEH-A02'
), unique_keys AS (
  SELECT coalesce(bool_or(c.convalidated AND i.indisvalid AND i.indisready AND NOT c.condeferrable
    AND pg_get_constraintdef(c.oid)='UNIQUE (agency_id, registration_key)'),false) AS unique_registration,
    coalesce(bool_or(c.convalidated AND i.indisvalid AND i.indisready AND NOT c.condeferrable
    AND pg_get_constraintdef(c.oid)='UNIQUE (agency_id, creation_key)'),false) AS unique_creation
  FROM pg_constraint c JOIN pg_index i ON i.indexrelid=c.conindid
  WHERE c.conrelid='tenancy.vehicles'::regclass AND c.contype='u'
), checks AS (
  SELECT b.matches AS sql_editor_binding_matches,b.complete_read AS full_e2_visibility,
    (SELECT count(*) FROM agency)=1 AS unique_active_agency,
    (SELECT count(*) FROM target)=1 AS unique_vehicle_all_states,
    (SELECT count(*) FROM target WHERE state='active')=1 AS active_vehicle,
    EXISTS(SELECT FROM target WHERE version=1) AS initial_version,
    EXISTS(SELECT FROM target WHERE creation_key_present AND created_by_founder) AS creation_binding_matches,
    EXISTS(SELECT FROM target WHERE fixture_fields_match) AS fixture_fields_match,
    k.unique_registration,k.unique_creation
  FROM binding b CROSS JOIN unique_keys k
), verdict AS (
  SELECT to_jsonb(c) AS checks, NOT EXISTS(SELECT FROM jsonb_each(to_jsonb(c)) WHERE value IS DISTINCT FROM 'true'::jsonb) AS passed
  FROM checks c
)
SELECT jsonb_build_object('status',CASE WHEN passed THEN 'E3_VEHICLE_A02_POSTCHECK_PASSED' ELSE 'E3_VEHICLE_A02_REVIEW_REQUIRED' END,
  'passed',passed,'checks',checks,'matching_vehicle_count',(SELECT count(*) FROM target),
  'matching_active_count',(SELECT count(*) FROM target WHERE state='active'),
  'matching_archived_count',(SELECT count(*) FROM target WHERE state='archived'),
  'observed_version',(SELECT min(version) FROM target HAVING count(*)=1)) AS e3_vehicle_a02_postcheck
FROM verdict;

ROLLBACK;
