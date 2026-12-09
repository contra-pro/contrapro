-- Unbound public template. Substitute ONLY in a private, ignored local copy.
-- Bind the exact authorized synthetic rental and expected post-transition state.
-- For a refusal: expected version/state are the BEFORE values; require equal
-- rental/document fingerprints and compare the installation-query aggregates too.
-- For an admission: expected version is BEFORE+1 and state is the approved target.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
WITH binding AS (
  SELECT '__E4_AGENCY_UUID__'::uuid AS agency_id,'__E4_RENTAL_UUID__'::uuid AS rental_id,
    '__EXPECTED_VERSION__'::integer AS expected_version,'__EXPECTED_STATE__'::text AS expected_state
), target AS (
  SELECT r.*,s.time_zone FROM binding b JOIN tenancy.rental_contracts r ON r.agency_id=b.agency_id AND r.id=b.rental_id
    JOIN tenancy.agency_settings s ON s.agency_id=r.agency_id
), roles AS (
  SELECT 'primary' AS role,t.client_id AS client_id FROM target t
  UNION ALL SELECT 'secondary',d.secondary_client_id FROM target t JOIN app_private.rental_drivers d ON d.agency_id=t.agency_id AND d.contract_id=t.id
    WHERE d.secondary_client_id IS NOT NULL
), drivers AS (
  SELECT r.role,
    c.id IS NOT NULL AND c.state='active' AND nullif(btrim(c.licence_number),'') IS NOT NULL
      AND c.licence_issue_date IS NOT NULL AND c.licence_expiry_date IS NOT NULL
      AND isfinite(c.licence_issue_date) AND isfinite(c.licence_expiry_date)
      AND c.licence_issue_date<=c.licence_expiry_date AS complete,
    ((c.licence_expiry_date+1)::timestamp AT TIME ZONE t.time_zone)>clock_timestamp() AS not_expired,
    t.starts_at>=(c.licence_issue_date::timestamp AT TIME ZONE t.time_zone)
      AND t.ends_at<=((c.licence_expiry_date+1)::timestamp AT TIME ZONE t.time_zone) AS covers_period
  FROM roles r CROSS JOIN target t LEFT JOIN tenancy.clients c ON c.agency_id=t.agency_id AND c.id=r.client_id
)
SELECT jsonb_build_object(
  'status','E4_DRIVER_TRANSITION_READBACK',
  'binding_ready',current_user='postgres' AND session_user='postgres' AND current_database()='postgres'
     AND current_setting('transaction_read_only')='on' AND NOT row_security_active('tenancy.rental_contracts'::regclass),
  'exact_one_rental',(SELECT count(*)=1 FROM target),
  'expected_state_version',(SELECT count(*)=1 AND bool_and(t.version=b.expected_version AND t.state=b.expected_state) FROM target t CROSS JOIN binding b),
  'observed_version',(SELECT version FROM target),'observed_state',(SELECT state FROM target),
  'driver_checks',(SELECT jsonb_object_agg(role,jsonb_build_object('complete',complete,'not_expired',not_expired,'covers_period',covers_period)) FROM drivers),
  'rental_sha256',(SELECT encode(sha256(convert_to(to_jsonb(t)::text,'UTF8')),'hex') FROM target t),
  'documents_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(v) ORDER BY version),'[]')::text,'UTF8')),'hex')
    FROM app_private.rental_document_versions v JOIN binding b ON b.agency_id=v.agency_id AND b.rental_id=v.contract_id)
) AS e4_driver_transition;
ROLLBACK;
