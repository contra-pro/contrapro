import assert from 'node:assert/strict';
import {readFile,lstat,open} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {createHash} from 'node:crypto';
export const sourceDirectory='C:/Users/lenovo/AppData/Local/ContratPro-AuthAdmin-password-v1/case-e631a12887b84cb9aef5168b1705f306';
export const sourceFiles=['operator-binding.json','target-binding.json','prepare/receipt.json','prepare/operator-exit.json','inspect/authorization.json','inspect/used.json','inspect/receipt.json','inspect/operator-exit.json','inspect/events.jsonl','reset/authorization.json','reset/used.json','reset/failure.json','reset/operator-exit.json','reset/events.jsonl'];
export const parentHash='5c5ba89258cb8e8fa6e330989519325b6fe8a952fa70b046e9c1d6bd17af10bf';
export const sha=b=>createHash('sha256').update(b).digest('hex');
export async function exclusive(path,bytes){const h=await open(path,'wx',0o600);try{await h.writeFile(bytes);await h.sync();}finally{await h.close();}}
export async function ancestors(path){let p=resolve(path);for(;;){const s=await lstat(p);assert.ok(s.isDirectory()&&!s.isSymbolicLink());const next=dirname(p);if(next===p)break;p=next;}}
export async function bytes(path,max=65536){const s=await lstat(path);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size<=max);return readFile(path);}
export async function json(path){return JSON.parse(await bytes(path));}
export async function absent(path){try{await lstat(path);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}}
const closed=(x,code)=>{assert.equal(x.exited,true);assert.equal(x.exitCode,code);assert.equal(x.stderrCharacters,0);assert.equal(x.automaticRetry,false);};
export function review(source,caseName){
 try{
  const marker=source['operator-binding.json'],bound=source['target-binding.json'];
  assert.equal(marker.packageHash,parentHash);assert.equal(marker.projectRef,'gllsiklbvqpxzucvkehw');assert.equal(marker.ownerAclVerified,true);
  assert.equal(bound.packageHash,parentHash);assert.equal(bound.projectRef,marker.projectRef);assert.equal(bound.caseName,caseName);assert.match(bound.digest,/^[a-f0-9]{64}$/);
  for(const [part,status]of [['prepare','PRIVATE_TARGET_BOUND_NO_CONNECTION'],['inspect','TARGET_INSPECTED_NO_CHANGE']]){
   const r=source[part+'/receipt.json'];assert.equal(r.action,part==='prepare'?'Prepare':'Inspect');assert.equal(r.packageHash,parentHash);assert.equal(r.caseName,caseName);assert.equal(r.targetBindingDigest,bound.digest);assert.equal(r.status,status);assert.equal(r.passwordUpdateOutcome,'NOT_ATTEMPTED');
   closed(source[part+'/operator-exit.json'],0);
  }
  const inspect=source['inspect/receipt.json'];assert.equal(inspect.action,'Inspect');for(const k of ['targetMatches','confirmed','emailProvider','independent'])assert.equal(inspect[k],true);for(const k of ['factorCount','platformMappingCount'])assert.equal(inspect[k],0);
  const failed=source['reset/failure.json'];assert.equal(failed.status,'PASSWORD_OPERATION_STOP_NO_RETRY');assert.equal(failed.phase,'new-password-private-input');assert.equal(failed.reason,'P_PASSWORD_POLICY');assert.equal(failed.passwordUpdateOutcome,'NOT_ATTEMPTED');closed(source['reset/operator-exit.json'],1);
  for(const part of ['inspect','reset']){
   const a=source[part+'/authorization.json'],u=source[part+'/used.json'];assert.equal(a.packageHash,parentHash);assert.equal(u.packageHash,parentHash);assert.equal(a.action,part==='inspect'?'Inspect':'Reset');assert.equal(u.action,a.action);assert.equal(a.token,part==='inspect'?'AUTH-PASSWORD-INSPECT-ONLY':'AUTH-ADMIN-UPDATE-PASSWORD-ONE-ACCOUNT');assert.ok(a.start<=u.start&&u.start<a.end&&a.end-a.start<=900000);
  }
  const events=source['reset/events.jsonl'];assert.equal(events[0].stage,'private-target-input');
  const allowed=new Set(['private-target-input','sql-readonly-target-and-independence','admin-key-private-input','admin-target-precheck','http-request','http-response','new-password-private-input','sql-client-closed']);
  assert.ok(events.every(e=>allowed.has(e.stage)));assert.ok(events.some(e=>e.stage==='sql-client-closed'&&e.ok===true));assert.ok(!events.some(e=>e.ok===false));
  assert.deepEqual(events.filter(e=>e.stage==='http-request').map(e=>[e.route,e.method]),[['target-user-read','GET'],['target-factors-read','GET']]);
  assert.deepEqual(events.filter(e=>e.stage==='http-response').map(e=>[e.route,e.httpStatus]),[['target-user-read',200],['target-factors-read',200]]);
  assert.ok(Number.isFinite(Date.parse(inspect.finished))&&Date.parse(inspect.finished)<=source['reset/used.json'].start);
  return {caseName,digest:bound.digest,inspectReceipt:inspect};
 }catch{throw Error('P_RECOVERY_EVIDENCE_REJECTED');}
}
export async function loadSource(directory,expected){
 assert.equal(resolve(directory),resolve(sourceDirectory));assert.equal(expected.sourceCaseName,basename(sourceDirectory));
 await ancestors(directory);assert.ok(await absent(resolve(directory,'reset/receipt.json')));
 assert.deepEqual(expected.files.map(x=>x.path),sourceFiles);const data={};
 for(const f of expected.files){const b=await bytes(resolve(directory,f.path),1024*1024);if(sha(b)!==f.sha256)throw Error('P_RECOVERY_SOURCE_DRIFT');data[f.path]=f.path.endsWith('.jsonl')?b.toString('utf8').trim().split('\n').map(x=>JSON.parse(x)):JSON.parse(b);}
 return review(data,basename(directory));
}
export const claimName=id=>sha('gllsiklbvqpxzucvkehw\0'+id.toLowerCase())+'.json';
export async function ensureUnclaimed(claimRoot,id){if(!await absent(resolve(claimRoot,claimName(id))))throw Error('P_MUTATION_ALREADY_RESERVED');}
export async function reserveClaim(claimRoot,id,metadata){
 try{await exclusive(resolve(claimRoot,claimName(id)),JSON.stringify(metadata));}catch(e){if(e.code==='EEXIST')throw Error('P_MUTATION_ALREADY_RESERVED');throw e;}
}
export function completedReset(data,source,packageHash,recoveryHash){
 try{
  const {receipt:r,exit:x,used,intent,events}=data;
  assert.equal(r.packageHash,packageHash);assert.equal(r.sourceEvidenceSha256,recoveryHash);assert.equal(r.sourceCaseName,source.caseName);assert.equal(r.targetBindingDigest,source.digest);assert.equal(r.action,'Reset');assert.equal(r.status,'PASSWORD_UPDATE_ACKNOWLEDGED_LOGIN_NOT_TESTED');assert.equal(r.passwordUpdateOutcome,'ACKNOWLEDGED');closed(x,0);
  for(const k of ['sameIdentity','identityAttributesPreserved','independent'])assert.equal(r[k],true);assert.equal(r.factorCount,0);assert.equal(r.loginTested,false);assert.equal(r.mfaEnrolled,false);
  assert.equal(used.action,'Reset');assert.equal(used.packageHash,packageHash);assert.match(intent.claim,/^[a-f0-9]{64}\.json$/);assert.equal(intent.permanent,true);
  assert.equal(events.filter(e=>e.stage==='http-request'&&e.method==='PUT'&&e.route==='target-password-update').length,1);
  for(const stage of ['permanent-put-intent-durable','password-update-acknowledged','target-preservation-postcheck'])assert.ok(events.some(e=>e.stage===stage));
  assert.ok(events.some(e=>e.stage==='sql-client-closed'&&e.ok===true));assert.ok(!events.some(e=>e.ok===false));return r;
 }catch{throw Error('P_RESET_RECEIPT_REQUIRED');}
}
