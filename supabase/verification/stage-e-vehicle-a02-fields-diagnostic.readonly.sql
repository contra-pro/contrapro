-- Supabase Dev project gllsiklbvqpxzucvkehw. Read the one synthetic E2 A02 vehicle only.
-- No identifiers, creation-key values, routine bodies or other agencies' data are returned.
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
    NOT (row_security_active('tenancy.agencies'::regclass) OR row_security_active('tenancy.vehicles'::regclass)) AS full_row_visibility
), expected AS (
  SELECT jsonb_build_object('registration','E3-VEH-A02','make','Renault','model','Clio','model_year',2021,
    'mileage',36000,'category','economy','fuel_type','diesel','transmission','manual','rental_status','maintenance') AS fields
), named AS MATERIALIZED (
  SELECT a.id,a.state,a.created_by_user_id FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.matches AND b.full_row_visibility AND a.name='ContratPro E2 TEST 01'
), agency AS (
  SELECT id,created_by_user_id FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), target AS MATERIALIZED (
  SELECT v.state,v.version,v.created_at,v.updated_at,v.creation_key IS NOT NULL AS creation_key_present,
    v.created_by_user_id IS NOT NULL AND v.created_by_user_id=a.created_by_user_id AS created_by_founder,
    jsonb_build_object('registration',v.registration,'make',v.make,'model',v.model,'model_year',v.model_year,
      'mileage',v.mileage,'category',v.category,'fuel_type',v.fuel_type,'transmission',v.transmission,'rental_status',v.rental_status) AS fields
  FROM tenancy.vehicles v JOIN agency a ON a.id=v.agency_id WHERE v.registration_key='E3-VEH-A02'
), one_target AS (
  SELECT * FROM target WHERE (SELECT count(*) FROM target)=1
), sources(signature,expected_sha) AS (VALUES
  ('app_private.vehicle_payload(tenancy.vehicles)','0b4229672f9aa1f4d8490d77ee701fd598ef4be4eab1c1bb3b6e45a5475ae85d'),
  ('app_private.normalize_vehicle(jsonb)','c5a8119455f40c888af2ccfef505777ea059a2139c5d63e94c1e5fdc9a610672'),
  ('app_private.vehicle_guard()','f4591a156f7ccfa1b859c7f7eb2553951b8396a66132bd4547d4a8bee5d5a2d6'),
  ('public.contratpro_vehicle_create(uuid,uuid,jsonb)','a27ffaaa3562cde932f77adfb7876e8543caccbcb3fabed392a542955ce3a348')
), observed AS (
  SELECT s.signature,coalesce(encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=s.expected_sha
    AND NOT p.prosecdef AND p.proowner='postgres'::regrole
    AND replace(array_to_string(p.proconfig,','),' ','')='search_path=pg_catalog,pg_temp',false) AS matches
  FROM sources s LEFT JOIN pg_proc p ON p.oid=to_regprocedure(s.signature)
)
SELECT jsonb_build_object('status',CASE
    WHEN NOT b.matches OR NOT b.full_row_visibility OR (SELECT count(*) FROM agency)<>1 THEN 'E3_A02_DIAGNOSTIC_SCOPE_UNVERIFIED'
    WHEN (SELECT count(*) FROM target)<>1 THEN 'E3_A02_DIAGNOSTIC_VEHICLE_NOT_UNIQUE'
    ELSE 'E3_A02_FIELDS_DIAGNOSTIC_READ_ONLY' END,
  'sql_editor_binding_matches',b.matches,'full_e2_visibility',b.full_row_visibility,
  'matching_vehicle_count',(SELECT count(*) FROM target),
  'record_metadata',(SELECT jsonb_build_object('state',state,'version',version,'creation_key_present',creation_key_present,
    'created_by_founder',created_by_founder,'created_at_utc',created_at,'updated_at_utc',updated_at) FROM one_target),
  'field_comparison',(SELECT jsonb_object_agg(k.key,jsonb_build_object('expected',k.value,'observed',t.fields->k.key,
    'matches',(t.fields->k.key) IS NOT DISTINCT FROM k.value)) FROM one_target t CROSS JOIN jsonb_each(e.fields) k),
  'mismatched_fields',CASE WHEN t.fields IS NOT NULL THEN (
    SELECT coalesce(jsonb_agg(k.key ORDER BY k.key),'[]'::jsonb)
    FROM jsonb_each(e.fields) k WHERE (t.fields->k.key) IS DISTINCT FROM k.value) END,
  'known_routines',(SELECT jsonb_object_agg(signature,matches) FROM observed),
  'version_guard_active',EXISTS(SELECT FROM pg_trigger WHERE tgrelid='tenancy.vehicles'::regclass AND NOT tgisinternal
    AND tgname='vehicles_guard' AND tgfoid=to_regprocedure('app_private.vehicle_guard()')
    AND tgenabled IN ('O','A') AND (tgtype::integer & 23)=23)
) AS e3_vehicle_a02_fields_diagnostic
FROM binding b CROSS JOIN expected e LEFT JOIN one_target t ON true;

ROLLBACK;
