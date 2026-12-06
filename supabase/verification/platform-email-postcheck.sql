-- Independent checkpoint, safe even after an SQL Editor error. No temporary objects or private records.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='10s';SET LOCAL lock_timeout='2s';SET LOCAL idle_in_transaction_session_timeout='15s';
SELECT jsonb_build_object(
 'project_to_confirm_in_dashboard','gllsiklbvqpxzucvkehw',
 'history_rows',(SELECT count(*) FROM supabase_migrations.schema_migrations),
 'migration_recorded',EXISTS(SELECT FROM supabase_migrations.schema_migrations WHERE version='20261201002900'),
 'auth_user_count',(SELECT count(*) FROM auth.users),
 'policy_tables_protected',(SELECT count(*)=2 AND bool_and(relrowsecurity AND relforcerowsecurity AND relowner='postgres'::regrole) FROM pg_class WHERE oid IN(to_regclass('app_private.platform_email_admins'),to_regclass('app_private.platform_email_sessions'))),
 'billing_policy_installed',(SELECT proowner='contratpro_billing_writer'::regrole AND NOT prosecdef AND position('platform_email_authorized' in prosrc)>0 FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure),
 'routines_present',(SELECT count(*)=6 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname||'.'||p.proname=ANY(ARRAY['app_private.platform_email_eligible','app_private.platform_email_authorized','public.contratpro_platform_email_login','public.contratpro_platform_email_command','public.contratpro_platform_email_status','public.contratpro_platform_email_revoke'])),
 'issuer_acl_correct',COALESCE(has_function_privilege('service_role',to_regprocedure('public.contratpro_platform_email_login(text)'),'EXECUTE') AND has_function_privilege('service_role',to_regprocedure('public.contratpro_platform_email_command(text,uuid,uuid,uuid,text,text)'),'EXECUTE') AND NOT has_function_privilege('authenticated',to_regprocedure('public.contratpro_platform_email_login(text)'),'EXECUTE') AND NOT has_function_privilege('authenticated',to_regprocedure('public.contratpro_platform_email_command(text,uuid,uuid,uuid,text,text)'),'EXECUTE') AND NOT has_function_privilege('anon',to_regprocedure('public.contratpro_platform_email_login(text)'),'EXECUTE') AND NOT has_function_privilege('anon',to_regprocedure('public.contratpro_platform_email_command(text,uuid,uuid,uuid,text,text)'),'EXECUTE'),false),
 'no_public_execute_leak',NOT EXISTS(SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace,LATERAL aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) acl WHERE (n.nspname='app_private' AND p.proname LIKE 'platform_email_%' OR n.nspname='public' AND p.proname LIKE 'contratpro_platform_email_%') AND acl.grantee=0 AND acl.privilege_type='EXECUTE'),
 'writer_not_widened',(SELECT NOT rolcanlogin AND NOT rolsuper AND NOT rolbypassrls AND NOT rolcreaterole AND NOT rolcreatedb AND NOT rolreplication AND NOT rolinherit FROM pg_roles WHERE rolname='contratpro_billing_writer'),
 'current_owner_edge',(SELECT jsonb_build_object('admin',admin_option,'inherit',inherit_option,'set',set_option) FROM pg_auth_members WHERE roleid='contratpro_billing_writer'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole),
 'billing_writer_memberships',(SELECT COALESCE(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY grantor),'[]') FROM pg_auth_members WHERE roleid='contratpro_billing_writer'::regrole AND member='postgres'::regrole)
) AS platform_email_checkpoint;
ROLLBACK;
