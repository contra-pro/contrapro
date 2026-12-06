// V2 adds bounded LOCAL corrections. V1's remote preconditions and one-PUT transport remain unchanged.
import assert from 'node:assert/strict';
import {uuid,email,binding,adminKey,password,execute as executeV1,safeError as safeErrorV1} from '../stage-e-admin-password-v1/core.mjs';
export const localTokens={Reset:'AUTH-PASSWORD-V2-RECOVER-ONE-NO-PUT-ATTEMPT',VerifyLogin:'AUTH-PASSWORD-V2-VERIFY-LOGIN-NO-MFA'};
const retryable=new Set(['P_TARGET_BINDING_MISMATCH','P_ADMIN_KEY_REJECTED','P_PASSWORD_POLICY','P_PASSWORD_CONFIRMATION','P_PASSWORD_REUSES_OPERATOR_SECRET','P_LOCAL_REQUIRED_INPUT']);
const localReasons=new Set(['P_LOCAL_CORRECTIONS_EXHAUSTED','P_MUTATION_ALREADY_RESERVED','P_RECOVERY_EVIDENCE_REJECTED','P_RECOVERY_SOURCE_DRIFT','P_RESET_RECEIPT_REQUIRED','P_LOCAL_REQUIRED_INPUT']);
export function safeError(e){return localReasons.has(e?.message)?{reason:e.message,errorClass:'LOCAL_ERROR',httpStatus:null,authCode:'UNKNOWN_OR_UNAVAILABLE',sqlState:null}:safeErrorV1(e);}
export async function collectInputs(action,d,source){
 const values={};const ask=async name=>{d.ensureWindow();const v=await d.ask(name);d.ensureWindow();return v;};
 const correct=async(field,notice,fn)=>{
  for(let attempt=1;attempt<=3;attempt++){
   d.ensureWindow();try{return await fn();}catch(e){
    if(e?.name!=='AssertionError'&&!retryable.has(e?.message))throw e;
    await d.record('local-validation-rejected',{field,attempt});
    if(attempt===3)throw Error('P_LOCAL_CORRECTIONS_EXHAUSTED');
    await d.notice(notice);
   }
  }
 };
 const required=v=>{if(typeof v!=='string'||!v.length||v.length>4096||/[\x00\r\n]/.test(v))throw Error('P_LOCAL_REQUIRED_INPUT');return v;};
 if(action==='Reset')await d.notice('PASSWORD_REQUIREMENTS');
 const target=await correct('target','TARGET_REENTER',async()=>{
  const id=uuid(await ask('targetUuid')),mail=email(await ask('targetEmail'));
  if(binding(source.caseName,id,mail)!==source.digest)throw Error('P_TARGET_BINDING_MISMATCH');return {targetUuid:id,targetEmail:mail};
 });Object.assign(values,target);
 values.sqlPassword=await correct('sql-password','SQL_PASSWORD_REENTER',async()=>required(await ask('sqlPassword')));
 if(action==='Reset'){
  await d.notice('ADMIN_KEY_REQUIREMENTS');
  values.adminKey=await correct('admin-key','ADMIN_KEY_REENTER',async()=>adminKey(await ask('adminKey')));
  values.newPassword=await correct('new-password','PASSWORD_POLICY_REENTER',async()=>{
   const p=password(await ask('newPassword'),await ask('confirmPassword'));
   if(p===values.sqlPassword||p===values.adminKey)throw Error('P_PASSWORD_REUSES_OPERATOR_SECRET');return p;
  });values.confirmPassword=values.newPassword;
 }else{
  assert.equal(action,'VerifyLogin');values.loginPassword=await correct('login-password','LOGIN_PASSWORD_REENTER',async()=>required(await ask('loginPassword')));
 }
 await d.record('local-inputs-validated');return values;
}
export async function execute(action,d,source){
 let values;
 try{
  values=await collectInputs(action,d,source);
  if(action==='Reset')await d.ensureUnclaimed(values.targetUuid);
  await d.consume();
  const wrapAdmin=(key,id)=>{
   const client=d.makeAdmin(key,id),admin=client.auth.admin;
   return {auth:{admin:{getUserById:x=>admin.getUserById(x),mfa:{listFactors:x=>admin.mfa.listFactors(x)},
    updateUserById:async(target,body)=>{
     assert.equal(target,id);assert.deepEqual(Object.keys(body),['password']);
     // Permanent exclusive intent before the SDK/HTTP invocation; never released automatically.
     await d.reservePut(id);return admin.updateUserById(target,body);
    }}}};
  };
  return await executeV1(action,{...d,caseName:source.caseName,bindingHash:source.digest,inspectReceipt:source.inspectReceipt,resetReceipt:source.resetReceipt,
   ask:async name=>{d.ensureWindow();if(Object.hasOwn(values,name))return values[name];assert.equal(name,'writeConfirmation');return d.ask(name);},
   makeAdmin:wrapAdmin,notice:()=>d.notice('TARGET_PRECHECK_PASSED_NO_MUTATION')});
 }finally{if(values)for(const k of Object.keys(values))values[k]=null;}
}
