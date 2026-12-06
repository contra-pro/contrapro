import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createClient} from '@supabase/supabase-js';
import {parse} from 'pgsql-parser';
import {executeProvision,setupFetch,makeCurrentSdk,publicProvisionResult} from './stage-e-provision-input.mjs';
import {currentHistory} from './stage-e-gateway-email-bridge.mjs';
const b={projectRef:'gllsiklbvqpxzucvkehw',projectUrl:'https://gllsiklbvqpxzucvkehw.supabase.co',agencyName:'ContratPro E2 TEST 01',maxSupabaseRequests:30,requestTimeoutMs:7000};
const campaign=JSON.parse(await readFile(new URL('./stage-e-operational-v1/campaign.json',import.meta.url)));
const gateways=JSON.parse(await readFile(new URL('./stage-e-operational-v1/gateways.json',import.meta.url)));
const admin='10000000-0000-4000-8000-000000000001',founder='10000000-0000-4000-8000-000000000002';
const target={agency_id:'10000000-0000-4000-8000-000000000003',user_id:founder,membership_id:founder,subject:founder};
const pass='SYNTHETIC-only-vault-passphrase-العربية-1234';
function harness(o={}){
 const events=[],queries=[],clients=[],files=new Map(),rpcs=[],auth=[],commands=[];let keys=0,entropy=0,ids=10,proof=false,plan=o.existingPlan?{id:founder,...campaign.technicalPlan,archived:false}:null;
 const values={dbPassword:'synthetic-sql-password',adminEmail:'synthetic-admin@example.invalid',adminPassword:'synthetic-password',adminOtp:'00123456',vaultPassphrase:pass,vaultConfirm:pass};
 const promptCounts={};
 const query=async(c,text,params)=>{
  queries.push({text,params});
  if(text==='BEGIN'){c.pending=0;return {rows:[]};}
  if(text==='ROLLBACK'){c.pending=0;return {rows:[]};}
  if(text==='COMMIT'){if(c.pending){keys=c.pending;c.pending=0;if(o.commitUnknown)throw Error('PRIVATE synthetic commit ambiguity');}return {rows:[]};}
  if(text.includes('SELECT current_setting('))return {rows:[{value:'0'}]};
  if(text.includes('AS catalogue_authority_ready'))return {rows:[{catalogue_authority_ready:!o.authorityDrift}]};
  if(text.includes('AS ok'))return {rows:[{ok:!o.bindingDrift}]};
  if(text.includes('SELECT version::text'))return {rows:(o.historyDrift?currentHistory.slice(0,-1):currentHistory).map(version=>({version}))};
  if(text.includes('AS agency_id,a.created_by_user_id'))return {rows:[target]};
  if(text.includes('AS role_ready'))return {rows:[{role_ready:!o.roleDrift}]};
  if(text.includes('AS memberships'))return {rows:[{memberships:0}]};
  if(text.includes('AS mapped'))return {rows:[{mapped:!o.adminMappingMissing}]};
  if(text.includes('AS no_trial'))return {rows:[{no_trial:!o.trialExists}]};
  if(text.includes('AS no_old_ciphertext'))return {rows:[{no_old_ciphertext:!o.oldCiphertext}]};
  if(text.includes('AS configured'))return {rows:[{configured:o.existingKeys?1:keys?1:0}]};
  if(text.includes('SELECT id,plan_key'))return {rows:plan?[o.planDrift?{...plan,trial_days:30}:plan]:[]};
  if(text.includes('AS preservation'))return {rows:[{preservation:{authCount:4,authIds:'a'.repeat(64),otherRoles:o.preservationDrift&&keys?'c'.repeat(64):'b'.repeat(64)}}]};
  if(text.includes('contratpro_platform_email_login')){commands.push('login');return {rows:[{result:{ok:true,subject:admin}}]};}
  if(text.includes('contratpro_platform_email_command')){
   const action=params[0];commands.push(action);
   if(action==='claim'&&o.expiredCode)return {rows:[{result:{ok:false,code:'expired'}}]};
   if(action==='complete')proof=true;
   return {rows:[{result:{ok:true,expiresAt:Date.now()+300000,resendAt:Date.now()+60000}}]};
  }
  if(text.includes('AS proof_matches'))return {rows:[{proof_matches:proof&&!o.proofMismatch}]};
  if(text.includes('FOR SHARE OF p'))return {rows:o.proofRevokedInTransaction?[]:[{id:admin}]};
  if(text.includes('(singleton,secret)')){
   c.pending++;if(o.insertFails&&c.pending===3)throw Object.assign(Error('PRIVATE synthetic SQL'),{code:'42501'});
   assert.ok(files.has('gateway-vault.enc'));return {rows:[{singleton:true}],rowCount:1};
  }
  if(text.includes('AS matches'))return {rows:[{matches:!o.keyMismatch}]};
  return {rows:[]};
 };
 const d={bindings:b,campaign,gateways,manifestHash:'f'.repeat(64),authorization:{catalogue:true,initialGateways:true,oneEmailOtp:true},
  id:()=>`10000000-0000-4000-8000-${String(++ids).padStart(12,'0')}`,entropy:n=>Buffer.alloc(n,++entropy),
  ask:async name=>{promptCounts[name]=(promptCounts[name]??0)+1;if(name==='adminOtp'&&o.badLocalCodes&&promptCounts[name]<=o.badLocalCodes)return 'bad';return o.inputValues&&Object.hasOwn(o.inputValues,name)?o.inputValues[name]:values[name];},
  record:async(stage,meta={})=>{events.push({stage,...meta});if(o.journalFails===stage)throw Error('private journal failed');},
  writePrivate:async(name,bytes)=>{assert.ok(!files.has(name));files.set(name,Buffer.from(bytes));},
  makeDb:async()=>{const c={pending:0,closed:false,query:(t,p)=>query(c,t,p),end:async()=>{c.closed=true;}};clients.push(c);return c;},
  makeAuth:()=>{
   const index=auth.length,s={closed:false};auth.push(s);const subject=o.adminIsFounder?founder:admin,session=`20000000-0000-4000-8000-${String(index+1).padStart(12,'0')}`;
   return {auth:{
    signInWithPassword:async()=>{s.password=(s.password??0)+1;return o.badPassword?{error:{status:400,code:'invalid_credentials'}}:{data:{user:{id:subject}}};},
    signInWithOtp:async input=>{s.send=(s.send??0)+1;assert.equal(input.options.shouldCreateUser,false);return o.sendUnknown?{error:{status:500,code:'unexpected_failure'}}:{};},
    verifyOtp:async input=>{s.verify=(s.verify??0)+1;assert.equal(input.token,'00123456');assert.equal(input.type,'email');return o.verifyRejected?{error:{status:403,code:'otp_expired'}}:{data:{user:{id:subject}}};},
    getUser:async()=>({data:{user:{id:subject,email:values.adminEmail,email_confirmed_at:'2026-01-01T00:00:00Z'}}}),
    getClaims:async()=>({data:{claims:{sub:subject,session_id:session,iss:b.projectUrl+'/auth/v1',aud:'authenticated',role:'authenticated',aal:'aal1',exp:Math.floor(Date.now()/1000)+3600}}}),
    signOut:async()=>{s.closed=true;return o.logoutFails?{error:{status:500}}:{};},
   },rpc:async(name,args)=>{
    rpcs.push({name,args});
    if(name==='contratpro_platform_email_status')return {data:{verified:proof,platformReady:proof,expiresAt:Date.now()+600000}};
    if(name==='contratpro_platform_email_revoke'){return o.revokeFails?{error:{status:500}}:{data:{ok:true}};}
    assert.equal(name,'contratpro_billing_platform');assert.equal(args.p_action,'catalog');
    assert.ok(args.p_input.requestId&&args.p_input.reason&&args.p_input.plan);
    if(o.catalogueUnknown)return {error:{status:503,code:'503'}};
    plan={...args.p_input.plan,archived:false};return {data:plan};
   }};
  }};
 return {d,events,queries,files,rpcs,auth,clients,commands,promptCounts,get keys(){return keys;},get plan(){return plan;},get entropy(){return entropy;}};
}
test('one real-SDK contract password+8digit Email OTP group creates catalogue without trial then durable-vault/seven keys; all owned sessions/connections close',async()=>{
 const h=harness(),r=await executeProvision(h.d);assert.equal(r.status,'CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL');
 assert.equal(h.keys,7);assert.equal(h.entropy,12);assert.equal(h.auth.reduce((n,s)=>n+(s.send??0),0),1);assert.equal(h.auth.reduce((n,s)=>n+(s.verify??0),0),1);
 assert.equal(r.trialStarted,false);assert.equal(r.catalogueOutcome,'ACKNOWLEDGED');assert.equal(r.gatewaysOutcome,'ACKNOWLEDGED');
 assert.equal(h.files.size,2);assert.equal(h.files.get('runtime.env').toString().trim().split('\n').length,10);
 assert.ok(h.clients.every(c=>c.closed));assert.ok(h.auth.every(s=>s.closed));
 assert.deepEqual(h.commands,['login','begin','sent','claim','complete']);
 assert.equal(h.rpcs.filter(x=>x.name==='contratpro_billing_platform').length,1);
 assert.ok(!h.rpcs.some(x=>x.name==='contratpro_billing_agency'||x.name==='contratpro_a1'));
 assert.ok(h.queries.some(x=>x.text.includes('FOR SHARE OF p')));
});
test('identical existing technical catalogue is read-only; no duplicate version or trial',async()=>{
 const h=harness({existingPlan:true}),r=await executeProvision(h.d);assert.equal(r.catalogueOutcome,'EXACT_EXISTING');
 assert.equal(h.rpcs.filter(x=>x.name==='contratpro_billing_platform').length,0);assert.equal(h.keys,7);
});
for(const [label,o]of [
 ['missing subject bridge authority',{authorityDrift:true}],['history drift',{historyDrift:true}],['role drift',{roleDrift:true}],['existing trial',{trialExists:true}],['existing gateway',{existingKeys:true}],
 ['old ciphertext',{oldCiphertext:true}],['wrong SQL identity',{bindingDrift:true}],['different technical plan',{existingPlan:true,planDrift:true}],
 ['invalid password',{badPassword:true}],['Admin is founder',{adminIsFounder:true}],['Admin mapping absent',{adminMappingMissing:true}],['proof mismatch',{proofMismatch:true}],
 ['unknown email send',{sendUnknown:true}],['expired challenge',{expiredCode:true}],['rejected OTP',{verifyRejected:true}],
 ['local OTP format corrections exhausted',{badLocalCodes:3}],
])test('stops without business keys or retry: '+label,async()=>{
 const h=harness(o);await assert.rejects(()=>executeProvision(h.d));assert.equal(h.keys,0);assert.equal(h.entropy<=1,true);
 assert.ok(h.auth.every(s=>(s.send??0)<=1&&(s.verify??0)<=1));assert.ok(h.clients.every(c=>c.closed));
});
test('two local format corrections keep leading zeros and perform exactly one remote verification',async()=>{
 const h=harness({badLocalCodes:2});await executeProvision(h.d);assert.equal(h.promptCounts.adminOtp,3);assert.equal(h.auth.reduce((n,s)=>n+(s.verify??0),0),1);
});
test('transaction proof revocation rolls back before first key insert, catalogue checkpoint preserved',async()=>{
 const h=harness({proofRevokedInTransaction:true});await assert.rejects(()=>executeProvision(h.d),e=>e.gatewaysOutcome==='NOT_COMMITTED');assert.ok(h.plan);assert.equal(h.keys,0);assert.ok(h.files.has('gateway-vault.enc'));assert.ok(!h.files.has('runtime.env'));
});
test('insert failure preserves catalogue/vault and rolls back seven-key transaction, never repeats',async()=>{
 const h=harness({insertFails:true});await assert.rejects(()=>executeProvision(h.d),e=>e.gatewaysOutcome==='NOT_COMMITTED');
 assert.equal(h.keys,0);assert.ok(h.plan);assert.ok(h.files.has('gateway-vault.enc'));assert.ok(!h.files.has('runtime.env'));
});
test('ambiguous COMMIT never becomes success or safe retry, even if keys actually committed',async()=>{
 const h=harness({commitUnknown:true});await assert.rejects(()=>executeProvision(h.d),e=>e.gatewaysOutcome==='UNKNOWN');assert.equal(h.keys,7);assert.ok(!h.files.has('runtime.env'));
});
test('postcommit mismatch / preservation drift / logout failure cannot produce success',async()=>{
 for(const o of [{keyMismatch:true},{preservationDrift:true},{logoutFails:true}]){
  const h=harness(o);await assert.rejects(()=>executeProvision(h.d));assert.ok(h.clients.every(c=>c.closed));
 }
});
test('failed proof revocation still attempts logout of every owned session',async()=>{
 const h=harness({revokeFails:true});await assert.rejects(()=>executeProvision(h.d));assert.ok(h.auth.every(s=>s.closed));
});
test('failed durable journal before gateway transaction cannot leak a newly opened key connection',async()=>{
 const h=harness({journalFails:'gateway-transaction-pending'});await assert.rejects(()=>executeProvision(h.d));assert.ok(h.clients.every(c=>c.closed));assert.equal(h.keys,0);
});
test('network transport refuses account creation, MFA, trial/other RPCs and provider endpoints before fetch',async()=>{
 let count=0;const f=setupFetch(b,async()=>{count++;return new Response('{}',{status:200});});
 for(const [path,body]of [['/auth/v1/otp',{email:'synthetic@example.invalid',create_user:true}],['/auth/v1/factors',{}],['/rest/v1/rpc/contratpro_billing_agency',{p_action:'trial'}],['/rest/v1/rpc/contratpro_billing_platform',{p_action:'refund'}]])
  await assert.rejects(()=>f(b.projectUrl+path,{method:'POST',body:JSON.stringify(body)}));
 assert.equal(count,0);
});
test('actual installed SDK catalogue503 makes one HTTP attempt; retry and auto-refresh explicitly disabled',async()=>{
 let count=0;const client=makeCurrentSdk(createClient,{url:b.projectUrl,key:'sb_publishable_SYNTHETIC_ONLY'},async()=>{count++;return new Response('{"message":"synthetic unavailable"}',{status:503,headers:{'content-type':'application/json'}});});
 const r=await client.rpc('contratpro_billing_platform',{p_action:'catalog',p_input:{}});assert.ok(r.error);assert.equal(count,1);
});
test('actual installed SDK sends create_user=false and preserves an eight-digit token including leading zeros',async()=>{
 const requests=[],f=setupFetch(b,async(url,init)=>{
  requests.push({path:new URL(url).pathname,body:JSON.parse(init.body)});
  return new Response(requests.length===1?'{}':'{"code":"otp_expired","msg":"synthetic expired"}',{status:requests.length===1?200:403,headers:{'content-type':'application/json'}});
 });
 const client=makeCurrentSdk(createClient,{url:b.projectUrl,key:'sb_publishable_SYNTHETIC_ONLY'},f);
 assert.equal((await client.auth.signInWithOtp({email:'synthetic@example.invalid',options:{shouldCreateUser:false}})).error,null);
 assert.ok((await client.auth.verifyOtp({email:'synthetic@example.invalid',token:'00123456',type:'email'})).error);
 assert.equal(requests.length,2);assert.equal(requests[0].body.create_user,false);assert.equal(requests[1].body.token,'00123456');
});
test('trial or unapproved scope is rejected before connections or entropy',async()=>{
 const h=harness();h.d.authorization.trial=true;await assert.rejects(()=>executeProvision(h.d));assert.equal(h.clients.length,0);assert.equal(h.entropy,0);
});
test('all SQL emitted by the complete synthetic setup parses, including session proof locks and preservation queries',async()=>{
 const h=harness();await executeProvision(h.d);for(const text of new Set(h.queries.map(x=>x.text)))assert.ok(await parse(text));
});
test('network diagnostics contain method/path/status only, never headers, credentials, body or raw errors',async()=>{
 const observations=[],f=setupFetch(b,async()=>new Response('{}',{status:500}),meta=>observations.push(meta));
 await f(b.projectUrl+'/auth/v1/otp',{method:'POST',body:JSON.stringify({create_user:false,email:'synthetic-private@example.invalid'}),headers:{authorization:'synthetic-private-token'}});
 assert.deepEqual(observations,[{method:'POST',path:'/auth/v1/otp',httpStatus:500}]);
 const failed=setupFetch(b,async()=>{throw Error('SYNTHETIC-secret-should-not-escape');},meta=>observations.push(meta));
 await assert.rejects(()=>failed(b.projectUrl+'/auth/v1/user'),e=>e.message==='E_CURRENT_NETWORK_UNKNOWN_NO_RETRY'&&!e.cause);
 assert.deepEqual(observations.at(-1),{method:'GET',path:'/auth/v1/user',httpStatus:null});
});
test('private receipts bind canonical agency, Admin and actual proof session; public output excludes all private evidence',async()=>{
 const h=harness(),r=await executeProvision(h.d);
 for(const key of ['targetBinding','adminBinding','sessionBinding'])assert.match(r[key],/^[a-f0-9]{64}$/);
 assert.equal(r.preservation.before.authCount,4);assert.deepEqual(r.preservation.after,r.preservation.before);
 assert.ok(h.events.some(x=>x.stage==='private-target-bound'&&x.targetBinding===r.targetBinding&&x.adminBinding===r.adminBinding));
 const output=publicProvisionResult({...r,unexpectedSecret:'SYNTHETIC-DO-NOT-PRINT'}),json=JSON.stringify(output);
 assert.equal(output.status,r.status);assert.equal(output.historyRows,31);
 for(const key of ['targetBinding','adminBinding','sessionBinding','preservation','unexpectedSecret'])assert.ok(!Object.hasOwn(output,key));
 assert.ok(!json.includes(admin)&&!json.includes(founder)&&!json.includes('SYNTHETIC-DO-NOT-PRINT'));
});

