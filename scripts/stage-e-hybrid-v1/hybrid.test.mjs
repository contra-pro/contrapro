import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parse} from 'pgsql-parser';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {catalogPacket,assertCatalogContract,assertReadiness} from './policy.mjs';
import {catalogPacket as historicalCatalogPacket} from '../stage-e-operational-v1/operations.mjs';
const campaign=JSON.parse(await readFile(new URL('../stage-e-operational-v1/campaign.json',import.meta.url)));
const id='10000000-0000-4000-8000-000000000001',requestId='10000000-0000-4000-8000-000000000002';
const reason='Campagne synthetique ContratPro, sans paiement';
test('catalogue reproduces the managed SQL contract, not merely an accepting RPC double',async()=>{
 const sql=await readFile(new URL('../../supabase/migration-candidates/sql-editor-development-v3/20261124002000_billing_sql_editor_dev_v3.sql',import.meta.url),'utf8');
 assert.match(sql,/actor:=app_private\.billing_admin\(\)/);
 assert.match(sql,/p_input->>'requestId' IS NULL OR length\(trim\(COALESCE\(p_input->>'reason',''\)\)\)<3/);
 assert.match(sql,/p_action='catalog' THEN result:=app_private\.billing_catalog\(p_input->'plan'\)/);
 const old=historicalCatalogPacket(campaign,{planId:id,requestId,verifiedAdminAal2:true});
 assert.throws(()=>assertCatalogContract(old),/E_CATALOG_CONTRACT/);
 const packet=catalogPacket(campaign,{planId:id,requestId,reason,verifiedAdminAal2:true});
 assertCatalogContract(packet);
 assert.deepEqual(Object.keys(packet.args.p_input).sort(),['plan','reason','requestId']);
 assert.deepEqual(packet.args.p_input.plan,{...campaign.technicalPlan,id});
 const a4=await readFile(new URL('../../supabase/migration-candidates/sql-editor-development-v3/20261126002400_archive_sheets_billing_sql_editor_dev_v3.sql',import.meta.url),'utf8');
 assert.match(a4,/RETURN public\.contratpro_billing_platform_before_a4\(p_action,p_input\)/);
});
test('catalogue rejects missing reason, malformed identity, AAL1 and altered finite quotas',()=>{
 for(const patch of [{reason:''},{reason:' x '},{requestId:'bad'},{planId:'bad'},{verifiedAdminAal2:false}])assert.throws(()=>catalogPacket(campaign,{planId:id,requestId,reason,verifiedAdminAal2:true,...patch}));
 assert.throws(()=>catalogPacket({...campaign,technicalPlan:{...campaign.technicalPlan,limits:{...campaign.technicalPlan.limits,contracts:'0'}}},{planId:id,requestId,reason,verifiedAdminAal2:true}));
});
test('resource readiness is an explicit bound owner decision; defaults never start a trial',async()=>{
 const template=JSON.parse(await readFile(new URL('./readiness.template.json',import.meta.url)));
 assert.throws(()=>assertReadiness(template,'a'.repeat(64)));
 const ready={...template,resourcesReady:true,profileSha256:'a'.repeat(64),evidenceSha256:'b'.repeat(64),checks:Object.fromEntries(Object.keys(template.checks).map(k=>[k,true]))};
 assertReadiness(ready,'a'.repeat(64));
 for(const r of [{...ready,resourcesReady:false},{...ready,profileSha256:'c'.repeat(64)},{...ready,checks:{...ready.checks,docxConfinement:false}},{...ready,checks:{...ready.checks,extra:true}}])assert.throws(()=>assertReadiness(r,'a'.repeat(64)));
});
test('SQL Editor derivatives parse, have no temporary state and retain tenant-scoped guards',async()=>{
 for(const name of ['founder.precheck.readonly.sql','founder.bootstrap.sql','founder.postcheck.readonly.sql']){
  const sql=await readFile(new URL('./'+name,import.meta.url),'utf8');await parse(sql);
  assert.ok(!/CREATE\s+(?:OR\s+REPLACE\s+)?(?:TEMP|FUNCTION)|pg_temp|ON COMMIT|request\.jwt|SET ROLE|GRANT\s/i.test(sql));
  for(const s of ['statement_timeout','lock_timeout','idle_in_transaction_session_timeout','ContratPro E2 TEST 01','0000','0028'])assert.ok(sql.includes(s),name+': '+s);
  if(name.includes('readonly')){assert.match(sql,/READ ONLY/);assert.match(sql,/ROLLBACK;\s*$/);assert.ok(!/\b(?:INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(sql));}
  else{assert.match(sql,/pg_advisory_xact_lock/);assert.match(sql,/FOR UPDATE/);assert.match(sql,/COMMIT;\s*$/);assert.ok(!/INSERT INTO (?:auth|platform|supabase_migrations|migration_control)\./i.test(sql));}
 }
});
test('complete original scope remains tracked; no flag, worker or production acceptance is implied',async()=>{
 const p=JSON.parse(await readFile(new URL('./activation-profile.json',import.meta.url)));
 assert.deepEqual(p.preservedRequirements,campaign.preservedRequirements);assert.equal(p.executionAuthorized,false);assert.equal(p.buildsAuthorized,0);assert.equal(p.restartsAuthorized,0);assert.equal(p.providerBudgetsProposed.workerCalls,0);
 assert.deepEqual(p.modules.map(m=>m.id),['clients-drivers','vehicles','rentals-ledger','templates-pdf-docx','contracts-generation','signatures','delivery-email','manual-whatsapp','google-sheets','billing-entitlements','team-signers','branding-settings','archives','reminders-recovery-workers']);
 const scope=await readFile(new URL('../../docs/mvp-scope-reconciliation.md',import.meta.url),'utf8');for(let i=0;i<=12;i++)assert.ok(scope.includes('### P'+i+' '));
});
test('actual runner Check succeeds with isolation active and rejects wrong pins before any private input',async()=>{
 const bytes=await readFile(new URL('./manifest.json',import.meta.url)),hash=createHash('sha256').update(bytes).digest('hex');
 const invoke=async pin=>{const p=spawn(process.execPath,['--require',fileURLToPath(new URL('../ui-review/isolate.cjs',import.meta.url)),fileURLToPath(new URL('./runner.mjs',import.meta.url)),'Check',pin],{stdio:['ignore','pipe','pipe'],windowsHide:true});let out='',err='';p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x);const code=await new Promise((resolve,reject)=>{p.on('error',reject);p.on('close',resolve);});return {code,out,err};};
 const good=await invoke(hash);assert.equal(good.code,0,good.err);assert.equal(JSON.parse(good.out).status,'HYBRID_PACKAGE_VERIFIED_NO_CONNECTION');assert.equal(good.err,'');
 const bad=await invoke('0'.repeat(64));assert.equal(bad.code,1);assert.equal(JSON.parse(bad.out).status,'HYBRID_STOP_NO_RETRY');assert.ok(!bad.out.includes('prompt'));assert.equal(bad.err,'');
});
