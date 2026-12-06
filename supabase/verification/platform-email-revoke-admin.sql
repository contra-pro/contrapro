-- EMERGENCY AUTHORIZATION REVOCATION ONLY, separately approved. Does not delete the Auth account or TOTP factor.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;SET LOCAL statement_timeout='10s';SET LOCAL lock_timeout='2s';
DO $revoke$ DECLARE target uuid:='00000000-0000-0000-0000-000000000000';BEGIN
 IF target='00000000-0000-0000-0000-000000000000'::uuid OR current_user<>'postgres' OR session_user<>'postgres' THEN RAISE EXCEPTION 'Exact owner target required';END IF;
 PERFORM 1 FROM app_private.platform_email_admins WHERE subject=target FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Target not bound';END IF;
 UPDATE app_private.platform_email_admins SET enabled=false WHERE subject=target;
 UPDATE app_private.platform_email_sessions SET state='revoked' WHERE subject=target;
END $revoke$;
COMMIT;
SELECT jsonb_build_object('revocation_completed',true,'auth_users_deleted',0,'factors_deleted',0) AS revocation_result;
