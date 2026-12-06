// Target-only Auth Admin password update. All transports injected; no import-time I/O.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {readonly,targetSnapshot,requireIndependent} from '../stage-e-provision-v2/database.mjs';
import {assertClaims} from '../stage-e-provision-v2/policy.mjs';
export const projectRef='gllsiklbvqpxzucvkehw',projectUrl='https://gllsiklbvqpxzucvkehw.supabase.co';
export const tokens={Prepare:'AUTH-PASSWORD-BIND-EXISTING-TARGET',Inspect:'AUTH-PASSWORD-INSPECT-ONLY',Reset:'AUTH-ADMIN-UPDATE-PASSWORD-ONE-ACCOUNT',VerifyLogin:'AUTH-PASSWORD-VERIFY-LOGIN-NO-MFA'};
export function uuid(x){assert.match(x,/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i);return x.toLowerCase();}
export function email(x){assert.ok(typeof x==='string'&&x.length<=320&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x));return x.toLowerCase();}
export function binding(caseName,id,mail){return createHash('sha256').update([projectRef,caseName,uuid(id),email(mail)].join('\0')).digest('hex');}
export function adminKey(key){
 if(/^sb_secret_[A-Za-z0-9_-]{10,}$/.test(key))return key;
 try{const parts=key.split('.');assert.equal(parts.length,3);const p=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'));assert.equal(p.role,'service_role');assert.equal(p.ref,projectRef);assert.ok(p.exp>Date.now()/1000+120);return key;}catch{throw Error('P_ADMIN_KEY_REJECTED');}
}
function need(ok,code){if(!ok)throw Error(code);}
export function password(value,confirmation){need(value===confirmation,'P_PASSWORD_CONFIRMATION');need(value.length>=16&&value.length<=128&&!/[\x00\r\n]/.test(value),'P_PASSWORD_POLICY');return value;}
const errorNames=new Set(['AuthApiError','AuthRetryableFetchError','AuthInvalidTokenResponseError','AuthUnknownError','AuthSessionMissingError','AuthInvalidCredentialsError','AuthWeakPasswordError']);
const errorCodes=new Set(['invalid_credentials','email_not_confirmed','user_banned','user_not_found','not_admin','bad_jwt','weak_password','same_password','over_request_rate_limit','over_email_send_rate_limit','request_timeout','unexpected_failure','session_not_found','validation_failed','captcha_failed','hook_timeout','hook_timeout_after_retry','hook_payload_over_size_limit','hook_payload_invalid_content_type']);
const safeReasons=new Set(['P_ADMIN_KEY_REJECTED','P_PASSWORD_CONFIRMATION','P_PASSWORD_POLICY','P_TARGET_UUID_MISMATCH','P_TARGET_EMAIL_MISMATCH','P_AUTH_ROLE_MISMATCH','P_EMAIL_PROVIDER_REQUIRED','P_EMAIL_IDENTITY_REQUIRED','P_EMAIL_UNCONFIRMED','P_TARGET_BANNED','P_ANONYMOUS_TARGET_REJECTED','P_TARGET_BINDING_MISMATCH','P_EXISTING_MFA','P_PLATFORM_ALREADY_BOUND','P_INDEPENDENCE_CHECK_FAILED','P_PASSWORD_REUSES_OPERATOR_SECRET','P_PRESERVATION_MISMATCH','P_PUBLIC_LOGOUT_UNCONFIRMED','P_SQL_CLOSE_UNCONFIRMED','P_SECOND_UPDATE_FORBIDDEN','P_HTTP_SCOPE_OR_BUDGET','P_HTTP_TRANSPORT_ERROR','P_HTTP_RESPONSE_LIMIT','P_RUNTIME_CONFLICT_NEVER_CLEAR','P_ISOLATED_TEST_CANNOT_EXECUTE','P_WINDOW_EXPIRED','P_PRIVATE_INPUT_REJECTED','P_PRIVATE_FIELD_REJECTED','P_INPUT_CLOSED']);
const sqlStates=new Set(['42501','42P01','42703','57014','55P03','25006','28000','28P01','08000','08001','08003','08006']);
export function safeError(e){return {reason:e?.name==='Error'&&safeReasons.has(e?.message)?e.message:'P_LOCAL_GUARD',errorClass:errorNames.has(e?.name)?e.name:'LOCAL_ERROR',httpStatus:Number.isInteger(e?.status)&&e.status>=0&&e.status<=599?e.status:null,authCode:errorCodes.has(e?.code)?e.code:'UNKNOWN_OR_UNAVAILABLE',sqlState:sqlStates.has(e?.code)?e.code:null};}
export function result(r){if(r.error)throw r.error;assert.ok(r.data?.user);return r.data.user;}
export function checkUser(u,id,mail){
 need(u.id===id,'P_TARGET_UUID_MISMATCH');need(email(u.email)===mail,'P_TARGET_EMAIL_MISMATCH');need(u.role==='authenticated'&&u.aud==='authenticated','P_AUTH_ROLE_MISMATCH');need(u.app_metadata?.provider==='email','P_EMAIL_PROVIDER_REQUIRED');need(u.identities?.some(x=>x.provider==='email'&&x.user_id===id),'P_EMAIL_IDENTITY_REQUIRED');
 need(typeof u.email_confirmed_at==='string'&&Number.isFinite(Date.parse(u.email_confirmed_at)),'P_EMAIL_UNCONFIRMED');need(!u.banned_until||Number.isFinite(Date.parse(u.banned_until))&&Date.parse(u.banned_until)<=Date.now(),'P_TARGET_BANNED');need(u.is_anonymous!==true,'P_ANONYMOUS_TARGET_REJECTED');
}
function canonical(x){if(Array.isArray(x))return x.map(canonical);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));return x;}
export function preserved(u){
 const fields=['id','aud','role','email','email_confirmed_at','phone','phone_confirmed_at','created_at','last_sign_in_at','is_anonymous','app_metadata','user_metadata'];
 const data=Object.fromEntries(fields.map(k=>[k,u[k]??null]));data.identities=(u.identities??[]).map(x=>Object.fromEntries(['id','identity_id','user_id','provider','created_at','identity_data'].map(k=>[k,x[k]??null]))).sort((a,b)=>String(a.identity_id??a.id).localeCompare(String(b.identity_id??b.id)));return canonical(data);
}
export async function execute(action,d){
 const {ask,phase,record}=d;let db=null,publicClient=null,problem=null,answer;
 try{
  await phase('private-target-input');const id=uuid(await ask('targetUuid')),mail=email(await ask('targetEmail'));
  const digest=binding(d.caseName,id,mail);
  if(action==='Prepare'){assert.equal(uuid(await ask('targetUuidConfirm')),id);await d.bind(digest);answer={status:'PRIVATE_TARGET_BOUND_NO_CONNECTION'};}
  else{
   need(digest===d.bindingHash,'P_TARGET_BINDING_MISMATCH');await phase('sql-readonly-target-and-independence');const sqlPassword=await ask('sqlPassword');db=await d.makeDb(sqlPassword);
   const independent=async()=>readonly(db,async()=>{const t=await targetSnapshot(db,'ContratPro E2 TEST 01');try{await requireIndependent(db,id,t);}catch{throw Error('P_INDEPENDENCE_CHECK_FAILED');}const r=await db.query('SELECT count(*)::integer AS count FROM app_private.billing_admin_subjects WHERE subject=$1::uuid',[id]);need(r.rows[0].count===0,'P_PLATFORM_ALREADY_BOUND');});
   await independent();
   if(action==='VerifyLogin'){
    assert.equal(d.resetReceipt.status,'PASSWORD_UPDATE_ACKNOWLEDGED_LOGIN_NOT_TESTED');await phase('public-auth-login');publicClient=d.makePublic(id);const login=await publicClient.auth.signInWithPassword({email:mail,password:await ask('loginPassword')});result(login);assert.equal(typeof login.data?.session?.access_token,'string');
    await phase('public-auth-jwt-check');const u=result(await publicClient.auth.getUser());assert.equal(u.id,id);assert.equal(email(u.email),mail);
    const c=await publicClient.auth.getClaims();if(c.error)throw c.error;assertClaims(c.data.claims,u,{projectUrl});assert.equal(c.data.claims.aal,'aal1');await independent();
    answer={status:'LOGIN_AND_JWT_VERIFIED_NO_MFA',authenticated:true,jwtValidated:true,mfaEnrolled:false};
   }else{
    await phase('admin-key-private-input');const key=adminKey(await ask('adminKey')),client=d.makeAdmin(key,id);
    const read=async()=>{const u=result(await client.auth.admin.getUserById(id));checkUser(u,id,mail);const factors=await client.auth.admin.mfa.listFactors({userId:id});if(factors.error)throw factors.error;assert.ok(Array.isArray(factors.data?.factors));need(factors.data.factors.length===0,'P_EXISTING_MFA');return u;};
    await phase('admin-target-precheck');const before=await read();
    if(action==='Inspect')answer={status:'TARGET_INSPECTED_NO_CHANGE',targetMatches:true,confirmed:true,emailProvider:true,independent:true,factorCount:0,platformMappingCount:0};
    else{
     assert.equal(action,'Reset');assert.equal(d.inspectReceipt.status,'TARGET_INSPECTED_NO_CHANGE');assert.ok(Number.isFinite(Date.parse(d.inspectReceipt.finished))&&Date.parse(d.inspectReceipt.finished)<=Date.now());
     await phase('new-password-private-input');const fresh=password(await ask('newPassword'),await ask('confirmPassword'));need(fresh!==key&&fresh!==sqlPassword,'P_PASSWORD_REUSES_OPERATOR_SECRET');
     await phase('prewrite-confirmation',{targetMatches:true,independent:true,factorCount:0});d.notice();assert.equal(await ask('writeConfirmation'),'UPDATE-PASSWORD-ONLY');d.ensureWindow();await independent();
     // One update call only. Outcome is UNKNOWN if the acknowledgement is lost.
     await phase('password-update-pending');d.outcome('UNKNOWN');const updated=result(await client.auth.admin.updateUserById(id,{password:fresh}));d.outcome('ACKNOWLEDGED');assert.equal(updated.id,id);await record('password-update-acknowledged');
     await phase('target-preservation-postcheck');const after=await read();need(isDeepStrictEqual(preserved(after),preserved(before)),'P_PRESERVATION_MISMATCH');await independent();
     answer={status:'PASSWORD_UPDATE_ACKNOWLEDGED_LOGIN_NOT_TESTED',sameIdentity:true,identityAttributesPreserved:true,independent:true,factorCount:0,loginTested:false,mfaEnrolled:false};
    }
   }
  }
 }catch(e){problem=e;}
 // Cleanup never overwrites the failed operation's phase or raw diagnostic.
 if(publicClient){try{const r=await publicClient.auth.signOut({scope:'local'});await record('public-session-disposed',{ok:!r.error});if(r.error&&!problem)problem=Error('P_PUBLIC_LOGOUT_UNCONFIRMED');}catch{await record('public-session-disposed',{ok:false});problem??=Error('P_PUBLIC_LOGOUT_UNCONFIRMED');}}
 if(db){try{await db.end();await record('sql-client-closed',{ok:true});}catch{await record('sql-client-closed',{ok:false});problem??=Error('P_SQL_CLOSE_UNCONFIRMED');}}
 if(problem)throw problem;return answer;
}

