-- PREPARED diagnostic only. One manual execution requires separate operator approval.
-- Reuses resource readback projections; never calls a business RPC or reads object bytes.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
SET LOCAL timezone='UTC';
SET LOCAL datestyle='ISO, YMD';
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
DO $guard$
BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('transaction_read_only')<>'on' OR current_setting('search_path')<>'pg_catalog'
 OR EXISTS(SELECT FROM (VALUES('tenancy.agencies'),('app_private.contract_templates'),('app_private.contract_template_versions'),
 ('app_private.contract_clause_versions'),('app_private.contract_objects'),('storage.objects'),
 ('app_private.billing_subscriptions'),('app_private.billing_plans'),('app_private.billing_usage'),('app_private.billing_reservations')) r(name)
 WHERE row_security_active(to_regclass(r.name)))
 THEN RAISE EXCEPTION 'E46_71_DIAGNOSTIC_CONTEXT_OR_VISIBILITY_BLOCKED'; END IF;
 IF (SELECT count(*) FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active')<>1
 OR (SELECT count(*) FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01')<>1
 THEN RAISE EXCEPTION 'E46_71_AGENCY_NOT_UNIQUE'; END IF;
END
$guard$;
WITH agency AS MATERIALIZED(SELECT id FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active'),
expected AS(SELECT 'E46 TEST FR'::text name,'d75b1d0bbd33c00e9cd3600c97b05d4924b39186c68e78698264973d385b6ba2'::text checksum,7590::bigint bytes),
mapping_rows(n,field,required,y) AS(VALUES
 (1,'agency.name',true,145),(2,'contract.number',false,176),(3,'primaryDriver.fullName',true,207),
 (4,'secondaryDriver.fullName',false,238),(5,'vehicle.registrationNumber',true,269),(6,'rental.start',true,300),
 (7,'rental.end',true,331),(8,'rental.billableDays',true,362),(9,'rental.dailyRateMinor',true,393),
 (10,'rental.totalMinor',true,424),(11,'rental.depositMinor',true,455),(12,'contract.issueDate',true,486)),
expected_mappings AS(SELECT field,jsonb_build_object('field',field,'required',required,'page',1,'x',240,'y',y,'width',300,'height',22,'fontSize',11,'rtl',false) value FROM mapping_rows),
expected_zones AS(SELECT jsonb_build_array(
 jsonb_build_object('party','agency','page',1,'x',72,'y',605,'width',216,'height',83),
 jsonb_build_object('party','client','page',1,'x',324,'y',605,'width',216,'height',83)) value),
clause AS MATERIALIZED(SELECT c.* FROM app_private.contract_clause_versions c JOIN agency a ON a.id=c.agency_id
 WHERE c.revision=1 AND c.payload->>'title'='E46 TEST - DEV_SYNTHETIC_ONLY'),
clause_review AS(SELECT count(*) clause_count,
 bool_and(payload->'enabled'='true'::jsonb
 AND payload->>'fr'='Document fictif réservé aux tests SmartRentSign Dev. Aucune valeur contractuelle réelle. Les signatures sont synthétiques. Une prolongation ne prend effet que selon le workflow autorisé ; aucun paiement ni remboursement n’est implicite.'
 AND payload->>'ar'='وثيقة وهمية لاختبارات SmartRentSign Dev فقط، دون أي قيمة تعاقدية حقيقية. التوقيعات تجريبية. لا يسري التمديد إلا وفق المسار المصرح به، ولا يترتب عنه دفع أو رد ضمان تلقائي.') exact FROM clause),
templates AS MATERIALIZED(SELECT t.*,row_number() OVER(ORDER BY t.id) alias_number FROM app_private.contract_templates t JOIN agency a ON a.id=t.agency_id CROSS JOIN expected e
 WHERE t.name=e.name OR EXISTS(SELECT FROM app_private.contract_template_versions v WHERE v.agency_id=t.agency_id AND v.template_id=t.id AND v.payload->>'checksum'=e.checksum)),
versions AS MATERIALIZED(SELECT v.*,t.alias_number,t.archived,t.name library_name,t.revision library_revision,v.payload->'config' config
 FROM app_private.contract_template_versions v JOIN templates t ON t.agency_id=v.agency_id AND t.id=v.template_id),
originals AS MATERIALIZED(SELECT o.* FROM app_private.contract_objects o JOIN agency a ON a.id=o.agency_id WHERE o.kind='originals'),
stored AS MATERIALIZED(SELECT s.* FROM storage.objects s JOIN agency a ON split_part(s.name,'/',1)=a.id::text WHERE s.bucket_id='contract-documents'),
candidate_keys AS MATERIALIZED(SELECT key FROM originals
 UNION SELECT name FROM stored WHERE split_part(name,'/',2)='originals'
 UNION SELECT payload->>'originalKey' FROM versions WHERE payload->>'originalKey' IS NOT NULL),
object_review AS MATERIALIZED(SELECT k.key,row_number() OVER(ORDER BY k.key) alias_number,
 o.key IS NOT NULL reservation_present,o.state reservation_state,o.checksum declared_checksum,o.created_at reservation_created_at,
 s.id IS NOT NULL storage_present,s.created_at storage_created_at,
 CASE WHEN s.metadata->>'size' ~ '^[0-9]{1,18}$' THEN (s.metadata->>'size')::bigint END storage_bytes,
 s.metadata->>'mimetype' mime,
 CASE WHEN s.metadata->>'sha256' ~ '^[a-fA-F0-9]{64}$' THEN lower(s.metadata->>'sha256') END storage_declared_sha256,
 (SELECT count(*) FROM app_private.contract_template_versions v JOIN agency a ON a.id=v.agency_id WHERE v.payload->>'originalKey'=k.key) reference_count,
 (o.checksum=e.checksum OR right(k.key,length(e.checksum)+4)=e.checksum||'.pdf') expected_source_candidate,
 (SELECT count(*) FROM app_private.billing_reservations b JOIN agency a ON a.id=b.agency_id WHERE b.metric='storage' AND b.logical_key='contract-documents:'||k.key) storage_admission_count,
 (SELECT jsonb_agg(jsonb_build_object('state',b.state,'units',b.units,'bucket',b.bucket)) FROM app_private.billing_reservations b JOIN agency a ON a.id=b.agency_id WHERE b.metric='storage' AND b.logical_key='contract-documents:'||k.key) storage_admissions
 FROM candidate_keys k CROSS JOIN expected e LEFT JOIN originals o ON o.key=k.key LEFT JOIN stored s ON s.name=k.key),
version_review AS MATERIALIZED(SELECT v.alias_number,v.revision,v.library_revision,v.library_name,v.archived,
 v.payload->>'format' format,v.payload->>'checksum' declared_checksum,v.config->>'locale' locale,
 CASE WHEN jsonb_typeof(v.config->'mappings')='array' THEN jsonb_array_length(v.config->'mappings') END mapping_count,
 CASE WHEN jsonb_typeof(v.config->'signatures')='array' THEN jsonb_array_length(v.config->'signatures') END signature_count,
 v.payload->>'name'=e.name name_matches,v.payload->>'checksum'=e.checksum checksum_matches,
 v.config->'custom'='[]'::jsonb custom_empty,
 (NOT (v.config ? 'agencyLogo') OR v.config->'agencyLogo'='false'::jsonb) AND (NOT(v.config ? 'logo') OR v.config->'logo'='null'::jsonb) no_logo,
 (SELECT jsonb_agg(x.value ORDER BY x.value->>'field' COLLATE "C") FROM jsonb_array_elements(CASE WHEN jsonb_typeof(v.config->'mappings')='array' THEN v.config->'mappings' ELSE '[]'::jsonb END) x(value))
 =(SELECT jsonb_agg(value ORDER BY field COLLATE "C") FROM expected_mappings) mappings_exact,
 v.config->'signatures'=(SELECT value FROM expected_zones) zones_exact,
 (SELECT count(*)=1 AND bool_and(v.config->'clauseVersions'=jsonb_build_array(c.id::text) AND v.config->'clauses'=jsonb_build_array(c.payload)) FROM clause c) clause_version_and_capture_exact,
 (SELECT jsonb_agg(jsonb_build_object('field',m.field,'expected',m.value,'observed',
 (SELECT jsonb_agg(x.value) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(v.config->'mappings')='array' THEN v.config->'mappings' ELSE '[]'::jsonb END) x(value) WHERE x.value->>'field'=m.field)) ORDER BY m.field)
 FROM expected_mappings m) mapping_details,
 (SELECT alias_number FROM object_review o WHERE o.key=v.payload->>'originalKey') object_alias,
 EXISTS(SELECT FROM object_review o WHERE o.key=v.payload->>'originalKey' AND o.reservation_present AND o.reservation_state='retained' AND o.storage_present AND o.declared_checksum=e.checksum AND o.storage_bytes=e.bytes) object_chain_metadata_complete
 FROM versions v CROSS JOIN expected e),
metrics(metric) AS(VALUES('templates'),('storage')),
quota AS MATERIALIZED(SELECT m.metric,s.state subscription_state,s.trial_end,s.suspended,p.limits->>m.metric quota_limit,
 u.agency_id IS NOT NULL usage_row_present,u.used,u.reserved,
 (SELECT count(*) FROM app_private.billing_reservations r WHERE r.agency_id=a.id AND r.metric=m.metric AND r.bucket='current' AND r.state='consumed') consumed_operations,
 (SELECT sum(r.units) FROM app_private.billing_reservations r WHERE r.agency_id=a.id AND r.metric=m.metric AND r.bucket='current' AND r.state='consumed') consumed_units,
 (SELECT count(*) FROM app_private.billing_reservations r WHERE r.agency_id=a.id AND r.metric=m.metric AND r.bucket='current' AND r.state='reserved') active_reserved_operations,
 (SELECT sum(r.units) FROM app_private.billing_reservations r WHERE r.agency_id=a.id AND r.metric=m.metric AND r.bucket='current' AND r.state='reserved') active_reserved_units
 FROM agency a CROSS JOIN metrics m LEFT JOIN app_private.billing_subscriptions s ON s.agency_id=a.id
 LEFT JOIN app_private.billing_plans p ON p.id=s.plan_id LEFT JOIN app_private.billing_usage u ON u.agency_id=a.id AND u.metric=m.metric AND u.bucket='current'),
summary AS(SELECT (SELECT count(*) FROM templates) library_count,(SELECT count(*) FROM versions) version_count,
 (SELECT count(*) FROM object_review WHERE expected_source_candidate) source_candidate_count,
 (SELECT count(*) FROM object_review WHERE expected_source_candidate AND storage_present) stored_source_count)
SELECT jsonb_build_object(
 'status','E46_71_RECOVERY_STATE_CAPTURED_PRIVATE_REVIEW_REQUIRED',
 'read_only',current_setting('transaction_read_only')='on','canonical_context',current_setting('search_path')='pg_catalog',
 'observed_at_utc',statement_timestamp(),'history_count',(SELECT count(*) FROM supabase_migrations.schema_migrations),
 'latest_version',(SELECT max(version) FROM supabase_migrations.schema_migrations),
 'expected',jsonb_build_object('name','E46 TEST FR','format','pdf','revision',1,'locale','fr','source_bytes',7590,'source_sha256',(SELECT checksum FROM expected)),
 'summary',(SELECT to_jsonb(s) FROM summary s),'clause_revision1',(SELECT to_jsonb(c) FROM clause_review c),
 'libraries',(SELECT coalesce(jsonb_agg(jsonb_build_object('alias',alias_number,'name_matches',name='E46 TEST FR','revision',revision,'archived',archived,'is_default',is_default,
 'template_admissions',(SELECT jsonb_agg(jsonb_build_object('state',b.state,'units',b.units,'bucket',b.bucket)) FROM app_private.billing_reservations b WHERE b.agency_id=t.agency_id AND b.metric='templates' AND b.logical_key=t.id::text)) ORDER BY alias_number),'[]'::jsonb) FROM templates t),
 'versions',(SELECT coalesce(jsonb_agg(to_jsonb(v) ORDER BY alias_number,revision),'[]'::jsonb) FROM version_review v),
 'originals',(SELECT coalesce(jsonb_agg(jsonb_build_object('alias',alias_number,'expected_source_candidate',expected_source_candidate,'reservation_present',reservation_present,'reservation_state',reservation_state,
 'reservation_created_at',reservation_created_at,'declared_checksum',declared_checksum,'storage_present',storage_present,'storage_created_at',storage_created_at,'storage_bytes',storage_bytes,'mime',mime,
 'storage_declared_sha256',storage_declared_sha256,'reference_count',reference_count,'unreferenced_now',reference_count=0,'storage_without_reservation',storage_present AND NOT reservation_present,
 'reservation_without_storage',reservation_present AND NOT storage_present,'storage_admission_count',storage_admission_count,'storage_admissions',storage_admissions) ORDER BY alias_number),'[]'::jsonb) FROM object_review),
 'quotas',(SELECT jsonb_agg(to_jsonb(q) ORDER BY metric) FROM quota q),
 'agency_totals',jsonb_build_object('active_libraries',(SELECT count(*) FROM app_private.contract_templates t JOIN agency a ON a.id=t.agency_id WHERE NOT t.archived),
 'storage_objects',(SELECT count(*) FROM stored),'storage_known_bytes',(SELECT sum(CASE WHEN metadata->>'size'~'^[0-9]{1,18}$' THEN (metadata->>'size')::bigint END) FROM stored),
 'storage_unmeasured_objects',(SELECT count(*) FROM stored WHERE metadata->>'size' IS NULL OR metadata->>'size'!~'^[0-9]{1,18}$')),
 'duplicate_or_partial_flags',jsonb_build_object('multiple_libraries',(SELECT library_count>1 FROM summary),'multiple_versions',(SELECT version_count>1 FROM summary),
 'multiple_source_candidates',(SELECT source_candidate_count>1 FROM summary),'unreferenced_originals',(SELECT count(*) FROM object_review WHERE reference_count=0),
 'incomplete_object_chains',(SELECT count(*) FROM object_review WHERE reservation_present IS DISTINCT FROM storage_present)),
 'idempotence',jsonb_build_object('dedicated_save_receipt','NOT_IMPLEMENTED_IN_EXISTING_SAVE_PATH','template_id_and_expected_revision_fence',true,'save_in_T1_T2_journal',false,'resubmit_authorized',false),
 'limitations',jsonb_build_array('Current metadata snapshot only; no outcome or rollback of the prior request inferred',
 'No object bytes read; declared checksums and metadata sizes do not prove object-byte integrity',
 'Quota observations and per-resource admissions only; no unobserved historical delta reconstructed',
 'Unreferenced original is a current correlation finding, never deletion authorization',
 'No cryptographic key/token or object bytes read; private recovery projection contains technical UUIDs/object path for operator custody only'),
   -- PRIVATE OUTPUT: operator custody only, outside Git/chat. Storage key is not a cryptographic key.
  'recovery_identity_private',CASE WHEN (SELECT count(*) FROM object_review WHERE expected_source_candidate)=1 AND (SELECT count(*) FROM clause)=1
   THEN (SELECT jsonb_build_object(
    'agencyId',a.id,'templateId',split_part(o.key,'/',3),'originalKey',o.key,
    'checksum',o.declared_checksum,'sourceBytes',7590,'filename','e46-fr-source.pdf','mime','application/pdf',
    'name','E46 TEST FR','expectedRevision',0,'upsert',false,
    'clauseVersionId',c.id,'reservationCreatedAt',o.reservation_created_at,
    'original_identity_exact',o.key=a.id::text||'/originals/'||split_part(o.key,'/',3)||'/d75b1d0bbd33c00e9cd3600c97b05d4924b39186c68e78698264973d385b6ba2.pdf'
      AND split_part(o.key,'/',3)~'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
      AND o.declared_checksum='d75b1d0bbd33c00e9cd3600c97b05d4924b39186c68e78698264973d385b6ba2'
      AND o.reservation_created_at='2026-12-13T21:19:50.619834Z'::timestamptz,
    'pending_without_published_state',o.reservation_present AND o.reservation_state='pending' AND NOT o.storage_present
      AND o.reference_count=0 AND o.storage_admission_count=0
      AND (SELECT library_count=0 AND version_count=0 FROM summary),
    'target_history_exact',(SELECT count(*)=40 AND max(version)='20261213003900' FROM supabase_migrations.schema_migrations)
   ) FROM object_review o CROSS JOIN agency a CROSS JOIN clause c WHERE o.expected_source_candidate)
   ELSE NULL END,
'key_value_read',false,'object_bytes_read',false,'mutation_authorized',false,'retry_authorized',false,
 'rollback_observation','NOT_ESTABLISHED_BY_THIS_JSON') e46_step71_template_reconciliation;
ROLLBACK;
