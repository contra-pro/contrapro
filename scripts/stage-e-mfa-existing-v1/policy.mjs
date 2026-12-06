import assert from 'node:assert/strict';
export {runtimeConflict,assertPublicConfig,assertClaims} from '../stage-e-provision-v2/policy.mjs';
export const token='E-VERIFY-ONE-EXISTING-UNVERIFIED-TOTP';
export const projectUrl='https://gllsiklbvqpxzucvkehw.supabase.co';
const codes=new Set(['mfa_verification_failed','mfa_verification_rejected','mfa_factor_not_found','mfa_ip_address_mismatch','mfa_challenge_expired','mfa_totp_verify_not_enabled','mfa_verified_factor_exists','over_request_rate_limit','bad_jwt','session_not_found','session_expired','invalid_credentials','email_not_confirmed','user_banned','insufficient_aal','validation_failed','request_timeout','unexpected_failure']);
export function safeError(e){return {reason:/^(?:MFA_|E_)[A-Z0-9_]+$/.test(e?.message??'')?e.message:'MFA_LOCAL_GUARD',httpStatus:Number.isInteger(e?.status)?e.status:null,authCode:codes.has(e?.code)?e.code:'UNKNOWN_OR_UNAVAILABLE',sqlState:/^[0-9A-Z]{5}$/.test(e?.code??'')?e.code:null};}
export function factorFetch(scope,record,ensureWindow,fetchImpl=fetch){
 const counts={};let total=0;
 return async(input,init={})=>{
  ensureWindow();const u=new URL(typeof input==='string'||input instanceof URL?input:input.url),method=(init.method??'GET').toUpperCase();let op;
  if(u.origin!==projectUrl||u.username||u.password)throw Error('MFA_HTTP_SCOPE_OR_BUDGET');
  if(method==='POST'&&u.pathname==='/auth/v1/token'&&u.search==='?grant_type=password')op='login';
  else if(method==='GET'&&u.pathname==='/auth/v1/user'&&!u.search)op='user';
  else if(method==='GET'&&u.pathname==='/auth/v1/.well-known/jwks.json'&&!u.search)op='jwks';
  else if(method==='POST'&&u.pathname==='/auth/v1/logout'&&u.search==='?scope=local')op='logout';
  else if(scope.factorId&&method==='POST'&&u.pathname===`/auth/v1/factors/${scope.factorId}/challenge`&&!u.search){
   const body=JSON.parse(init.body);assert.deepEqual(Object.keys(body),['factorId']);assert.equal(body.factorId,scope.factorId);op='challenge';
  }else if(scope.factorId&&scope.challengeId&&method==='POST'&&u.pathname===`/auth/v1/factors/${scope.factorId}/verify`&&!u.search){
   const body=JSON.parse(init.body);assert.deepEqual(Object.keys(body).sort(),['challenge_id','code']);assert.equal(body.challenge_id,scope.challengeId);assert.match(body.code,/^[0-9]{6}$/);op='verify';
  }
  const max={login:1,user:6,jwks:2,logout:1,challenge:1,verify:1};
  if(!op||++total>20||(counts[op]=(counts[op]??0)+1)>max[op])throw Error('MFA_HTTP_SCOPE_OR_BUDGET');
  await record('http-request',{operation:op,method});let r;
  try{r=await fetchImpl(input,{...init,redirect:'error',signal:init.signal?AbortSignal.any([init.signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});}catch{await record('http-transport-error',{operation:op,outcome:'UNKNOWN'});throw Error('MFA_TRANSPORT_STOP_NO_RETRY');}
  await record('http-response',{operation:op,httpStatus:r.status});
  const chunks=[];let size=0;const reader=r.body?.getReader();if(reader)try{for(;;){const p=await reader.read();if(p.done)break;size+=p.value.byteLength;if(size>262144){await reader.cancel();throw Error('MFA_HTTP_RESPONSE_BOUND');}chunks.push(p.value);}}finally{reader.releaseLock();}
  const body=Buffer.concat(chunks);
  if(!r.ok){let c;try{const x=JSON.parse(body.toString('utf8'));c=x.code??x.error_code;}catch{}await record('http-auth-error',{operation:op,httpStatus:r.status,authCode:codes.has(c)?c:'UNKNOWN_OR_UNAVAILABLE'});}
  return new Response([204,205,304].includes(r.status)?null:body,{status:r.status,headers:r.headers});
 };
}
