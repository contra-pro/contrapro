-- Forward correction only: namespace lookup for the existing billing writer.
-- Owner executes once in SQL Editor of gllsiklbvqpxzucvkehw, after the accepted READ ONLY diagnosis.
-- No temporary objects, data repair, permission bypass, JWT impersonation or proof renewal.
BEGIN;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
DO $fix$
DECLARE
 history_expected text[]:=ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800','20261201002900'];
 writer oid:='contratpro_billing_writer'::regrole;
 old_memberships jsonb;old_defaults jsonb;old_functions jsonb;old_relations jsonb;
 old_policies jsonb;old_schema_acls jsonb;old_data jsonb;old_auth_privileges jsonb;
 observed jsonb;expected_scope text;audit_policy record;
BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION '0030_TARGET_BINDING_MISMATCH';END IF;
 IF NOT pg_try_advisory_xact_lock(hashtextextended('contratpro:0030:billing-auth-usage',0))
 THEN RAISE EXCEPTION '0030_BUSY_NO_RETRY';END IF;
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM history_expected
 THEN RAISE EXCEPTION '0030_HISTORY_MISMATCH_INSPECT_NO_REPLAY';END IF;
 IF NOT EXISTS(SELECT FROM pg_roles WHERE oid=writer AND NOT rolcanlogin AND NOT rolsuper AND NOT rolbypassrls)
 OR has_schema_privilege(writer,'auth','USAGE') OR has_schema_privilege(writer,'auth','CREATE')
 THEN RAISE EXCEPTION '0030_EXPECTED_MISSING_USAGE_OR_RESTRICTED_WRITER_MISMATCH';END IF;
 IF NOT has_schema_privilege(current_user,'auth','USAGE WITH GRANT OPTION')
 AND NOT EXISTS(SELECT FROM pg_namespace WHERE nspname='auth' AND pg_has_role(current_user,nspowner,'USAGE'))
 THEN RAISE EXCEPTION '0030_SCHEMA_GRANT_AUTHORITY_REQUIRED_NO_ESCALATION' USING ERRCODE='42501';END IF;
 IF NOT has_function_privilege(writer,'auth.uid()','EXECUTE') OR NOT has_function_privilege(writer,'auth.jwt()','EXECUTE')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure AND proowner=writer AND NOT prosecdef
   AND strpos(prosrc,'app_private.platform_email_authorized()')>0 AND strpos(prosrc,'s.subject=auth.uid()')>0 AND strpos(prosrc,'MFA required')=0)
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_billing_platform(text,jsonb)'::regprocedure AND proowner=writer AND prosecdef
   AND strpos(prosrc,'app_private.billing_admin()')>0 AND strpos(prosrc,'contratpro_billing_platform_before_a4')>0)
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='public.contratpro_billing_platform_before_a4(text,jsonb)'::regprocedure AND proowner=writer AND prosecdef
   AND strpos(prosrc,'set_config(''contratpro.billing_internal'',''true'',true)')>0 AND strpos(prosrc,'INSERT INTO app_private.billing_audit')>0)
 OR NOT has_function_privilege('authenticated','public.contratpro_billing_platform(text,jsonb)','EXECUTE')
 OR NOT has_function_privilege(writer,'app_private.platform_email_authorized()','EXECUTE')
 THEN RAISE EXCEPTION '0030_FUNCTION_OR_EMAIL_POLICY_CONTRACT_MISMATCH';END IF;
 IF NOT has_table_privilege(writer,'app_private.billing_audit','INSERT') OR NOT has_table_privilege(writer,'app_private.billing_audit','SELECT')
 OR NOT EXISTS(SELECT FROM pg_class WHERE oid='app_private.billing_audit'::regclass AND relrowsecurity AND relforcerowsecurity)
 OR (SELECT count(*) FROM pg_policy WHERE polrelid='app_private.billing_audit'::regclass)<>1
 THEN RAISE EXCEPTION '0030_AUDIT_AUTHORITY_MISMATCH';END IF;
 SELECT * INTO STRICT audit_policy FROM pg_policy WHERE polrelid='app_private.billing_audit'::regclass AND polname='billing_scope'
 AND polcmd='*' AND polpermissive AND polroles=ARRAY[writer];
 expected_scope:=regexp_replace(replace(lower('agency_id = nullif(current_setting(''contratpro.billing_agency'',true),'''')::uuid OR current_setting(''contratpro.billing_internal'',true)=''true'''),'::text',''),'[[:space:]()]','','g');
 IF regexp_replace(replace(lower(pg_get_expr(audit_policy.polqual,audit_policy.polrelid)),'::text',''),'[[:space:]()]','','g') IS DISTINCT FROM expected_scope
 OR regexp_replace(replace(lower(pg_get_expr(audit_policy.polwithcheck,audit_policy.polrelid)),'::text',''),'[[:space:]()]','','g') IS DISTINCT FROM expected_scope
 THEN RAISE EXCEPTION '0030_AUDIT_SCOPE_POLICY_MISMATCH';END IF;
 IF (SELECT count(*) FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01' AND state='active')<>1
 OR (SELECT count(*) FROM auth.users)<>4
 OR EXISTS(SELECT FROM app_private.billing_plans WHERE plan_key='contratpro_dev_acceptance_v1')
 OR EXISTS(SELECT FROM app_private.billing_receipts WHERE scope LIKE 'platform:%:catalog' AND input->'plan'->>'plan_key'='contratpro_dev_acceptance_v1')
 OR EXISTS(SELECT FROM app_private.billing_subscriptions s JOIN tenancy.agencies a ON a.id=s.agency_id WHERE a.name='ContratPro E2 TEST 01')
 OR EXISTS(SELECT FROM app_private.billing_trial_history s JOIN tenancy.agencies a ON a.id=s.agency_id WHERE a.name='ContratPro E2 TEST 01')
 OR EXISTS(SELECT FROM app_private.a1_gateway_key) OR EXISTS(SELECT FROM app_private.document_renderer_key)
 OR EXISTS(SELECT FROM app_private.signing_gateway_key) OR EXISTS(SELECT FROM app_private.delivery_gateway_key)
 OR EXISTS(SELECT FROM app_private.sheets_gateway_key) OR EXISTS(SELECT FROM app_private.billing_gateway_key) OR EXISTS(SELECT FROM app_private.maintenance_key)
 THEN RAISE EXCEPTION '0030_RECONCILED_CHECKPOINT_CHANGED_STOP';END IF;
 SELECT COALESCE(jsonb_agg(to_jsonb(m) ORDER BY roleid,member,grantor),'[]') INTO old_memberships FROM pg_auth_members m;
 SELECT COALESCE(jsonb_agg(to_jsonb(d) ORDER BY oid),'[]') INTO old_defaults FROM pg_default_acl d;
 SELECT jsonb_agg(to_jsonb(p) ORDER BY oid) INTO old_functions FROM pg_proc p WHERE pronamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN('public','app_private','auth'));
 SELECT jsonb_agg(to_jsonb(c) ORDER BY oid) INTO old_relations FROM pg_class c WHERE relnamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN('app_private','platform','auth'));
 SELECT COALESCE(jsonb_agg(to_jsonb(p) ORDER BY oid),'[]') INTO old_policies FROM pg_policy p;
 SELECT jsonb_agg(to_jsonb(n) ORDER BY oid) INTO old_schema_acls FROM pg_namespace n WHERE nspname<>'auth';
 SELECT jsonb_agg(to_jsonb(x) ORDER BY grantor,grantee,privilege_type,is_grantable) INTO old_auth_privileges
 FROM pg_namespace n,LATERAL aclexplode(COALESCE(n.nspacl,acldefault('n',n.nspowner))) x WHERE n.nspname='auth';
 SELECT jsonb_build_array((SELECT count(*) FROM auth.users),(SELECT count(*) FROM app_private.billing_plans),
 (SELECT count(*) FROM app_private.billing_receipts),(SELECT count(*) FROM app_private.billing_audit),
 (SELECT count(*) FROM app_private.billing_subscriptions),(SELECT count(*) FROM app_private.billing_trial_history)) INTO old_data;

 GRANT USAGE ON SCHEMA auth TO contratpro_billing_writer;

 IF NOT has_schema_privilege(writer,'auth','USAGE') OR has_schema_privilege(writer,'auth','CREATE')
 OR has_schema_privilege(writer,'auth','USAGE WITH GRANT OPTION') THEN RAISE EXCEPTION '0030_EXACT_USAGE_GRANT_FAILED';END IF;
 SELECT jsonb_agg(to_jsonb(x) ORDER BY grantor,grantee,privilege_type,is_grantable) INTO observed
 FROM pg_namespace n,LATERAL aclexplode(COALESCE(n.nspacl,acldefault('n',n.nspowner))) x
 WHERE n.nspname='auth' AND NOT(x.grantee=writer AND x.privilege_type='USAGE' AND NOT x.is_grantable);
 IF observed IS DISTINCT FROM old_auth_privileges THEN RAISE EXCEPTION '0030_UNEXPECTED_AUTH_ACL_CHANGE';END IF;
 IF old_memberships IS DISTINCT FROM (SELECT COALESCE(jsonb_agg(to_jsonb(m) ORDER BY roleid,member,grantor),'[]') FROM pg_auth_members m)
 OR old_defaults IS DISTINCT FROM (SELECT COALESCE(jsonb_agg(to_jsonb(d) ORDER BY oid),'[]') FROM pg_default_acl d)
 OR old_functions IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(p) ORDER BY oid) FROM pg_proc p WHERE pronamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN('public','app_private','auth')))
 OR old_relations IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(c) ORDER BY oid) FROM pg_class c WHERE relnamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN('app_private','platform','auth')))
 OR old_policies IS DISTINCT FROM (SELECT COALESCE(jsonb_agg(to_jsonb(p) ORDER BY oid),'[]') FROM pg_policy p)
 OR old_schema_acls IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(n) ORDER BY oid) FROM pg_namespace n WHERE nspname<>'auth')
 OR old_data IS DISTINCT FROM (SELECT jsonb_build_array((SELECT count(*) FROM auth.users),(SELECT count(*) FROM app_private.billing_plans),
 (SELECT count(*) FROM app_private.billing_receipts),(SELECT count(*) FROM app_private.billing_audit),(SELECT count(*) FROM app_private.billing_subscriptions),(SELECT count(*) FROM app_private.billing_trial_history)))
 THEN RAISE EXCEPTION '0030_PRESERVATION_FAILED_ROLLBACK';END IF;
 INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261202003000');
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM history_expected||ARRAY['20261202003000']::text[]
 THEN RAISE EXCEPTION '0030_ATOMIC_HISTORY_FAILED';END IF;
END $fix$;
COMMIT;
