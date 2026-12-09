-- Public UNBOUND template. Bind only an authorized synthetic rental in a private
-- ignored copy. Require expected version/state and compare before/after hashes.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
WITH binding AS(SELECT '__E4_AGENCY_UUID__'::uuid agency_id,'__E4_RENTAL_UUID__'::uuid rental_id,
 '__EXPECTED_VERSION__'::integer expected_version,'__EXPECTED_STATE__'::text expected_state),target AS(
 SELECT r.* FROM tenancy.rental_contracts r JOIN binding b ON b.agency_id=r.agency_id AND b.rental_id=r.id
), rows AS(SELECT i.* FROM app_private.rental_inspections i JOIN binding b ON b.agency_id=i.agency_id AND b.rental_id=i.rental_id), checks AS(
 SELECT jsonb_build_object(
 'operator_binding',current_user='postgres' AND session_user='postgres' AND current_setting('transaction_read_only')='on' AND NOT row_security_active('tenancy.rental_contracts'::regclass),
 'exact_target',(SELECT count(*)=1 FROM target),
 'expected_state_version',(SELECT count(*)=1 AND bool_and(r.version=b.expected_version AND r.state=b.expected_state) FROM target r CROSS JOIN binding b),
 'no_pending',(SELECT count(*)=0 FROM app_private.rental_inspection_pending p JOIN binding b ON b.agency_id=p.agency_id AND b.rental_id=p.rental_id),
 'unique_stages',(SELECT count(*)=count(DISTINCT stage) AND count(*)<=2 FROM rows),
 'authoritative_actor',(SELECT coalesce(bool_and(EXISTS(SELECT FROM tenancy.memberships m WHERE m.agency_id=i.agency_id AND m.id=i.actor_membership_id)),true) FROM rows i),
 'mileage_floor',(SELECT coalesce(bool_and((payload->>'mileage')::integer>=mileage_floor),true) FROM rows),
 'master_not_lower',(SELECT coalesce(bool_and(v.mileage >= (i.payload->>'mileage')::integer),true) FROM rows i CROSS JOIN target r JOIN tenancy.vehicles v ON v.agency_id=r.agency_id AND v.id=r.vehicle_id),
 'legacy_not_fabricated',(SELECT NOT EXISTS(SELECT FROM rows r WHERE r.legacy_departure_missing AND (r.stage<>'return' OR EXISTS(SELECT FROM rows d WHERE d.stage='departure'))))
 ) AS value
)
SELECT jsonb_build_object('status','E4_INSPECTION_INDEPENDENT_READBACK','checks',checks.value,
 'observed_version',(SELECT version FROM target),'observed_state',(SELECT state FROM target),
 'departure_count',(SELECT count(*) FROM rows WHERE stage='departure'),'return_count',(SELECT count(*) FROM rows WHERE stage='return'),
 'master_mileage',(SELECT v.mileage FROM target r JOIN tenancy.vehicles v ON v.agency_id=r.agency_id AND v.id=r.vehicle_id),
 'operational_status',(SELECT v.rental_status FROM target r JOIN tenancy.vehicles v ON v.agency_id=r.agency_id AND v.id=r.vehicle_id),
 'physically_out',(SELECT EXISTS(SELECT FROM tenancy.rental_contracts x WHERE x.agency_id=r.agency_id AND x.vehicle_id=r.vehicle_id AND x.state='en_cours') FROM target r),
 'inspection_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(i) ORDER BY stage),'[]')::text,'UTF8')),'hex') FROM rows i),
 'ledger_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(p) ORDER BY sequence),'[]')::text,'UTF8')),'hex') FROM app_private.rental_payments p JOIN binding b ON b.agency_id=p.agency_id AND b.rental_id=p.rental_id),
 'documents_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(d) ORDER BY version),'[]')::text,'UTF8')),'hex') FROM app_private.rental_document_versions d JOIN binding b ON b.agency_id=d.agency_id AND b.rental_id=d.contract_id)
) AS e4_inspection_readback FROM checks;
ROLLBACK;
