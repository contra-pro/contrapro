import assert from 'node:assert/strict';import {assertClaims} from './policy.mjs';
export async function login(client,ask,kind,bindings){
 const email=await ask(kind+'Email'),password=await ask(kind+'Password');
 const result=await client.auth.signInWithPassword({email,password});if(result.error||!result.data?.user)throw Error('E_AUTH_LOGIN_STOP_NO_RETRY');
 const user=await client.auth.getUser();const claims=await client.auth.getClaims();if(user.error||claims.error||!user.data?.user||!claims.data?.claims)throw Error('E_AUTH_VERIFY');
 const subject=assertClaims(claims.data.claims,user.data.user,bindings);return {client,subject,claims:claims.data.claims};
}
export async function verifyTotp(session,ask,bindings){
 const factors=await session.client.auth.mfa.listFactors();if(factors.error)throw Error('E_MFA_FACTOR_READ');
 const verified=(factors.data?.totp??[]).filter(f=>f.status==='verified');if(verified.length!==1)throw Error(verified.length?'E_MFA_FACTOR_AMBIGUOUS':'E_MFA_ENROLLMENT_REQUIRED');
 const code=await ask('adminOtp');assert.match(code,/^\d{6}$/);
 const result=await session.client.auth.mfa.challengeAndVerify({factorId:verified[0].id,code});if(result.error)throw Error('E_MFA_VERIFY_STOP_NO_RETRY');
 const user=await session.client.auth.getUser(),claims=await session.client.auth.getClaims();if(user.error||claims.error)throw Error('E_AUTH_VERIFY');
 assert.equal(assertClaims(claims.data.claims,user.data.user,bindings,true),session.subject);session.claims=claims.data.claims;return session;
}
export async function rpc(client,name,args){const result=await client.rpc(name,args);if(result.error){const e=Error('E_GUARDED_RPC_STOP_NO_RETRY');e.code=result.error.code;throw e;}return result.data;}
