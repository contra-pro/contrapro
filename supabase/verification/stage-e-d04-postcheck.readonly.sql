-- Run only in the dedicated development project gllsiklbvqpxzucvkehw.
-- Default output is sanitized. Enable private_replay only for the local fallback in the E3 runbook.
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
), named AS MATERIALIZED (
  SELECT a.id,a.state,a.created_by_user_id FROM tenancy.agencies a CROSS JOIN binding b
  WHERE b.editor_matches AND b.complete_read AND a.name='ContratPro E2 TEST 01'
), agency AS (
  SELECT id,created_by_user_id FROM named WHERE state='active' AND (SELECT count(*) FROM named)=1
), expected AS (
  SELECT jsonb_build_object('firstName','Lina','lastName','Acceptation E3 Conducteur 04','phone','+12025550126',
    'email','','nationality','','identityType','none','identityNumber','','licenceNumber','04/33001',
    'licenceIssueDate','2020-01-01','licenceExpiryDate','2033-01-01','address','','city','Rabat',
    'notes','SRS-E3-REDIRECT-04') AS fields
), candidates AS MATERIALIZED (
  SELECT c AS record,c.id,c.agency_id,c.state,c.version,c.creation_key,c.created_by_user_id,
    c.created_by_user_id=a.created_by_user_id AS founder_created
  FROM tenancy.clients c JOIN agency a ON a.id=c.agency_id
  WHERE regexp_replace(lower(c.last_name),'[^[:alnum:]]','','g')='acceptatione3conducteur04'
    OR regexp_replace(c.phone,'[^0-9]','','g')='12025550126'
    OR regexp_replace(lower(c.notes),'[^[:alnum:]]','','g')='srse3redirect04'
), target AS MATERIALIZED (
  SELECT c.*,app_private.client_payload(c.record) AS fields FROM candidates c
  WHERE (SELECT count(*) FROM candidates)=1
), receipt AS MATERIALIZED (
  SELECT r.creation_key,r.creation_key=c.creation_key AND r.creator_user_id=c.created_by_user_id
    AND r.format_version=1 AS linked,
    r.original_digest=sha256(convert_to(jsonb_build_object('format',1,'domain','contratpro.client-create.v1',
      'agency',c.agency_id,'key',c.creation_key,'creator',c.created_by_user_id,'details',e.fields)::text,'UTF8')) AS original_matches
  FROM target c CROSS JOIN expected e JOIN app_private.client_creation_receipts r
    ON r.agency_id=c.agency_id AND r.client_id=c.id
), field_checks AS (
  SELECT jsonb_object_agg(e.key,coalesce(c.fields->e.key=e.value,false)) AS matches
  FROM expected p CROSS JOIN LATERAL jsonb_each(p.fields) e LEFT JOIN target c ON true
), checks AS (
  SELECT b.editor_matches AS sql_editor_binding_matches,b.complete_read AS full_e2_visibility,
    (SELECT count(*) FROM agency)=1 AS unique_active_agency,
    (SELECT count(*) FROM target)=1 AS unique_d04_all_states,
    EXISTS(SELECT FROM target WHERE founder_created AND creation_key IS NOT NULL) AS founder_and_creation_key_match,
    EXISTS(SELECT FROM target WHERE state='active' AND version=1) AS active_version_one,
    NOT EXISTS(SELECT FROM field_checks f,LATERAL jsonb_each(f.matches) WHERE value IS DISTINCT FROM 'true'::jsonb) AS fields_match,
    (SELECT count(*) FROM receipt)=1 AND EXISTS(SELECT FROM receipt WHERE linked) AS unique_linked_receipt,
    EXISTS(SELECT FROM receipt WHERE linked AND original_matches) AS original_receipt_matches_fields
  FROM binding b
), verdict AS (
  SELECT to_jsonb(c) AS checks,NOT EXISTS(SELECT FROM jsonb_each(to_jsonb(c)) WHERE value IS DISTINCT FROM 'true'::jsonb) AS passed
  FROM checks c
)
SELECT jsonb_build_object('status',CASE WHEN v.passed THEN 'E3_D04_POSTCHECK_PASSED' ELSE 'E3_D04_REVIEW_REQUIRED' END,
  'passed',v.passed,'checks',v.checks,'field_matches',(SELECT matches FROM field_checks),
  'candidate_count',(SELECT count(*) FROM candidates),'observed_state',(SELECT state FROM target),
  'observed_version',(SELECT version FROM target),'receipt_count',(SELECT count(*) FROM receipt))
  || CASE WHEN v.passed AND m.include_private_replay THEN (
    SELECT jsonb_build_object('private_replay',jsonb_build_object('clientId',t.id,'body',
      jsonb_build_object('action','create','requestId',r.creation_key,'data',e.fields)))
    FROM target t CROSS JOIN receipt r CROSS JOIN expected e
  ) ELSE '{}'::jsonb END AS e3_d04_postcheck
FROM verdict v CROSS JOIN operator_mode m;

ROLLBACK;
