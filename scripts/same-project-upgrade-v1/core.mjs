import assert from 'node:assert/strict';
import {readFile,writeFile,realpath,lstat} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';
import {X509Certificate} from 'node:crypto';
import {digest} from './crypto.mjs';
import {runtimeConflict} from '../d1-readonly-session.mjs';
export const root=resolve(import.meta.dirname,'../..'),dir=import.meta.dirname;
export async function verify(hash){
 assert.match(hash,/^[a-f0-9]{64}$/);const bytes=await readFile(resolve(dir,'package.json'));assert.equal(digest(bytes),hash,'Package changed');
 const p=JSON.parse(bytes);for(const f of p.files){const path=resolve(root,f.path),r=relative(root,path);assert(r&&!r.startsWith('..')&&!isAbsolute(r));assert.equal(digest(await readFile(path)),f.sha256,'Pinned artifact changed');}
 const policy=JSON.parse(await readFile(resolve(dir,'policy.json')));
 for(const t of [...Object.values(policy.tools),...(policy.supportingLibraries??[])])assert.equal(digest(await readFile(t.path)),t.sha256,'Tool/CA/library changed');
 const ca=new X509Certificate(await readFile(policy.tools.ca.path));assert(ca.ca&&Date.parse(ca.validFrom)<=Date.now()&&Date.parse(ca.validTo)>Date.now(),'CA validity');
 return {policy,packageHash:hash};
}
export function privateEnvironment(env,policy,capture,{write=false,recoveryHash,execArgv=process.execArgv}={}){
 assert(!runtimeConflict(env,execArgv),'Enforced runtime conflict; do not clear');
 for(const name of Object.keys(env))if((/^PG/.test(name)&&name!=='PGPASSWORD')||/^(DATABASE_URL|SUPABASE_.*|NEXT_PUBLIC_SUPABASE_.*)$/.test(name))throw Error('Inherited credential/configuration conflict');
 assert(env.PGPASSWORD&&!/[\r\n\0]/.test(env.PGPASSWORD),'Masked database password required');
 const t=policy.target;
 const options=['-c search_path=pg_catalog,pg_temp','-c statement_timeout=30000','-c lock_timeout=2000','-c idle_in_transaction_session_timeout=10000',`-c default_transaction_read_only=${write?'off':'on'}`];
 if(write){assert.match(recoveryHash,/^[a-f0-9]{64}$/);options.push(`-c contratpro.managed_project_ref=${t.projectRef}`,`-c contratpro.managed_baseline_sha256=${policy.baselineSha256}`,'-c contratpro.managed_mode=managed-development','-c contratpro.managed_client_tls=verify-full',`-c contratpro.managed_recovery_receipt=${recoveryHash}`);}
 return {SystemRoot:env.SystemRoot??'C:/Windows',PGHOST:t.host,PGPORT:String(t.port),PGDATABASE:t.database,PGUSER:t.user,PGPASSWORD:env.PGPASSWORD,PGSSLMODE:'verify-full',PGSSLROOTCERT:policy.tools.ca.path,PGCONNECT_TIMEOUT:'5',PGCLIENTENCODING:'UTF8',PGAPPNAME:'contratpro-same-project-v1',PGOPTIONS:options.join(' '),PGPASSFILE:resolve(capture,'absent-passfile'),PGSERVICEFILE:resolve(capture,'absent-service'),PGSSLCERT:resolve(capture,'absent-cert'),PGSSLKEY:resolve(capture,'absent-key')};
}
export async function privatePath(path,policy){
 const full=resolve(path),base=resolve(policy.privateRoot);assert.equal(resolve(full,'..'),base);assert(/^attempt-[0-9TZ]+-[a-f0-9]{32}$/.test(full.split(/[\\/]/).at(-1)));
 // PowerShell verifies exact ACLs; Node also rejects symlinks/junction aliases.
 for(let p=full;;p=resolve(p,'..')){assert(!(await lstat(p)).isSymbolicLink());if(resolve(p,'..')===p)break;}
 assert.equal(await realpath(full),full);return full;
}
export const saveNew=(capture,name,value)=>writeFile(resolve(capture,name),typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value,null,2),{flag:'wx',mode:0o600});
export function backupArgs(policy){return ['-w','--format=custom','--compress=6','--lock-wait-timeout=2000','--strict-names',...policy.schemas.map(s=>'--schema='+s)];}
export function classifyCheck(rows,policy){
 assert.equal(rows.id,'CP-COMPATIBILITY-V1');assert.equal(rows.database,'postgres');assert.equal(rows.session,'postgres');assert.equal(rows.effective,'postgres');assert.equal(rows.version,'170011');assert.equal(rows.readOnly,'on');assert.equal(rows.isolation,'repeatable read');
 assert.deepEqual(rows.history,policy.predecessor);assert.equal(rows.authUsers,2,'Auth cardinality drift: review, do not adopt');
 assert.equal(rows.platformId,'uuid');assert.equal(rows.platformState,'text');assert.equal(rows.policyConfigured,true,'Supautils policy setting missing');assert.equal(rows.requiredAuthority,true,'Effective authority drift');
 assert.equal(rows.incompleteTriggerDefinitions,0);assert(rows.storageTriggers.length<=24);assert(rows.relevantRoles.length<=48);assert(rows.memberships.length<=160);
 assert.equal(rows.storageObjects,0,'Object-byte backup required: stop without dump');assert.equal(rows.storageBuckets,0,'Bucket state changed: review byte/metadata recovery plan first');
 assert.deepEqual(rows.unexpectedSchemas,[],'Uncovered schema requires explicit backup scope review');assert.equal(rows.externalDependencies,0,'Cross-schema restore dependencies require scoped review');
 return {status:'COMPATIBILITY_CAPTURED_PROVIDER_REVIEW_REQUIRED',historyCount:rows.history.length,authUsers:rows.authUsers,storageBuckets:rows.storageBuckets,storageObjects:rows.storageObjects,faithfulUpgradeAccepted:false};
}
export function migrationPlan(policy,manifest,history,checkpoint){
 assert.equal(manifest.migrations.length,16);assert.equal(manifest.baselineSha256,policy.baselineSha256);
 manifest.migrations.forEach((m,i)=>{assert.equal(m.logical,String(i+13).padStart(4,'0'));assert.deepEqual(m.expectedHistory,[...policy.predecessor,...manifest.migrations.slice(0,i).map(a=>a.file.slice(0,14))]);});
 const all=[...policy.predecessor,...manifest.migrations.map(m=>m.file.slice(0,14))];assert.deepEqual(history,all.slice(0,history.length));assert(history.length>=13&&history.length<=29);
 const committed=history.length-13;
 if(committed){assert(checkpoint,'Separately reviewed checkpoint required; history alone is insufficient');assert.equal(checkpoint.unknownCommit,false);assert.equal(checkpoint.validatedPostconditions,true);assert.deepEqual(checkpoint.commits,manifest.migrations.slice(0,committed).map(m=>({logical:m.logical,sha256:m.sha256})));assert.match(checkpoint.evidenceSha256,/^[a-f0-9]{64}$/);}
 return manifest.migrations.slice(committed);
}
export function requireReadiness(policy,readiness){
 // This prepared release deliberately has NO bound restoration/readiness proof.
 // A separately reviewed/pinned release is required; flags/files cannot enable D.
 assert(policy.readinessBindings,'STAGE_D_BLOCKED: no verified recovery/readiness binding');
 assert.equal(digest(Buffer.from(JSON.stringify(readiness))),policy.readinessBindings.sha256);
 assert(readiness.recoveryProven&&readiness.providerRecoveryReviewed&&readiness.compatibilityReviewed&&readiness.quiescent&&readiness.migrationExecutionSeparatelyAuthorized);
 assert.equal(readiness.projectRef,policy.target.projectRef);assert.equal(readiness.candidateManifestSha256,policy.candidateManifestSha256);
 assert(Date.parse(readiness.validUntil)>Date.now());assert.match(readiness.backupReceiptSha256,/^[a-f0-9]{64}$/);
 return readiness;
}
