import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parse} from 'pgsql-parser';
import {currentHistory} from './stage-e-gateway-email.mjs';

const load=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const sql=await load('supabase/verification/stage-e-catalogue-failure.readonly.sql');
test('diagnostic is parseable and bounded READ ONLY, one result, terminal ROLLBACK',async()=>{
 const tree=await parse(sql);
 const statements=tree.stmts.map(s=>s.stmt);
 assert.equal(statements.filter(s=>s.SelectStmt).length,1);
 assert.ok(statements.every(s=>s.TransactionStmt||s.VariableSetStmt||s.SelectStmt));
 assert.match(sql,/BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;/);
 assert.match(sql,/statement_timeout='10s'/);assert.match(sql,/lock_timeout='2s'/);
 assert.match(sql,/idle_in_transaction_session_timeout='30s'/);
 assert.match(sql,/ROLLBACK;\s*$/);
 assert.doesNotMatch(sql,/\b(?:COMMIT|SET ROLE)\b/i);
 const calls=[];const visit=v=>{if(!v||typeof v!=='object')return;if(v.FuncCall)calls.push(v.FuncCall.funcname.map(x=>x.String?.sval).join('.'));for(const x of Object.values(v))visit(x);};visit(tree);
 assert.ok(!calls.some(n=>/set_config|pg_advisory_xact_lock|contratpro_billing_platform/.test(n)));
});
test('reconciliation checks complete plan, receipt and audit; never treats UNKNOWN as absent',()=>{
 for(const key of ['plan_rows','exact_plan_rows','receipt_rows','matching_receipt_rows','matching_audit_rows'])assert.ok(sql.includes(key));
 assert.match(sql,/ABSENT_NO_CATALOGUE_COMMIT_OBSERVED/);
 assert.match(sql,/EXACT_COMMITTED_CATALOGUE_DO_NOT_RECREATE/);
 assert.match(sql,/DIVERGENT_OR_INCOMPLETE_STOP_NO_REPLAY/);
 assert.ok(sql.includes("'mutation_or_retry_authorized',false"));
 for(const h of currentHistory)assert.ok(sql.includes("'"+h+"'"));
});
test('all seven gateway counts and full campaign contract included without selecting secrets',async()=>{
 const gates=JSON.parse(await load('scripts/stage-e-operational-v1/gateways.json'));
 for(const g of gates)assert.ok(sql.includes('FROM '+g.table));
 const campaign=JSON.parse(await load('scripts/stage-e-operational-v1/campaign.json'));
 const expected=JSON.parse(sql.match(/SELECT '(\{"plan_key"[^\n]+)'::jsonb AS value/)[1]);
 assert.deepEqual(expected,campaign.technicalPlan);
 assert.doesNotMatch(sql,/\b(?:encrypted_password|access_token|refresh_token|secret)\b/i);
 assert.doesNotMatch(sql,/\.email\b/);
 assert.doesNotMatch(sql,/SELECT\s+(?:r\.)?(?:input|result|detail|prosrc)\s+FROM/i);
});
test('checks actual wrapper chain, invoker context, policy and permission layers without calling business RPC',()=>{
 for(const signature of ['public.contratpro_billing_platform(text,jsonb)','public.contratpro_billing_platform_before_a4(text,jsonb)',
  'app_private.billing_admin()','app_private.billing_catalog(jsonb)','app_private.platform_email_authorized()'])assert.ok(sql.includes(signature));
 for(const key of ['caller_execute','caller_schema_usage','writer_select','writer_insert','applicable_policies','security_definer','old_aal2_guard_present'])assert.ok(sql.includes(key));
 assert.doesNotMatch(sql,/\b(?:SELECT|PERFORM)\s+(?:public\.)?contratpro_billing_platform\s*\(/i);
 assert.doesNotMatch(sql,/request\.jwt|auth\.jwt\(\)\s*->/);
});
test('failed owner package and 80 source bindings remain byte-for-byte intact',async()=>{
 const raw=await readFile(new URL('./stage-e-provision-current.manifest.json',import.meta.url));
 assert.equal(createHash('sha256').update(raw).digest('hex'),'4e1ed20a1f2cb5f837dea976fab60d940df784aff2b60a46d6a81b8867f59479');
 const manifest=JSON.parse(raw);assert.equal(manifest.files.length,80);
 for(const f of manifest.files){const bytes=await readFile(new URL('../'+f.path,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256,f.path);}
 const source=await load('scripts/stage-e-provision-current.mjs');
 assert.ok(source.indexOf("await mark('catalogue-pending'")<source.indexOf("await mark('key-generation-authorized')"));
 assert.ok(source.indexOf("if(created.error)throw")<source.indexOf('keys=syntheticOrFutureBundle'));
});
