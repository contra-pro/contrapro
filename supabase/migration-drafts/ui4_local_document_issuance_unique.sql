-- Local synthetic candidate only. Existing duplicates must stop installation.
-- One durable issuance per tenant, rental revision and amendment.
-- Drafts remain repeatable. Resume an interrupted job with its original request_id.
BEGIN;
CREATE UNIQUE INDEX contract_one_issued_job_per_revision
ON app_private.contract_generation_jobs
  (agency_id, rental_id, rental_version, ((input->>'amendmentId')::uuid))
NULLS NOT DISTINCT
WHERE input->>'status' = 'issued';
COMMIT;
