import {readFile,open} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {parseEnv} from 'node:util';
import assert from 'node:assert/strict';
import {actions,tokens,runtimeConflict,assertPublicConfig,boundedFetch,safeCode,assertReadiness} from './policy.mjs';
import {privateInput} from '../stage-e-provision-v2/transport.mjs';
import {execute} from './workflow.mjs';
import {connect} from './database.mjs';
import {exclusive,ancestors,bounded,attempt,gatewaySource} from './evidence.mjs';
const root=resolve(import.meta.dirname,'../..'),privateRoot='C:/Users/lenovo/AppData/Local/ContratPro-E-hybrid-v1';
const sha=x=>createHash('sha256').update(x).digest('hex');
const [action,packageHash,capture]=process.argv.slice(2);
let stage='offline-bindings',journal=null,input=null,full=null,timer;
const emit=x=>process.stdout.write(JSON.stringify({kind:'result',...x})+'\n');
async function main(){
 assert.ok(actions.includes(action));assert.match(packageHash??'',/^[a-f0-9]{64}$/);
 const bytes=await readFile(new URL('./manifest.json',import.meta.url));assert.equal(sha(bytes),packageHash);const m=JSON.parse(bytes);
 for(const f of m.files){const p=resolve(root,f.path),rel=relative(root,p);assert.ok(rel&&!rel.startsWith('..')&&!isAbsolute(rel));await ancestors(dirname(p));assert.equal(sha(await bounded(p,32*1024*1024)),f.sha256);}
 const b=JSON.parse(await readFile(new URL('../stage-e-provision-v2/bindings.json',import.meta.url)));
 assert.equal(sha(await readFile(b.nodeFile)),b.nodeSha256);assert.equal(sha(await readFile(b.caFile)),b.caSha256);
 if(runtimeConflict(process.env))throw Error('E_PRIVATE_RUNTIME_CONFLICT_NEVER_CLEAR_OR_OVERRIDE');
 if(action==='Check'){emit({status:'HYBRID_PACKAGE_VERIFIED_NO_CONNECTION',projectRef:b.projectRef});return;}
 if(globalThis[Symbol.for('contratpro.isolated-verification')]===true)throw Error('E_PRIVATE_RUNTIME_CONFLICT_NEVER_CLEAR_OR_OVERRIDE');
 full=await attempt(privateRoot,capture,packageHash);
 if(action==='Prepare'){emit({status:'HYBRID_ATTEMPT_PREPARED_NO_CONNECTION',capture:full});return;}
 const a=JSON.parse(await bounded(resolve(full,'authorization.json')));
 assert.equal(a.action,action);assert.equal(a.packageHash,packageHash);assert.equal(a.token,tokens[action]);
 assert.ok(a.start<=Date.now()&&a.end>Date.now()&&a.end-a.start<=b.maxMinutes*60000);
 await exclusive(resolve(full,'used.json'),JSON.stringify({action,packageHash,start:Date.now()}));
 journal=await open(resolve(full,'events.jsonl'),'wx',0o600);
 const record=async(name,meta={})=>{stage=name;await journal.writeFile(JSON.stringify({at:new Date().toISOString(),stage:name,...meta})+'\n');await journal.sync();};
 const artifacts=[];
 const writePrivate=async(name,value)=>{assert.ok(['gateway-vault.enc','runtime.env'].includes(name));await exclusive(resolve(full,name),value);artifacts.push({name,sha256:sha(value),bytes:Buffer.byteLength(value)});};
 const gatewayEvidence=['Trial','Signer'].includes(action)?await gatewaySource(privateRoot,a.gatewayDirectory,full,packageHash):null;
 const loadGatewaySource=async()=>{assert.ok(gatewayEvidence);return gatewayEvidence;};
 const profileSha256=sha(await readFile(new URL('./activation-profile.json',import.meta.url)));
 let readiness;
 if(action==='Trial'){
  const raw=await bounded(resolve(full,'readiness.json'));assert.equal(sha(raw),a.readinessHash);readiness=JSON.parse(raw);
  assertReadiness(readiness,profileSha256);
  assert.equal(sha(await bounded(resolve(full,'resources-evidence.json'))),readiness.evidenceSha256);
 }
 const envFile=resolve(root,b.publicConfigFile);await ancestors(dirname(envFile));const cfg=assertPublicConfig(parseEnv((await bounded(envFile)).toString('utf8')),b);
 const {Client}=await import('pg'),{createClient}=await import('@supabase/supabase-js');
 input=privateInput();timer=setTimeout(()=>{emit({status:'HYBRID_DEADLINE_STOP_NO_RETRY',stage});process.exit(1);},Math.max(1,a.end-Date.now()));
 const fetcher=boundedFetch(b);
 const result=await execute(action,{bindings:b,profileSha256,readiness,campaign:JSON.parse(await readFile(new URL('../stage-e-operational-v1/campaign.json',import.meta.url))),gateways:JSON.parse(await readFile(new URL('../stage-e-operational-v1/gateways.json',import.meta.url))),
  ask:name=>input.ask(name),entropy:randomBytes,record,writePrivate,loadGatewaySource,
  makeDb:password=>connect(b,password,Client),makeAuth:()=>createClient(cfg.url,cfg.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:fetcher}})});
 await exclusive(resolve(full,'receipt.json'),JSON.stringify({packageHash,action,finished:new Date().toISOString(),...result,artifacts},null,2));
 const {targetBinding,adminBinding,...publicResult}=result;emit(publicResult);
}
try{await main();}catch(e){
 const result={status:'HYBRID_STOP_NO_RETRY',stage:e.phase??stage,code:safeCode(e),reason:/^E_[A-Z0-9_]+$/.test(e.message??'')?e.message:'E_LOCAL_GUARD',commitOutcome:e.commitOutcome??'NOT_ESTABLISHED_REVIEW_PRIVATE_CHECKPOINTS'};
 if(full&&journal){try{await exclusive(resolve(full,'failure.json'),JSON.stringify(result,null,2));}catch{}}
 emit(result);process.exitCode=1;
}finally{clearTimeout(timer);input?.close();if(journal)await journal.close();}
