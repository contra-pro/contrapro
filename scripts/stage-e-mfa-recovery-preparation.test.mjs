import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createClient} from '@supabase/supabase-js';
import {parse} from 'pgsql-parser';
import {qrHtmlFromSdk,factorRecoveryPath,totpCorrectionPlan} from './stage-e-mfa-recovery-preparation.mjs';
import {safeCode} from './stage-e-provision-v2/policy.mjs';
const id='10000000-0000-4000-8000-000000000001',factor='10000000-0000-4000-8000-000000000002',challenge='10000000-0000-4000-8000-000000000003';
const url='https://gllsiklbvqpxzucvkehw.supabase.co',rawSvg='<svg xmlns="http://www.w3.org/2000/svg"><text>FR عربي SYNTHETIC ONLY</text></svg>';
async function fixture(failAt){
 const requests=[];const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 const token=enc({alg:'HS256',typ:'JWT'})+'.'+enc({sub:id,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'})+'.SYNTHETIC_NOT_SIGNED';
 const session=()=>({access_token:token,refresh_token:'SYNTHETIC_ONLY',expires_in:3600,token_type:'bearer',user:{id,email:'synthetic@example.invalid',factors:[]}});
 const client=createClient(url,'sb_publishable_SYNTHETIC_ONLY',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:async(input,init)=>{
  const p=new URL(String(input)).pathname;requests.push({path:p,method:init.method});
  if(p==='/auth/v1/token')return new Response(JSON.stringify(session()),{headers:{'content-type':'application/json'}});
  if(p==='/auth/v1/factors')return new Response(JSON.stringify({id:factor,type:'totp',status:'unverified',totp:{qr_code:rawSvg}}),{headers:{'content-type':'application/json'}});
  if(p.endsWith('/challenge'))return new Response(JSON.stringify(failAt==='challenge'?{code:'mfa_factor_not_found',msg:'Synthetic rejection'}:{id:challenge,type:'totp'}),{status:failAt==='challenge'?404:200,headers:{'content-type':'application/json','X-Supabase-Api-Version':'2024-01-01'}});
  if(p.endsWith('/verify'))return new Response(JSON.stringify(failAt==='verify'?{code:'mfa_verification_failed',msg:'Synthetic rejection'}:session()),{status:failAt==='verify'?422:200,headers:{'content-type':'application/json','X-Supabase-Api-Version':'2024-01-01'}});
  throw Error('UNEXPECTED_SYNTHETIC_ENDPOINT');
 }}});
 assert.equal((await client.auth.signInWithPassword({email:'synthetic@example.invalid',password:'SYNTHETIC-ONLY-PASSWORD'})).error,null);return {client,requests};
}
test('installed SDK returns an SVG data URI; pinned V2 wrongly embeds that URI as SVG bytes',async()=>{
 const f=await fixture(),r=await f.client.auth.mfa.enroll({factorType:'totp'});assert.equal(r.error,null);assert.equal(r.data.totp.qr_code,'data:image/svg+xml;utf-8,'+rawSvg);
 const source=await readFile(new URL('./stage-e-provision-v2/workflow.mjs',import.meta.url),'utf8');assert.match(source,/Buffer\.from\(result\.data\.totp\.qr_code,'utf8'\)\.toString\('base64'\)/);
 const oldPayload=Buffer.from(Buffer.from(r.data.totp.qr_code,'utf8').toString('base64'),'base64').toString('utf8');assert.ok(oldPayload.startsWith('data:image/'));assert.ok(!/^\s*</.test(oldPayload));
 const corrected=qrHtmlFromSdk(r.data.totp.qr_code),encoded=corrected.match(/src="data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)"/)[1];assert.equal(Buffer.from(encoded,'base64').toString('utf8'),rawSvg);
 assert.match(corrected,/default-src 'none'; img-src data:/);assert.ok(!corrected.includes(rawSvg));
});
test('QR preparation handles raw SVG and refuses external, malformed or oversized inputs',()=>{
 assert.ok(qrHtmlFromSdk(rawSvg).includes('base64,'));for(const value of ['https://example.invalid/qr','data:text/html,<script/>','bad','x'.repeat(1024*1024+1)])assert.throws(()=>qrHtmlFromSdk(value));
});
test('SDK aggregate can fail in challenge before verify; V2 replacement error loses the original Auth status/code',async()=>{
 const f=await fixture('challenge'),r=await f.client.auth.mfa.challengeAndVerify({factorId:factor,code:'123456'});assert.equal(r.error.status,404);assert.equal(r.error.code,'mfa_factor_not_found');assert.ok(!f.requests.some(x=>x.path.endsWith('/verify')));
 const replacement=Error('E_MFA_ENROLL_VERIFY_STOP_NO_RETRY');assert.equal(safeCode(replacement),'LOCAL_GUARD');assert.equal(replacement.status,undefined);assert.equal(replacement.code,undefined);
});
test('SDK aggregate can fail in verify after successful challenge; invalid code is only one possible cause',async()=>{
 const f=await fixture('verify'),r=await f.client.auth.mfa.challengeAndVerify({factorId:factor,code:'123456'});assert.equal(r.error.status,422);assert.equal(r.error.code,'mfa_verification_failed');assert.equal(f.requests.filter(x=>x.path.endsWith('/challenge')).length,1);assert.equal(f.requests.filter(x=>x.path.endsWith('/verify')).length,1);
});
test('read-only SQL parses as one aggregate with bounded transaction and no private factor fields',async()=>{
 const sql=await readFile(new URL('../docs/stage-e-mfa-factor-state-readonly.sql',import.meta.url),'utf8');await parse(sql);
 for(const s of ['READ ONLY','statement_timeout','lock_timeout','idle_in_transaction_session_timeout','NULL::uuid','factor_type::text','status::text','AS mfa_state'])assert.ok(sql.includes(s),s);
 assert.match(sql,/ROLLBACK;\s*$/);assert.ok(!/\b(?:INSERT|UPDATE|DELETE|ALTER|CREATE|TRUNCATE)\b/i.test(sql));assert.ok(!/f\.(?:secret|phone|id)\b|to_jsonb\(f\)|SELECT f\.\*/i.test(sql));
});
test('one pending/verified factor gets different paths; no factor, multiple factors or changed identity fail closed',()=>{
 const base={binding_matches:true,candidate_auth_user_count:1,target_agency_count:1,candidate_is_test_founder:false,candidate_active_membership_count:0,candidate_mapping_count:0,factor_count:1,other_factor_count:0,verified_totp_count:0,unverified_totp_count:1};
 assert.match(factorRecoveryPath(base),/^VERIFY_EXISTING_UNVERIFIED/);assert.match(factorRecoveryPath({...base,verified_totp_count:1,unverified_totp_count:0}),/^CHALLENGE_EXISTING_VERIFIED/);
 for(const patch of [{candidate_auth_user_count:0},{candidate_is_test_founder:true},{candidate_active_membership_count:1},{candidate_mapping_count:1},{factor_count:0},{factor_count:2},{other_factor_count:1},{verified_totp_count:0,unverified_totp_count:0}])assert.match(factorRecoveryPath({...base,...patch}),/^STOP/);
});
test('TOTP local format corrections are bounded; remote corrections require an explicit owner decision and no ambiguity',()=>{
 assert.equal(totpCorrectionPlan({phase:'local',code:'001234'}),'ACCEPT_LOCAL_FORMAT');assert.equal(totpCorrectionPlan({phase:'local',code:'bad',localAttempt:1}),'ASK_LOCAL_CORRECTION_NO_NETWORK');assert.equal(totpCorrectionPlan({phase:'local',code:'bad',localAttempt:3}),'STOP_LOCAL_LIMIT');
 const retry={phase:'remote',remoteAttempts:1,operation:'verify',httpStatus:401,authCode:'mfa_verification_failed',ownerConfirmed:true,factorStateRechecked:true};assert.equal(totpCorrectionPlan(retry),'OWNER_CONFIRMED_NEW_CHALLENGE_SAME_FACTOR');
 for(const patch of [{ownerConfirmed:false},{factorStateRechecked:false},{remoteAttempts:2},{operation:'challenge'},{httpStatus:429},{httpStatus:500},{httpStatus:null},{authCode:'request_timeout'},{authCode:'mfa_challenge_expired'},{authCode:'UNKNOWN'}])assert.equal(totpCorrectionPlan({...retry,...patch}),'STOP_NO_AUTOMATIC_RETRY');
});
