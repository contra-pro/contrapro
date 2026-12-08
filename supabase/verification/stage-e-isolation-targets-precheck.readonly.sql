-- Execute only in the SQL Editor of Dev project gllsiklbvqpxzucvkehw.
-- Availability metadata only: no mutation and no end-user RLS acceptance.
-- No client/vehicle state filter: includes archived records.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH scope AS (
  SELECT a.id, a.name, a.state FROM tenancy.agencies a
  WHERE a.name IN ('ContratPro E2 TEST 01', 'fhjklm')
    AND current_database() = 'postgres'
    AND current_user = 'postgres' AND session_user = 'postgres'
    AND current_setting('transaction_read_only') = 'on'
    AND NOT (row_security_active('tenancy.agencies'::regclass)
      OR row_security_active('tenancy.clients'::regclass)
      OR row_security_active('tenancy.vehicles'::regclass))
)
SELECT
  (SELECT count(*) = 2 AND count(DISTINCT name) = 2
    AND bool_and(state = 'active') FROM scope) AS scope_verified,
  (SELECT count(*) FROM tenancy.clients c JOIN scope a ON a.id = c.agency_id
    WHERE a.name = 'fhjklm' AND (lower(c.last_name) = 'e3 iso b client 01'
      OR regexp_replace(c.phone, '[^0-9]', '', 'g') = '12025550127'
      OR c.notes = 'SRS-E3-ISO-B-CLIENT-01')) AS client_b_matches,
  (SELECT count(*) FROM tenancy.vehicles v JOIN scope a ON a.id = v.agency_id
    WHERE a.name = 'ContratPro E2 TEST 01'
      AND v.registration_key = 'E3-VEH-A04') AS a04_matches;

ROLLBACK;
