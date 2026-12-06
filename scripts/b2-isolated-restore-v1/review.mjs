import assert from 'node:assert/strict';import {readFile,lstat} from 'node:fs/promises';import {resolve} from 'node:path';
import {decryptor} from '../same-project-upgrade-v2/crypto.mjs';
import {verify,regular,sha,fresh,parseToc,command,runtimeGuard,root} from './core.mjs';import {makeProfile,roleBootstrap} from './profile.mjs';
export function authenticateSidecar(bytes,key){assert(bytes.length>=52&&bytes.length<=4194356);const d=decryptor(bytes.subarray(0,36),bytes.subarray(-16),key);return Buffer.concat([d.update(bytes.subarray(36,-16)),d.final()]);}
export function unwrap(bytes,receipt){const marker=Buffer.from('\n---PRIVATE STDERR---\n'),i=bytes.lastIndexOf(marker);assert(i>=0);const stdout=bytes.subarray(0,i),stderr=bytes.subarray(i+marker.length);assert.equal(sha(stdout),receipt.outputSha256);assert.equal(sha(stderr),receipt.diagnosticSha256);assert.equal(stderr.length,0);assert.equal(receipt.exitCode,0);assert.equal(receipt.terminationConfirmed,true);assert.equal(receipt.status,'CAPTURED');return stdout;}
export async function review(hash){
 runtimeGuard(process.env,process.execArgv,{allow:['B2_REVIEW_PASSPHRASE']});const {b,up}=await verify(hash);const path=resolve(b.capture,b.reviewDirectoryName);assert((await lstat(path)).isDirectory());
 // PS creates the protected NEW directory; an exclusive started marker prevents
 // accidental retry/overwrite even when authentication/analysis fails.
 await fresh(resolve(path,'started.json'),{packageHash:hash,status:'REVIEW_STARTED_NO_RETRY'});
 const key=process.env.B2_REVIEW_PASSPHRASE;assert(key&&key.length>=24);const payload={},inputs={};
 for(const name of ['before','after','preservation-before','preservation-after']){const enc=await regular(resolve(b.capture,name+'.enc'),4194356),processReceipt=JSON.parse(await regular(resolve(b.capture,name+'-process.json')));const plain=authenticateSidecar(enc,key);payload[name]=unwrap(plain,processReceipt).toString();inputs[name]={ciphertextSha256:sha(enc),outputSha256:processReceipt.outputSha256};}
 assert.equal(payload.before,payload.after);assert.equal(payload['preservation-before'],payload['preservation-after']);assert.equal(authenticateSidecar(await regular(resolve(b.capture,'dump-diagnostic.enc')),key).length,0);
 const a=JSON.parse(await regular(resolve(b.capture,'receipt-A.json')));assert.equal(sha(payload.before),a.compatibilitySha256);assert.equal(sha(payload['preservation-before']),a.preservationSha256);
 const compatibility=JSON.parse(payload.before),preservation=payload['preservation-before'].trim().split(/\r?\n/).map(JSON.parse);
 await fresh(resolve(path,'compatibility.private.json'),compatibility);await fresh(resolve(path,'preservation.private.json'),preservation);
 const toc=parseToc((await regular(resolve(b.capture,'archive-toc.private'))).toString());
 const r=await command(up.tools.restore.path,['--schema-only',resolve(b.capture,'authenticated-quarantine.dump')],{SystemRoot:process.env.SystemRoot??'C:/Windows'},path,'source-schema',{budgetMs:30000});assert.equal(r.stderr.length,0);
 await fresh(resolve(path,'sequence.toc'),toc.filter(e=>e.type==='SEQUENCE SET').map(e=>e.line).join('\n')+'\n');
 let sequenceSql='';if(toc.some(e=>e.type==='SEQUENCE SET')){const q=await command(up.tools.restore.path,['--use-list',resolve(path,'sequence.toc'),resolve(b.capture,'authenticated-quarantine.dump')],{SystemRoot:process.env.SystemRoot??'C:/Windows'},path,'source-sequences');assert.equal(q.stderr.length,0);sequenceSql=q.stdout.toString();}
 const journal=await command(up.tools.restore.path,['--data-only','--table=migration_control.journal',resolve(b.capture,'authenticated-quarantine.dump')],{SystemRoot:process.env.SystemRoot??'C:/Windows'},path,'source-journal');assert.equal(journal.stderr.length,0);
 const baseline=JSON.parse(await readFile(resolve(root,up.candidateDirectory,'baseline.json')));
 const profile=await makeProfile({b,packageHash:hash,compatibility,preservation,toc,schemaSql:r.stdout.toString(),sequenceSql,journalSql:journal.stdout.toString(),baselineRoles:baseline.roles,baselineRoutines:baseline.routines,inputs});
 try{roleBootstrap(profile,b.bootstrap);}catch(e){profile.blockers.push(String(e.message));}
 // Build a complete archive list. Only SCHEMA creation entries are replaced by
 // explicit exact-name/owner bootstrap; ACLs/constraints/triggers/data untouched.
 await fresh(resolve(path,'restore.toc'),toc.filter(e=>!profile.schemaTocReplacementIds.includes(e.id)).map(e=>e.line).join('\n')+'\n');
 await fresh(resolve(path,'profile.private.json'),profile);const profileHash=sha(Buffer.from(JSON.stringify(profile,null,2)+'\n'));
 await fresh(resolve(path,'review-receipt.json'),{status:profile.blockers.length?'AUTHENTICATED_REVIEW_BLOCKED':'AUTHENTICATED_PROFILE_REQUIRES_OPERATOR_APPROVAL',packageHash:hash,profileSha256:profileHash,sourceSchemaSha256:sha(r.stdout),restoreTocSha256:sha(await readFile(resolve(path,'restore.toc'))),blockers:profile.blockers,archiveReauthenticated:false,sidecarsAuthenticated:5,managedRecoveryProven:false});
 return {status:profile.blockers.length?'AUTHENTICATED_REVIEW_BLOCKED':'AUTHENTICATED_PROFILE_REQUIRES_OPERATOR_APPROVAL',profileSha256:profileHash,blockers:profile.blockers,privateProfile:path,managedRecoveryProven:false};
}
