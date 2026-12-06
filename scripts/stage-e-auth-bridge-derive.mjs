// Offline derivation only. Preserves failed0030, all pins and every private attempt.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique source anchor: '+a);return s.replace(a,()=>b);};
const old=await read('supabase/migrations/20261202003000_billing_auth_schema_usage.sql');
const prefix=await read('supabase/migrations/20261116000700_canonical_provisioning.sql');
const bridge=prefix.match(/AS \$bridge\$([\s\S]*?)\$bridge\$/)[1];
const policy=await read('supabase/migrations/20261201002900_platform_email_stepup.sql');
const billing=policy.match(/AS \$body\$([\s\S]*?)\$body\$\$sql\$/)[1];
const replacement=once(billing,'auth.uid()','app_private.provisioning_subject()');
const tokens=(expr)=>`SELECT array_agg(CASE WHEN left(m.part[1],1)='''' THEN m.part[1] ELSE lower(m.part[1]) END ORDER BY m.ord)
 FROM regexp_matches(regexp_replace(btrim(${expr},E' \\r\\n\\t'),';[[:space:]]*$',''),$tokens$'(?:[^']|'')*'|[A-Za-z_][A-Za-z_0-9]*|->>|:=|<>|[^[:space:]]$tokens$,'g') WITH ORDINALITY AS m(part,ord)`;
