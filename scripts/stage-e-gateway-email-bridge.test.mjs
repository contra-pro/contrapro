import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {authorizeGatewayAdmin,gatewayReadFetch,currentGatewayBaseline,currentHistory} from './stage-e-gateway-email-bridge.mjs';

// Synthetic identities only; these are not signed tokens or managed acceptance.
const subject='10000000-0000-4000-8000-000000000001';
const session='20000000-0000-4000-8000-000000000002';
const founder='30000000-0000-4000-8000-000000000003';
const bindings={projectUrl:'https://gllsiklbvqpxzucvkehw.supabase.co',maxSupabaseRequests:3,requestTimeoutMs:7000};
const now=Date.now();
function fixture(){
 const calls=[];
 const claims={sub:subject,session_id:session,iss:bindings.projectUrl+'/auth/v1',aud:'authenticated',role:'authenticated',aal:'aal1',exp:Math.floor(now/1000)+3600};
 const state={user:{id:subject,email:'synthetic-admin@example.invalid',email_confirmed_at:'2026-01-01T00:00:00Z'},claims,
  status:{verified:true,platformReady:true,expiresAt:now+600000},sql:{proof_matches:true},userError:null,claimsError:null,rpcError:null};
 const client={auth:{getUser:async()=>({data:{user:state.user},error:state.userError}),getClaims:async()=>({data:{claims:state.claims},error:state.claimsError})},
  rpc:async(name)=>{calls.push(name);return {data:state.status,error:state.rpcError};}};
 const db={query:async(text,values)=>{calls.push({text,values});return {rows:[state.sql]};}};
 return {state,calls,client,db,run:()=>authorizeGatewayAdmin(client,db,bindings,{subject:founder},now)};
}
test('accepts authentic-SDK AAL1 contract plus current mapped, session-bound Email OTP proof',async()=>{
 const f=fixture();assert.deepEqual(await f.run(),{subject,session,expiresAt:now+600000});
 assert.equal(f.calls[0],'contratpro_platform_email_status');
 const q=f.calls[1];assert.deepEqual(q.values,[subject,session]);
 for(const term of ['final_session=$2::uuid','platform_email_eligible','proof_expires_at>clock_timestamp()',"p.state='verified'",'p.email_binding=encode(sha256(convert_to(lower(u.email)'])assert.ok(q.text.includes(term));
 assert.ok(!/INSERT|UPDATE|DELETE|set_config|aal2/.test(q.text));
});
for(const [label,change]of [
 ['user rejected',f=>f.state.userError={code:'synthetic'}],
 ['JWT rejected',f=>f.state.claimsError={code:'synthetic'}],
 ['missing session',f=>delete f.state.claims.session_id],
 ['wrong issuer',f=>f.state.claims.iss='https://other.invalid/auth/v1'],
 ['wrong identity',f=>f.state.claims.sub=founder],
 ['privileged JWT',f=>f.state.claims.role='service_role'],
 ['near-expired JWT',f=>f.state.claims.exp=now/1000+119],
 ['unconfirmed email',f=>f.state.user.email_confirmed_at=null],
 ['founder is not independent',f=>{f.state.user.id=founder;f.state.claims.sub=founder;}],
 ['unverified proof',f=>f.state.status.verified=false],
 ['mapping absent',f=>f.state.status.platformReady=false],
 ['expired proof',f=>f.state.status.expiresAt=now],
 ['RPC failed',f=>f.state.rpcError={message:'sensitive synthetic diagnostic'}],
 ['session/email revoked in database',f=>f.state.sql.proof_matches=false],
 ['malformed RPC result',f=>f.state.status=null],
 ['malformed database result',f=>f.state.sql={}],
])test('fails closed without mutation: '+label,async()=>{
 const f=fixture();change(f);await assert.rejects(f.run,/^Error: E_GATEWAY_EMAIL_AUTHORIZATION_REQUIRED$/);
 assert.ok(!f.calls.some(x=>typeof x==='string'&&x!=='contratpro_platform_email_status'));
});
test('does not log or include raw SDK/database failures',async()=>{
 const f=fixture();f.db.query=async()=>{throw Error('synthetic-secret-not-for-output');};
 await assert.rejects(f.run,e=>e.message==='E_GATEWAY_EMAIL_AUTHORIZATION_REQUIRED'&&!e.cause);
});
test('read transport permits only bound user/JWKS/status calls, never OTP/MFA/provisioning or redirects',async()=>{
 const calls=[],fetcher=gatewayReadFetch(bindings,async(...args)=>{calls.push(args);return {ok:true};});
 for(const [path,method]of [['/auth/v1/user','GET'],['/auth/v1/.well-known/jwks.json','GET'],['/rest/v1/rpc/contratpro_platform_email_status','POST']])
  await fetcher(bindings.projectUrl+path,{method});
 assert.equal(calls.length,3);assert.equal(calls[0][1].redirect,'error');assert.ok(calls[0][1].signal);
 await assert.rejects(()=>fetcher(bindings.projectUrl+'/auth/v1/user'),/E_GATEWAY_AUTH_ENDPOINT_OR_BUDGET/);
 for(const [url,method]of [
  [bindings.projectUrl+'/auth/v1/otp','POST'],[bindings.projectUrl+'/auth/v1/verify','POST'],
  [bindings.projectUrl+'/auth/v1/factors','GET'],[bindings.projectUrl+'/auth/v1/user','PUT'],
  ['https://other.invalid/auth/v1/user','GET'],[bindings.projectUrl+'/auth/v1/user?extra=1','GET'],
  [bindings.projectUrl+'/rest/v1/rpc/contratpro_billing_platform','POST'],
 ]){
  let reached=false;const restricted=gatewayReadFetch(bindings,async()=>{reached=true;});
  await assert.rejects(()=>restricted(url,{method}),/E_GATEWAY_AUTH_ENDPOINT_OR_BUDGET/);assert.equal(reached,false);
 }
});

