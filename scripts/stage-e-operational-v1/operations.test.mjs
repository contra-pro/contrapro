import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {parse} from 'pgsql-parser';
import {validateCampaign,catalogPacket,trialPacket,signerPacket,syntheticOrFutureBundle,sealPrivateBundle,openPrivateBundle,gatewaySteps,provisionWithBoundClient} from './operations.mjs';
import {reviewReadiness} from './evidence.mjs';
const campaign=JSON.parse(await readFile(new URL('./campaign.json',import.meta.url))),gateways=JSON.parse(await readFile(new URL('./gateways.json',import.meta.url)));
const aid='10000000-0000-4000-8000-000000000001',other='10000000-0000-4000-8000-000000000002';
const bundle=()=>{let n=0;return syntheticOrFutureBundle(size=>Buffer.alloc(size,++n));};
test('technical plan is finite, zero-price, time-limited and does not activate providers',()=>{assert.equal(validateCampaign(campaign),true);assert.equal(campaign.flagsProposal.commercialPayment,false);assert.equal(campaign.flagsProposal.workerStartup,false);for(const limits of [{...campaign.technicalPlan.limits,storage:null},{...campaign.technicalPlan.limits,contracts:'0'},{...campaign.technicalPlan.limits,vehicles:'99999999999999999999'}])assert.throws(()=>validateCampaign({...campaign,technicalPlan:{...campaign.technicalPlan,limits}}));});
test('catalog and trial use existing guarded public RPCs, never simulated Auth',()=>{
 assert.throws(()=>catalogPacket(campaign,{planId:aid,requestId:other,verifiedAdminAal2:false}));const p=catalogPacket(campaign,{planId:aid,requestId:other,verifiedAdminAal2:true});assert.equal(p.rpc,'contratpro_billing_platform');
 assert.throws(()=>trialPacket(campaign,{agencyId:aid,verifiedAgencyId:other,planId:aid,requestId:other,billingManage:true}));assert.throws(()=>trialPacket(campaign,{agencyId:aid,verifiedAgencyId:aid,planId:aid,requestId:other,billingManage:false}));
 assert.equal(trialPacket(campaign,{agencyId:aid,verifiedAgencyId:aid,planId:aid,requestId:other,billingManage:true}).args.p_action,'trial');
});
test('signer designation is explicit and agency-scoped',()=>{assert.throws(()=>signerPacket({agencyId:aid,verifiedAgencyId:other,membershipId:aid,requestId:other,revision:0}));assert.equal(signerPacket({agencyId:aid,verifiedAgencyId:aid,membershipId:aid,requestId:other,revision:0}).payload.action,'signer-grant');});
test('no implicit real entropy; synthetic keys independent and all provision values parameterized',()=>{
 assert.throws(()=>syntheticOrFutureBundle());assert.throws(()=>syntheticOrFutureBundle(n=>Buffer.alloc(n,1)));
 const keys=bundle(),steps=gatewaySteps(gateways,keys);assert.equal(steps.length,7);
 for(const step of steps){assert.ok(step.insertText.includes('$1'));assert.ok(!step.insertText.includes(keys[step.id]));assert.match(step.compareText,/secret=\$1/);}
 assert.throws(()=>gatewaySteps([{...gateways[0],table:'app_private.unrelated'},...gateways.slice(1)],keys));
});
function client({failAt,configured=0,matches=true,oldCiphertext=false}={}){const calls=[];let inserts=0;return {calls,async query(text,values){calls.push({text,parameterCount:values?.length??0});if(text.startsWith('INSERT')){if(++inserts===failAt)throw Error('synthetic secret diagnostic NEVER RETURN');return {rowCount:1,rows:[{singleton:true}]};}if(text.includes('AS ok'))return {rows:[{ok:true}]};if(text.includes('AS no_old_ciphertext'))return {rows:[{no_old_ciphertext:!oldCiphertext}]};if(text.includes('AS configured'))return {rows:[{configured}]};if(text.includes('AS matches'))return {rows:[{matches}]};return {rows:[]};},async end(){calls.push({text:'END'});}};}
const scope={authorized:true,projectRef:campaign.projectRef,exactRouteAndCaVerified:true,privateCaptureVerified:true};
test('prepared transport commits only after all seven bindings match and terminates',async()=>{const c=client();assert.equal((await provisionWithBoundClient(c,gatewaySteps(gateways,bundle()),scope)).gateways,7);assert.equal(c.calls.at(-2).text,'COMMIT');assert.equal(c.calls.at(-1).text,'END');});
test('partial provision, existing key or mismatch rolls back, terminates and emits no secret diagnostic',async()=>{
 for(const options of [{failAt:4},{configured:1},{matches:false},{oldCiphertext:true}]){const c=client(options);await assert.rejects(provisionWithBoundClient(c,gatewaySteps(gateways,bundle()),scope),/^Error: E_GATEWAY_STOP_NO_RETRY_NO_RAW_DIAGNOSTIC$/);assert.ok(c.calls.some(x=>x.text==='ROLLBACK'));assert.ok(!c.calls.some(x=>x.text==='COMMIT'));assert.equal(c.calls.at(-1).text,'END');}
});
test('missing approval/CA stops before opening transaction',async()=>{const c=client();await assert.rejects(provisionWithBoundClient(c,gatewaySteps(gateways,bundle()),{...scope,authorized:false}));assert.deepEqual(c.calls,[{text:'END'}]);});
test('untrusted SQL step is rejected before BEGIN',async()=>{const c=client(),steps=gatewaySteps(gateways,bundle());steps[0].insertText='DELETE FROM tenancy.agencies';await assert.rejects(provisionWithBoundClient(c,steps,scope));assert.deepEqual(c.calls,[{text:'END'}]);});
test('logging guard failure stops before any secret parameter is sent',async()=>{const c=client(),query=c.query;c.query=async(text,values)=>{if(text.includes('log_parameter_max_length'))throw Error('not permitted');return query(text,values);};await assert.rejects(provisionWithBoundClient(c,gatewaySteps(gateways,bundle()),scope));assert.ok(!c.calls.some(x=>x.parameterCount));assert.ok(c.calls.some(x=>x.text==='ROLLBACK'));});
test('already redacted sessions need no new SET privilege',async()=>{const c=client(),query=c.query;c.query=async(text,values)=>{if(text.startsWith('SELECT current_setting('))return {rows:[{value:'0'}]};if(text.startsWith('SET LOCAL log_parameter'))throw Error('must not execute');return query(text,values);};assert.equal((await provisionWithBoundClient(c,gatewaySteps(gateways,bundle()),scope)).gateways,7);});
test('unknown COMMIT result and failed termination never imply safe automatic retry',async()=>{
 const c=client(),query=c.query;c.query=async(text,values)=>{if(text==='COMMIT')throw Error('private network error');return query(text,values);};await assert.rejects(provisionWithBoundClient(c,gatewaySteps(gateways,bundle()),scope),e=>e.commitOutcome==='UNKNOWN'&&e.stage==='commit');
 const ended=client();ended.end=async()=>{throw Error('private termination error');};await assert.rejects(provisionWithBoundClient(ended,gatewaySteps(gateways,bundle()),scope),e=>e.message==='E_GATEWAY_CONNECTION_CLOSE_UNCONFIRMED_NO_RETRY'&&e.commitOutcome==='COMMITTED');
});
test('bootstrap proposal parses and preserves protected owner without destructive statements',async()=>{
 const sql=await readFile(new URL('./founder-role-bootstrap.proposal.sql',import.meta.url),'utf8');await parse(sql);
 assert.match(sql,/contratpro_operator.confirmation/);assert.match(sql,/E-APPROVED-ADDITIVE-TEST-AGENCY-ROLE-ONLY/);
 assert.ok(!/\b(?:DELETE|UPDATE|ALTER|TRUNCATE|GRANT|REVOKE)\b/i.test(sql.replace(/--[^\n]*/g,'').replace(/FOR UPDATE/g,'')));
 assert.ok(!/set_config\(['"](?:request|role|auth)/i.test(sql));assert.match(sql,/contract[s]\.deliver/);assert.ok(!sql.includes("'contracts.sign'"));
});
test('foreign evidence or missing read-only guarantees are rejected',()=>{assert.throws(()=>reviewReadiness([{readiness:{package:'other',status:'READONLY_METADATA_CAPTURED_REVIEW_REQUIRED'}}]));});
test('synthetic-only encrypted bundle authenticates before use and rejects tampering/source drift',()=>{
 const keys=bundle(),pass='SYNTHETIC-INDEPENDENT-كلمة-PASSPHRASE-NOT-FOR-DEPLOYMENT',binding='a'.repeat(64),sealed=sealPrivateBundle(keys,pass,binding);
 assert.deepEqual(openPrivateBundle(sealed,pass,binding),keys);assert.ok(!sealed.includes(Buffer.from(keys.a1)));
 const tampered=Buffer.from(sealed);tampered[40]^=1;
 for(const [bytes,password,sha]of [[tampered,pass,binding],[sealed,pass+'wrong',binding],[sealed,pass,'b'.repeat(64)]])assert.throws(()=>openPrivateBundle(bytes,password,sha),/E_PRIVATE_BUNDLE_AUTH_OR_BINDING_FAILED/);
 assert.throws(()=>sealPrivateBundle({...keys,unexpected:keys.a1},pass,binding),/E_PRIVATE_BUNDLE_INPUT_REJECTED/);
});
test('independent postcheck parses as one read-only result without secret values',async()=>{
 const sql=await readFile(new URL('./post-setup.readonly.sql',import.meta.url),'utf8'),ast=await parse(sql);
 assert.equal(ast.stmts.filter(s=>s.stmt.SelectStmt).length,1);for(const s of ast.stmts)assert.ok(['TransactionStmt','VariableSetStmt','SelectStmt'].includes(Object.keys(s.stmt)[0]));
 assert.match(sql,/REPEATABLE READ READ ONLY/);assert.match(sql,/ROLLBACK;\s*$/);assert.ok(!/SELECT\s+(?:\*|secret\b)|auth\.users|pg_get_functiondef/.test(sql));
});
