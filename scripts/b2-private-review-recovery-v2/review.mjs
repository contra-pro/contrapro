import assert from 'node:assert/strict';import {readFile,lstat} from 'node:fs/promises';import {resolve} from 'node:path';
import {decryptor} from '../same-project-upgrade-v2/crypto.mjs';
import {verify,regular,sha,fresh,parseToc,command,runtimeGuard,root} from './core.mjs';import {makeProfile,roleBootstrap} from './profile.mjs';import {decodeSecret} from './secret.mjs';
export function authenticateSidecar(bytes,key){assert(bytes.length>=52&&bytes.length<=4194356);const d=decryptor(bytes.subarray(0,36),bytes.subarray(-16),key);return Buffer.concat([d.update(bytes.subarray(36,-16)),d.final()]);}
export function unwrap(bytes,receipt){const marker=Buffer.from('\n---PRIVATE STDERR---\n'),i=bytes.lastIndexOf(marker);assert(i>=0);const stdout=bytes.subarray(0,i),stderr=bytes.subarray(i+marker.length);assert.equal(sha(stdout),receipt.outputSha256);assert.equal(sha(stderr),receipt.diagnosticSha256);assert.equal(stderr.length,0);assert.equal(receipt.exitCode,0);assert.equal(receipt.terminationConfirmed,true);assert.equal(receipt.status,'CAPTURED');return stdout;}
export function safeCode(stage,error){
 if(/^SECRET_/.test(error?.code??''))return error.code;
 if(stage.startsWith('authenticate-'))return 'SIDECAR_AUTHENTICATION_NOT_ACCEPTED';
 if(stage.startsWith('read-'))return ['ENOENT','EACCES','EPERM'].includes(error?.code)?error.code:'PRIVATE_INPUT_NOT_ACCEPTED';
 if(stage.startsWith('unwrap-'))return 'SIDECAR_OUTPUT_BINDING_NOT_ACCEPTED';
 if(stage.startsWith('decode-'))return 'SIDECAR_DECODE_NOT_ACCEPTED';
 if(stage.startsWith('persist-'))return ['EEXIST','EACCES','EPERM'].includes(error?.code)?error.code:'PRIVATE_OUTPUT_NOT_ACCEPTED';
 if(stage.startsWith('profile'))return 'PROFILE_VALIDATION_NOT_ACCEPTED';
 return 'REVIEW_STAGE_NOT_ACCEPTED';
}
export function progressRecorder(path,packageHash,{write=fresh}={}){
 let sequence=0;const completed=[];
 return {completed,event:async(stage,status,extra={})=>{const record={sequence:++sequence,stage,status,packageHash,at:new Date().toISOString(),...extra};await write(resolve(path,'progress-'+String(sequence).padStart(4,'0')+'.json'),record);return record;}};
}
export async function review(hash,{env=process.env,argv=process.execArgv,prepare=verify,run=command}={}){
 runtimeGuard(env,argv,{allow:['B2_REVIEW_SECRET_UTF8_B64']});const {b,up}=await prepare(hash),path=resolve(b.capture,b.reviewDirectoryName);const s=await lstat(path);assert(s.isDirectory()&&!s.isSymbolicLink());
 await fresh(resolve(path,'started.json'),{packageHash:hash,status:'REVIEW_RECOVERY_STARTED_NO_RETRY',nodePid:process.pid,at:new Date().toISOString(),originalAttempt:b.reviewRecovery.originalDirectory,originalStartedSha256:b.reviewRecovery.startedSha256});
 const journal=progressRecorder(path,hash),payload={},inputs={};let stage='secret-input',key;
 try{
  await journal.event(stage,'STARTED');key=decodeSecret(env.B2_REVIEW_SECRET_UTF8_B64);await journal.event(stage,'VALIDATED',{encoding:'strict-utf8-base64',minimumSatisfied:true});
  for(const name of ['before','after','preservation-before','preservation-after']){
   stage='read-'+name;await journal.event(stage,'STARTED');const enc=await regular(resolve(b.capture,name+'.enc'),4194356),receiptBytes=await regular(resolve(b.capture,name+'-process.json')),receipt=JSON.parse(receiptBytes);assert.equal(sha(enc),b.reviewRecovery.sidecarCiphertexts[name+'.enc']);await journal.event(stage,'READ',{ciphertextSha256:sha(enc),processReceiptSha256:sha(receiptBytes)});
   stage='authenticate-'+name;await journal.event(stage,'STARTED');const plain=authenticateSidecar(enc,key);await journal.event(stage,'AUTHENTICATED');
   stage='unwrap-'+name;await journal.event(stage,'STARTED');const stdout=unwrap(plain,receipt);
   stage='decode-'+name;await journal.event(stage,'STARTED');payload[name]=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(stdout);assert(Buffer.from(payload[name],'utf8').equals(stdout));
   stage='persist-'+name;await journal.event(stage,'STARTED');await fresh(resolve(path,'verified-'+name+'.stdout'),stdout);
   inputs[name]={ciphertextSha256:sha(enc),outputSha256:sha(stdout),processReceiptSha256:sha(receiptBytes)};
   await fresh(resolve(path,'verified-'+name+'.json'),{status:'SIDECAR_AUTHENTICATED_OUTPUT_BOUND',packageHash:hash,...inputs[name]});journal.completed.push(name);await journal.event(stage,'DURABLE',{completedSidecars:journal.completed.length});
  }
  stage='read-dump-diagnostic';await journal.event(stage,'STARTED');const diag=await regular(resolve(b.capture,'dump-diagnostic.enc'));assert.equal(sha(diag),b.reviewRecovery.sidecarCiphertexts['dump-diagnostic.enc']);stage='authenticate-dump-diagnostic';await journal.event(stage,'STARTED');const diagnostic=authenticateSidecar(diag,key);assert.equal(diagnostic.length,0);await fresh(resolve(path,'verified-dump-diagnostic.json'),{status:'AUTHENTICATED_EMPTY',ciphertextSha256:sha(diag)});journal.completed.push('dump-diagnostic');await journal.event(stage,'DURABLE',{completedSidecars:5});key=undefined;
  stage='snapshot-binding';await journal.event(stage,'STARTED');assert.equal(payload.before,payload.after);assert.equal(payload['preservation-before'],payload['preservation-after']);const a=JSON.parse(await regular(resolve(b.capture,'receipt-A.json')));assert.equal(sha(payload.before),a.compatibilitySha256);assert.equal(sha(payload['preservation-before']),a.preservationSha256);
  stage='decode-manifests';await journal.event(stage,'STARTED');const compatibility=JSON.parse(payload.before),preservation=payload['preservation-before'].trim().split(/\r?\n/).map(JSON.parse);
  stage='persist-manifests';await journal.event(stage,'STARTED');await fresh(resolve(path,'compatibility.private.json'),compatibility);await fresh(resolve(path,'preservation.private.json'),preservation);
  const toc=parseToc((await regular(resolve(b.capture,'archive-toc.private'))).toString());
  stage='schema-extraction';await journal.event(stage,'STARTED');const r=await run(up.tools.restore.path,['--schema-only',resolve(b.capture,'authenticated-quarantine.dump')],{SystemRoot:env.SystemRoot??'C:/Windows'},path,'source-schema',{budgetMs:30000});assert.equal(r.stderr.length,0);await journal.event(stage,'COMPLETED');
  stage='sequence-extraction';await journal.event(stage,'STARTED');await fresh(resolve(path,'sequence.toc'),toc.filter(e=>e.type==='SEQUENCE SET').map(e=>e.line).join('\n')+'\n');let sequenceSql='';if(toc.some(e=>e.type==='SEQUENCE SET')){const q=await run(up.tools.restore.path,['--use-list',resolve(path,'sequence.toc'),resolve(b.capture,'authenticated-quarantine.dump')],{SystemRoot:env.SystemRoot??'C:/Windows'},path,'source-sequences');assert.equal(q.stderr.length,0);sequenceSql=q.stdout.toString();}await journal.event(stage,'COMPLETED');
  stage='journal-extraction';await journal.event(stage,'STARTED');const jr=await run(up.tools.restore.path,['--data-only','--table=migration_control.journal',resolve(b.capture,'authenticated-quarantine.dump')],{SystemRoot:env.SystemRoot??'C:/Windows'},path,'source-journal');assert.equal(jr.stderr.length,0);await journal.event(stage,'COMPLETED');
  stage='profile-generation';await journal.event(stage,'STARTED');const baseline=JSON.parse(await readFile(resolve(root,up.candidateDirectory,'baseline.json'))),profile=await makeProfile({b,packageHash:hash,compatibility,preservation,toc,schemaSql:r.stdout.toString(),sequenceSql,journalSql:jr.stdout.toString(),baselineRoles:baseline.roles,baselineRoutines:baseline.routines,inputs});
  try{roleBootstrap(profile,b.bootstrap);}catch(e){profile.blockers.push(String(e.message));}
  stage='persist-profile';await journal.event(stage,'STARTED');await fresh(resolve(path,'restore.toc'),toc.filter(e=>!profile.schemaTocReplacementIds.includes(e.id)).map(e=>e.line).join('\n')+'\n');await fresh(resolve(path,'profile.private.json'),profile);const profileHash=sha(Buffer.from(JSON.stringify(profile,null,2)+'\n'));
  const status=profile.blockers.length?'AUTHENTICATED_REVIEW_BLOCKED':'AUTHENTICATED_PROFILE_REQUIRES_OPERATOR_APPROVAL';await fresh(resolve(path,'review-receipt.json'),{status,packageHash:hash,profileSha256:profileHash,sourceSchemaSha256:sha(r.stdout),restoreTocSha256:sha(await readFile(resolve(path,'restore.toc'))),blockers:profile.blockers,archiveReauthenticated:false,sidecarsAuthenticated:5,managedRecoveryProven:false});await journal.event(stage,'COMPLETED');return {status,profileSha256:profileHash,blockers:profile.blockers,privateProfile:path,managedRecoveryProven:false};
 }catch(e){const code=safeCode(stage,e),failure={status:'PRIVATE_REVIEW_FAILED_NO_RETRY',packageHash:hash,stage,diagnosticCode:code,completedSidecars:[...journal.completed],ownerPassphraseIncorrectAssumed:false,archiveReauthenticated:false,at:new Date().toISOString()};await fresh(resolve(path,'failure-receipt.json'),failure);await journal.event(stage,'FAILED',{diagnosticCode:code,completedSidecars:journal.completed.length});throw Object.assign(Error('Private review failed; inspect stage receipt'),{code:'B2_PRIVATE_REVIEW_FAILED',stage,diagnosticCode:code});}
 finally{key=undefined;}
}
