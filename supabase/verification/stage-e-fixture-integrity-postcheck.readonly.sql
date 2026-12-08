-- Supabase Dev project gllsiklbvqpxzucvkehw. Run before introducing another E3 fixture.
-- A03 uses the campaign registration key E3-VEH-A03. Output contains only fixture aliases, counts and status.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH binding AS (
  SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
    AND current_setting('transaction_read_only')='on' AS matches,
    NOT (row_security_active('tenancy.agencies'::regclass) OR row_security_active('tenancy.clients'::regclass)
      OR row_security_active('tenancy.vehicles'::regclass)
      OR row_security_active('app_private.client_creation_receipts'::regclass)) AS complete_read
), named AS MATERIALIZED (
  SELECT a.id,a.state,a.created_by_user_id FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.matches AND b.complete_read AND a.name='ContratPro E2 TEST 01'
), agency AS (
  SELECT id,created_by_user_id FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), expected_clients(fixture,last_name,phone_digits,note_tag,expected_state,expected_version) AS (VALUES
  ('client01','acceptatione3client01','12025550123','srse3client01','active',3),
  ('driver02','acceptatione3conducteur02','12025550124','srse3driver02','active',2),
  ('archive03','acceptatione3archive03','12025550125','srse3archive03','archived',2)
), clients AS MATERIALIZED (
  SELECT c.id,c.agency_id,c.state,c.version,c.created_by_user_id,c.creation_key,a.created_by_user_id AS founder,
    regexp_replace(lower(c.last_name),'[^[:alnum:]]','','g') AS last_name,
    regexp_replace(c.phone,'[^0-9]','','g') AS phone_digits,
    regexp_replace(lower(c.notes),'[^[:alnum:]]','','g') AS note_tag
  FROM tenancy.clients c JOIN agency a ON a.id=c.agency_id
), client_matches AS (
  SELECT f.fixture,c.id,c.state,c.version,c.created_by_user_id=c.founder AND c.creation_key IS NOT NULL AS founder_bound,
    c.last_name=f.last_name AND c.phone_digits=f.phone_digits AND c.note_tag=f.note_tag AS identifiers_match,
    (SELECT count(*) FROM app_private.client_creation_receipts r WHERE r.agency_id=c.agency_id AND r.client_id=c.id
      AND r.creation_key=c.creation_key AND r.creator_user_id=c.created_by_user_id AND r.format_version=1
      AND octet_length(r.original_digest)=32) AS matching_receipts
  FROM expected_clients f JOIN clients c ON c.last_name=f.last_name OR c.phone_digits=f.phone_digits OR c.note_tag=f.note_tag
), client_summary AS (
  SELECT f.fixture,count(m.id) AS candidates,
    CASE WHEN count(m.id)=1 THEN min(m.state) END AS observed_state,
    CASE WHEN count(m.id)=1 THEN min(m.version) END AS observed_version,
    coalesce(sum(m.matching_receipts),0) AS matching_receipts,
    count(m.id)=1 AND count(*) FILTER(WHERE m.identifiers_match AND m.founder_bound AND m.state=f.expected_state
      AND m.version=f.expected_version AND m.matching_receipts=1)=1 AS matches
  FROM expected_clients f LEFT JOIN client_matches m ON m.fixture=f.fixture GROUP BY f.fixture
), expected_vehicles(fixture,registration_key,expected_state,expected_version,expected_fields) AS (VALUES
  ('a01','E3-VEH-A01','active',4,jsonb_build_object('registration','E3-VEH-A01','make','Dacia','model','Sandero',
    'model_year',2023,'mileage',24010,'category','compact','fuel_type','petrol','transmission','manual','rental_status','available')),
  ('a02','E3-VEH-A02','archived',2,jsonb_build_object('registration','E3-VEH-A02','make','Renault','model','clio',
    'model_year',2021,'mileage',36000,'category','economy','fuel_type','diesel','transmission','manual','rental_status','maintenance')),
  ('a03','E3-VEH-A03','active',1,NULL::jsonb)
), vehicle_matches AS MATERIALIZED (
  SELECT f.fixture,v.id,v.state,v.version,v.created_by_user_id=a.created_by_user_id AND v.creation_key IS NOT NULL AS founder_bound,
    f.expected_fields IS NULL OR f.expected_fields=jsonb_build_object('registration',v.registration,'make',v.make,'model',v.model,
      'model_year',v.model_year,'mileage',v.mileage,'category',v.category,'fuel_type',v.fuel_type,'transmission',v.transmission,
      'rental_status',v.rental_status) AS fixture_fields_match
  FROM agency a JOIN tenancy.vehicles v ON v.agency_id=a.id JOIN expected_vehicles f ON f.registration_key=v.registration_key
), vehicle_summary AS (
  SELECT f.fixture,count(m.id) AS candidates,
    CASE WHEN count(m.id)=1 THEN min(m.state) END AS observed_state,
    CASE WHEN count(m.id)=1 THEN min(m.version) END AS observed_version,
    f.expected_fields IS NOT NULL AS expected_business_fields_bound,
    count(m.id)=1 AND count(*) FILTER(WHERE m.founder_bound AND m.fixture_fields_match
      AND m.state=f.expected_state AND m.version=f.expected_version)=1 AS matches
  FROM expected_vehicles f LEFT JOIN vehicle_matches m ON m.fixture=f.fixture GROUP BY f.fixture,f.expected_fields
), vehicle_keys AS (
  SELECT coalesce(bool_or(c.convalidated AND i.indisvalid AND i.indisready AND NOT c.condeferrable
    AND pg_get_constraintdef(c.oid)='UNIQUE (agency_id, registration_key)'),false) AS unique_registration,
    coalesce(bool_or(c.convalidated AND i.indisvalid AND i.indisready AND NOT c.condeferrable
    AND pg_get_constraintdef(c.oid)='UNIQUE (agency_id, creation_key)'),false) AS unique_creation
  FROM pg_constraint c JOIN pg_index i ON i.indexrelid=c.conindid
  WHERE c.conrelid='tenancy.vehicles'::regclass AND c.contype='u'
), checks AS (
  SELECT b.matches AS sql_editor_binding_matches,b.complete_read AS full_e2_visibility,
    (SELECT count(*) FROM agency)=1 AS unique_active_agency,
    EXISTS(SELECT FROM supabase_migrations.schema_migrations WHERE version='20261206003200') AS client_archive_fix_recorded,
    (SELECT count(*)=3 AND count(*) FILTER(WHERE state='active')=2 AND count(*) FILTER(WHERE state='archived')=1 FROM clients) AS client_inventory_matches,
    (SELECT count(DISTINCT id)=3 FROM client_matches) AS distinct_client_fixtures,
    (SELECT bool_and(matches) FROM client_summary) AS expected_clients_and_receipts,
    (SELECT matches FROM vehicle_summary WHERE fixture='a01') AS a01_concurrency_preserved,
    (SELECT matches FROM vehicle_summary WHERE fixture='a02') AS a02_archived_and_preserved,
    (SELECT matches FROM vehicle_summary WHERE fixture='a03') AS a03_creation_persisted,
    k.unique_registration AS unique_vehicle_registration,k.unique_creation AS unique_vehicle_creation
  FROM binding b CROSS JOIN vehicle_keys k
), verdict AS (
  SELECT to_jsonb(c) AS checks,NOT EXISTS(SELECT FROM jsonb_each(to_jsonb(c)) WHERE value IS DISTINCT FROM 'true'::jsonb) AS passed
  FROM checks c
)
SELECT jsonb_build_object('status',CASE WHEN passed THEN 'E3_FIXTURE_INTEGRITY_POSTCHECK_PASSED' ELSE 'E3_FIXTURE_INTEGRITY_REVIEW_REQUIRED' END,
  'passed',passed,'checks',checks,'clients',(SELECT jsonb_agg(to_jsonb(s) ORDER BY s.fixture) FROM client_summary s),
  'vehicles',(SELECT jsonb_agg(to_jsonb(s) ORDER BY s.fixture) FROM vehicle_summary s)) AS e3_fixture_integrity_postcheck
FROM verdict;

ROLLBACK;