function baselineFixture(overrides={}){
 const calls=[];
 const db={query:async(text)=>{
  calls.push(text);
  if(text.includes('SELECT current_setting('))return {rows:[{value:'0'}]};
  if(text.includes('AS catalogue_authority_ready'))return {rows:[{catalogue_authority_ready:overrides.authority!==false}]};
  if(text.includes('AS ok'))return {rows:[{ok:true}]};
  if(text.includes('SELECT version::text'))return {rows:(overrides.history??currentHistory).map(version=>({version}))};
  if(text.includes('AS agency_id,a.created_by_user_id'))return {rows:[{agency_id:founder,membership_id:founder,user_id:founder,subject:founder}]};
  if(text.includes('AS role_ready'))return {rows:[{role_ready:overrides.role!==false}]};
  if(text.includes('AS no_trial'))return {rows:[{no_trial:overrides.noTrial!==false}]};
  if(text.includes('AS configured'))return {rows:[{configured:overrides.configured??0}]};
  if(text.includes('AS no_old_ciphertext'))return {rows:[{no_old_ciphertext:overrides.noCiphertext!==false}]};
  return {rows:[]};
 }};
 return {calls,run:()=>currentGatewayBaseline(db,{...bindings,projectRef:'gllsiklbvqpxzucvkehw',agencyName:'ContratPro E2 TEST 01'})};
}
test('the expected history equals the prepared bridge postcheck, including validated predecessors',async()=>{
 const sql=await readFile(new URL('../supabase/migration-candidates/sql-editor-0030-bridge-v2/postcheck.readonly.sql',import.meta.url),'utf8');
 assert.deepEqual(currentHistory,[...sql.matchAll(/'([0-9]{14})'/g)].map(match=>match[1]));
});
test('current baseline uses exact31 timestamp versions, existing tenant-role checks and no-trial/empty-key safeguards in READ ONLY',async()=>{
 const f=baselineFixture();assert.equal((await f.run()).subject,founder);
 assert.equal(currentHistory.length,31);assert.equal(currentHistory.at(-1),'20261202003000');
 assert.equal(f.calls[0],'BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
 assert.equal(f.calls.at(-1),'ROLLBACK');assert.equal(f.calls.filter(x=>x.includes('AS configured')).length,7);
 assert.ok(!f.calls.some(x=>/^(?:INSERT|UPDATE|DELETE|CREATE|ALTER|GRANT|REVOKE)/.test(x)));
});
for(const [name,overrides]of [
 ['old29 short versions',{history:Array.from({length:29},(_,i)=>String(i).padStart(4,'0'))}],
 ['missing0030',{history:currentHistory.slice(0,-1)}],['unexpected future migration',{history:[...currentHistory,'20261203003100']}],
 ['missing subject bridge authority',{authority:false}],['agency role absent',{role:false}],['trial already consumed',{noTrial:false}],['one key already configured',{configured:1}],['historical ciphertext',{noCiphertext:false}],
])test('rejects current baseline drift and rolls back: '+name,async()=>{
 const f=baselineFixture(overrides);await assert.rejects(f.run,/E_GATEWAY_CURRENT_BASELINE_REQUIRED/);assert.equal(f.calls.at(-1),'ROLLBACK');
});
