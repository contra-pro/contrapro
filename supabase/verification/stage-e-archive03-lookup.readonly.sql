-- Development project gllsiklbvqpxzucvkehw. If available, replace NULL::uuid with the UUID from the existing detail URL locally.
-- No row data, raw identifiers, or observations from another agency are returned.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;

WITH input AS (SELECT NULL::uuid AS prior_detail_id), binding AS (
  SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
    AND current_setting('transaction_read_only')='on' AS ok,
    row_security_active('tenancy.clients'::regclass) AS client_rls_applies_to_reader,
    row_security_active('app_private.client_creation_receipts'::regclass) AS receipt_rls_applies_to_reader
), named AS MATERIALIZED (
  SELECT a.id,a.created_by_user_id,a.state FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.ok AND a.name='ContratPro E2 TEST 01'
), agency AS MATERIALIZED (
  SELECT id,created_by_user_id FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), signals AS MATERIALIZED (
  SELECT c.id,c.agency_id,c.state,c.version,c.created_by_user_id=a.created_by_user_id AS by_founder,
    coalesce(c.id=i.prior_detail_id,false) AS matches_detail_id,
    c.first_name='Nora' AND c.last_name='Acceptation E3 Archive 03' AS matches_previous_exact_names,
    regexp_replace(lower(c.first_name||c.last_name),'[^[:alnum:]]','','g')='noraacceptatione3archive03'
      OR strpos(regexp_replace(lower(c.last_name),'[^[:alnum:]]','','g'),'e3archive03')>0 AS matches_normalized_name,
    regexp_replace(c.phone,'[^0-9]','','g')='12025550125' AS matches_test_phone,
    strpos(regexp_replace(lower(c.notes),'[^[:alnum:]]','','g'),'srse3archive03')>0 AS matches_test_note
  FROM agency a JOIN tenancy.clients c ON c.agency_id=a.id CROSS JOIN input i
), matches AS (
  SELECT s.state,s.version,s.by_founder,s.matches_detail_id,s.matches_previous_exact_names,
    s.matches_normalized_name,s.matches_test_phone,s.matches_test_note,
    EXISTS(SELECT FROM app_private.client_creation_receipts r WHERE r.agency_id=s.agency_id AND r.client_id=s.id) AS has_creation_receipt
  FROM signals s WHERE s.matches_detail_id OR s.matches_normalized_name OR s.matches_test_phone OR s.matches_test_note
)
SELECT jsonb_build_object('binding_matches',b.ok,'client_rls_applies_to_reader',b.client_rls_applies_to_reader,
  'receipt_rls_applies_to_reader',b.receipt_rls_applies_to_reader,
  'target_agency_count',(SELECT count(*) FROM agency),
  'e2_visible_active_count',(SELECT count(*) FROM signals WHERE state='active'),
  'e2_visible_archived_count',(SELECT count(*) FROM signals WHERE state='archived'),
  'prior_detail_id_supplied',i.prior_detail_id IS NOT NULL,
  'prior_detail_has_e2_receipt',EXISTS(SELECT FROM agency a JOIN app_private.client_creation_receipts r ON r.agency_id=a.id
    WHERE r.client_id=i.prior_detail_id),
  'candidate_count',(SELECT count(*) FROM matches),
  'candidates',coalesce((SELECT jsonb_agg(to_jsonb(m) ORDER BY m.matches_detail_id DESC,m.matches_test_note DESC,m.state,m.version)
    FROM (SELECT * FROM matches ORDER BY matches_detail_id DESC,matches_test_note DESC,state,version LIMIT 10) m),'[]'::jsonb)
) AS e3_archive03_lookup FROM binding b CROSS JOIN input i;

ROLLBACK;
