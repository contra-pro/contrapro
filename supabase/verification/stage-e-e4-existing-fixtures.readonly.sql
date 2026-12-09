-- Public before/after preservation snapshot. No IDs, payloads or private keys returned.
-- Compare each digest/count before 0033 and after 0036; no historical test is replayed.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
WITH names(alias,name) AS(VALUES('A','ContratPro E2 TEST 01'),('B','fhjklm')),
 binding AS(SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
 AND current_setting('transaction_read_only')='on' AND NOT row_security_active('tenancy.agencies'::regclass)
 AND NOT row_security_active('tenancy.clients'::regclass) AND NOT row_security_active('tenancy.vehicles'::regclass) AS ready),
 scope AS(SELECT n.alias,a.id,a.state FROM names n JOIN tenancy.agencies a ON a.name=n.name CROSS JOIN binding b WHERE b.ready),
 summaries AS(SELECT n.alias,
 (SELECT count(*) FROM scope a WHERE a.alias=n.alias) AS matching_named_agencies,
 (SELECT count(*) FROM scope a WHERE a.alias=n.alias AND a.state='active') AS matching_active_agencies,
 (SELECT count(*) FROM tenancy.clients c JOIN scope a ON a.id=c.agency_id WHERE a.alias=n.alias) AS clients_all_states,
 (SELECT count(*) FROM tenancy.vehicles v JOIN scope a ON a.id=v.agency_id WHERE a.alias=n.alias) AS vehicles_all_states,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.id),'[]')::text,'UTF8')),'hex') FROM tenancy.clients c JOIN scope a ON a.id=c.agency_id WHERE a.alias=n.alias) AS clients_sha256,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(v) ORDER BY v.id),'[]')::text,'UTF8')),'hex') FROM tenancy.vehicles v JOIN scope a ON a.id=v.agency_id WHERE a.alias=n.alias) AS vehicles_sha256
 FROM names n), a04 AS(SELECT v.* FROM tenancy.vehicles v JOIN scope a ON a.id=v.agency_id WHERE a.alias='A' AND v.registration_key='E3-VEH-A04')
SELECT jsonb_build_object('status','E4_EXISTING_FIXTURES_PRESERVATION_SNAPSHOT','scope_verified',(SELECT ready FROM binding) AND (SELECT bool_and(matching_named_agencies=1 AND matching_active_agencies=1) FROM summaries),
 'agencies',(SELECT jsonb_agg(to_jsonb(s) ORDER BY alias) FROM summaries s),
 'a04_final_e3_matches',(SELECT count(*)=1 AND bool_and(state='active' AND version=2 AND mileage=31010 AND make='renault' AND model='clio' AND model_year=2021 AND category='economy' AND fuel_type='diesel' AND transmission='manual' AND rental_status='available') FROM a04)) AS e4_existing_fixtures;
ROLLBACK;
