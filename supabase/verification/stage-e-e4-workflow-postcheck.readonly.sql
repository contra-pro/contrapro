-- Public UNBOUND template. Bind only authorized synthetic IDs/expectations in an
-- ignored private copy. No identifiers, names, keys or document bytes returned.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
WITH binding AS(SELECT '__E4_AGENCY_UUID__'::uuid agency_id,'__E4_RENTAL_UUID__'::uuid rental_id,'__EXPECTED_VERSION__'::integer expected_version,
 '__EXPECTED_STATE__'::text expected_state,'__EXPECTED_PREVIEW_COUNT__'::integer expected_previews,'__EXPECTED_ARTIFACT_COUNT__'::integer expected_artifacts,
 '__EXPECTED_CONFIRMED_INPUT_COUNT__'::integer expected_confirmed), target AS(SELECT r.* FROM tenancy.rental_contracts r JOIN binding b ON b.agency_id=r.agency_id AND b.rental_id=r.id), checks AS(
 SELECT jsonb_build_object(
 'operator_binding',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('transaction_read_only')='on' AND NOT row_security_active('tenancy.rental_contracts'::regclass),
 'exact_target',(SELECT count(*)=1 FROM target),
 'state_version',(SELECT count(*)=1 AND bool_and(t.version=b.expected_version AND t.state=b.expected_state) FROM target t CROSS JOIN binding b),
 'preview_count',(SELECT count(*)=(SELECT expected_previews FROM binding) FROM app_private.contract_previews x JOIN binding b ON b.agency_id=x.agency_id AND b.rental_id=x.rental_id),
 'artifact_count',(SELECT count(*)=(SELECT expected_artifacts FROM binding) FROM app_private.contract_artifacts x JOIN binding b ON b.agency_id=x.agency_id AND b.rental_id=x.rental_id),
 'confirmed_input_count',(SELECT count(*)=(SELECT expected_confirmed FROM binding) FROM app_private.contract_confirmed_inputs x JOIN binding b ON b.agency_id=x.agency_id AND b.rental_id=x.rental_id),
 'confirmed_binding',NOT EXISTS(SELECT FROM app_private.contract_confirmed_inputs c JOIN binding b ON b.agency_id=c.agency_id AND b.rental_id=c.rental_id LEFT JOIN app_private.rental_template_selections s ON s.agency_id=c.agency_id AND s.rental_id=c.rental_id WHERE s.template_version_id IS NULL OR c.input->>'templateVersionId' IS DISTINCT FROM s.template_version_id::text),
 'artifact_sources',NOT EXISTS(SELECT FROM app_private.contract_artifacts a JOIN binding b ON b.agency_id=a.agency_id AND b.rental_id=a.rental_id LEFT JOIN app_private.contract_template_versions v ON v.agency_id=a.agency_id AND v.id=(a.payload->>'templateVersionId')::uuid WHERE v.id IS NULL OR a.payload->>'sourceChecksum' IS DISTINCT FROM v.payload->>'checksum'),
 'no_pending_inspection',NOT EXISTS(SELECT FROM app_private.rental_inspection_pending p JOIN binding b ON b.agency_id=p.agency_id AND b.rental_id=p.rental_id)
 ) value)
SELECT jsonb_build_object('status','E4_WORKFLOW_INDEPENDENT_READBACK','passed',(SELECT bool_and(v='true'::jsonb) FROM jsonb_each(checks.value) x(k,v)),'checks',checks.value,
 'observed_state',(SELECT state FROM target),'observed_version',(SELECT version FROM target),
 'documents_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(d) ORDER BY version),'[]')::text,'UTF8')),'hex') FROM app_private.rental_document_versions d JOIN binding b ON b.agency_id=d.agency_id AND b.rental_id=d.contract_id),
 'artifacts_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(a) ORDER BY id),'[]')::text,'UTF8')),'hex') FROM app_private.contract_artifacts a JOIN binding b ON b.agency_id=a.agency_id AND b.rental_id=a.rental_id),
 'ledger_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(p) ORDER BY sequence),'[]')::text,'UTF8')),'hex') FROM app_private.rental_payments p JOIN binding b ON b.agency_id=p.agency_id AND b.rental_id=p.rental_id)
) AS e4_workflow_readback FROM checks;
ROLLBACK;
