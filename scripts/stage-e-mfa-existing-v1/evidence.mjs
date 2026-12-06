import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {sha,bytes,json,ancestors,loadSource,sourceDirectory,completedReset,absent} from '../stage-e-admin-password-v2/evidence.mjs';
export {sha,bytes,json,ancestors,exclusive,absent} from '../stage-e-admin-password-v2/evidence.mjs';
export const passwordHash='b78fb013c3488279f9aef916c3cea41608ce4d8bb1396e5c015aeff7c2c61664';
export const provisionHash='a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f';
export const directories={
 mfa:'C:/Users/lenovo/AppData/Local/ContratPro-E-provision-v2/attempt-e00d1cb4d0ca428b9bd357c729473c1c',
 login:'C:/Users/lenovo/AppData/Local/ContratPro-AuthAdmin-password-v2/attempt-3558061d4d2542c88735c0c54c2e2a86',
 reset:'C:/Users/lenovo/AppData/Local/ContratPro-AuthAdmin-password-v2/attempt-504b2c5ee8ff42b5810d4b75cd8b1a83'
};
export const sourceFiles=[
 ...['operator-binding.json','authorization.json','used.json','events.jsonl','failure.json','operator-exit.json','mfa-enrollment.html'].map(file=>({area:'mfa',file})),
 ...['operator-binding.json','authorization.json','used.json','events.jsonl','receipt.json','operator-exit.json'].map(file=>({area:'login',file})),
 ...['receipt.json','operator-exit.json','used.json','mutation-intent.json','events.jsonl'].map(file=>({area:'reset',file}))
];
export async function readSources(descriptor){
 assert.equal(descriptor.version,1);assert.equal(descriptor.projectRef,'gllsiklbvqpxzucvkehw');
 const oldRecovery=await readFile(new URL('../stage-e-admin-password-v2/recovery.json',import.meta.url)),account=await loadSource(sourceDirectory,JSON.parse(oldRecovery));
 assert.deepEqual(descriptor.files.map(({area,file})=>({area,file})),sourceFiles);
 const data={mfa:{},login:{},reset:{}};
 for(const [name,path]of Object.entries(directories)){await ancestors(path);assert.equal(descriptor.directories[name],path);}
 let qrSha;
 for(const f of descriptor.files){const b=await bytes(resolve(directories[f.area],f.file),1024*1024);assert.equal(sha(b),f.sha256,'MFA_SOURCE_FILE_DRIFT');
  if(f.file==='mfa-enrollment.html'){qrSha=f.sha256;b.fill(0);continue;}
  data[f.area][f.file]=f.file.endsWith('.jsonl')?b.toString('utf8').trim().split('\n').map(t=>JSON.parse(t)):JSON.parse(b);
 }
 try{
  const observed=descriptor.ownerObservedState;
  assert.deepEqual(observed,{factor_count:1,binding_matches:true,other_factor_count:0,target_agency_count:1,verified_totp_count:0,unverified_totp_count:1,candidate_mapping_count:0,candidate_auth_user_count:1,candidate_is_test_founder:false,candidate_active_membership_count:0,current_jwt_aal2_verified:false,authorization_to_challenge_or_verify:false});
  const m=data.mfa;assert.equal(m['operator-binding.json'].packageHash,provisionHash);assert.equal(m['operator-binding.json'].projectRef,'gllsiklbvqpxzucvkehw');assert.equal(m['operator-binding.json'].ownerAclVerified,true);
  assert.equal(m['authorization.json'].action,'EnrollAdminTotp');assert.equal(m['authorization.json'].packageHash,provisionHash);assert.equal(m['authorization.json'].token,'E2-ENROLL-TOTP-INDEPENDENT-EXISTING-ACCOUNT');assert.equal(m['used.json'].action,'EnrollAdminTotp');assert.equal(m['used.json'].packageHash,provisionHash);
  assert.ok(m['authorization.json'].start<=m['used.json'].start&&m['used.json'].start<m['authorization.json'].end);
  assert.equal(m['failure.json'].reason,'E_MFA_ENROLL_VERIFY_STOP_NO_RETRY');assert.ok(m['events.jsonl'].some(e=>e.stage==='mfa-enroll-started'));assert.ok(!m['events.jsonl'].some(e=>e.stage==='mfa-enrollment-verified'));
  assert.ok(m['events.jsonl'].some(e=>e.stage==='private-session-disposed'&&e.ok===true));
  for(const [area,code]of [['mfa',1],['login',0],['reset',0]]){const e=data[area]['operator-exit.json'];assert.equal(e.exited,true);assert.equal(e.exitCode,code);assert.equal(e.stderrCharacters,0);assert.equal(e.automaticRetry,false);}
  const l=data.login,r=l['receipt.json'];assert.equal(r.packageHash,passwordHash);assert.equal(r.action,'VerifyLogin');assert.equal(r.status,'LOGIN_AND_JWT_VERIFIED_NO_MFA');assert.equal(r.authenticated,true);assert.equal(r.jwtValidated,true);assert.equal(r.mfaEnrolled,false);assert.equal(r.targetBindingDigest,account.digest);assert.equal(r.sourceCaseName,account.caseName);assert.equal(r.sourceEvidenceSha256,sha(oldRecovery));
  assert.equal(l['authorization.json'].action,'VerifyLogin');assert.equal(l['authorization.json'].packageHash,passwordHash);assert.equal(resolve(l['authorization.json'].resetAttemptDirectory),resolve(directories.reset));assert.equal(l['used.json'].packageHash,passwordHash);assert.equal(l['used.json'].action,'VerifyLogin');
  completedReset({receipt:data.reset['receipt.json'],exit:data.reset['operator-exit.json'],used:data.reset['used.json'],intent:data.reset['mutation-intent.json'],events:data.reset['events.jsonl']},account,passwordHash,sha(oldRecovery));
  assert.ok(await absent(resolve(directories.login,'failure.json')));assert.ok(await absent(resolve(directories.mfa,'receipt.json')));
 }catch{throw Error('MFA_SOURCE_EVIDENCE_REJECTED');}
 return {...account,qrSha256:qrSha,readQr:async()=>{const b=await bytes(resolve(directories.mfa,'mfa-enrollment.html'),1024*1024);assert.equal(sha(b),qrSha);return b;}};
}
