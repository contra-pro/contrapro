import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {qrHtmlFromSdk} from '../stage-e-mfa-recovery-preparation.mjs';
import {binding,email} from '../stage-e-admin-password-v1/core.mjs';
import {login} from '../stage-e-provision-v2/auth.mjs';
import {readonly,targetSnapshot,requireIndependent} from '../stage-e-provision-v2/database.mjs';
import {assertClaims} from './policy.mjs';
export const friendly='ContratPro independent platform acceptance';
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x);
const need=(ok,reason)=>{if(!ok)throw Error(reason);};
export const claimKey=(subject,factor)=>createHash('sha256').update('gllsiklbvqpxzucvkehw|'+subject+'|'+factor).digest('hex')+'.json';
export function correctedQr(bytes){
 assert.ok(Buffer.isBuffer(bytes)&&bytes.length<=1024*1024);
 const text=bytes.toString('utf8'),matches=[...text.matchAll(/<img\b[^>]*\bsrc="data:image\/svg\+xml;base64,([A-Za-z0-9+/]+={0,2})"/g)];assert.equal(matches.length,1,'MFA_QR_ENVELOPE_REJECTED');
 const encoded=matches[0][1],decoded=Buffer.from(encoded,'base64');assert.equal(decoded.toString('base64'),encoded);let svg;
 try{svg=new TextDecoder('utf-8',{fatal:true}).decode(decoded);}finally{decoded.fill(0);}
 assert.ok(svg.startsWith('data:image/svg+xml;utf-8,'),'MFA_QR_SOURCE_FORMAT_CHANGED');return qrHtmlFromSdk(svg);
}
export function selectFactor(rows,state){
 need(Array.isArray(rows)&&rows.length===1,'MFA_FACTOR_INVENTORY_DRIFT');const f=rows[0];
 need(uuid(f.id),'MFA_FACTOR_ID_INVALID');need(f.factor_type==='totp','MFA_FACTOR_TYPE_DRIFT');need(f.status===state,'MFA_FACTOR_STATE_DRIFT');need(f.friendly_name===friendly,'MFA_FACTOR_SOURCE_DRIFT');return f;
}
async function probe(c,session,d,state,expectedId){
 const sql=await readonly(c,async()=>{
  const target=await targetSnapshot(c,d.bindings.agencyName);await requireIndependent(c,session.subject,target);
  const mapped=await c.query('SELECT count(*)::integer AS count FROM app_private.billing_admin_subjects WHERE subject=$1::uuid',[session.subject]);need(mapped.rows[0]?.count===0,'MFA_PLATFORM_MAPPING_DRIFT');
  const r=await c.query('SELECT id,factor_type::text,status::text,friendly_name FROM auth.mfa_factors WHERE user_id=$1::uuid LIMIT 2',[session.subject]);return selectFactor(r.rows,state);
 });
 const ur=await session.client.auth.getUser();if(ur.error)throw ur.error;const u=ur.data?.user;assert.ok(u);
 need(u.id===session.subject,'MFA_SESSION_IDENTITY_DRIFT');need(binding(d.source.caseName,u.id,email(u.email))===d.source.digest,'MFA_ACCOUNT_BINDING_MISMATCH');
 const cr=await session.client.auth.getClaims();if(cr.error)throw cr.error;try{assert.equal(assertClaims(cr.data?.claims,u,d.bindings,state==='verified'),session.subject);}catch{throw Error('MFA_JWT_REJECTED');}
 if(state==='unverified')need(cr.data.claims.aal==='aal1','MFA_UNEXPECTED_AAL');
 const api=selectFactor(u.factors,state);need(api.id===sql.id,'MFA_API_SQL_FACTOR_MISMATCH');if(expectedId)need(sql.id===expectedId,'MFA_FACTOR_ID_DRIFT');return sql;
}
export async function workflow(d){
 let phase='input',c,client,session,result,problem;let challengeOutcome='NOT_ATTEMPTED',verifyOutcome='NOT_ATTEMPTED';
 const enter=async(name,meta)=>{phase=name;d.phase?.(name);await d.record(name,meta);};
 const outcomes=()=>d.outcomes?.({challengeOutcome,verifyOutcome});
 try{
  await enter('fresh-authentication');const password=await d.ask('dbPassword');c=await d.makeDb(password);client=d.makeAuth();let mail;
  session=await login(client,async name=>{const value=await d.ask(name);if(name==='adminEmail')mail=email(value);return value;},'admin',d.bindings);
  need(binding(d.source.caseName,session.subject,mail)===d.source.digest,'MFA_ACCOUNT_BINDING_MISMATCH');
  await enter('fresh-factor-precheck');const f=await probe(c,session,d,'unverified');
  d.scope.factorId=f.id;
  await d.bindFactor({factorId:f.id,subjectDigest:createHash('sha256').update(session.subject).digest('hex'),initialStatus:'unverified',qrSourceSha256:d.qrSourceSha256});
  await enter('private-qr-copy');const qr=await d.readQr();try{await d.writeQr(correctedQr(qr));}finally{qr.fill(0);}await d.notice('QR_READY');
  let code;
  for(let attempt=1;attempt<=3;attempt++){
   d.ensureWindow();const value=await d.ask('adminOtp');d.ensureWindow();
   if(/^[0-9]{6}$/.test(value)){code=value;break;}
   await d.record('local-totp-format-rejected',{attempt});if(attempt===3)throw Error('MFA_LOCAL_TOTP_LIMIT');await d.notice('TOTP_FORMAT_REENTER');
  }
  await enter('local-totp-format-validated');await probe(c,session,d,'unverified',f.id);
  await enter('challenge-consumption');await d.consume(claimKey(session.subject,f.id));
  await enter('challenge-pending');challengeOutcome='UNKNOWN';outcomes();
  const challenge=await client.auth.mfa.challenge({factorId:f.id});if(challenge.error)throw challenge.error;
  challengeOutcome='ACKNOWLEDGED';outcomes();assert.ok(uuid(challenge.data?.id));assert.ok(typeof challenge.data.expires_at==='number'&&challenge.data.expires_at>Date.now()/1000,'MFA_CHALLENGE_EXPIRY');d.scope.challengeId=challenge.data.id;
  await d.bindChallenge({factorId:f.id,challengeId:challenge.data.id,expiresAt:challenge.data.expires_at});await enter('challenge-acknowledged');
  d.ensureWindow();await enter('verify-pending');verifyOutcome='UNKNOWN';outcomes();
  const verified=await client.auth.mfa.verify({factorId:f.id,challengeId:challenge.data.id,code});code=null;if(verified.error)throw verified.error;
  verifyOutcome='ACKNOWLEDGED';outcomes();await enter('verify-acknowledged');
  await enter('aal2-and-factor-postcheck');await probe(c,session,d,'verified',f.id);await enter('aal2-and-factor-verified',{jwtValidated:true,aal2Verified:true,factorVerified:true});
  result={status:'EXISTING_TOTP_VERIFIED_AAL2_NO_PLATFORM_MAPPING',authenticated:true,jwtValidated:true,aal2Verified:true,factorVerified:true,existingFactorReused:true,mfaEnrolled:false,platformMappingCreated:false};
 }catch(e){problem=e;problem.phase=phase;}
 finally{
  if(client)try{const r=await client.auth.signOut({scope:'local'});await d.record('private-session-disposed',{ok:!r.error});if(r.error)throw Error('MFA_SESSION_CLOSE_UNCONFIRMED');}catch(e){problem??=Object.assign(e,{phase});}
  if(c)try{await c.end();await d.record('sql-client-closed',{ok:true});}catch{try{await d.record('sql-client-closed',{ok:false});}catch{}problem??=Object.assign(Error('MFA_SQL_CLOSE_UNCONFIRMED'),{phase});}
 }
 if(problem){problem.challengeOutcome=challengeOutcome;problem.verifyOutcome=verifyOutcome;throw problem;}
 return {...result,challengeOutcome,verifyOutcome};
}
