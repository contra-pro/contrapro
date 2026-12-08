-- SQL Editor: Dev project gllsiklbvqpxzucvkehw only.
-- Incident reconciliation, no creation/replay. All states, including archived.
-- Default output contains no IDs or creation-key values.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;
SET LOCAL timezone = 'UTC';

WITH binding AS (
  SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
    AND current_setting('transaction_read_only')='on' AS matches,
    NOT (row_security_active('tenancy.agencies'::regclass)
      OR row_security_active('tenancy.vehicles'::regclass)) AS full_visibility
), named AS MATERIALIZED (
  SELECT a.id,a.state,a.created_by_user_id FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.matches AND b.full_visibility AND a.name='ContratPro E2 TEST 01'
), agency AS (
  SELECT id,created_by_user_id FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), target AS MATERIALIZED (
  SELECT v.state,v.version,v.created_at,v.updated_at,v.creation_key IS NOT NULL AS creation_key_present,
    v.created_by_user_id IS NOT NULL AND v.created_by_user_id=a.created_by_user_id AS created_by_founder,
    jsonb_build_object('registration',v.registration,'make',v.make,'model',v.model,'year',v.model_year::text,
      'mileage',v.mileage::text,'category',v.category,'fuelType',v.fuel_type,
      'transmission',v.transmission,'rentalStatus',v.rental_status) AS fields
  FROM tenancy.vehicles v JOIN agency a ON a.id=v.agency_id
  WHERE v.registration_key='E3-VEH-A04' OR upper(btrim(v.registration))='E3-VEH-A04'
), expected AS (
  SELECT jsonb_build_object('registration','E3-VEH-A04','make','Renault','model','Clio','year','2021',
    'mileage','31000','category','economy','fuelType','diesel','transmission','manual','rentalStatus','available') AS fields
), one_target AS (
  SELECT * FROM target WHERE (SELECT count(*) FROM target)=1
)
SELECT jsonb_build_object('status',CASE
    WHEN NOT b.matches OR NOT b.full_visibility OR (SELECT count(*) FROM agency)<>1
      THEN 'E3_A04_INCIDENT_SCOPE_UNVERIFIED'
    WHEN (SELECT count(*) FROM target)=0 THEN 'E3_A04_NOT_PERSISTED_ALL_STATES'
    WHEN (SELECT count(*) FROM target)=1 THEN 'E3_A04_FOUND_RECONCILE_NO_REPLAY'
    ELSE 'E3_A04_MULTIPLE_TARGETS_STOP' END,
  'sql_editor_binding_matches',b.matches,'full_e2_visibility',b.full_visibility,
  'matching_named_agency_count',(SELECT count(*) FROM named),
  'unique_active_agency',(SELECT count(*) FROM agency)=1,
  'matching_vehicle_count',(SELECT count(*) FROM target),
  'matching_active_count',(SELECT count(*) FROM target WHERE state='active'),
  'matching_archived_count',(SELECT count(*) FROM target WHERE state='archived'),
  'record_metadata',(SELECT jsonb_build_object('state',state,'version',version,
    'creation_key_present',creation_key_present,'created_by_founder',created_by_founder,
    'created_at_utc',created_at,'updated_at_utc',updated_at) FROM one_target),
  'mismatched_fields',(SELECT coalesce(jsonb_agg(k.key ORDER BY k.key),'[]'::jsonb)
    FROM one_target t CROSS JOIN expected e CROSS JOIN LATERAL jsonb_each(e.fields) k
    WHERE t.fields->k.key IS DISTINCT FROM k.value)
) AS e3_vehicle_a04_incident
FROM binding b;

ROLLBACK;
