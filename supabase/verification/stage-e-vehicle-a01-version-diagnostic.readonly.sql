-- Existing Supabase Dev project gllsiklbvqpxzucvkehw. Inspect only the synthetic E2 vehicle.
-- Read-only. Never return identifiers, creation keys, raw audit metadata or function bodies.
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
    NOT (row_security_active('tenancy.agencies'::regclass) OR row_security_active('tenancy.vehicles'::regclass)) AS full_row_visibility,
    NOT (row_security_active('tenancy.audit_events'::regclass) OR row_security_active('tenancy.memberships'::regclass)) AS full_audit_visibility
), expected AS (
  SELECT jsonb_build_object('registration','E3-VEH-A01','make','Dacia','model','Sandero','model_year',2023,
    'mileage',24000,'category','compact','fuel_type','petrol','transmission','manual','rental_status','available') AS fields
), named AS MATERIALIZED (
  SELECT a.id,a.state,a.created_by_user_id FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.matches AND b.full_row_visibility AND a.name='ContratPro E2 TEST 01'
), agency AS (
  SELECT id,created_by_user_id FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), target AS MATERIALIZED (
  SELECT v.id,v.agency_id,v.creation_key,v.state,v.version,v.created_at,v.updated_at,a.created_by_user_id AS founder,
    v.created_by_user_id IS NOT NULL AND v.created_by_user_id=a.created_by_user_id AS created_by_founder,
    jsonb_build_object('registration',v.registration,'make',v.make,'model',v.model,'model_year',v.model_year,
      'mileage',v.mileage,'category',v.category,'fuel_type',v.fuel_type,'transmission',v.transmission,'rental_status',v.rental_status) AS fields
  FROM tenancy.vehicles v JOIN agency a ON a.id=v.agency_id WHERE v.registration_key='E3-VEH-A01'
), one_target AS (
  SELECT * FROM target WHERE (SELECT count(*) FROM target)=1
), sources(signature,expected_sha) AS (VALUES
  ('app_private.vehicle_guard()','f4591a156f7ccfa1b859c7f7eb2553951b8396a66132bd4547d4a8bee5d5a2d6'),
  ('public.contratpro_vehicle_create(uuid,uuid,jsonb)','a27ffaaa3562cde932f77adfb7876e8543caccbcb3fabed392a542955ce3a348'),
  ('public.contratpro_vehicle_update(uuid,uuid,integer,jsonb)','11d3e9a407d1868738518e909f8149e05425cb811c255db330e12dec076ec75a'),
  ('public.contratpro_vehicle_archive(uuid,uuid,integer)','6c1c5abd76c8d6b50cff324a8491ba169f35c459658cd802a81f865fcc1943dd')
), observed AS (
  SELECT s.signature,coalesce(encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex')=s.expected_sha
    AND NOT p.prosecdef AND p.proowner='postgres'::regrole AND replace(array_to_string(p.proconfig,','),' ','')='search_path=pg_catalog,pg_temp',false) AS matches
  FROM sources s LEFT JOIN pg_proc p ON p.oid=to_regprocedure(s.signature)
), triggers AS (
  SELECT tgname,tgfoid,tgenabled,tgtype FROM pg_trigger WHERE tgrelid='tenancy.vehicles'::regclass AND NOT tgisinternal
), receipts AS (
  SELECT count(*) AS matching_named_relations FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname IN ('app_private','tenancy') AND c.relkind IN ('r','p')
    AND c.relname LIKE '%vehicle%receipt%'
), traces AS (
  SELECT e.action,e.created_at,coalesce(m.user_id=t.founder,false) AS actor_is_founder,
    e.request_id=t.creation_key AS matches_creation_key
  FROM one_target t JOIN tenancy.audit_events e ON e.agency_id=t.agency_id CROSS JOIN binding b
    LEFT JOIN tenancy.memberships m ON m.agency_id=e.agency_id AND m.id=e.actor_membership_id
  WHERE b.full_audit_visibility AND e.created_at>=t.created_at AND e.created_at<=statement_timestamp() AND (
    e.metadata->>'vehicle_id'=t.id::text OR e.metadata->>'vehicleId'=t.id::text
    OR (e.action ~ '^vehicles?[._-]' AND (e.request_id=t.creation_key OR e.metadata->>'resource_id'=t.id::text OR e.metadata->>'resourceId'=t.id::text))
  )
  ORDER BY e.created_at DESC,e.id DESC LIMIT 21
), result AS (
  SELECT jsonb_build_object('status',CASE
      WHEN NOT b.matches OR NOT b.full_row_visibility OR (SELECT count(*) FROM agency)<>1 THEN 'E3_A01_DIAGNOSTIC_SCOPE_UNVERIFIED'
      WHEN (SELECT count(*) FROM target)<>1 THEN 'E3_A01_DIAGNOSTIC_VEHICLE_NOT_UNIQUE'
      ELSE 'E3_A01_DIAGNOSTIC_READ_ONLY' END,
    'sql_editor_binding_matches',b.matches,'full_row_visibility',b.full_row_visibility,'full_audit_visibility',b.full_audit_visibility,
    'matching_vehicle_count',(SELECT count(*) FROM target),
    'expected_creation',e.fields||jsonb_build_object('state','active','version',1),
    'current_row',(SELECT fields||jsonb_build_object('state',state,'version',version,'created_at',created_at,'last_updated_at',updated_at)
      FROM one_target),
    'original_check_components',(SELECT jsonb_build_object('active',t.state='active','initial_version',t.version=1,
      'creation_key_present',t.creation_key IS NOT NULL,'created_by_founder',t.created_by_founder,'all_initial_fields_match',t.fields=e.fields,
      'fields_match',(SELECT jsonb_object_agg(k.key,t.fields->k.key=k.value) FROM jsonb_each(e.fields) k)) FROM one_target t),
    'creation_evidence',jsonb_build_object('separate_vehicle_receipt_tables_found',(SELECT matching_named_relations FROM receipts),
      'uses_row_creation_key_and_creator',true,'original_field_snapshot_available_in_known_vehicle_contract',false),
    'known_routines',(SELECT jsonb_object_agg(signature,matches) FROM observed),
    'active_trigger_names',(SELECT coalesce(jsonb_agg(tgname ORDER BY tgname),'[]'::jsonb) FROM triggers WHERE tgenabled IN ('O','A')),
    'version_guard_active',EXISTS(SELECT FROM triggers WHERE tgname='vehicles_guard' AND tgfoid=to_regprocedure('app_private.vehicle_guard()')
      AND tgenabled IN ('O','A') AND (tgtype::integer & 23)=23),
    'scoped_audit_events',(SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.created_at DESC),'[]'::jsonb)
      FROM (SELECT * FROM traces ORDER BY created_at DESC LIMIT 20) a),
    'scoped_audit_events_truncated',(SELECT count(*) FROM traces)>20) AS e3_vehicle_a01_version_diagnostic
  FROM binding b CROSS JOIN expected e
)
SELECT e3_vehicle_a01_version_diagnostic FROM result;

ROLLBACK;
