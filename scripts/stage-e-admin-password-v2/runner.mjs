import {readFile,open} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute,basename} from 'node:path';
import {parseEnv} from 'node:util';
import assert from 'node:assert/strict';
import {execute,safeError,localTokens} from './core.mjs';
import {sha,bytes,json,ancestors,exclusive,loadSource,sourceDirectory,parentHash,ensureUnclaimed,reserveClaim,claimName,completedReset,absent} from './evidence.mjs';
import {inputChannel} from './input.mjs';
import {targetFetch,projectRef,projectUrl} from '../stage-e-admin-password-v1/core.mjs';
import {runtimeConflict,assertPublicConfig} from '../stage-e-provision-v2/policy.mjs';
import {connect} from '../stage-e-provision-v2/database.mjs';
const root=resolve(import.meta.dirname,'../..'),privateRoot='C:/Users/lenovo/AppData/Local/ContratPro-AuthAdmin-password-v2';
const [action,packageHash,capture]=process.argv.slice(2);let phase='offline-bindings',outcome='NOT_ATTEMPTED',journal,channel,timer,full;
const emit=x=>process.stdout.write(JSON.stringify(x)+'\n');
async function attempt(path){const p=resolve(path??'');assert.equal(dirname(p),resolve(privateRoot));assert.match(basename(p),/^attempt-[a-f0-9]{32}$/);await ancestors(p);const marker=await json(resolve(p,'operator-binding.json'));assert.equal(marker.packageHash,packageHash);assert.equal(marker.projectRef,projectRef);assert.equal(marker.ownerAclVerified,true);return p;}
async function main(){
 assert.ok(['Check','Reset','VerifyLogin'].includes(action));assert.match(packageHash??'',/^[a-f0-9]{64}$/);
 const manifest=await readFile(new URL('./manifest.json',import.meta.url));assert.equal(sha(manifest),packageHash);const m=JSON.parse(manifest);
 for(const f of m.files){const p=resolve(root,f.path),rel=relative(root,p);assert.ok(rel&&!rel.startsWith('..')&&!isAbsolute(rel));await ancestors(dirname(p));assert.equal(sha(await bytes(p,32*1024*1024)),f.sha256);}
 const b=await json(new URL('../stage-e-provision-v2/bindings.json',import.meta.url));assert.equal(sha(await readFile(b.nodeFile)),b.nodeSha256);assert.equal(sha(await readFile(b.caFile)),b.caSha256);
 if(runtimeConflict(process.env))throw Error('P_RUNTIME_CONFLICT_NEVER_CLEAR');
 const recoveryBytes=await readFile(new URL('./recovery.json',import.meta.url)),source=await loadSource(sourceDirectory,JSON.parse(recoveryBytes));
 if(action==='Check'){emit({kind:'result',status:'PASSWORD_V2_AND_PRE_PUT_EVIDENCE_VERIFIED_NO_CONNECTION',v1BindingsPreserved:50});return;}
 if(globalThis[Symbol.for('contratpro.isolated-verification')]===true)throw Error('P_ISOLATED_TEST_CANNOT_EXECUTE');
 full=await attempt(capture);const a=await json(resolve(full,'authorization.json'));assert.equal(a.packageHash,packageHash);assert.equal(a.action,action);assert.equal(a.token,localTokens[action]);assert.equal(a.sourceEvidenceSha256,sha(recoveryBytes));assert.ok(a.start<=Date.now()&&a.end>Date.now()&&a.end-a.start<=900000);
 journal=await open(resolve(full,'events.jsonl'),'wx',0o600);
 const record=async(stage,meta={})=>{await journal.writeFile(JSON.stringify({at:new Date().toISOString(),stage,...meta})+'\n');await journal.sync();};
 const enter=async(name,meta)=>{phase=name;await record(name,meta);};
 const ensureWindow=()=>{if(Date.now()>=a.end)throw Error('P_WINDOW_EXPIRED');};
 const claimRoot=resolve(privateRoot,'claims');await ancestors(claimRoot);
 let resetAttempt;
 if(action==='VerifyLogin'){
  try{
   resetAttempt=await attempt(a.resetAttemptDirectory);assert.notEqual(resetAttempt,full);
   assert.ok(await absent(resolve(resetAttempt,'failure.json')));
   source.resetReceipt=completedReset({receipt:await json(resolve(resetAttempt,'receipt.json')),exit:await json(resolve(resetAttempt,'operator-exit.json')),used:await json(resolve(resetAttempt,'used.json')),intent:await json(resolve(resetAttempt,'mutation-intent.json')),events:(await bytes(resolve(resetAttempt,'events.jsonl'),1024*1024)).toString('utf8').trim().split('\n').map(x=>JSON.parse(x))},source,packageHash,sha(recoveryBytes));
  }catch{throw Error('P_RESET_RECEIPT_REQUIRED');}
 }
 const {Client}=await import('pg'),{createClient}=await import('@supabase/supabase-js');let config;
 if(action==='VerifyLogin'){const p=resolve(root,b.publicConfigFile);await ancestors(dirname(p));config=assertPublicConfig(parseEnv((await bytes(p)).toString('utf8')),b);}
 channel=inputChannel();timer=setTimeout(()=>{
  const result={status:'PASSWORD_V2_STOP_NO_RETRY',phase,reason:'P_WINDOW_EXPIRED',passwordUpdateOutcome:outcome};
  void exclusive(resolve(full,'failure.json'),JSON.stringify(result)).catch(()=>{}).finally(()=>{emit({kind:'result',...result});process.exit(1);});
 },a.end-Date.now());
 const options=fetcher=>({auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,debug:false},global:{fetch:fetcher}});
 await enter('local-inputs-before-consumption');
 const response=await execute(action,{
  ask:async name=>{ensureWindow();const value=await channel.ask(name);ensureWindow();return value;},
  ensureWindow,phase:enter,record,outcome:x=>{outcome=x;},notice:status=>emit({kind:'notice',status}),
  consume:async()=>{ensureWindow();await exclusive(resolve(full,'used.json'),JSON.stringify({action,packageHash,start:Date.now()}));await record('phase-consumed-after-local-validation');},
  ensureUnclaimed:id=>ensureUnclaimed(claimRoot,id),
  reservePut:async id=>{
   ensureWindow();await reserveClaim(claimRoot,id,{packageHash,action:'Reset',capture:basename(full),sourceEvidenceSha256:sha(recoveryBytes),at:new Date().toISOString()});
   await exclusive(resolve(full,'mutation-intent.json'),JSON.stringify({claim:claimName(id),permanent:true}));await record('permanent-put-intent-durable');
  },
  makeDb:password=>connect(b,password,Client),
  makeAdmin:(key,id)=>createClient(projectUrl,key,options(targetFetch('Reset',id,record,ensureWindow))),
  makePublic:id=>{
   const client=createClient(config.url,config.key,options(targetFetch('VerifyLogin',id,record,ensureWindow))),login=client.auth.signInWithPassword.bind(client.auth);
   client.auth.signInWithPassword=async input=>{
    const claim=await json(resolve(claimRoot,claimName(id)));assert.equal(claim.capture,basename(resetAttempt));assert.equal(claim.packageHash,packageHash);
    await exclusive(resolve(claimRoot,'login-'+basename(resetAttempt)+'.json'),JSON.stringify({capture:basename(full),packageHash}));
    await record('separate-login-intent-durable');return login(input);
   };return client;
  }
 },source);
 await exclusive(resolve(full,'receipt.json'),JSON.stringify({packageHash,sourceEvidenceSha256:sha(recoveryBytes),sourcePackageHash:parentHash,sourceCaseName:source.caseName,targetBindingDigest:source.digest,action,finished:new Date().toISOString(),passwordUpdateOutcome:outcome,...response},null,2));
 emit({kind:'result',attemptDirectory:full,...response});
}
try{await main();}catch(e){const result={status:'PASSWORD_V2_STOP_NO_RETRY',phase,...safeError(e),passwordUpdateOutcome:outcome,priorMutationIntentPresent:e.message==='P_MUTATION_ALREADY_RESERVED',automaticRetry:false};if(journal)try{await exclusive(resolve(full,'failure.json'),JSON.stringify(result,null,2));}catch{}emit({kind:'result',...result});process.exitCode=1;}
finally{clearTimeout(timer);channel?.close();if(journal)await journal.close();}
