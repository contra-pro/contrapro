import {readFile,open} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute,basename} from 'node:path';
import {parseEnv} from 'node:util';
import assert from 'node:assert/strict';
import {sha,bytes,json,ancestors,exclusive,readSources} from './evidence.mjs';
import {runtimeConflict,assertPublicConfig,factorFetch,safeError,token} from './policy.mjs';
import {connect} from '../stage-e-provision-v2/database.mjs';
import {inputChannel} from './input.mjs';
import {workflow} from './core.mjs';
const root=resolve(import.meta.dirname,'../..'),privateRoot='C:/Users/lenovo/AppData/Local/ContratPro-MFA-existing-v1';
const [action,packageHash,capture]=process.argv.slice(2);let journal,channel,timer,full,phase='offline-bindings',outcomes={challengeOutcome:'NOT_ATTEMPTED',verifyOutcome:'NOT_ATTEMPTED'};
const emit=x=>process.stdout.write(JSON.stringify(x)+'\n');
async function main(){
 assert.ok(['Check','VerifyExistingTotp'].includes(action));assert.match(packageHash??'',/^[a-f0-9]{64}$/);
 const raw=await readFile(new URL('./manifest.json',import.meta.url));assert.equal(sha(raw),packageHash);const manifest=JSON.parse(raw);
 for(const f of manifest.files){const p=resolve(root,f.path),rel=relative(root,p);assert.ok(rel&&!rel.startsWith('..')&&!isAbsolute(rel));await ancestors(dirname(p));assert.equal(sha(await bytes(p,32*1024*1024)),f.sha256);}
 const b=await json(new URL('../stage-e-provision-v2/bindings.json',import.meta.url));assert.equal(sha(await readFile(b.nodeFile)),b.nodeSha256);assert.equal(sha(await readFile(b.caFile)),b.caSha256);
 if(runtimeConflict(process.env))throw Error('MFA_RUNTIME_CONFLICT_NEVER_CLEAR');
 const sourceRaw=await readFile(new URL('./source-bindings.json',import.meta.url)),sourceHash=sha(sourceRaw),source=await readSources(JSON.parse(sourceRaw));
 if(action==='Check'){emit({kind:'result',status:'EXISTING_TOTP_PACKAGE_CHECKED_NO_CONNECTION',sourceEvidenceBound:true,qrDecoded:false});return;}
 if(globalThis[Symbol.for('contratpro.isolated-verification')]===true)throw Error('MFA_ISOLATED_TEST_CANNOT_EXECUTE');
 full=resolve(capture??'');assert.equal(dirname(full),resolve(privateRoot));assert.match(basename(full),/^attempt-[a-f0-9]{32}$/);await ancestors(full);
 const marker=await json(resolve(full,'operator-binding.json')),a=await json(resolve(full,'authorization.json'));
 assert.equal(marker.packageHash,packageHash);assert.equal(marker.ownerAclVerified,true);assert.equal(marker.projectRef,b.projectRef);
 assert.equal(a.packageHash,packageHash);assert.equal(a.action,action);assert.equal(a.token,token);assert.equal(a.sourceHash,sourceHash);assert.ok(a.start<=Date.now()&&a.end>Date.now()&&a.end-a.start<=900000);
 journal=await open(resolve(full,'events.jsonl'),'wx',0o600);
 const record=async(stage,meta={})=>{await journal.writeFile(JSON.stringify({at:new Date().toISOString(),stage,...meta})+'\n');await journal.sync();};
 const ensureWindow=()=>{if(Date.now()>=a.end)throw Error('MFA_WINDOW_EXPIRED');};
 const claimRoot=resolve(privateRoot,'claims');await ancestors(claimRoot);
 const configFile=resolve(root,b.publicConfigFile);await ancestors(dirname(configFile));const config=assertPublicConfig(parseEnv((await bytes(configFile)).toString('utf8')),b);
 const {Client}=await import('pg'),{createClient}=await import('@supabase/supabase-js');
 channel=inputChannel();timer=setTimeout(()=>{
  const data={status:'EXISTING_TOTP_STOP_NO_RETRY',phase,reason:'MFA_WINDOW_EXPIRED',...outcomes};
  void exclusive(resolve(full,'failure.json'),JSON.stringify(data)).catch(()=>{}).finally(()=>{emit({kind:'result',...data});process.exit(1);});
 },a.end-Date.now());
 const scope={};const clientFetch=factorFetch(scope,record,ensureWindow);
 const result=await workflow({bindings:b,source,scope,qrSourceSha256:source.qrSha256,readQr:source.readQr,ensureWindow,
  ask:async name=>{ensureWindow();const v=await channel.ask(name);ensureWindow();return v;},record,phase:x=>{phase=x;},outcomes:x=>{outcomes=x;},
  notice:status=>emit({kind:'notice',status}),
  bindFactor:x=>exclusive(resolve(full,'factor-binding.json'),JSON.stringify({...x,sourceHash,packageHash})),
  bindChallenge:x=>exclusive(resolve(full,'challenge-binding.json'),JSON.stringify({...x,packageHash})),
  writeQr:async html=>{await exclusive(resolve(full,'mfa-existing-qr.html'),html);await record('corrected-qr-durable',{sourceQrSha256:source.qrSha256,correctedQrSha256:sha(html)});},
  consume:async key=>{
   ensureWindow();assert.match(key,/^[a-f0-9]{64}\.json$/);
   try{await exclusive(resolve(claimRoot,key),JSON.stringify({packageHash,sourceHash,capture:basename(full),at:new Date().toISOString()}));}catch(e){if(e.code==='EEXIST')throw Error('MFA_PREVIOUS_ATTEMPT_REVIEW_REQUIRED');throw e;}
   await exclusive(resolve(full,'used.json'),JSON.stringify({packageHash,action,claim:key,at:new Date().toISOString()}));await record('challenge-intent-durable-no-retry');
  },
  makeDb:password=>connect(b,password,Client),makeAuth:()=>createClient(config.url,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,debug:false},global:{fetch:clientFetch}})
 });
 await exclusive(resolve(full,'receipt.json'),JSON.stringify({packageHash,sourceHash,action,finished:new Date().toISOString(),...result},null,2));emit({kind:'result',attemptDirectory:full,...result});
}
try{await main();}catch(e){const data={status:'EXISTING_TOTP_STOP_NO_RETRY',phase:e.phase??phase,...safeError(e),challengeOutcome:e.challengeOutcome??outcomes.challengeOutcome,verifyOutcome:e.verifyOutcome??outcomes.verifyOutcome,automaticRetry:false};if(journal)try{await exclusive(resolve(full,'failure.json'),JSON.stringify(data,null,2));}catch{}emit({kind:'result',...data});process.exitCode=1;}
finally{clearTimeout(timer);channel?.close();if(journal)await journal.close();}
