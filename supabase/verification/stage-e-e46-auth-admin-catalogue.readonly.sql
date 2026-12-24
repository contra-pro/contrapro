-- PREPARED ONLY. Operator approval required. Metadata baseline before any administrative Auth creation.
-- Does not query passwords, keys, email addresses, JWTs, user metadata or function bodies for output.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
DO $e46_readonly_guard$
BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('transaction_read_only')<>'on' OR current_setting('search_path')<>'pg_catalog'
 OR EXISTS(SELECT FROM(VALUES('auth.users'),('identity.users'),('identity.supabase_users'),('tenancy.agencies'),('tenancy.memberships'),('app_private.billing_subscriptions'))x(name)
           WHERE row_security_active(to_regclass(x.name)))
 THEN RAISE EXCEPTION 'E46_AUTH_ADMIN_READONLY_CONTEXT_OR_VISIBILITY_BLOCKED'; END IF;
END
$e46_readonly_guard$;
WITH triggers AS(
 SELECT n.nspname schema_name,c.relname relation_name,t.tgname trigger_name,t.tgenabled enabled,
 pn.nspname function_schema,p.proname function_name,pg_get_function_identity_arguments(p.oid) arguments,
 pg_get_userbyid(p.proowner) owner,p.prosecdef security_definer,t.tgtype trigger_type_bits,
 ARRAY(SELECT split_part(v,'=',1) FROM unnest(p.proconfig)v ORDER BY v) setting_names,
 ARRAY(SELECT v FROM unnest(p.proconfig)v WHERE split_part(v,'=',1) IN('search_path','row_security') ORDER BY v) context_settings,
 EXISTS(SELECT FROM unnest(p.proconfig)v WHERE split_part(v,'=',1) NOT IN('search_path','row_security')) other_settings_present,
 encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex') source_sha256
 FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
 JOIN pg_proc p ON p.oid=t.tgfoid JOIN pg_namespace pn ON pn.oid=p.pronamespace
 WHERE NOT t.tgisinternal AND n.nspname='auth' AND c.relname IN('users','identities'))
SELECT jsonb_build_object('status','E46_AUTH_ADMIN_CATALOGUE_CAPTURED_REVIEW_REQUIRED',
 'read_only',current_setting('transaction_read_only')='on','canonical_context',current_setting('search_path')='pg_catalog',
 'operator_context_verified',true,'full_counter_visibility_verified',true,
 'auth_user_count',(SELECT count(*) FROM auth.users),
 'canonical_user_count',(SELECT count(*) FROM identity.users),
 'canonical_link_count',(SELECT count(*) FROM identity.supabase_users),
 'agency_count',(SELECT count(*) FROM tenancy.agencies),
 'membership_count',(SELECT count(*) FROM tenancy.memberships),
 'subscription_count',(SELECT count(*) FROM app_private.billing_subscriptions),
 'auth_triggers',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY schema_name,relation_name,trigger_name),'[]') FROM triggers t),
 'auth_hooks_configuration','DASHBOARD_READONLY_INSPECTION_REQUIRED_NOT_CAPTURED_BY_SQL',
 'creation_authorized',false,'key_value_read',false,'rollback_observation','NOT_ESTABLISHED_BY_THIS_JSON'
) e46_auth_admin_catalogue;
ROLLBACK;
