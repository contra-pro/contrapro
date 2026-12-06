-- MANUAL MUTATION, separately approved. Replace ONLY the zero UUID with the existing independent Admin's UUID privately.
-- No account creation, factor mutation, platform privilege grant or trial.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;SET LOCAL statement_timeout='10s';SET LOCAL lock_timeout='2s';
DO $bind$ DECLARE target uuid:='00000000-0000-0000-0000-000000000000';BEGIN
 IF target='00000000-0000-0000-0000-000000000000'::uuid OR current_user<>'postgres' OR session_user<>'postgres' OR current_database()<>'postgres'
 OR NOT EXISTS(SELECT FROM supabase_migrations.schema_migrations WHERE version='20261201002900') THEN RAISE EXCEPTION 'Select the exact development project and existing Admin first';END IF;
 IF NOT pg_try_advisory_xact_lock(1129337680,202629) THEN RAISE EXCEPTION 'Candidate operation already in progress';END IF;
 IF NOT EXISTS(SELECT FROM auth.users WHERE id=target AND email_confirmed_at IS NOT NULL AND (banned_until IS NULL OR banned_until<clock_timestamp()))
 OR EXISTS(SELECT FROM identity.supabase_users l JOIN tenancy.memberships m ON m.user_id=l.user_id AND m.state='active' WHERE l.supabase_user_id=target)
 OR EXISTS(SELECT FROM identity.supabase_users l JOIN tenancy.agencies a ON a.created_by_user_id=l.user_id WHERE l.supabase_user_id=target)
 OR EXISTS(SELECT FROM app_private.platform_email_admins)
 OR EXISTS(SELECT FROM app_private.billing_admin_subjects m JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active')
 THEN RAISE EXCEPTION 'Independent first Admin/candidate prerequisites differ: inspect, do not retry';END IF;
 INSERT INTO app_private.platform_email_admins(subject) VALUES(target);
END $bind$;
COMMIT;
SELECT jsonb_build_object('candidate_count',(SELECT count(*) FROM app_private.platform_email_admins),'enabled_candidate_count',(SELECT count(*) FROM app_private.platform_email_admins WHERE enabled),'platform_mapping_created',false) AS candidate_result;
