import {readFile,open,lstat} from 'node:fs/promises';import {resolve,dirname,relative,isAbsolute} from 'node:path';import {createHash,randomBytes} from 'node:crypto';import {parseEnv} from 'node:util';import assert from 'node:assert/strict';
import {runtimeConflict,actions,tokens,assertPublicConfig,boundedFetch,safeCode} from './policy.mjs';import {privateInput} from './transport.mjs';import {execute} from './workflow.mjs';import {connect} from './database.mjs';
const root=resolve(import.meta.dirname,'../..'),sha=b=>createHash('sha256').update(b).digest('hex');
const [action,packageHash,capture]=process.argv.slice(2);let stage='offline-bindings',journal=null,input=null;
function emit(x){process.stdout.write(JSON.stringify(x)+'\n');}
async function exclusive(file,bytes){const handle=await open(file,'wx',0o600);try{await handle.writeFile(bytes);await handle.sync();}finally{await handle.close();}}
async function ancestors(dir){let p=resolve(dir);for(;;){const s=await lstat(p);assert.ok(s.isDirectory()&&!s.isSymbolicLink());const parent=dirname(p);if(parent===p)break;p=parent;}}
async function main(){
 assert.ok(actions.includes(action));assert.match(packageHash??'',/^[a-f0-9]{64}$/);
 const bytes=await readFile(new URL('./manifest.json',import.meta.url));assert.equal(sha(bytes),packageHash);const m=JSON.parse(bytes);
 for(const f of m.files){const file=resolve(root,f.path);assert.ok(!relative(root,file).startsWith('..')&&!isAbsolute(relative(root,file)));assert.equal(sha(await readFile(file)),f.sha256);}
 const b=JSON.parse(await readFile(new URL('./bindings.json',import.meta.url)));assert.equal(sha(await readFile(b.nodeFile)),b.nodeSha256);assert.equal(sha(await readFile(b.caFile)),b.caSha256);
 const conflict=runtimeConflict(process.env);if(conflict)throw Error('E_PRIVATE_RUNTIME_CONFLICT_NEVER_CLEAR_OR_OVERRIDE');
 if(action==='Check'){emit({kind:'result',status:'EXECUTABLE_PACKAGE_VERIFIED_NO_CONNECTION',projectRef:b.projectRef});return;}
 if(globalThis[Symbol.for('contratpro.isolated-verification')]===true)throw Error('E_PRIVATE_RUNTIME_CONFLICT_NEVER_CLEAR_OR_OVERRIDE');
 const full=resolve(capture??'');assert.equal(dirname(full),resolve(b.privateRoot));assert.match(full.split(/[\\/]/).at(-1),/^attempt-[a-f0-9]{32}$/);await ancestors(full);
 const marker=JSON.parse(await readFile(resolve(full,'operator-binding.json'),'utf8'));assert.equal(marker.packageHash,packageHash);assert.equal(marker.projectRef,b.projectRef);assert.equal(marker.ownerAclVerified,true);
 if(action==='Prepare'){emit({kind:'result',status:'PRIVATE_ATTEMPT_PREPARED_NO_CONNECTION',capture:full});return;}
 const a=JSON.parse(await readFile(resolve(full,'authorization.json'),'utf8'));assert.equal(a.action,action);assert.equal(a.packageHash,packageHash);assert.equal(a.token,tokens[action]);assert.ok(a.start<=Date.now()&&a.end>Date.now()&&a.end-a.start<=b.maxMinutes*60000);
 await exclusive(resolve(full,'used.json'),JSON.stringify({action,packageHash,start:Date.now()}));
 journal=await open(resolve(full,'events.jsonl'),'wx',0o600);
 const record=(name,meta={})=>{stage=name;const data=JSON.stringify({at:new Date().toISOString(),stage,...meta})+'\n';return journal.writeFile(data).then(()=>journal.sync());};
 // Serialize/fsync each durable checkpoint before the related operation starts.
 let pending=Promise.resolve();const records=[];const safeRecord=(name,meta)=>{stage=name;const p=pending.then(()=>record(name,meta));pending=p;records.push(p);return p;};
 const envFile=resolve(root,b.publicConfigFile);await ancestors(dirname(envFile));const envStat=await lstat(envFile);assert.ok(envStat.isFile()&&!envStat.isSymbolicLink()&&envStat.size<=65536);const cfg=assertPublicConfig(parseEnv(await readFile(envFile,'utf8')),b);
 const {Client}=await import('pg'),{createClient}=await import('@supabase/supabase-js');
 input=privateInput();const timer=setTimeout(()=>{emit({kind:'result',status:'E_OPERATOR_DEADLINE_STOP_NO_RETRY',stage});process.exit(1);},Math.max(1,a.end-Date.now()));
 const fetcher=boundedFetch(b),campaign=JSON.parse(await readFile(new URL('../stage-e-operational-v1/campaign.json',import.meta.url))),gateways=JSON.parse(await readFile(new URL('../stage-e-operational-v1/gateways.json',import.meta.url)));
 try{
  const result=await execute(action,{bindings:b,campaign,gateways,ask:name=>input.ask(name),entropy:randomBytes,
   makeDb:password=>connect(b,password,Client),makeAuth:()=>createClient(cfg.url,cfg.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:fetcher}}),
   record:safeRecord,writePrivate:(name,value)=>{assert.ok(['gateway-vault.enc','mfa-enrollment.html','runtime.env'].includes(name));return exclusive(resolve(full,name),value);},
   readSource:async path=>{const source=resolve(import.meta.dirname,path);assert.ok(source.startsWith(resolve(root,'scripts/stage-e-operational-v1')+'/')||source.startsWith(resolve(root,'scripts/stage-e-operational-v1')+'\\'));return readFile(source,'utf8');},
   notice:message=>emit({kind:'notice',message,capture:full})});
  await pending;await exclusive(resolve(full,'receipt.json'),JSON.stringify({packageHash,action,finished:new Date().toISOString(),...result},null,2));emit({kind:'result',...result});
 }finally{clearTimeout(timer);await Promise.allSettled(records);}
}
try{await main();}catch(e){
 const status={status:'PROVISIONING_STOP_NO_RETRY',stage,code:safeCode(e),reason:/^E_[A-Z0-9_]+$/.test(e.message??'')?e.message:'E_LOCAL_GUARD',commitOutcome:e.commitOutcome??'REVIEW_PRIVATE_CHECKPOINTS'};
 if(capture&&journal){try{await exclusive(resolve(capture,'failure.json'),JSON.stringify(status,null,2));}catch{}}
 emit({kind:'result',...status});process.exitCode=1;
}finally{input?.close();if(journal)await journal.close();}
