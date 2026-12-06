import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createReadStream,createWriteStream} from 'node:fs';
import {readFile,open,appendFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pipeline} from 'node:stream/promises';
import {resolve} from 'node:path';
import {boundedRead} from '../d1-readonly-session.mjs';
import {digest,encryptor,encryptBuffer,decryptor,byteLimit} from './crypto.mjs';
import {root,dir,verify,privatePath,privateEnvironment,saveNew,backupArgs,classifyCheck,migrationPlan,requireReadiness} from './core.mjs';
const psqlArgs=file=>['-X','-w','-q','-t','-A','-v','ON_ERROR_STOP=1','-P','pager=off','-f',file];
export async function fileHash(path){const hash=createHash('sha256');for await(const b of createReadStream(path))hash.update(b);return hash.digest('hex');}
export async function encryptedDump(executable,args,env,path,passphrase,limits,{launch=spawn}={}){
 const e=encryptor(passphrase),output=createWriteStream(path,{flags:'wx',mode:0o600});
 await new Promise((yes,no)=>{output.once('open',yes);output.once('error',no);});output.write(e.header);
 let child,diagnostic=[],n=0,reason=null,timer,grace,stopChild;
 try{child=launch(executable,args,{env,shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});}catch{output.destroy();throw Error('DUMP_LAUNCH_FAILED');}
 const stopped=new Promise(resolveExit=>{
  const stop=why=>{reason??=why;try{child.kill('SIGKILL');}catch{}grace??=setTimeout(()=>{child.stdout.destroy();child.stderr.destroy();child.unref();resolveExit({exitCode:null,terminationConfirmed:false});},2000);};
  stopChild=stop;
  timer=setTimeout(()=>stop('DEADLINE'),limits.dumpMs);
  child.stderr.on('data',b=>{n+=b.length;if(n>limits.diagnosticBytes)stop('DIAGNOSTIC_BOUND');else diagnostic.push(b);});
  child.once('error',()=>stop('DUMP_LAUNCH_FAILED'));
  child.once('close',exitCode=>{clearTimeout(timer);clearTimeout(grace);resolveExit({exitCode,terminationConfirmed:true});});
 });
 let pipeError=false;
 const stream=pipeline(child.stdout,byteLimit(limits.dumpBytes),e.cipher,output).catch(()=>{pipeError=true;stopChild('OUTPUT_OR_PIPE_FAILURE');});
 const result=await stopped;await stream;clearTimeout(timer);clearTimeout(grace);
 if(result.exitCode===0&&result.terminationConfirmed&&!pipeError&&!reason)await appendFile(path,e.tag());
 return {...result,pid:child.pid??null,status:reason??(result.exitCode===0&&!pipeError?'ENCRYPTED_DUMP_CAPTURED':'DUMP_FAILED'),stderr:Buffer.concat(diagnostic),sha256:await fileHash(path),encryptedBytes:(await stat(path)).size};
}
async function check(capture,policy,env,passphrase,name,transport){
 const r=await transport(policy.tools.psql.path,psqlArgs(resolve(dir,'compatibility.sql')),env,{budgetMs:policy.limits.metadataMs,maxBytes:policy.limits.metadataBytes});
 await saveNew(capture,name+'.enc',encryptBuffer(Buffer.concat([r.stdout,Buffer.from('\n---PRIVATE STDERR---\n'),r.stderr]),passphrase));
 await saveNew(capture,name+'-process.json',{status:r.status,pid:r.pid,exitCode:r.exitCode,terminationConfirmed:r.terminationConfirmed,outputSha256:digest(r.stdout),diagnosticSha256:digest(r.stderr)});
 assert.equal(r.status,'CAPTURED');assert.equal(r.exitCode,0);assert(r.terminationConfirmed);assert.equal(r.stderr.length,0);
 const rows=JSON.parse(r.stdout.toString());return {rows,summary:classifyCheck(rows,policy),sha256:digest(r.stdout)};
}
async function fingerprints(capture,policy,env,passphrase,name,transport){
 const r=await transport(policy.tools.psql.path,psqlArgs(resolve(dir,'fingerprints.sql')),env,{budgetMs:policy.limits.metadataMs,maxBytes:policy.limits.metadataBytes});
 await saveNew(capture,name+'.enc',encryptBuffer(Buffer.concat([r.stdout,Buffer.from('\n---PRIVATE STDERR---\n'),r.stderr]),passphrase));
 await saveNew(capture,name+'-process.json',{status:r.status,pid:r.pid,exitCode:r.exitCode,terminationConfirmed:r.terminationConfirmed,outputSha256:digest(r.stdout),diagnosticSha256:digest(r.stderr)});
 assert.equal(r.status,'CAPTURED');assert.equal(r.exitCode,0);assert(r.terminationConfirmed);assert.equal(r.stderr.length,0);
 const rows=r.stdout.toString().trim().split(/\r?\n/).map(s=>JSON.parse(s));assert(rows.length>0&&rows.length<=128);
 for(const row of rows){assert.match(row.relation,/^(identity|tenancy|app_private|platform|auth|storage|supabase_migrations|migration_control)\.[a-z_0-9]+$/);assert(Number.isSafeInteger(row.rows)&&row.rows>=0);assert.match(row.multisetSha256,/^[a-f0-9]{64}$/);}
 return {rows,sha256:digest(r.stdout)};
}
export async function backup(capture,hash,{env=process.env,transport=boundedRead,dump=encryptedDump}={}){
 const {policy}=await verify(hash);capture=await privatePath(capture,policy);
 const authorization=JSON.parse(await readFile(resolve(capture,'authorization.json'))),now=Date.now();
 assert.equal(authorization.action,'Backup');assert.equal(authorization.packageHash,hash);assert.equal(authorization.projectRef,policy.target.projectRef);
 assert(authorization.start<=now&&authorization.end>now&&authorization.end-authorization.start===900000);
 for(const key of ['caConfirmed','routeConfirmed','postgresAcknowledged','privateTerminal','quiescent','sensitiveAuthBackupAuthorized','escrowConfirmed'])assert.equal(authorization[key],true);
 const childEnv=privateEnvironment(env,policy,capture),passphrase=env.CP_BACKUP_PASSPHRASE;
 assert(passphrase&&passphrase!==env.PGPASSWORD&&passphrase.length>=24);
 const gatedTransport=(executable,args,child,limits)=>{const remaining=authorization.end-Date.now();assert(remaining>0,'Authorization window ended');return transport(executable,args,child,{...limits,budgetMs:Math.min(limits.budgetMs,remaining)});};
 await saveNew(capture,'started.json',{stage:'A',status:'STARTED_NO_RETRY',packageHash:hash,at:new Date().toISOString()});
 let stage='compatibility-before',dumpResult;
 try{
  const before=await check(capture,policy,childEnv,passphrase,'before',gatedTransport);
  stage='preservation-before';const beforeData=await fingerprints(capture,policy,childEnv,passphrase,'preservation-before',gatedTransport);
  assert(Date.now()<authorization.end);stage='encrypted-dump';dumpResult=await dump(policy.tools.dump.path,backupArgs(policy),childEnv,resolve(capture,'database.dump.enc'),passphrase,{...policy.limits,dumpMs:Math.min(policy.limits.dumpMs,authorization.end-Date.now())});
  const {stderr,...safeDump}=dumpResult;await saveNew(capture,'dump-process.json',safeDump);await saveNew(capture,'dump-diagnostic.enc',encryptBuffer(stderr,passphrase));
  assert.equal(dumpResult.status,'ENCRYPTED_DUMP_CAPTURED');assert.equal(dumpResult.exitCode,0);assert(dumpResult.terminationConfirmed);assert.equal(stderr.length,0,'Dump warnings require review; do not declare success');
  stage='compatibility-after';const after=await check(capture,policy,childEnv,passphrase,'after',gatedTransport);
  assert.deepEqual(before.rows,after.rows,'Quiescence/catalogue drift; archive remains unaccepted');
  stage='preservation-after';const afterData=await fingerprints(capture,policy,childEnv,passphrase,'preservation-after',gatedTransport);assert.deepEqual(beforeData.rows,afterData.rows,'Private preservation drift: no automatic adoption');assert(Date.now()<authorization.end);
  const receipt={stage:'A',status:'BACKUP_EXPORTED_RECOVERY_NOT_PROVEN',packageHash:hash,projectRef:policy.target.projectRef,compatibilitySha256:before.sha256,preservationSha256:beforeData.sha256,...before.summary,dump:safeDump,quiescence:'owner-attested; independent pre/dump/post snapshots and matching private table multiset hashes; no claim of enforced global write lock',storageByteExport:'not required only while reviewed full-visibility counts remain 0/0',recoveryProven:false,faithfulUpgradeAccepted:false,managedMigrationAuthorized:false,at:new Date().toISOString()};
  receipt.status='BACKUP_EXPORTED_RECOVERY_NOT_PROVEN';await saveNew(capture,'receipt-A.json',receipt);return {status:receipt.status};
 }catch{
  await saveNew(capture,'receipt-A-failed.json',{stage,status:'STOPPED_NO_RETRY',packageHash:hash,dumpCaptured:dumpResult?.status==='ENCRYPTED_DUMP_CAPTURED',recoveryProven:false,at:new Date().toISOString()});throw Error('STAGE_A_STOP: private evidence retained; no retry');
 }finally{delete childEnv.PGPASSWORD;}
}
export async function authenticateArchive(capture,hash,{env=process.env,transport=boundedRead}={}){
 const {policy}=await verify(hash);capture=await privatePath(capture,policy);
 const a=JSON.parse(await readFile(resolve(capture,'receipt-A.json')));assert.equal(a.packageHash,hash);assert.equal(a.status,'BACKUP_EXPORTED_RECOVERY_NOT_PROVEN');assert(a.dump.terminationConfirmed&&a.dump.exitCode===0);
 const file=resolve(capture,'database.dump.enc');assert.equal(await fileHash(file),a.dump.sha256);
 const size=(await stat(file)).size;assert(size>=52&&size<=policy.limits.dumpBytes+52);
 const fd=await open(file,'r'),header=Buffer.alloc(36),tag=Buffer.alloc(16);try{assert.equal((await fd.read(header,0,36,0)).bytesRead,36);assert.equal((await fd.read(tag,0,16,size-16)).bytesRead,16);}finally{await fd.close();}
 await saveNew(capture,'started-B.json',{stage:'B-integrity-only',status:'NO_RETRY',packageHash:hash});
 const quarantine=resolve(capture,'authenticated-quarantine.dump');
 // Any auth failure leaves a private, rejected quarantine artifact. Never list or
 // restore it; cleanup requires separate permission. No automatic retry/overwrite.
 await pipeline(createReadStream(file,{start:36,end:size-17}),decryptor(header,tag,env.CP_BACKUP_PASSPHRASE),byteLimit(policy.limits.dumpBytes),createWriteStream(quarantine,{flags:'wx',mode:0o600}));
 const r=await transport(policy.tools.restore.path,['--list',quarantine],{SystemRoot:env.SystemRoot??'C:/Windows'},{budgetMs:30000,maxBytes:policy.limits.metadataBytes});
 await saveNew(capture,'archive-toc.private',r.stdout);await saveNew(capture,'archive-toc-diagnostic.private',r.stderr);
 assert.equal(r.status,'CAPTURED');assert.equal(r.exitCode,0);assert(r.terminationConfirmed);assert.equal(r.stderr.length,0);
 const toc=r.stdout.toString();for(const schema of ['identity','tenancy','app_private','platform','auth','storage','supabase_migrations','migration_control'])assert(toc.includes(' '+schema+' '),'Required archive schema absent');
 for(const name of ['TABLE DATA auth users ','TABLE DATA auth identities ','TABLE DATA supabase_migrations schema_migrations '])assert(toc.includes(name),'Required recoverable data absent');
 await saveNew(capture,'receipt-B-integrity.json',{stage:'B',status:'ARCHIVE_AUTHENTICATED_LISTED_RESTORE_NOT_PROVEN',packageHash:hash,backupReceiptSha256:digest(await readFile(resolve(capture,'receipt-A.json'))),archiveSha256:a.dump.sha256,quarantineSha256:await fileHash(quarantine),tocSha256:digest(r.stdout),pid:r.pid,exitCode:r.exitCode,terminationConfirmed:r.terminationConfirmed,recoveryProven:false});
 return {status:'ARCHIVE_AUTHENTICATED_LISTED_RESTORE_NOT_PROVEN'};
}
// D executor prepared for a later separately pinned readiness binding. Not reachable
// from v1 CLI: policy.readinessBindings=null, before password use or connection.
export async function executePrepared(capture,hash,readiness,{env=process.env,transport=boundedRead}={}){
 const {policy}=await verify(hash);const ready=requireReadiness(policy,readiness);
 capture=await privatePath(capture,policy);const manifest=JSON.parse(await readFile(resolve(root,policy.candidateDirectory,'manifest.json')));
 const plan=migrationPlan(policy,manifest,ready.validatedHistory,ready.checkpoint);
 const childEnv=privateEnvironment(env,policy,capture,{write:true,recoveryHash:ready.backupReceiptSha256});
 await saveNew(capture,'started-D.json',{status:'STARTED_NO_RETRY',packageHash:hash,readinessSha256:digest(Buffer.from(JSON.stringify(readiness)))});
 const start=Date.now();
 try{for(const migration of plan){assert(Date.now()-start<policy.limits.batchMs&&Date.parse(ready.validUntil)>Date.now(),'Maintenance/readiness deadline');
   // A distinct psql process per file prevents retained pg_temp snapshots from
   // colliding. SQL's own predecessor/preservation/authority/history transaction
   // gates run freshly before COMMIT; a nonzero exit is NOT proof of rollback.
   const file=resolve(root,policy.candidateDirectory,migration.file);assert.equal(digest(await readFile(file)),migration.sha256);
   const r=await transport(policy.tools.psql.path,psqlArgs(file),childEnv,{budgetMs:policy.limits.migrationMs,maxBytes:policy.limits.metadataBytes});
   await saveNew(capture,migration.logical+'-stdout.private',r.stdout);await saveNew(capture,migration.logical+'-stderr.private',r.stderr);
   const passed=r.status==='CAPTURED'&&r.exitCode===0&&r.terminationConfirmed&&r.stderr.length===0;
   await saveNew(capture,migration.logical+'-receipt.json',{logical:migration.logical,sha256:migration.sha256,status:passed?'COMMITTED_SQL_GUARDS_PASSED':'STOPPED_COMMIT_STATE_REQUIRES_READONLY_RECONCILIATION',pid:r.pid,exitCode:r.exitCode,terminationConfirmed:r.terminationConfirmed,outputSha256:digest(r.stdout),diagnosticSha256:digest(r.stderr)});
   assert(passed,'No retry: commit outcome must be reviewed; preserve earlier commits');
  }return {status:'MIGRATIONS_COMPLETE_MANAGED_ACCEPTANCE_PENDING',faithfulUpgradeAccepted:false};
 }finally{delete childEnv.PGPASSWORD;}
}
