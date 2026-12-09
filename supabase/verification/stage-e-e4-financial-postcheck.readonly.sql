-- UNBOUND public template. Bind only authorized synthetic IDs/expected results
-- in an ignored private file. No identifiers or payment references are returned.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog; SET LOCAL row_security=on;
WITH binding AS(SELECT '__E4_AGENCY_UUID__'::uuid agency_id,'__E4_RENTAL_UUID__'::uuid rental_id,
 '__EXPECTED_VERSION__'::integer expected_version,'__EXPECTED_REVISION__'::integer expected_revision,
 '__EXPECTED_TOTAL_CENTIMES__'::bigint expected_total,'__EXPECTED_PAID_CENTIMES__'::bigint expected_paid,
 '__EXPECTED_HELD_CENTIMES__'::bigint expected_held,'__EXPECTED_LEDGER_COUNT__'::integer expected_ledger_count,
 '__EXPECTED_STATE__'::text expected_state), target AS(
 SELECT r.*,o.revision FROM tenancy.rental_contracts r JOIN binding b ON b.agency_id=r.agency_id AND b.rental_id=r.id
 LEFT JOIN app_private.rental_operations o ON o.agency_id=r.agency_id AND o.rental_id=r.id
), entries AS(SELECT p.* FROM app_private.rental_payments p JOIN binding b ON b.agency_id=p.agency_id AND b.rental_id=p.rental_id), sums AS(
 SELECT coalesce(sum(paid_delta),0) paid,coalesce(sum(deposit_delta),0) held,count(*) n FROM entries
), checks AS(SELECT jsonb_build_object(
 'operator_binding',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('transaction_read_only')='on'
   AND NOT row_security_active('tenancy.rental_contracts'::regclass) AND NOT row_security_active('app_private.rental_payments'::regclass),
 'exact_target',(SELECT count(*)=1 FROM target),
 'state_version_revision',(SELECT count(*)=1 AND bool_and(t.version=b.expected_version AND t.revision=b.expected_revision AND t.state=b.expected_state) FROM target t CROSS JOIN binding b),
 'exact_price',(SELECT count(*)=1 AND bool_and(t.total_minor=b.expected_total) FROM target t CROSS JOIN binding b),
 'exact_paid_held',(SELECT paid=b.expected_paid AND held=b.expected_held FROM sums CROSS JOIN binding b),
 'exact_ledger_count',(SELECT n=b.expected_ledger_count FROM sums CROSS JOIN binding b),
 'balances_bounded',(SELECT count(*)=1 AND bool_and(paid BETWEEN 0 AND t.total_minor AND held BETWEEN 0 AND t.deposit_minor) FROM target t CROSS JOIN sums),
 'price_calculation',(SELECT count(*)=1 AND bool_and(t.currency='MAD' AND t.billable_days=ceil(extract(epoch FROM(t.ends_at-t.starts_at))/86400) AND t.total_minor=t.billable_days::numeric*t.daily_rate_minor) FROM target t),
 'unique_sequences',(SELECT count(*)=count(DISTINCT sequence) FROM entries),
 'one_reversal',(SELECT count(*) FILTER(WHERE reverses IS NOT NULL)=count(DISTINCT reverses) FROM entries),
 'reversal_integrity',NOT EXISTS(SELECT FROM entries e LEFT JOIN entries original ON original.id=e.reverses WHERE e.kind='reversal' AND (original.id IS NULL OR original.kind='reversal' OR original.amount_minor<>e.amount_minor OR e.paid_delta<>-original.paid_delta OR e.deposit_delta<>-original.deposit_delta OR length(btrim(e.reason))=0)),
 'receipt_per_payment',NOT EXISTS(SELECT FROM entries e WHERE NOT EXISTS(SELECT FROM app_private.a1_receipts c WHERE c.agency_id=e.agency_id AND c.actor=e.actor AND c.request_id=e.id AND c.input->>'action'='payment' AND c.result->>'id'=e.rental_id::text AND (c.result->>'revision')::integer=e.sequence)),
 'no_pending_inspection',NOT EXISTS(SELECT FROM app_private.rental_inspection_pending p JOIN binding b ON b.agency_id=p.agency_id AND b.rental_id=p.rental_id)
 ) value)
SELECT jsonb_build_object('status','E4_FINANCIAL_INDEPENDENT_READBACK','passed',(SELECT bool_and(v='true'::jsonb) FROM jsonb_each(checks.value) x(k,v)),
 'checks',checks.value,'observed_version',(SELECT version FROM target),'observed_revision',(SELECT revision FROM target),
 'observed_state',(SELECT state FROM target),'total_centimes',(SELECT total_minor::text FROM target),'paid_centimes',paid::text,
 'remaining_centimes',(SELECT (total_minor-paid)::text FROM target),'held_centimes',held::text,'ledger_count',n,
 'ledger_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(e) ORDER BY sequence),'[]')::text,'UTF8')),'hex') FROM entries e),
 'inspections_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(i) ORDER BY stage),'[]')::text,'UTF8')),'hex') FROM app_private.rental_inspections i JOIN binding b ON b.agency_id=i.agency_id AND b.rental_id=i.rental_id),
 'documents_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(d) ORDER BY version),'[]')::text,'UTF8')),'hex') FROM app_private.rental_document_versions d JOIN binding b ON b.agency_id=d.agency_id AND b.rental_id=d.contract_id)
) AS e4_financial_readback FROM checks CROSS JOIN sums;
ROLLBACK;
