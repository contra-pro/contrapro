import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parse} from 'pgsql-parser';
import {createClient} from '@supabase/supabase-js';
import {execute,targetBinding,adminBinding} from './workflow.mjs';
import {catalogPacket,assertCatalogContract,resourceChecks} from './policy.mjs';
import {sealPrivateBundle} from '../stage-e-operational-v1/operations.mjs';
const b=JSON.parse(await readFile(new URL('../stage-e-provision-v2/bindings.json',import.meta.url))),campaign=JSON.parse(await readFile(new URL('../stage-e-operational-v1/campaign.json',import.meta.url))),gateways=JSON.parse(await readFile(new URL('../stage-e-operational-v1/gateways.json',import.meta.url)));
const founder='10000000-0000-4000-8000-000000000001',admin='10000000-0000-4000-8000-000000000002',agency='10000000-0000-4000-8000-000000000003',planId='10000000-0000-4000-8000-000000000004';
const pass='SYNTHETIC-only-عربي-passphrase-1234';
const t={agency_id:agency,user_id:founder,membership_id:founder,subject:founder,revision:7};
const claims=(id,aal)=>({sub:id,iss:b.projectUrl+'/auth/v1',aud:'authenticated',role:'authenticated',exp:Date.now()/1000+3600,aal});
function harness(o={}){
 const queries=[],events=[],files=new Map(),rpcs=[],sessions=[],sqlEnds=[];
 let entropyCalls=0,connections=0,catalog=o.catalog!==false,trial=!!o.trial,signer=false,keyCount=0;
 const keys=Object.fromEntries(['a1','renderer','signing','delivery','sheets','billing','maintenance','deliveryEncryption','deliveryDerivation','sheetsEncryption','maintenanceBearer'].map((k,i)=>[k,Buffer.alloc(32,i+1).toString('hex')]));
 const query=async(text,values)=>{
  queries.push({text,values});if(o.sqlFail?.(text))throw Object.assign(Error('SYNTHETIC PRIVATE SQL'),{code:'42501'});
  if(text.includes('SELECT version FROM'))return {rows:Array.from({length:o.historyDrift?28:29},(_,i)=>({version:String(i).padStart(4,'0')}))};
  if(text.includes('AS agency_id,a.created_by_user_id'))return {rows:[t]};
  if(text.includes('AS memberships'))return {rows:[{memberships:o.member?1:0}]};
  if(text.includes('AS mapped'))return {rows:[{mapped:o.mapped!==false}]};
  if(text.includes('AS role_ready'))return {rows:[{role_ready:o.roleReady!==false}]};
  if(text.includes('AS no_trial'))return {rows:[{no_trial:!trial}]};
  if(text.includes('AS trial_ready'))return {rows:[{trial_ready:trial&&!o.expiredTrial}]};
  if(text.includes('AS enabled_signers'))return {rows:[{enabled_signers:signer||o.existingSigner?'1':'0',founder_signer:signer||!!o.existingSigner,explicit_sign:signer||!!o.existingSigner}]};
  if(text.includes('SELECT id,plan_key'))return {rows:catalog?[{id:planId,...campaign.technicalPlan,...(o.planDrift?{trial_days:30}:{}),archived:false}]:[]};
  if(text.includes('AS no_old_ciphertext'))return {rows:[{no_old_ciphertext:!o.oldCiphertext}]};
  if(text.startsWith('SELECT current_setting('))return {rows:[{value:'0'}]};
  if(text.includes('AS matches'))return {rows:[{matches:!o.keyMismatch}]};
  if(text.includes('AS configured'))return {rows:[{configured:o.existingKeys?1:0}]};
  if(text.includes('AS count'))return {rows:[{count:o.existingKeys?1:0}]};
  if(text.includes('(singleton,secret)')){keyCount++;return {rows:[{singleton:true}],rowCount:1};}
  if(text.includes('AS ok'))return {rows:[{ok:!o.bindingDrift}]};
  return {rows:[]};
 };
 const makeAuth=()=>{
  const id=sessions.length===0?(o.adminIsFounder?founder:admin):(o.wrongFounder?admin:founder);let aal='aal1';const s={id,closed:false};sessions.push(s);
  return {auth:{async signInWithPassword(){return o.badLogin?{error:{code:'invalid_credentials'}}:{data:{user:{id}}};},async getUser(){return {data:{user:{id}}};},async getClaims(){return {data:{claims:claims(id,aal)}};},async signOut(){s.closed=true;return o.closeAuthFail?{error:{}}:{};},
   mfa:{async listFactors(){return {data:{totp:o.noFactor?[]:[{id:admin,status:'verified'}]}};},async challengeAndVerify(){if(o.badMfa)return {error:{}};aal='aal2';return {};}}},
   async rpc(name,args){rpcs.push({name,args,id,aal});if(o.rpcFail===name)return {error:{code:'42501',message:'PRIVATE SYNTHETIC'}};
    if(name==='contratpro_billing_platform'){assertCatalogContract({rpc:name,args});assert.equal(id,admin);assert.equal(aal,'aal2');catalog=true;h.catalogId=args.p_input.plan.id;}
    if(name==='contratpro_billing_agency'){assert.equal(id,founder);assert.equal(args.p_agency_id,agency);assert.equal(args.p_action,'trial');trial=true;}
    if(name==='contratpro_a1'){assert.equal(id,founder);const p=JSON.parse(args.p_payload);assert.equal(p.action,'signer-grant');assert.equal(p.agencyId,agency);assert.equal(p.input.revision,7);signer=true;}
    return {data:{ok:true}};
   }};
 };
 const d={bindings:b,campaign,gateways,profileSha256:'a'.repeat(64),readiness:{projectRef:b.projectRef,agencyName:b.agencyName,resourcesReady:true,profileSha256:'a'.repeat(64),evidenceSha256:'b'.repeat(64),checks:Object.fromEntries(resourceChecks.map(k=>[k,true]))},
  ask:async name=>name==='adminOtp'?'123456':name.startsWith('vault')?pass:'SYNTHETIC-ONLY',
  makeDb:async()=>{const n=++connections;return {query:async(text,params)=>{const result=await query(text,params);if(text.includes('SELECT id,plan_key')&&h.catalogId&&result.rows[0])result.rows[0].id=h.catalogId;return result;},end:async()=>{sqlEnds.push(n);if(o.closeSqlFail)throw Error('PRIVATE');}};},makeAuth,
  entropy:size=>Buffer.alloc(size,++entropyCalls),record:async(name,meta)=>{events.push({name,meta});if(o.recordFail===name)throw Error('E_CHECKPOINT_FAILED');},
  writePrivate:async(name,data)=>{assert.ok(!files.has(name));files.set(name,Buffer.from(data));},
  loadGatewaySource:async()=>({targetBinding:o.sourceDrift?'bad':targetBinding(b,t),adminBinding:adminBinding(b,admin),vault:sealPrivateBundle(keys,pass,b.evidenceSha256)})};
 const h={d,queries,events,files,rpcs,sessions,sqlEnds,get entropyCalls(){return entropyCalls;},get connections(){return connections;},get keyCount(){return keyCount;}};return h;
}
test('catalogue only: corrected real contract, no keys, role bootstrap, trial or signer',async()=>{
 const h=harness({catalog:false}),r=await execute('Catalog',h.d);assert.equal(r.status,'CATALOG_CREATED_NO_TRIAL');assert.equal(h.entropyCalls,0);assert.equal(h.files.size,0);assert.deepEqual(h.rpcs.map(x=>x.name),['contratpro_billing_platform']);assert.equal(r.trialStarted,false);assert.ok(h.sessions.every(s=>s.closed));
});
test('identical catalogue is read-only; divergent catalogue stops without mutation',async()=>{
 const h=harness();assert.equal((await execute('Catalog',h.d)).status,'CATALOG_EXACT_EXISTING_NO_TRIAL');assert.equal(h.rpcs.length,0);
 const drift=harness({planDrift:true});await assert.rejects(execute('Catalog',drift.d));assert.equal(drift.rpcs.length,0);
});
test('gateway step creates durable vault before seven atomic inserts, stages runtime without loading it',async()=>{
 const h=harness(),r=await execute('Gateways',h.d);assert.equal(r.status,'GATEWAYS_MATCHED_RUNTIME_STAGED_NOT_LOADED');assert.equal(h.entropyCalls,11);assert.equal(h.keyCount,7);assert.equal(h.rpcs.length,0);assert.equal(h.files.size,2);assert.equal(h.files.get('runtime.env').toString().trim().split('\n').length,10);
 assert.ok(h.events.findIndex(x=>x.name==='encrypted-vault-durable')<h.events.findIndex(x=>x.name==='gateway-transaction-pending'));assert.equal(r.trialStarted,false);
 for(const q of h.queries)await parse(q.text);
});
test('trial only uses exact founder JWT, bound keys, finite matching catalogue and readiness',async()=>{
 const h=harness(),r=await execute('Trial',h.d);assert.equal(r.status,'ONE_TECHNICAL_TRIAL_POSTCHECK_PASSED');assert.equal(h.entropyCalls,0);assert.equal(h.files.size,0);assert.deepEqual(h.rpcs.map(x=>x.name),['contratpro_billing_agency']);assert.ok(h.sessions.every(s=>s.closed));
});
test('signer only uses normal signed A1 command and latest membership revision; no committed step replay',async()=>{
 const h=harness({trial:true}),r=await execute('Signer',h.d);assert.equal(r.status,'FOUNDER_SIGNER_POSTCHECK_PASSED');assert.equal(h.entropyCalls,0);assert.deepEqual(h.rpcs.map(x=>x.name),['contratpro_a1']);assert.equal(h.queries.filter(x=>/^(?:INSERT|UPDATE|DELETE)/.test(x.text)).length,0);
});
test('unready trial stops before connection, authentication and entropy',async()=>{
 const h=harness();h.d.readiness.resourcesReady=false;await assert.rejects(execute('Trial',h.d));assert.equal(h.connections,0);assert.equal(h.sessions.length,0);assert.equal(h.entropyCalls,0);
});
test('AAL2, active independent mapping, history, tenant role and gateway guards fail closed',async()=>{
 for(const o of [{mapped:false},{adminIsFounder:true},{member:true},{badLogin:true},{badMfa:true},{noFactor:true},{historyDrift:true},{bindingDrift:true},{roleReady:false},{oldCiphertext:true},{existingKeys:true}]){
  const h=harness(o);await assert.rejects(execute('Gateways',h.d));assert.equal(h.entropyCalls,0,JSON.stringify(o));assert.equal(h.rpcs.length,0);assert.ok(h.sessions.every(s=>s.closed));
 }
});
test('wrong source, key mismatch, wrong founder, missing/drifted plan or previous trial cannot start another trial',async()=>{
 for(const o of [{sourceDrift:true},{keyMismatch:true},{wrongFounder:true},{catalog:false},{planDrift:true},{trial:true}]){const h=harness(o);await assert.rejects(execute('Trial',h.d));assert.equal(h.rpcs.length,0);assert.equal(h.entropyCalls,0);}
});
test('signer expiration/existing-signature prerequisites are not silently renewed or replayed',async()=>{
 for(const o of [{trial:false},{trial:true,expiredTrial:true},{trial:true,existingSigner:true}]){const h=harness(o);await assert.rejects(execute('Signer',h.d));assert.equal(h.rpcs.length,0);}
});
test('RPC outcome ambiguity retains phase/request evidence, closes sessions and never retries',async()=>{
 const h=harness({rpcFail:'contratpro_billing_agency'});await assert.rejects(execute('Trial',h.d),e=>e.commitOutcome==='UNKNOWN'&&e.phase==='rpc-mutation-pending');assert.equal(h.rpcs.length,1);assert.ok(h.sessions.every(s=>s.closed));assert.equal(h.events.filter(x=>x.name==='rpc-mutation-pending').length,1);
});
test('gateway COMMIT uncertainty retains encrypted evidence, no runtime staging and no retry',async()=>{
 const h=harness({sqlFail:x=>x==='COMMIT'});await assert.rejects(execute('Gateways',h.d),e=>e.commitOutcome==='UNKNOWN');assert.ok(h.files.has('gateway-vault.enc'));assert.ok(!h.files.has('runtime.env'));assert.equal(h.keyCount,7);assert.equal(h.queries.filter(q=>q.text==='COMMIT').length,1);
});
test('durable checkpoint or cleanup failure cannot yield successful receipt',async()=>{
 for(const o of [{recordFail:'encrypted-vault-durable'},{closeAuthFail:true},{closeSqlFail:true}]){const h=harness(o);await assert.rejects(execute('Gateways',h.d));if(o.recordFail)assert.equal(h.keyCount,0);}
});
test('actual installed Supabase SDK emits the corrected RPC JSON through a synthetic transport',async()=>{
 const p=catalogPacket(campaign,{planId,requestId:admin,reason:'Synthetic only',verifiedAdminAal2:true});let calls=0;
 const client=createClient(b.projectUrl,'sb_publishable_SYNTHETIC',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:async(url,init)=>{calls++;assert.equal(String(url),b.projectUrl+'/rest/v1/rpc/contratpro_billing_platform');assert.equal(init.method,'POST');assertCatalogContract({rpc:p.rpc,args:JSON.parse(init.body)});return new Response('{}',{status:200,headers:{'content-type':'application/json'}});}}});
 const r=await client.rpc(p.rpc,p.args);assert.equal(r.error,null);assert.equal(calls,1);
});
