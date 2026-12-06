import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parse} from 'pgsql-parser';
import {parsePlPgSQL} from 'libpg-query';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const dir='supabase/migration-candidates/sql-editor-0030-bridge-v2/';
test('bridge derivative has no managed schema grant and retains atomic history/guards',async()=>{
 const sql=await read(dir+'20261202003000_billing_auth_bridge.sql');await parse(sql);
 assert.doesNotMatch(sql,/GRANT\s+USAGE\s+ON\s+SCHEMA\s+auth/i);
 assert.doesNotMatch(sql,/WITH\s+ADMIN\s+TRUE|DISABLE ROW LEVEL SECURITY|SET\s+SESSION\s+AUTHORIZATION/i);
 assert.match(sql,/GRANT EXECUTE ON FUNCTION app_private\.provisioning_subject\(\) TO contratpro_billing_writer/);
 assert.match(sql,/history_expected/);assert.match(sql,/COMMIT;\s*$/);
 for(const x of ['old_memberships','old_defaults','old_functions','old_relations','old_policies','old_schema_acls','old_data'])assert.ok(sql.includes(x));
});
test('billing replacement is only the authenticated subject bridge; Email OTP and active mapping remain first',async()=>{
 const sql=await read(dir+'20261202003000_billing_auth_bridge.sql');
 const body=sql.match(/AS \$replacement\$([\s\S]*?)\$replacement\$/)[1];
 assert.match(body,/IF NOT app_private\.platform_email_authorized\(\)/);
 assert.match(body,/s\.subject=app_private\.provisioning_subject\(\) AND a\.state='active'/);
 assert.doesNotMatch(body,/auth\.(?:uid|jwt)\(|current_setting|aal2/);
 const old=await read('supabase/migrations/20261201002900_platform_email_stepup.sql');
 const before=old.match(/AS \$body\$([\s\S]*?)\$body\$\$sql\$/)[1];
 const normalize=s=>s.replace(/\s+/g,' ').trim();
 assert.equal(normalize(body),normalize(before.replace('auth.uid()','app_private.provisioning_subject()')));
});
test('existing secure bridge and minimal temporary authority must be fully restored',async()=>{
 const sql=await read(dir+'20261202003000_billing_auth_bridge.sql');
 for(const marker of ['expected_bridge','observed_tokens','expected_tokens','BRIDGE_SOURCE_DRIFT','old_bridge_acl','old_billing_acl','NO_NEW_ADMIN_AUTHORITY','AUTH_SCHEMA_UNCHANGED'])assert.ok(sql.includes(marker));
 assert.match(sql,/REVOKE contratpro_billing_writer FROM postgres GRANTED BY postgres RESTRICT/);
 assert.match(sql,/edge\.inherit_option/);assert.match(sql,/edge\.set_option/);
});
test('independent validation keeps auth schema unavailable and checks secure bridges plus billing dependencies',async()=>{
 const sql=await read(dir+'postcheck.readonly.sql');const ast=await parse(sql);
 assert.equal(ast.stmts.filter(s=>s.stmt.SelectStmt).length,1);
 assert.ok(ast.stmts.every(s=>s.stmt.SelectStmt||s.stmt.TransactionStmt||s.stmt.VariableSetStmt));
 for(const x of ['READ ONLY','ROLLBACK;','auth_schema_not_delegated','billing_uses_bridge','bridge_internal_only','email_policy_retained','billing_dependency_bridges_ready','no_subscription_or_trial'])assert.ok(sql.includes(x));
});
test('failed0030 and all original execution bindings remain immutable',async()=>{
 const raw=await read('scripts/stage-e-provision-current-0030.manifest.json');
 assert.equal(createHash('sha256').update(raw).digest('hex'),'debe21d0b7efb98b55e24b5949a05a20ce0fcf43314952a6523fe59bd22a1e7a');
 for(const f of JSON.parse(raw).files){const bytes=await readFile(new URL('../'+f.path,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256,f.path);}
});
test('offline parser checks the DO block and actual replacement function, without SQL execution',async()=>{
 const sql=await read(dir+'20261202003000_billing_auth_bridge.sql');
 const body=sql.match(/DO \$fix\$([\s\S]*?)\$fix\$/)[1];
 await parsePlPgSQL('CREATE FUNCTION syntax_only() RETURNS void LANGUAGE plpgsql AS $syntax$'+body+'$syntax$;');
 const definition=sql.match(/EXECUTE \$definition\$([\s\S]*?)\$definition\$/)[1];
 await parse(definition);await parsePlPgSQL(definition);
});
test('billing agency path already uses receipt bridge; remaining Email OTP Auth calls run as postgres',async()=>{
 const rental=await read('supabase/migration-candidates/sql-editor-development-v1/20261120001300_rental_contracts_sql_editor_dev_v1.sql');
 assert.match(rental,/GRANT EXECUTE ON FUNCTION app_private\.receipt_auth_uid\(\),app_private\.canonical_auth_user\(\) TO contratpro_rental_writer/);
 const member=rental.slice(rental.indexOf('CREATE FUNCTION app_private.rental_member('),rental.indexOf('CREATE POLICY rental_client'));
 assert.match(member,/app_private\.canonical_auth_user\(\)/);assert.doesNotMatch(member,/auth\.(?:uid|jwt)\(/);
 const policy=await read('supabase/migrations/20261201002900_platform_email_stepup.sql');
 for(const fn of ['app_private.platform_email_authorized','public.contratpro_platform_email_status','public.contratpro_platform_email_revoke']){
  const declaration=policy.slice(policy.indexOf('CREATE FUNCTION '+fn),policy.indexOf('REVOKE ALL ON FUNCTION '+fn));
  assert.match(declaration,/SECURITY DEFINER/);assert.match(declaration,/auth\.(?:uid|jwt)\(/);
 }
 const report=JSON.parse(await read('docs/faithful-canonical-proof.json'));
 assert.equal(report.subjectViaReceiptAuthUid,true);assert.equal(report.canonicalMappingInnerJoinAndActiveIdentity,true);
});
test('subject bridge is data-free and guards real gateway provenance, identity and expiration',async()=>{
 const sql=await read(dir+'20261202003000_billing_auth_bridge.sql');
 const b=sql.match(/\$expected_bridge\$([\s\S]*?)\$expected_bridge\$/)[1];
 for(const key of ["session_user<>'authenticator'","IS DISTINCT FROM 'authenticated'","claims->>'sub'","claims->>'iss'","claims->>'aud'","claims->>'is_anonymous'","pg_catalog.clock_timestamp()"])
  assert.ok(b.includes(key),key);
 assert.doesNotMatch(b,/\b(?:INSERT|UPDATE|DELETE|FROM auth\.users|FROM auth\.sessions)\b/);
 const replacement=sql.match(/AS \$replacement\$([\s\S]*?)\$replacement\$/)[1];
 assert.ok(replacement.indexOf('platform_email_authorized()')<replacement.indexOf('provisioning_subject()'));
});
