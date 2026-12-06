// Pure preparation functions. No network client, SQL execution, environment writes or real entropy source.
import assert from 'node:assert/strict';
import {encryptBuffer,decryptor} from '../same-project-upgrade-v2/crypto.mjs';
export const projectRef='gllsiklbvqpxzucvkehw';
export const additivePermissions=['billing.view','billing.manage','contracts.deliver','sheets.view','sheets.manage'];
const metrics=['contracts','vehicles','team','templates','documents','signatures','email','sheets','storage'];
const keyNames=['a1','renderer','signing','delivery','sheets','billing','maintenance','deliveryEncryption','deliveryDerivation','sheetsEncryption','maintenanceBearer'];
function validateKeys(keys){assert.deepEqual(Object.keys(keys).sort(),[...keyNames].sort());assert.equal(new Set(Object.values(keys)).size,11);for(const value of Object.values(keys))assert.match(value,/^[a-f0-9]{64}$/);}
const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(s);
export function validateCampaign(c){
 assert.equal(c.projectRef,projectRef);assert.equal(c.agencyName,'ContratPro E2 TEST 01');assert.equal(c.executionAuthorized,false);
 const p=c.technicalPlan;assert.equal(p.amount_minor,'0');assert.equal(p.currency,'MAD');assert.equal(p.interval,'month');assert.equal(p.trial_days,14);
 assert.deepEqual([...p.features].sort(),[...metrics].sort());assert.deepEqual(Object.keys(p.limits).sort(),[...metrics].sort());
 for(const value of Object.values(p.limits))assert.ok(typeof value==='string'&&/^[1-9][0-9]{0,18}$/.test(value)&&BigInt(value)<=9223372036854775807n,'finite nonzero limits required');
 assert.deepEqual(c.targetFounderAdditivePermissions,additivePermissions);assert.equal(c.fixtureBudget.newAuthAccounts,0);assert.equal(c.flagsProposal.workerStartup,false);return true;
}
export function catalogPacket(c,{planId,requestId,verifiedAdminAal2}){
 validateCampaign(c);assert.ok(uuid(planId)&&uuid(requestId));assert.equal(verifiedAdminAal2,true,'real independently authorized platform administrator required');
 return {rpc:'contratpro_billing_platform',args:{p_action:'catalog',p_input:{...c.technicalPlan,id:planId,requestId}}};
}
export function trialPacket(c,{agencyId,verifiedAgencyId,planId,requestId,billingManage}){
 validateCampaign(c);assert.ok([agencyId,planId,requestId].every(uuid));assert.equal(agencyId,verifiedAgencyId);assert.equal(billingManage,true,'explicit tenant billing.manage required');
 return {rpc:'contratpro_billing_agency',args:{p_agency_id:agencyId,p_action:'trial',p_input:{planId,requestId}}};
}
export function signerPacket({agencyId,verifiedAgencyId,membershipId,requestId,revision}){
 assert.equal(agencyId,verifiedAgencyId);assert.ok([agencyId,membershipId,requestId].every(uuid));assert.ok(Number.isSafeInteger(revision)&&revision>=0);
 return {gateway:'contratpro_a1',payload:{agencyId,action:'signer-grant',input:{requestId,membershipId,revision,enabled:true,name:'Signataire agence TEST UNIQUEMENT'}}};
}
export function syntheticOrFutureBundle(entropy){
 assert.equal(typeof entropy,'function','no default real entropy/generation path');
 const names=keyNames;
 const keys={};for(const name of names){const bytes=entropy(32);assert.ok(Buffer.isBuffer(bytes)&&bytes.length===32);keys[name]=bytes.toString('hex');}
 assert.equal(new Set(Object.values(keys)).size,names.length,'all keys must be independent');return keys;
}
export function sealPrivateBundle(keys,passphrase,evidenceSha256){
 try{assert.match(evidenceSha256,/^[a-f0-9]{64}$/);validateKeys(keys);
  return encryptBuffer(Buffer.from(JSON.stringify({kind:'CONTRATPRO_E_KEY_BUNDLE',version:1,projectRef,evidenceSha256,keys})),passphrase);
 }catch{throw Error('E_PRIVATE_BUNDLE_INPUT_REJECTED');}
}
export function openPrivateBundle(bytes,passphrase,evidenceSha256){
 try{assert.ok(bytes.length>=52&&bytes.length<=16384);const d=decryptor(bytes.subarray(0,36),bytes.subarray(-16),passphrase),raw=Buffer.concat([d.update(bytes.subarray(36,-16)),d.final()]);
  const data=JSON.parse(raw.toString('utf8'));raw.fill(0);assert.equal(data.kind,'CONTRATPRO_E_KEY_BUNDLE');assert.equal(data.version,1);assert.equal(data.projectRef,projectRef);assert.equal(data.evidenceSha256,evidenceSha256);validateKeys(data.keys);return data.keys;
 }catch{throw Error('E_PRIVATE_BUNDLE_AUTH_OR_BINDING_FAILED');}
}
export function gatewaySteps(gateways,keys){
 try{
 const allowed={a1:'app_private.a1_gateway_key',renderer:'app_private.document_renderer_key',signing:'app_private.signing_gateway_key',delivery:'app_private.delivery_gateway_key',sheets:'app_private.sheets_gateway_key',billing:'app_private.billing_gateway_key',maintenance:'app_private.maintenance_key'};
 assert.equal(gateways.length,7);assert.equal(new Set(gateways.map(g=>g.id)).size,7);
 for(const g of gateways){assert.ok(Object.hasOwn(allowed,g.id));assert.equal(g.table,allowed[g.id]);assert.match(keys[g.id]??'',/^[a-f0-9]{64}$/);}
 assert.equal(new Set(gateways.map(g=>keys[g.id])).size,7);
 return gateways.map(g=>({id:g.id,emptyText:`SELECT count(*)::integer AS configured FROM ${g.table}`,
  insertText:`INSERT INTO ${g.table}(singleton,secret) VALUES(true,$1) RETURNING singleton`,
  compareText:`SELECT count(*)=1 AND COALESCE(bool_and(secret=$1),false) AS matches FROM ${g.table}`,
  values:[keys[g.id]]}));
 }catch{throw Error('E_GATEWAY_INPUT_REJECTED_NO_RAW_VALUE');}
}
// Injected private transport only. CLI does not create one. Tests use an in-memory mock.
// A future owner operator must establish TLS/CA, target route, private stdin/ACL and approval bindings FIRST.
export async function provisionWithBoundClient(client,steps,scope){
 let begun=false,commitAttempted=false,committed=false,stage='bindings';try{
  assert.equal(scope.authorized,true);assert.equal(scope.projectRef,projectRef);assert.equal(scope.exactRouteAndCaVerified,true);assert.equal(scope.privateCaptureVerified,true);
  const tables={a1:'app_private.a1_gateway_key',renderer:'app_private.document_renderer_key',signing:'app_private.signing_gateway_key',delivery:'app_private.delivery_gateway_key',sheets:'app_private.sheets_gateway_key',billing:'app_private.billing_gateway_key',maintenance:'app_private.maintenance_key'};
  const canonical=gatewaySteps(steps.map(s=>({id:s.id,table:tables[s.id]})),Object.fromEntries(steps.map(s=>[s.id,s.values?.[0]])));
  for(let i=0;i<canonical.length;i++){assert.equal(steps[i].values.length,1);for(const field of ['emptyText','insertText','compareText'])assert.equal(steps[i][field],canonical[i][field]);}
  await client.query('BEGIN');begun=true;
  stage='timeouts-and-logging';
  for(const text of ["SET LOCAL statement_timeout='5s'","SET LOCAL lock_timeout='1s'","SET LOCAL idle_in_transaction_session_timeout='30s'"])await client.query(text);
  for(const setting of ['log_parameter_max_length','log_parameter_max_length_on_error']){
   const current=await client.query(`SELECT current_setting('${setting}') AS value`);
   if(current.rows[0]?.value!=='0')await client.query(`SET LOCAL ${setting}=0`);
  }
  stage='server-binding';const binding=await client.query("SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('transaction_read_only')='off' AND current_setting('log_parameter_max_length')='0' AND current_setting('log_parameter_max_length_on_error')='0' AS ok");assert.equal(binding.rows[0]?.ok,true);
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended('contratpro-e-initial-gateway-provision',0))");
  stage='encrypted-history-inventory';const inventory=await client.query('SELECT NOT EXISTS(SELECT FROM app_private.delivery_payloads) AND NOT EXISTS(SELECT FROM app_private.sheets_connections WHERE envelope IS NOT NULL) AS no_old_ciphertext');assert.equal(inventory.rows[0]?.no_old_ciphertext,true,'initial keys only; preserve unknown historical ciphertext');
  stage='empty-check';
  for(const step of steps){const result=await client.query(step.emptyText);assert.equal(result.rows[0]?.configured,0,'no overwrite/rotation/retry');}
  stage='insert';for(const step of steps){const result=await client.query(step.insertText,step.values);assert.equal(result.rowCount,1);}
  stage='compare';for(const step of steps){const result=await client.query(step.compareText,step.values);assert.equal(result.rows[0]?.matches,true);}
  stage='commit';commitAttempted=true;await client.query('COMMIT');committed=true;begun=false;return {status:'GATEWAYS_PROVISIONED_AND_MATCHED',gateways:steps.length,secretsReturned:false};
 }catch{let rollbackAcknowledged=false;if(begun){try{await client.query('ROLLBACK');rollbackAcknowledged=true;}catch{}}
  const error=Error('E_GATEWAY_STOP_NO_RETRY_NO_RAW_DIAGNOSTIC');error.stage=stage;error.commitOutcome=commitAttempted?'UNKNOWN':'NOT_ATTEMPTED';error.rollbackAcknowledged=rollbackAcknowledged;throw error;
 }finally{try{await client.end();}catch{const error=Error('E_GATEWAY_CONNECTION_CLOSE_UNCONFIRMED_NO_RETRY');error.commitOutcome=committed?'COMMITTED':commitAttempted?'UNKNOWN':'NOT_ATTEMPTED';throw error;}}
}
