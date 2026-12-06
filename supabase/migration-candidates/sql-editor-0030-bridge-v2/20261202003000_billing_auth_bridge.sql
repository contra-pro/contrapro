-- Managed SQL Editor derivative0030 v2; requires the old postcheck to establish NOT APPLIED.
-- Reuses the existing postgres-owned subject bridge. No grant on the managed Auth schema.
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
 observed jsonb;old_bridge_acl aclitem[];old_billing_acl aclitem[];edge record;own_edge boolean;expected_tokens text[];observed_tokens text[];expected_scope text;audit_policy record;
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

 -- Validate the known, data-free bridge body, security mode, owner and tight configuration.
 IF NOT EXISTS(SELECT FROM pg_proc WHERE oid='app_private.provisioning_subject()'::regprocedure
 AND proowner='postgres'::regrole AND prosecdef AND prorettype='uuid'::regtype AND pronargs=0
 AND cardinality(proconfig)=2 AND replace(proconfig[1],' ','')='search_path=pg_catalog,pg_temp' AND proconfig[2]='row_security=on')
 OR has_function_privilege('authenticated','app_private.provisioning_subject()','EXECUTE')
 OR has_function_privilege('anon','app_private.provisioning_subject()','EXECUTE')
 OR has_function_privilege('service_role','app_private.provisioning_subject()','EXECUTE')
 OR NOT has_schema_privilege('postgres','auth','USAGE')
 THEN RAISE EXCEPTION '0030_BRIDGE_OWNER_CONFIGURATION_OR_ACL_MISMATCH';END IF;
 SELECT (SELECT array_agg(CASE WHEN left(m.part[1],1)='''' THEN m.part[1] ELSE lower(m.part[1]) END ORDER BY m.ord)
 FROM regexp_matches(regexp_replace(btrim($expected_bridge$
DECLARE subject uuid; claims jsonb; claim_role text; expires numeric;
BEGIN
 IF session_user<>'authenticator'
   OR pg_catalog.current_setting('role',true) IS DISTINCT FROM 'authenticated'
 THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 subject:=auth.uid(); claim_role:=auth.role(); claims:=auth.jwt();
 IF subject IS NULL OR pg_catalog.jsonb_typeof(claims) IS DISTINCT FROM 'object'
 THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 IF pg_catalog.jsonb_typeof(claims->'sub') IS DISTINCT FROM 'string'
   OR pg_catalog.jsonb_typeof(claims->'role') IS DISTINCT FROM 'string'
   OR pg_catalog.jsonb_typeof(claims->'iss') IS DISTINCT FROM 'string'
   OR pg_catalog.jsonb_typeof(claims->'aud') IS DISTINCT FROM 'string'
   OR pg_catalog.jsonb_typeof(claims->'is_anonymous') IS DISTINCT FROM 'boolean'
   OR pg_catalog.jsonb_typeof(claims->'exp') IS DISTINCT FROM 'number'
 THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 IF claim_role IS DISTINCT FROM 'authenticated'
   OR (claims->>'role') IS DISTINCT FROM claim_role
   OR (claims->>'sub')::uuid IS DISTINCT FROM subject
   OR (claims->>'iss') IS DISTINCT FROM 'https://gllsiklbvqpxzucvkehw.supabase.co/auth/v1'
   OR (claims->>'aud') IS DISTINCT FROM 'authenticated'
   OR (claims->>'is_anonymous') IS DISTINCT FROM 'false'
 THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 expires:=(claims->>'exp')::numeric;
 IF expires<>pg_catalog.trunc(expires) OR expires<=0 OR expires>9007199254740
   OR expires<=EXTRACT(EPOCH FROM pg_catalog.clock_timestamp())
 THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501'; END IF;
 RETURN subject;
EXCEPTION WHEN OTHERS THEN
 -- Never expose malformed claims, helper errors or database details.
 RAISE EXCEPTION 'Denied' USING ERRCODE='42501';
END;
$expected_bridge$,E' \r\n\t'),';[[:space:]]*$',''),$tokens$'(?:[^']|'')*'|[A-Za-z_][A-Za-z_0-9]*|->>|:=|<>|[^[:space:]]$tokens$,'g') WITH ORDINALITY AS m(part,ord)) INTO expected_tokens;
 SELECT (SELECT array_agg(CASE WHEN left(m.part[1],1)='''' THEN m.part[1] ELSE lower(m.part[1]) END ORDER BY m.ord)
 FROM regexp_matches(regexp_replace(btrim(p.prosrc,E' \r\n\t'),';[[:space:]]*$',''),$tokens$'(?:[^']|'')*'|[A-Za-z_][A-Za-z_0-9]*|->>|:=|<>|[^[:space:]]$tokens$,'g') WITH ORDINALITY AS m(part,ord)) INTO observed_tokens FROM pg_proc p WHERE p.oid='app_private.provisioning_subject()'::regprocedure;
 IF observed_tokens IS DISTINCT FROM expected_tokens THEN RAISE EXCEPTION '0030_BRIDGE_SOURCE_DRIFT';END IF;
 SELECT (SELECT array_agg(CASE WHEN left(m.part[1],1)='''' THEN m.part[1] ELSE lower(m.part[1]) END ORDER BY m.ord)
 FROM regexp_matches(regexp_replace(btrim($expected_billing$
 DECLARE actor uuid;BEGIN
  IF NOT app_private.platform_email_authorized() THEN RAISE EXCEPTION 'Password and email verification required' USING ERRCODE='42501';END IF;
  SELECT a.id INTO actor FROM app_private.billing_admin_subjects s JOIN platform.admin_identities a ON a.id=s.admin_id WHERE s.subject=auth.uid() AND a.state='active';
  IF actor IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;RETURN actor;
 END $expected_billing$,E' \r\n\t'),';[[:space:]]*$',''),$tokens$'(?:[^']|'')*'|[A-Za-z_][A-Za-z_0-9]*|->>|:=|<>|[^[:space:]]$tokens$,'g') WITH ORDINALITY AS m(part,ord)) INTO expected_tokens;
 SELECT (SELECT array_agg(CASE WHEN left(m.part[1],1)='''' THEN m.part[1] ELSE lower(m.part[1]) END ORDER BY m.ord)
 FROM regexp_matches(regexp_replace(btrim(p.prosrc,E' \r\n\t'),';[[:space:]]*$',''),$tokens$'(?:[^']|'')*'|[A-Za-z_][A-Za-z_0-9]*|->>|:=|<>|[^[:space:]]$tokens$,'g') WITH ORDINALITY AS m(part,ord)) INTO observed_tokens FROM pg_proc p WHERE p.oid='app_private.billing_admin()'::regprocedure;
 IF observed_tokens IS DISTINCT FROM expected_tokens THEN RAISE EXCEPTION '0030_EMAIL_GUARD_SOURCE_DRIFT';END IF;
 -- Known billing agency path delegates to rental_member/canonical_auth_user/receipt_auth_uid.
 IF NOT has_function_privilege('contratpro_rental_writer','app_private.receipt_auth_uid()','EXECUTE')
 OR NOT has_function_privilege('contratpro_rental_writer','app_private.canonical_auth_user()','EXECUTE')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='app_private.receipt_auth_uid()'::regprocedure AND proowner='postgres'::regrole AND prosecdef)
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='app_private.canonical_auth_user()'::regprocedure AND NOT prosecdef AND strpos(prosrc,'app_private.receipt_auth_uid()')>0 AND prosrc !~ 'auth[[:space:]]*\.[[:space:]]*(uid|jwt)[[:space:]]*\(')
 OR EXISTS(SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE p.proowner=writer AND p.oid<>'app_private.billing_admin()'::regprocedure
 AND ((n.nspname='app_private' AND p.proname LIKE 'billing_%') OR (n.nspname='public' AND p.proname LIKE 'contratpro_billing_%'))
 AND p.prosrc ~ 'auth[[:space:]]*\.[[:space:]]*(uid|jwt)[[:space:]]*\(')
 THEN RAISE EXCEPTION '0030_BILLING_DEPENDENCY_AUTH_CONTEXT_MISMATCH';END IF;
 SELECT proacl INTO old_bridge_acl FROM pg_proc WHERE oid='app_private.provisioning_subject()'::regprocedure;
 SELECT proacl INTO old_billing_acl FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure;
 SELECT COALESCE(jsonb_agg(to_jsonb(m) ORDER BY roleid,member,grantor),'[]') INTO old_memberships FROM pg_auth_members m;
 SELECT COALESCE(jsonb_agg(to_jsonb(d) ORDER BY oid),'[]') INTO old_defaults FROM pg_default_acl d;
 SELECT jsonb_agg(to_jsonb(p)-CASE WHEN p.oid='app_private.billing_admin()'::regprocedure THEN ARRAY['prosrc'] WHEN p.oid='app_private.provisioning_subject()'::regprocedure THEN ARRAY['proacl'] ELSE ARRAY[]::text[] END ORDER BY oid) INTO old_functions FROM pg_proc p WHERE pronamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN('public','app_private','auth'));
 SELECT jsonb_agg(to_jsonb(c) ORDER BY oid) INTO old_relations FROM pg_class c WHERE relnamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN('app_private','platform','auth'));
 SELECT COALESCE(jsonb_agg(to_jsonb(p) ORDER BY oid),'[]') INTO old_policies FROM pg_policy p;
 SELECT jsonb_agg(to_jsonb(n) ORDER BY oid) INTO old_schema_acls FROM pg_namespace n;
 SELECT jsonb_agg(to_jsonb(x) ORDER BY grantor,grantee,privilege_type,is_grantable) INTO old_auth_privileges
 FROM pg_namespace n,LATERAL aclexplode(COALESCE(n.nspacl,acldefault('n',n.nspowner))) x WHERE n.nspname='auth';
 SELECT jsonb_build_array((SELECT count(*) FROM auth.users),(SELECT count(*) FROM app_private.billing_plans),
 (SELECT count(*) FROM app_private.billing_receipts),(SELECT count(*) FROM app_private.billing_audit),
 (SELECT count(*) FROM app_private.billing_subscriptions),(SELECT count(*) FROM app_private.billing_trial_history)) INTO old_data;


 -- The SQL executor owns the bridge. No provider-owned helper/schema ACL is changed.
 GRANT EXECUTE ON FUNCTION app_private.provisioning_subject() TO contratpro_billing_writer;
 -- Reuse only existing application-role ADMIN authority, already exercised/restored in0029.
 IF NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole AND admin_option AND pg_get_userbyid(grantor) IN('postgres','supabase_admin'))
 OR EXISTS(SELECT FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole AND pg_get_userbyid(grantor) NOT IN('postgres','supabase_admin'))
 THEN RAISE EXCEPTION '0030_NO_NEW_ADMIN_AUTHORITY';END IF;
 SELECT * INTO edge FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole AND grantor='postgres'::regrole;
 own_edge:=FOUND;
 GRANT contratpro_billing_writer TO postgres WITH INHERIT TRUE, SET TRUE GRANTED BY postgres;
 EXECUTE $definition$CREATE OR REPLACE FUNCTION app_private.billing_admin() RETURNS uuid LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp SET row_security=on AS $replacement$
 DECLARE actor uuid;BEGIN
  IF NOT app_private.platform_email_authorized() THEN RAISE EXCEPTION 'Password and email verification required' USING ERRCODE='42501';END IF;
  SELECT a.id INTO actor FROM app_private.billing_admin_subjects s JOIN platform.admin_identities a ON a.id=s.admin_id WHERE s.subject=app_private.provisioning_subject() AND a.state='active';
  IF actor IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;RETURN actor;
 END $replacement$$definition$;
 IF own_edge THEN
  EXECUTE format('GRANT contratpro_billing_writer TO postgres WITH INHERIT %s, SET %s GRANTED BY postgres',CASE WHEN edge.inherit_option THEN 'TRUE' ELSE 'FALSE' END,CASE WHEN edge.set_option THEN 'TRUE' ELSE 'FALSE' END);
 ELSE
  REVOKE contratpro_billing_writer FROM postgres GRANTED BY postgres RESTRICT;
 END IF;
 IF has_schema_privilege(writer,'auth','USAGE') OR has_schema_privilege(writer,'auth','CREATE')
 THEN RAISE EXCEPTION '0030_AUTH_SCHEMA_UNCHANGED_REQUIRED';END IF;
 IF (SELECT proacl FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure) IS DISTINCT FROM old_billing_acl
 THEN RAISE EXCEPTION '0030_BILLING_ACL_CHANGED';END IF;
 IF (SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY grantor,grantee,privilege_type,is_grantable),'[]')
 FROM aclexplode(COALESCE((SELECT proacl FROM pg_proc WHERE oid='app_private.provisioning_subject()'::regprocedure),acldefault('f','postgres'::regrole))) x
 WHERE NOT(x.grantee=writer AND x.privilege_type='EXECUTE' AND NOT x.is_grantable)) IS DISTINCT FROM
 (SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY grantor,grantee,privilege_type,is_grantable),'[]') FROM aclexplode(COALESCE(old_bridge_acl,acldefault('f','postgres'::regrole))) x
 WHERE NOT(x.grantee=writer AND x.privilege_type='EXECUTE' AND NOT x.is_grantable))
 OR NOT has_function_privilege(writer,'app_private.provisioning_subject()','EXECUTE')
 THEN RAISE EXCEPTION '0030_BRIDGE_EXACT_EXECUTE_GRANT_FAILED';END IF;
 SELECT jsonb_agg(to_jsonb(x) ORDER BY grantor,grantee,privilege_type,is_grantable) INTO observed
 FROM pg_namespace n,LATERAL aclexplode(COALESCE(n.nspacl,acldefault('n',n.nspowner))) x WHERE n.nspname='auth';
 IF observed IS DISTINCT FROM old_auth_privileges THEN RAISE EXCEPTION '0030_AUTH_SCHEMA_UNCHANGED_REQUIRED';END IF;
 IF old_memberships IS DISTINCT FROM (SELECT COALESCE(jsonb_agg(to_jsonb(m) ORDER BY roleid,member,grantor),'[]') FROM pg_auth_members m)
 OR old_defaults IS DISTINCT FROM (SELECT COALESCE(jsonb_agg(to_jsonb(d) ORDER BY oid),'[]') FROM pg_default_acl d)
 OR old_functions IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(p)-CASE WHEN p.oid='app_private.billing_admin()'::regprocedure THEN ARRAY['prosrc'] WHEN p.oid='app_private.provisioning_subject()'::regprocedure THEN ARRAY['proacl'] ELSE ARRAY[]::text[] END ORDER BY oid) FROM pg_proc p WHERE pronamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN('public','app_private','auth')))
 OR old_relations IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(c) ORDER BY oid) FROM pg_class c WHERE relnamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN('app_private','platform','auth')))
 OR old_policies IS DISTINCT FROM (SELECT COALESCE(jsonb_agg(to_jsonb(p) ORDER BY oid),'[]') FROM pg_policy p)
 OR old_schema_acls IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(n) ORDER BY oid) FROM pg_namespace n)
 OR old_data IS DISTINCT FROM (SELECT jsonb_build_array((SELECT count(*) FROM auth.users),(SELECT count(*) FROM app_private.billing_plans),
 (SELECT count(*) FROM app_private.billing_receipts),(SELECT count(*) FROM app_private.billing_audit),(SELECT count(*) FROM app_private.billing_subscriptions),(SELECT count(*) FROM app_private.billing_trial_history)))
 THEN RAISE EXCEPTION '0030_PRESERVATION_FAILED_ROLLBACK';END IF;
 INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20261202003000');
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM history_expected||ARRAY['20261202003000']::text[]
 THEN RAISE EXCEPTION '0030_ATOMIC_HISTORY_FAILED';END IF;
END $fix$;
COMMIT;
