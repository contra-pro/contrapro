-- Existing dedicated development project gllsiklbvqpxzucvkehw. Run after the archive UI retest.
-- Return only the synthetic fixture labels, counts and status. No IDs or customer details.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH binding AS (
  SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
    AND current_setting('transaction_read_only')='on' AS ok,
    NOT (row_security_active('tenancy.agencies'::regclass) OR row_security_active('tenancy.clients'::regclass)
      OR row_security_active('app_private.client_creation_receipts'::regclass)) AS complete_read
), named AS MATERIALIZED (
  SELECT a.id,a.state,a.created_by_user_id FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.ok AND b.complete_read AND a.name='ContratPro E2 TEST 01'
), agency AS (
  SELECT id,created_by_user_id FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), fixtures(fixture,last_name,phone_digits,note_tag,expected_state,expected_version) AS (VALUES
  ('client01','acceptatione3client01','12025550123','srse3client01','active',NULL::integer),
  ('driver02','acceptatione3conducteur02','12025550124','srse3driver02','active',NULL::integer),
  ('archive03','acceptatione3archive03','12025550125','srse3archive03','archived',2)
), clients AS MATERIALIZED (
  SELECT c.id,c.agency_id,c.state,c.version,c.created_by_user_id,c.creation_key,a.created_by_user_id AS founder,
    regexp_replace(lower(c.last_name),'[^[:alnum:]]','','g') AS last_name,
    regexp_replace(c.phone,'[^0-9]','','g') AS phone_digits,
    regexp_replace(lower(c.notes),'[^[:alnum:]]','','g') AS note_tag
  FROM tenancy.clients c JOIN agency a ON a.id=c.agency_id
), matches AS (
  SELECT f.fixture,c.id,c.state,c.version,c.created_by_user_id=c.founder AS founder_owned,
    c.last_name=f.last_name AND c.phone_digits=f.phone_digits AND c.note_tag=f.note_tag AS identifiers_match,
    (SELECT count(*) FROM app_private.client_creation_receipts r WHERE r.agency_id=c.agency_id AND r.client_id=c.id
      AND r.creation_key=c.creation_key AND r.creator_user_id=c.created_by_user_id AND r.format_version=1
      AND octet_length(r.original_digest)=32) AS matching_receipts
  FROM fixtures f JOIN clients c ON c.last_name=f.last_name OR c.phone_digits=f.phone_digits OR c.note_tag=f.note_tag
), summary AS (
  SELECT f.fixture, count(m.id) AS candidates, count(*) FILTER(WHERE m.identifiers_match AND m.founder_owned) AS exact_matches,
    CASE WHEN count(m.id)=1 THEN min(m.state) END AS observed_state,
    CASE WHEN count(m.id)=1 THEN min(m.version) END AS observed_version,
    count(*) FILTER(WHERE m.identifiers_match AND m.founder_owned AND m.state=f.expected_state
      AND (f.expected_version IS NULL OR m.version=f.expected_version) AND m.matching_receipts=1) AS passed_rows,
    coalesce(sum(m.matching_receipts),0) AS matching_receipts
  FROM fixtures f LEFT JOIN matches m ON m.fixture=f.fixture GROUP BY f.fixture
), checks AS (
  SELECT b.ok AS sql_editor_binding_matches,b.complete_read AS full_e2_visibility,
    (SELECT count(*) FROM agency)=1 AS unique_active_agency,
    EXISTS(SELECT FROM supabase_migrations.schema_migrations WHERE version='20261206003200') AS archive_fix_recorded,
    (SELECT count(*) FROM clients WHERE state='active')=2 AS two_active,
    (SELECT count(*) FROM clients WHERE state='archived')=1 AS one_archived,
    (SELECT count(*) FROM clients)=3 AS three_clients,
    (SELECT count(DISTINCT id) FROM matches)=3 AS distinct_fixtures,
    (SELECT bool_and(candidates=1 AND exact_matches=1 AND passed_rows=1 AND matching_receipts=1) FROM summary) AS expected_fixtures_and_receipts
  FROM binding b
), verdict AS (
  SELECT to_jsonb(c) AS checks, NOT EXISTS(SELECT FROM jsonb_each(to_jsonb(c)) WHERE value IS DISTINCT FROM 'true'::jsonb) AS passed
  FROM checks c
)
SELECT jsonb_build_object('status',CASE WHEN passed THEN 'E3_CLIENT_TRIO_POSTCHECK_PASSED' ELSE 'E3_CLIENT_TRIO_REVIEW_REQUIRED' END,
  'passed',passed,'checks',checks,'fixtures',(SELECT jsonb_agg(to_jsonb(s) ORDER BY s.fixture) FROM summary s)) AS e3_client_trio_postcheck
FROM verdict;

ROLLBACK;
