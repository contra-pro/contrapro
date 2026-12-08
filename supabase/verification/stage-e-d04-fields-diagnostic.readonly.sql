-- Dedicated development project gllsiklbvqpxzucvkehw, synthetic D04 only.
-- Default output contains only the two requested fields, booleans and counts.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SET LOCAL idle_in_transaction_session_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SET LOCAL row_security = on;

WITH operator_mode AS (
  SELECT false AS include_private_replay
), binding AS (
  SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres'
    AND current_setting('transaction_read_only')='on' AS editor_matches,
    NOT (row_security_active('tenancy.agencies'::regclass) OR row_security_active('tenancy.clients'::regclass)
      OR row_security_active('app_private.client_creation_receipts'::regclass)) AS complete_read
), agency AS MATERIALIZED (
  SELECT a.id,a.created_by_user_id FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.editor_matches AND b.complete_read AND a.name='ContratPro E2 TEST 01' AND a.state='active'
    AND (SELECT count(*) FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01')=1
), planned AS (
  SELECT jsonb_build_object('firstName','Lina','lastName','Acceptation E3 Conducteur 04','phone','+12025550126',
    'email','','nationality','','identityType','none','identityNumber','','licenceNumber','04/33001',
    'licenceIssueDate','2020-01-01','licenceExpiryDate','2033-01-01','address','','city','Rabat',
    'notes','SRS-E3-REDIRECT-04') AS fields
), candidates AS MATERIALIZED (
  SELECT c AS record,c.id,c.agency_id,c.creation_key,c.created_by_user_id,c.state,c.version,c.city AS stored_city,
    to_char(c.licence_expiry_date,'YYYY-MM-DD') AS stored_expiry,
    c.created_by_user_id=a.created_by_user_id AND c.creation_key IS NOT NULL AS founder_and_key_match
  FROM tenancy.clients c JOIN agency a ON a.id=c.agency_id
  WHERE regexp_replace(lower(c.last_name),'[^[:alnum:]]','','g')='acceptatione3conducteur04'
    OR regexp_replace(c.phone,'[^0-9]','','g')='12025550126'
    OR regexp_replace(lower(c.notes),'[^[:alnum:]]','','g')='srse3redirect04'
), target AS MATERIALIZED (
  SELECT c.*,app_private.client_payload(c.record) AS fields
  FROM candidates c WHERE (SELECT count(*) FROM candidates)=1
), bound AS MATERIALIZED (
  SELECT t.*,p.fields AS planned_fields,app_private.normalize_client_creation(t.fields) AS canonical_fields
  FROM target t CROSS JOIN planned p
  WHERE t.founder_and_key_match AND (t.fields-ARRAY['city','licenceExpiryDate'])=(p.fields-ARRAY['city','licenceExpiryDate'])
), receipt AS MATERIALIZED (
  SELECT r.original_digest,r.creation_key=b.creation_key AND r.creator_user_id=b.created_by_user_id
    AND r.format_version=1 AS linked
  FROM bound b JOIN app_private.client_creation_receipts r ON r.agency_id=b.agency_id AND r.client_id=b.id
), evidence AS MATERIALIZED (
  SELECT b.*,r.linked,
    r.original_digest=sha256(convert_to((e.envelope||jsonb_build_object('details',b.planned_fields))::text,'UTF8')) AS planned_matches_receipt,
    r.original_digest=sha256(convert_to((e.envelope||jsonb_build_object('details',b.canonical_fields))::text,'UTF8')) AS persisted_matches_receipt
  FROM bound b JOIN receipt r ON (SELECT count(*) FROM receipt)=1
  CROSS JOIN LATERAL (SELECT jsonb_build_object('format',1,'domain','contratpro.client-create.v1',
    'agency',b.agency_id,'key',b.creation_key,'creator',b.created_by_user_id) AS envelope) e
), replay AS MATERIALIZED (
  SELECT * FROM evidence WHERE linked AND persisted_matches_receipt AND fields=canonical_fields
    AND stored_city=fields->>'city' AND stored_expiry=fields->>'licenceExpiryDate' AND state='active' AND version=1
)
SELECT jsonb_build_object(
  'status',CASE WHEN EXISTS(SELECT FROM replay) THEN 'E3_D04_PERSISTED_ORIGINAL_VERIFIED' ELSE 'E3_D04_STOP_RECONCILE_NO_REPLAY' END,
  'sql_editor_binding_matches',b.editor_matches,'full_e2_visibility',b.complete_read,
  'unique_active_agency',EXISTS(SELECT FROM agency),'candidate_count',(SELECT count(*) FROM candidates),
  'founder_and_key_match',coalesce((SELECT founder_and_key_match FROM target),false),
  'other_eleven_fields_match',EXISTS(SELECT FROM bound),
  'observed_state',(SELECT state FROM target),'observed_version',(SELECT version FROM target),
  'city',(SELECT jsonb_build_object('expected',planned_fields->>'city','persisted',stored_city,
    'exact_match',stored_city=planned_fields->>'city',
    'matches_ignoring_ascii_case',lower(stored_city COLLATE "C")=lower((planned_fields->>'city') COLLATE "C")) FROM bound),
  'licenceExpiryDate',(SELECT jsonb_build_object('expected',planned_fields->>'licenceExpiryDate',
    'persisted',stored_expiry,'exact_match',stored_expiry=planned_fields->>'licenceExpiryDate') FROM bound),
  'projection_matches_stored_values',coalesce((SELECT stored_city=fields->>'city' AND stored_expiry=fields->>'licenceExpiryDate' FROM bound),false),
  'receipt_count',(SELECT count(*) FROM receipt),
  'receipt_linked',coalesce((SELECT linked FROM evidence),false),
  'receipt_matches_planned_fields',coalesce((SELECT linked AND planned_matches_receipt FROM evidence),false),
  'receipt_matches_persisted_fields',coalesce((SELECT linked AND persisted_matches_receipt FROM evidence),false),
  'persisted_fields_are_canonical',coalesce((SELECT fields=canonical_fields FROM bound),false)
) || CASE WHEN m.include_private_replay AND EXISTS(SELECT FROM replay) THEN (
  SELECT jsonb_build_object('private_replay',jsonb_build_object('clientId',id,'body',
    jsonb_build_object('action','create','requestId',creation_key,'data',canonical_fields))) FROM replay
) ELSE '{}'::jsonb END AS e3_d04_fields_diagnostic
FROM binding b CROSS JOIN operator_mode m;

ROLLBACK;
