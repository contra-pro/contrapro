-- OPTIONAL FIRST-ADMIN MUTATION AFTER REAL EMAIL PROOF, separately approved.
-- Replace ONLY the zero UUID with the same existing Admin UUID privately. No TOTP/AAL spoofing.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;SET LOCAL statement_timeout='10s';SET LOCAL lock_timeout='2s';
DO $bootstrap$ DECLARE target uuid:='00000000-0000-0000-0000-000000000000';new_admin uuid;BEGIN
 IF target='00000000-0000-0000-0000-000000000000'::uuid OR current_user<>'postgres' OR session_user<>'postgres' OR current_database()<>'postgres' THEN RAISE EXCEPTION 'Exact owner target required';END IF;
 IF NOT pg_try_advisory_xact_lock(1129337680,202629) THEN RAISE EXCEPTION 'Admin operation already in progress';END IF;
 PERFORM 1 FROM app_private.platform_email_admins WHERE subject=target AND enabled FOR UPDATE;
 IF NOT FOUND OR NOT app_private.platform_email_eligible(target)
 OR EXISTS(SELECT FROM platform.admin_identities) OR EXISTS(SELECT FROM app_private.billing_admin_subjects)
 OR NOT EXISTS(SELECT FROM app_private.platform_email_sessions p JOIN auth.sessions s ON s.id=p.final_session AND s.user_id=p.subject
 JOIN auth.users u ON u.id=p.subject WHERE p.subject=target AND p.state='verified' AND p.proof_expires_at>clock_timestamp() AND (s.not_after IS NULL OR s.not_after>clock_timestamp()) AND p.email_binding=encode(sha256(convert_to(lower(u.email),'UTF8')),'hex'))
 THEN RAISE EXCEPTION 'Fresh real proof, independent identity and empty first-admin mappings required; inspect before retry';END IF;
 new_admin:=gen_random_uuid();
 INSERT INTO platform.admin_identities(id,state)VALUES(new_admin,'active');
 INSERT INTO app_private.billing_admin_subjects(subject,admin_id)VALUES(target,new_admin);
END $bootstrap$;
COMMIT;
SELECT jsonb_build_object('active_admin_mappings',(SELECT count(*) FROM app_private.billing_admin_subjects m JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active'),'trial_started',false) AS bootstrap_result;
