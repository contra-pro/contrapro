-- TEMPLATE ONLY. Bind privately after a separately authorized real scenario.
-- No SQL is executed remotely by preparing this file. Keep substituted SQL private.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s';SET LOCAL lock_timeout='1s';SET LOCAL search_path=pg_catalog;SET LOCAL row_security=on;
WITH binding AS(
 SELECT '__RENTAL_ID__'::uuid AS rental_id,'__AMENDMENT_ID__'::uuid AS amendment_id,
 '__EXPECTED_END_UTC__'::timestamptz AS expected_end,'__EXPECTED_TOTAL_MINOR__'::bigint AS expected_total,
 '__EXPECTED_VERSION__'::integer AS expected_version,'__EXPECTED_LEDGER_SHA256__'::text AS expected_ledger_sha256
), target AS(
 SELECT a.*,r.version AS rental_version,r.ends_at AS rental_end,r.total_minor AS rental_total,r.state AS rental_state,
 s.state AS signature_state,s.original AS signed_original,s.final AS signed_final,s.agency_signature,s.client_signature,
 root.state AS root_state,root.original AS root_original,root.final AS root_final,g.snapshot AS generation_snapshot,
 art.payload AS artifact
 FROM binding b JOIN app_private.rental_amendments a ON a.id=b.amendment_id AND a.rental_id=b.rental_id
 JOIN tenancy.rental_contracts r ON r.agency_id=a.agency_id AND r.id=a.rental_id
 JOIN app_private.signing_sessions s ON s.agency_id=a.agency_id AND s.id=a.session_id
 JOIN app_private.signing_sessions root ON root.agency_id=a.agency_id AND root.id=a.root_session_id
 JOIN app_private.contract_artifacts art ON art.agency_id=a.agency_id AND art.id=a.artifact_id
 JOIN app_private.contract_generation_jobs g ON g.agency_id=art.agency_id AND g.request_id=art.request_id
), checks AS(
 SELECT jsonb_build_object(
 'read_only_editor_scope',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('transaction_read_only')='on'
  AND NOT(row_security_active('tenancy.rental_contracts'::regclass) OR row_security_active('app_private.rental_amendments'::regclass)),
 'unique_private_binding',(SELECT count(*)=1 FROM target),
 'applied_once',(SELECT count(*)=1 AND bool_and(state='applied' AND pinned AND applied_at IS NOT NULL AND execution_xid IS NULL) FROM target),
 'expected_final_conditions',(SELECT coalesce(bool_and(rental_end=b.expected_end AND rental_total=b.expected_total AND rental_version=b.expected_version AND rental_version=applied_version
   AND new_ends_at=rental_end AND new_total_minor=rental_total AND rental_state IN('confirme','en_cours')),false) FROM target CROSS JOIN binding b),
 'completed_two_party_signature',(SELECT coalesce(bool_and(signature_state='completed' AND agency_signature IS NOT NULL AND client_signature IS NOT NULL AND signed_final IS NOT NULL),false) FROM target),
 'own_immutable_document_binding',(SELECT coalesce(bool_and(signed_original=artifact
   AND (generation_snapshot-'number'-'amendment')=((conditions->'snapshot')-'number')
   AND generation_snapshot->>'number'=reference AND generation_snapshot#>>'{amendment,id}'=id::text
   AND generation_snapshot#>>'{amendment,rootFinalChecksum}'=conditions->>'rootFinalChecksum'),false) FROM target),
 'root_hashes_preserved',(SELECT coalesce(bool_and(root_state='completed' AND root_original->>'checksum'=conditions->>'rootOriginalChecksum' AND root_final->>'checksum'=conditions->>'rootFinalChecksum'),false) FROM target),
 'retained_final_pdf',(SELECT count(*)=1 FROM target t JOIN app_private.signing_objects o ON o.agency_id=t.agency_id AND o.session_id=t.session_id AND o.kind='final'
   AND o.retained AND o.key=t.signed_final->>'key' AND o.checksum=t.signed_final->>'checksum'),
 'one_atomic_apply_receipt',(SELECT count(*)=1 FROM target t JOIN app_private.rental_command_receipts c ON c.agency_id=t.agency_id AND c.rental_id=t.rental_id AND c.command#>>'{data,amendment,action}'='apply'
   AND c.command#>>'{data,amendment,amendmentId}'=t.id::text AND c.result->>'state'='applied'
   JOIN app_private.command_journal j ON j.agency_id=c.agency_id AND j.request_id=c.request_id AND j.initiator_membership_id=c.actor_membership_id
    AND j.state='confirmed' AND j.result=c.result AND j.execution_xid IS NULL),
 'ledger_unchanged',(SELECT b.expected_ledger_sha256~'^[a-f0-9]{64}$' AND b.expected_ledger_sha256=
   (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(p) ORDER BY p.sequence),'[]')::text,'UTF8')),'hex') FROM app_private.rental_payments p WHERE p.rental_id=b.rental_id) FROM binding b),
 'successive_chain_unambiguous',(SELECT coalesce(bool_and(predecessor_id IS NULL OR EXISTS(SELECT FROM app_private.rental_amendments p WHERE p.agency_id=t.agency_id AND p.id=t.predecessor_id
   AND p.rental_id=t.rental_id AND p.root_session_id=t.root_session_id AND p.state='applied' AND p.applied_version<t.applied_version)),false) FROM target t)
 ) AS value
)
SELECT jsonb_build_object('status',CASE WHEN NOT EXISTS(SELECT FROM jsonb_each(value) WHERE value<>'true'::jsonb) THEN 'E4_AMENDMENT_APPLIED_POSTCHECK_PASSED' ELSE 'E4_AMENDMENT_APPLIED_POSTCHECK_FAILED' END,
 'passed',NOT EXISTS(SELECT FROM jsonb_each(value) WHERE value<>'true'::jsonb),'checks',value) AS e4_amendment_applied_postcheck FROM checks;
ROLLBACK;