let sql=old.replace(/^--[^\n]*\n/gm,'');
sql='-- Managed SQL Editor derivative0030 v2; requires the old postcheck to establish NOT APPLIED.\n-- Reuses the existing postgres-owned subject bridge. No grant on the managed Auth schema.\n'+sql;
sql=once(sql,'observed jsonb;expected_scope text;','observed jsonb;old_bridge_acl aclitem[];old_billing_acl aclitem[];edge record;own_edge boolean;expected_tokens text[];observed_tokens text[];expected_scope text;');
const start=sql.indexOf(" IF NOT has_schema_privilege(current_user,'auth','USAGE WITH GRANT OPTION')");
const end=sql.indexOf(" IF NOT has_function_privilege(writer,'auth.uid()'",start);
assert.ok(start>0&&end>start);
sql=sql.slice(0,start)+sql.slice(end);
const checks=`
 -- Validate the known, data-free bridge body, security mode, owner and tight configuration.
 IF NOT EXISTS(SELECT FROM pg_proc WHERE oid='app_private.provisioning_subject()'::regprocedure
 AND proowner='postgres'::regrole AND prosecdef AND prorettype='uuid'::regtype AND pronargs=0
 AND cardinality(proconfig)=2 AND replace(proconfig[1],' ','')='search_path=pg_catalog,pg_temp' AND proconfig[2]='row_security=on')
 OR has_function_privilege('authenticated','app_private.provisioning_subject()','EXECUTE')
 OR has_function_privilege('anon','app_private.provisioning_subject()','EXECUTE')
 OR has_function_privilege('service_role','app_private.provisioning_subject()','EXECUTE')
 OR NOT has_schema_privilege('postgres','auth','USAGE')
 THEN RAISE EXCEPTION '0030_BRIDGE_OWNER_CONFIGURATION_OR_ACL_MISMATCH';END IF;
 SELECT (${tokens('$expected_bridge$'+bridge+'$expected_bridge$')}) INTO expected_tokens;
 SELECT (${tokens('p.prosrc')}) INTO observed_tokens FROM pg_proc p WHERE p.oid='app_private.provisioning_subject()'::regprocedure;
 IF observed_tokens IS DISTINCT FROM expected_tokens THEN RAISE EXCEPTION '0030_BRIDGE_SOURCE_DRIFT';END IF;
 SELECT (${tokens('$expected_billing$'+billing+'$expected_billing$')}) INTO expected_tokens;
 SELECT (${tokens('p.prosrc')}) INTO observed_tokens FROM pg_proc p WHERE p.oid='app_private.billing_admin()'::regprocedure;
 IF observed_tokens IS DISTINCT FROM expected_tokens THEN RAISE EXCEPTION '0030_EMAIL_GUARD_SOURCE_DRIFT';END IF;
 -- Known billing agency path delegates to rental_member/canonical_auth_user/receipt_auth_uid.
 IF NOT has_function_privilege('contratpro_rental_writer','app_private.receipt_auth_uid()','EXECUTE')
 OR NOT has_function_privilege('contratpro_rental_writer','app_private.canonical_auth_user()','EXECUTE')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='app_private.receipt_auth_uid()'::regprocedure AND proowner='postgres'::regrole AND prosecdef)
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='app_private.canonical_auth_user()'::regprocedure AND NOT prosecdef AND strpos(prosrc,'app_private.receipt_auth_uid()')>0 AND prosrc !~ 'auth[[:space:]]*\\.[[:space:]]*(uid|jwt)[[:space:]]*\\(')
 OR EXISTS(SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE p.proowner=writer AND p.oid<>'app_private.billing_admin()'::regprocedure
 AND ((n.nspname='app_private' AND p.proname LIKE 'billing_%') OR (n.nspname='public' AND p.proname LIKE 'contratpro_billing_%'))
 AND p.prosrc ~ 'auth[[:space:]]*\\.[[:space:]]*(uid|jwt)[[:space:]]*\\(')
 THEN RAISE EXCEPTION '0030_BILLING_DEPENDENCY_AUTH_CONTEXT_MISMATCH';END IF;
 SELECT proacl INTO old_bridge_acl FROM pg_proc WHERE oid='app_private.provisioning_subject()'::regprocedure;
 SELECT proacl INTO old_billing_acl FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure;
`;
sql=once(sql,' SELECT COALESCE(jsonb_agg(to_jsonb(m)',checks+' SELECT COALESCE(jsonb_agg(to_jsonb(m)');
const projection="to_jsonb(p)-CASE WHEN p.oid='app_private.billing_admin()'::regprocedure THEN ARRAY['prosrc'] WHEN p.oid='app_private.provisioning_subject()'::regprocedure THEN ARRAY['proacl'] ELSE ARRAY[]::text[] END";
sql=once(sql,'SELECT jsonb_agg(to_jsonb(p) ORDER BY oid) INTO old_functions','SELECT jsonb_agg('+projection+' ORDER BY oid) INTO old_functions');
sql=once(sql,'SELECT jsonb_agg(to_jsonb(p) ORDER BY oid) FROM pg_proc p','SELECT jsonb_agg('+projection+' ORDER BY oid) FROM pg_proc p');
sql=sql.replaceAll(" FROM pg_namespace n WHERE nspname<>'auth'",' FROM pg_namespace n');
const grantStart=sql.indexOf(' GRANT USAGE ON SCHEMA auth TO contratpro_billing_writer;');
const guardStart=sql.indexOf(' IF old_memberships IS DISTINCT',grantStart);assert.ok(grantStart>0&&guardStart>grantStart);
sql=sql.slice(0,grantStart)+`
 -- The SQL executor owns the bridge. No provider-owned helper/schema ACL is changed.
 GRANT EXECUTE ON FUNCTION app_private.provisioning_subject() TO contratpro_billing_writer;
 -- Reuse only existing application-role ADMIN authority, already exercised/restored in0029.
 IF NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole AND admin_option AND pg_get_userbyid(grantor) IN('postgres','supabase_admin'))
 OR EXISTS(SELECT FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole AND pg_get_userbyid(grantor) NOT IN('postgres','supabase_admin'))
 THEN RAISE EXCEPTION '0030_NO_NEW_ADMIN_AUTHORITY';END IF;
 SELECT * INTO edge FROM pg_auth_members WHERE roleid=writer AND member='postgres'::regrole AND grantor='postgres'::regrole;
 own_edge:=FOUND;
 GRANT contratpro_billing_writer TO postgres WITH INHERIT TRUE, SET TRUE GRANTED BY postgres;
 EXECUTE $definition$CREATE OR REPLACE FUNCTION app_private.billing_admin() RETURNS uuid LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp SET row_security=on AS $replacement$${replacement}$replacement$$definition$;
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
`+sql.slice(guardStart);
let post=await read('supabase/verification/stage-e-0030-postcheck.readonly.sql');
post=once(post,"has_schema_privilege('contratpro_billing_writer','auth','USAGE') AS writer_auth_usage", "NOT has_schema_privilege('contratpro_billing_writer','auth','USAGE') AS auth_schema_not_delegated");
post=once(post,"strpos(prosrc,'s.subject=auth.uid()')>0", "strpos(prosrc,'s.subject=app_private.provisioning_subject()')>0");
post=once(post,"has_function_privilege('contratpro_billing_writer','app_private.platform_email_authorized()','EXECUTE') AS email_guard_execute,",`has_function_privilege('contratpro_billing_writer','app_private.platform_email_authorized()','EXECUTE') AS email_guard_execute,
 EXISTS(SELECT FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure AND strpos(prosrc,'app_private.provisioning_subject()')>0 AND prosrc !~ 'auth[[:space:]]*\\.[[:space:]]*(uid|jwt)[[:space:]]*\\(') AS billing_uses_bridge,
 has_function_privilege('contratpro_billing_writer','app_private.provisioning_subject()','EXECUTE')
 AND NOT has_function_privilege('contratpro_billing_writer','app_private.provisioning_subject()','EXECUTE WITH GRANT OPTION')
 AND NOT has_function_privilege('authenticated','app_private.provisioning_subject()','EXECUTE')
 AND NOT has_function_privilege('anon','app_private.provisioning_subject()','EXECUTE')
 AND NOT has_function_privilege('service_role','app_private.provisioning_subject()','EXECUTE')
 AND EXISTS(SELECT FROM pg_proc WHERE oid='app_private.provisioning_subject()'::regprocedure AND proowner='postgres'::regrole AND prosecdef
 AND cardinality(proconfig)=2 AND replace(proconfig[1],' ','')='search_path=pg_catalog,pg_temp' AND proconfig[2]='row_security=on') AS bridge_internal_only,
 NOT EXISTS(SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE p.proowner='contratpro_billing_writer'::regrole
 AND ((n.nspname='app_private' AND p.proname LIKE 'billing_%') OR (n.nspname='public' AND p.proname LIKE 'contratpro_billing_%'))
 AND p.prosrc ~ 'auth[[:space:]]*\\.[[:space:]]*(uid|jwt)[[:space:]]*\\(')
 AND has_function_privilege('contratpro_rental_writer','app_private.receipt_auth_uid()','EXECUTE')
 AND has_function_privilege('contratpro_rental_writer','app_private.canonical_auth_user()','EXECUTE')
 AND EXISTS(SELECT FROM pg_proc WHERE oid='app_private.receipt_auth_uid()'::regprocedure AND proowner='postgres'::regrole AND prosecdef)
 AND EXISTS(SELECT FROM pg_proc WHERE oid='app_private.canonical_auth_user()'::regprocedure AND NOT prosecdef AND strpos(prosrc,'app_private.receipt_auth_uid()')>0 AND prosrc !~ 'auth[[:space:]]*\\.[[:space:]]*(uid|jwt)[[:space:]]*\\(') AS billing_dependency_bridges_ready,
 has_schema_privilege('postgres','auth','USAGE') AND (SELECT count(*) FROM pg_proc WHERE oid IN(
 'app_private.platform_email_authorized()'::regprocedure,'app_private.platform_email_eligible(uuid)'::regprocedure,
 'public.contratpro_platform_email_status()'::regprocedure,'public.contratpro_platform_email_revoke()'::regprocedure)
 AND proowner='postgres'::regrole AND prosecdef)=4 AS email_auth_calls_have_own_authority,`);
post=post.replaceAll('0030_POSTCHECK_PASSED_PROVISION_NOT_REPLAYED','0030_BRIDGE_POSTCHECK_PASSED_PROVISION_NOT_REPLAYED').replaceAll('0030_POSTCHECK_REVIEW_REQUIRED_NO_RETRY','0030_BRIDGE_POSTCHECK_REVIEW_REQUIRED_NO_RETRY');
const dir=new URL('supabase/migration-candidates/sql-editor-0030-bridge-v2/',root);await mkdir(dir,{recursive:true});
for(const [name,bytes]of [['20261202003000_billing_auth_bridge.sql',sql],['postcheck.readonly.sql',post]]){
 const url=new URL(name,dir);let previous=null;try{previous=await readFile(url,'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}
 if(previous!==null)assert.equal(previous,bytes,'never overwrite a different derivative');else await writeFile(url,bytes,{flag:'wx'});
}
console.log('0030_BRIDGE_SQL_DERIVED_OFFLINE_NO_CONNECTION');
