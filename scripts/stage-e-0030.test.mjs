import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parse} from 'pgsql-parser';
import {deriveMain,deriveGuard,derivePs,deriveWorkflowTest,deriveGuardTest} from './stage-e-0030-derive.mjs';
const root=new URL('../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');
const migration='supabase/migrations/20261202003000_billing_auth_schema_usage.sql';
test('0030 grants only schema USAGE to the existing NOLOGIN writer, atomically with history',async()=>{
 const sql=await read(migration);await parse(sql);
 assert.match(sql,/BEGIN;/);assert.match(sql,/COMMIT;\s*$/);
 assert.match(sql,/GRANT USAGE ON SCHEMA auth TO contratpro_billing_writer;/);
 const grants=sql.match(/^\s*GRANT [^;]+;/gm)??[];assert.equal(grants.length,1);
 assert.doesNotMatch(sql,/\b(?:BYPASSRLS|DISABLE ROW LEVEL SECURITY|SECURITY DEFINER|SET ROLE)\b/i);
 assert.match(sql,/INSERT INTO supabase_migrations\.schema_migrations\(version\) VALUES\('20261202003000'\)/);
 for(const marker of ['old_memberships','old_defaults','old_functions','old_relations','old_policies','old_schema_acls','old_data','old_auth_privileges'])assert.ok(sql.includes(marker));
 assert.match(sql,/pg_try_advisory_xact_lock/);assert.match(sql,/history_expected/);
});
test('independent postcheck is bounded READ ONLY, checks USAGE but denies CREATE and elevated roles',async()=>{
 const sql=await read('supabase/verification/stage-e-0030-postcheck.readonly.sql');const ast=await parse(sql);
 assert.equal(ast.stmts.filter(s=>s.stmt.SelectStmt).length,1);
 assert.ok(ast.stmts.every(s=>s.stmt.TransactionStmt||s.stmt.VariableSetStmt||s.stmt.SelectStmt));
 assert.match(sql,/REPEATABLE READ READ ONLY/);assert.match(sql,/ROLLBACK;\s*$/);
 for(const k of ['10s','2s','30s','writer_auth_usage','writer_auth_create_absent','history_exact_0000_0030','audit_internal_policy','email_policy_retained','no_subscription_or_trial'])assert.ok(sql.includes(k));
});
test('exact real SQL chain requires auth schema access and audit scope is set before the INSERT',async()=>{
 const old=await read('supabase/migration-candidates/sql-editor-development-v3/20261124002000_billing_sql_editor_dev_v3.sql');
 const policy=await read('supabase/migrations/20261201002900_platform_email_stepup.sql');
 assert.match(policy,/s\.subject=auth\.uid\(\) AND a\.state='active'/);
 assert.match(policy,/IF NOT app_private\.platform_email_authorized\(\)/);
 const body=old.slice(old.indexOf('CREATE FUNCTION public.contratpro_billing_platform('),old.indexOf('GRANT USAGE ON SCHEMA tenancy'));
 assert.ok(body.indexOf("set_config('contratpro.billing_internal','true',true)")<body.indexOf('INSERT INTO app_private.billing_audit'));
 assert.ok(old.includes("current_setting(''contratpro.billing_internal'',true)=''true''"));
 assert.ok(old.includes('GRANT INSERT ON app_private.billing_trial_history,app_private.billing_audit,app_private.billing_receipts'));
});
test('post0030 continuation is an exact minimal derivative, preserves originals and rejects old history before OTP',async()=>{
 const m=await read('scripts/stage-e-provision-current-0030.mjs');
 const g=await read('scripts/stage-e-gateway-email-0030.mjs');
 const p=await read('scripts/stage-e-provision-current-0030.ps1');
 assert.ok(m.includes("'scripts/stage-e-provision-current.manifest.json','4e1ed20a1f2cb5f837dea976fab60d940df784aff2b60a46d6a81b8867f59479'"));
 assert.match(m,/historyRows:31/);assert.match(m,/LIMIT 32/);assert.match(g,/20261202003000/);
 assert.ok(g.includes('AS catalogue_authority_ready'));
 assert.ok(m.indexOf('currentGatewayBaseline(c,b)')<m.indexOf("await mark('password-login')"));
 assert.ok(p.includes('stage-e-provision-current-0030.mjs'));
 assert.ok(m.includes('ContratPro-E-current'));assert.ok(p.includes('Prepare always creates a fresh unique attempt'));
 assert.equal(m,deriveMain(await read('scripts/stage-e-provision-current.mjs')));
 assert.equal(g,deriveGuard(await read('scripts/stage-e-gateway-email.mjs')));
 assert.equal(p,derivePs(await read('scripts/stage-e-provision-current.ps1')));
 assert.equal(await read('scripts/stage-e-provision-current-0030.test.mjs'),deriveWorkflowTest(await read('scripts/stage-e-provision-current.test.mjs')));
 assert.equal(await read('scripts/stage-e-gateway-email-0030.test.mjs'),deriveGuardTest(await read('scripts/stage-e-gateway-email.test.mjs')));
 const old=await read('scripts/stage-e-provision-current.manifest.json');
 assert.equal(createHash('sha256').update(old).digest('hex'),'4e1ed20a1f2cb5f837dea976fab60d940df784aff2b60a46d6a81b8867f59479');
 for(const f of JSON.parse(old).files){const b=await readFile(new URL(f.path,root));assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256,f.path);}
});