test('0030 bridge drift stops before password, OTP, catalogue, keys or private artifacts',async()=>{
 const h=harness({authorityDrift:true});await assert.rejects(()=>executeProvision(h.d));
 assert.equal(h.auth.length,0);assert.equal(h.entropy,0);assert.equal(h.files.size,0);assert.equal(h.rpcs.length,0);
 assert.ok(h.clients.every(c=>c.closed));
});
test('42501 catalogue refusal closes sessions and SQL, emits no keys, and never retries',async()=>{
 const h=harness();const original=h.d.makeAuth;h.d.makeAuth=()=>{const client=original();const rpc=client.rpc;
 client.rpc=async(name,args)=>name==='contratpro_billing_platform'?{error:{code:'42501',message:'synthetic permission denied for schema auth'}}:rpc(name,args);return client;};
 await assert.rejects(()=>executeProvision(h.d),e=>e.databaseCode==='42501'&&e.catalogueOutcome==='UNKNOWN'&&e.gatewaysOutcome==='NOT_ATTEMPTED');
 assert.equal(h.entropy,1);assert.equal(h.keys,0);assert.equal(h.files.size,0);assert.ok(h.clients.every(c=>c.closed));assert.ok(h.auth.every(s=>s.closed));
});

for(const [name,inputValues]of [['email format',{adminEmail:'not-an-email'}],['password length',{adminPassword:'x'.repeat(129)}]])
test('reproduces the exact old generic private-input stop before vault or remote I/O: '+name,async()=>{
 const {executeProvision:previous}=await import('./stage-e-provision-bridge.mjs');const h=harness({inputValues});
 await assert.rejects(()=>previous(h.d),e=>e.message==='E_CURRENT_GUARD_STOP_NO_RETRY'&&e.phase==='private-input');
 assert.equal(h.promptCounts.adminPassword,1);assert.equal(h.promptCounts.vaultPassphrase,undefined);
 assert.equal(h.clients.length,0);assert.equal(h.auth.length,0);assert.equal(h.entropy,0);
});
for(const [name,inputValues,reason]of [
 ['email format',{adminEmail:'not-an-email'},'E_CURRENT_INPUT_ADMIN_EMAIL_FORMAT'],
 ['password length',{adminPassword:'x'.repeat(129)},'E_CURRENT_INPUT_ADMIN_PASSWORD_TOO_LONG'],
 ['vault short',{vaultPassphrase:'short'},'E_CURRENT_INPUT_VAULT_PASSPHRASE_TOO_SHORT'],
])test('local input failure has exact condition and performs zero SQL/Auth/OTP/key operations: '+name,async()=>{
 const h=harness({inputValues});await assert.rejects(()=>executeProvision(h.d),e=>{
  assert.equal(e.message,reason);assert.equal(e.inputDiagnostic.remoteAttempted,false);
  assert.equal(e.catalogueOutcome,'NOT_ATTEMPTED');assert.equal(e.gatewaysOutcome,'NOT_ATTEMPTED');
  assert.equal(e.emailSendOutcome,'NOT_ATTEMPTED');assert.equal(e.emailVerifyOutcome,'NOT_ATTEMPTED');return true;
 });
 assert.equal(h.clients.length,0);assert.equal(h.auth.length,0);assert.equal(h.entropy,0);assert.equal(h.files.size,0);
 assert.ok(h.events.filter(x=>x.stage==='local-input-rejected').every(x=>!Object.hasOwn(x,'value')&&!Object.hasOwn(x,'length')));
});
test('two local email corrections occur before password and still make only one remote OTP attempt',async()=>{
 const h=harness(),ask=h.d.ask;let count=0;
 h.d.ask=async name=>name==='adminEmail'&&++count<3?'invalid':ask(name);
 await executeProvision(h.d);assert.equal(count,3);
 assert.equal(h.auth.reduce((n,s)=>n+(s.send??0),0),1);assert.equal(h.auth.reduce((n,s)=>n+(s.verify??0),0),1);
});