export function targetFetch(action,id,record,ensureWindow,fetchImpl=fetch){let count=0,writes=0;const allowed=action==='VerifyLogin'?6:action==='Reset'?5:2;
 return async(input,init={})=>{
  ensureWindow();const u=new URL(typeof input==='string'||input instanceof URL?input:input.url),method=(init.method??'GET').toUpperCase();let route;
  if(action==='VerifyLogin'){
   if(u.pathname==='/auth/v1/token'&&u.search==='?grant_type=password'&&method==='POST')route='password-login';
   else if(u.pathname==='/auth/v1/user'&&!u.search&&method==='GET')route='self-user';
   else if(u.pathname==='/auth/v1/.well-known/jwks.json'&&!u.search&&method==='GET')route='jwks';
   else if(u.pathname==='/auth/v1/logout'&&u.search==='?scope=local'&&method==='POST')route='local-logout';
  }else{
   if(u.pathname===`/auth/v1/admin/users/${id}`&&!u.search&&method==='GET')route='target-user-read';
   else if(u.pathname===`/auth/v1/admin/users/${id}/factors`&&!u.search&&method==='GET')route='target-factors-read';
   else if(action==='Reset'&&u.pathname===`/auth/v1/admin/users/${id}`&&!u.search&&method==='PUT'){
    const body=JSON.parse(init.body);assert.deepEqual(Object.keys(body),['password']);assert.equal(typeof body.password,'string');if(++writes>1)throw Error('P_SECOND_UPDATE_FORBIDDEN');route='target-password-update';
   }
  }
  if(u.origin!==projectUrl||u.username||u.password||!route||++count>allowed)throw Error('P_HTTP_SCOPE_OR_BUDGET');
  await record('http-request',{route,method});let response;
  try{response=await fetchImpl(input,{...init,redirect:'error',signal:AbortSignal.any([AbortSignal.timeout(15000),...(init.signal?[init.signal]:[])])});}catch{await record('http-transport-error',{route});throw Error('P_HTTP_TRANSPORT_ERROR');}
  await record('http-response',{route,httpStatus:response.status});
  const chunks=[];let total=0;const reader=response.body?.getReader();if(reader)try{for(;;){const part=await reader.read();if(part.done)break;total+=part.value.byteLength;if(total>262144){await reader.cancel();throw Error('P_HTTP_RESPONSE_LIMIT');}chunks.push(part.value);}}finally{reader.releaseLock();}
  return new Response([204,205,304].includes(response.status)?null:Buffer.concat(chunks),{status:response.status,headers:response.headers});
 };
}
