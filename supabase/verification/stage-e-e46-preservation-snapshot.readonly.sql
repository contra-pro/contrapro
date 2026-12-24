-- E4.6 step 1 only. Never replays the consolidated installation precheck.
-- Prepared candidate: native PostgreSQL 17.11 qualification is pending authorization.
-- Output contains counts and digests only, no row values, UUIDs, keys, tokens or contact details.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
SET LOCAL timezone='UTC';
SET LOCAL datestyle='ISO, YMD';
SET LOCAL extra_float_digits=3;
SET LOCAL bytea_output='hex';
SET LOCAL standard_conforming_strings=on;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
WITH names(alias,name) AS(VALUES('A','ContratPro E2 TEST 01'),('B','fhjklm')),
named AS MATERIALIZED(SELECT n.alias,a.id,a.state FROM names n JOIN tenancy.agencies a ON a.name=n.name),
scope AS MATERIALIZED(SELECT n.* FROM named n WHERE (SELECT count(*) FROM named x WHERE x.alias=n.alias)=1),
raw_rows AS MATERIALIZED(
 SELECT s.alias,'clients'::text kind,c.id::text identity,to_jsonb(c) body FROM scope s JOIN tenancy.clients c ON c.agency_id=s.id
 UNION ALL SELECT s.alias,'vehicles',v.id::text,to_jsonb(v) FROM scope s JOIN tenancy.vehicles v ON v.agency_id=s.id
 UNION ALL SELECT s.alias,'a1_receipts',jsonb_build_array(r.agency_id,r.actor,r.request_id)::text,to_jsonb(r) FROM scope s JOIN app_private.a1_receipts r ON r.agency_id=s.id),
digests AS MATERIALIZED(SELECT alias,kind,
 encode(sha256(convert_to(identity,'UTF8')),'hex') identity_sha256,
 encode(sha256(convert_to(body::text,'UTF8')),'hex') row_sha256 FROM raw_rows),
inventory AS(SELECT s.alias,k.kind,
 (SELECT count(*) FROM raw_rows r WHERE r.alias=s.alias AND r.kind=k.kind) row_count,
 -- Same projection/order as initial_relation_snapshots in the already executed precheck.
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(r.body ORDER BY r.body::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM raw_rows r WHERE r.alias=s.alias AND r.kind=k.kind) initial_inventory_projection_sha256,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('identity_sha256',d.identity_sha256,'row_sha256',d.row_sha256) ORDER BY d.identity_sha256),'[]') FROM digests d WHERE d.alias=s.alias AND d.kind=k.kind) rows
 FROM scope s CROSS JOIN(VALUES('clients'),('vehicles'),('a1_receipts'))k(kind)),
e3 AS(SELECT s.alias,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.id),'[]')::text,'UTF8')),'hex') FROM tenancy.clients c WHERE c.agency_id=s.id) clients_sha256,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(v) ORDER BY v.id),'[]')::text,'UTF8')),'hex') FROM tenancy.vehicles v WHERE v.agency_id=s.id) vehicles_sha256 FROM scope s),
checks AS(SELECT jsonb_build_object(
 'readonly_canonical',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('transaction_read_only')='on' AND current_setting('search_path')='pg_catalog',
 'two_unique_active_agencies',(SELECT count(*)=2 AND count(DISTINCT alias)=2 AND bool_and(state='active') FROM named),
 'full_visibility',NOT EXISTS(SELECT FROM(VALUES('tenancy.agencies'),('tenancy.clients'),('tenancy.vehicles'),('app_private.a1_receipts'),('supabase_migrations.schema_migrations'))t(name) WHERE row_security_active(to_regclass(t.name))),
 'history_exact',(SELECT count(*)=39 AND max(version)='20261209003800' FROM supabase_migrations.schema_migrations),
 'a_clients_exact',COALESCE((SELECT clients_sha256='dcb25e2d1fd951140937d2e2b643b22d1ab874d24768089fa29464e284e083b3' FROM e3 WHERE alias='A'),false),
 'a_vehicles_exact',COALESCE((SELECT vehicles_sha256='bde84724a285e3ec53b9454c8950ec17891d07b5127ee366824af065cd7bb30e' FROM e3 WHERE alias='A'),false),
 'b_clients_exact',COALESCE((SELECT clients_sha256='339094a4bdde34d993222877d8f838cb48e779c7a685ddfdaecc814cd80ea201' FROM e3 WHERE alias='B'),false),
 'b_vehicles_exact',COALESCE((SELECT vehicles_sha256='9cea3e11bb4c722d6e6a5f73e318a66a43844503fa983b9fa2af239f6a00b353' FROM e3 WHERE alias='B'),false),
 'initial_e3_cardinalities',(SELECT count(*)=4 AND bool_and(row_count=CASE WHEN alias='A' THEN 4 WHEN kind='clients' THEN 3 ELSE 1 END) FROM inventory WHERE kind IN('clients','vehicles')),
 'a04_final_e3_exact',(SELECT count(*)=1 AND bool_and(v.state='active' AND v.version=2 AND v.mileage=31010 AND v.make='renault' AND v.model='clio' AND v.model_year=2021 AND v.category='economy' AND v.fuel_type='diesel' AND v.transmission='manual' AND v.rental_status='available') FROM tenancy.vehicles v JOIN scope s ON s.id=v.agency_id WHERE s.alias='A' AND v.registration_key='E3-VEH-A04'),
 'five_a1_receipts_a',COALESCE((SELECT row_count=5 FROM inventory WHERE alias='A' AND kind='a1_receipts'),false),
 'digest_identities_unique',NOT EXISTS(SELECT FROM digests GROUP BY alias,kind,identity_sha256 HAVING count(*)<>1)
 ) value)
SELECT jsonb_build_object('status',CASE WHEN NOT EXISTS(SELECT FROM jsonb_each(c.value)x(k,v) WHERE v IS DISTINCT FROM 'true'::jsonb) THEN 'E4_6_PRESERVATION_SNAPSHOT_CAPTURED_REVIEW_REQUIRED' ELSE 'E4_6_PRESERVATION_SNAPSHOT_BLOCKED' END,
 'checks',c.value,'passed',NOT EXISTS(SELECT FROM jsonb_each(c.value)x(k,v) WHERE v IS DISTINCT FROM 'true'::jsonb),'check_count',12,
 'observed_at_utc',statement_timestamp(),'read_only',current_setting('transaction_read_only')='on','canonical_context',current_setting('search_path')='pg_catalog',
 'inventory',(SELECT jsonb_agg(to_jsonb(i) ORDER BY alias,kind) FROM inventory i),
 'e3_fingerprints',(SELECT jsonb_agg(to_jsonb(e) ORDER BY alias) FROM e3 e),
 'a1_historical_comparison','COMPARE_A1_INVENTORY_PROJECTION_WITH_RETAINED_INITIAL_PRECHECK_JSON_NOT_EMBEDDED_IN_PUBLIC_SUMMARY',
 'future_comparison','EVERY_BASELINE_IDENTITY_DIGEST_MUST_STILL_EXIST_WITH_THE_SAME_ROW_DIGEST;ADDITIONAL_ROWS_REVIEWED_SEPARATELY',
 'project_identity','OPERATOR_DASHBOARD_CONFIRMATION_REQUIRED','key_value_read',false,'mutations_authorized',false,
 'rollback_observation','NOT_ESTABLISHED_BY_THIS_JSON') e4_6_preservation_snapshot
FROM checks c;
ROLLBACK;
