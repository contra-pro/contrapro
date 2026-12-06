import {readFile,open,lstat} from 'node:fs/promises';import {resolve,dirname,relative,isAbsolute,basename} from 'node:path';import {createHash} from 'node:crypto';import {parseEnv} from 'node:util';import assert from 'node:assert/strict';
import {execute,targetFetch,safeError,projectRef,projectUrl,tokens} from './core.mjs';import {inputChannel} from './input.mjs';
import {runtimeConflict,assertPublicConfig} from '../stage-e-provision-v2/policy.mjs';import {connect} from '../stage-e-provision-v2/database.mjs';
const root=resolve(import.meta.dirname,'../..'),privateRoot='C:/Users/lenovo/AppData/Local/ContratPro-AuthAdmin-password-v1';
const [action,packageHash,caseDir,operationDir]=process.argv.slice(2);let journal=null,channel=null,phase='offline-bindings',updateOutcome='NOT_ATTEMPTED',timer;
const hash=x=>createHash('sha256').update(x).digest('hex'),emit=x=>process.stdout.write(JSON.stringify(x)+'\n');
async function exclusive(file,data){const h=await open(file,'wx',0o600);try{await h.writeFile(data);await h.sync();}finally{await h.close();}}
async function safeDirectory(dir){let p=resolve(dir);for(;;){const s=await lstat(p);assert.ok(s.isDirectory()&&!s.isSymbolicLink());const parent=dirname(p);if(p===parent)break;p=parent;}}
async function json(file){const s=await lstat(file);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size<=65536);return JSON.parse(await readFile(file,'utf8'));}
async function main(){
 assert.ok(['Check',...Object.keys(tokens)].includes(action));assert.match(packageHash??'',/^[a-f0-9]{64}$/);
 const bytes=await readFile(new URL('./manifest.json',import.meta.url));assert.equal(hash(bytes),packageHash);const m=JSON.parse(bytes);
 for(const file of m.files){const path=resolve(root,file.path),rel=relative(root,path);assert.ok(!isAbsolute(rel)&&!rel.startsWith('..'));assert.equal(hash(await readFile(path)),file.sha256);}
 const b=await json(new URL('../stage-e-provision-v2/bindings.json',import.meta.url));assert.equal(hash(await readFile(b.nodeFile)),b.nodeSha256);assert.equal(hash(await readFile(b.caFile)),b.caSha256);
 if(runtimeConflict(process.env))throw Error('P_RUNTIME_CONFLICT_NEVER_CLEAR');
 if(action==='Check'){emit({kind:'result',status:'PASSWORD_PACKAGE_CHECKED_NO_CONNECTION',projectRef});return;}
 if(globalThis[Symbol.for('contratpro.isolated-verification')]===true)throw Error('P_ISOLATED_TEST_CANNOT_EXECUTE');
 const c=resolve(caseDir),o=resolve(operationDir);assert.equal(dirname(c),resolve(privateRoot));assert.match(basename(c),/^case-[a-f0-9]{32}$/);assert.equal(dirname(o),c);assert.equal(basename(o),action.toLowerCase());await safeDirectory(o);
 const marker=await json(resolve(c,'operator-binding.json'));assert.equal(marker.packageHash,packageHash);assert.equal(marker.projectRef,projectRef);assert.equal(marker.ownerAclVerified,true);
 const a=await json(resolve(o,'authorization.json'));assert.equal(a.action,action);assert.equal(a.packageHash,packageHash);assert.equal(a.token,tokens[action]);assert.ok(a.start<=Date.now()&&a.end>Date.now()&&a.end-a.start<=900000);
 await exclusive(resolve(o,'used.json'),JSON.stringify({action,packageHash,start:Date.now()}));journal=await open(resolve(o,'events.jsonl'),'wx',0o600);
 const record=async(stage,meta={})=>{await journal.writeFile(JSON.stringify({at:new Date().toISOString(),stage,...meta})+'\n');await journal.sync();};
 const enter=async(name,meta)=>{phase=name;await record(name,meta);};const ensureWindow=()=>{if(Date.now()>=a.end)throw Error('P_WINDOW_EXPIRED');};
 channel=inputChannel();timer=setTimeout(()=>{const data={status:'PASSWORD_OPERATION_STOP_NO_RETRY',phase,reason:'P_WINDOW_EXPIRED',passwordUpdateOutcome:updateOutcome};void exclusive(resolve(o,'failure.json'),JSON.stringify(data)).catch(()=>{}).finally(()=>{emit({kind:'result',...data});process.exit(1);});},a.end-Date.now());
 const bound=action==='Prepare'?null:await json(resolve(c,'target-binding.json'));if(bound){assert.equal(bound.packageHash,packageHash);assert.equal(bound.caseName,basename(c));}
 const prior=async(mode,status)=>{const p=await json(resolve(c,mode,'receipt.json')),e=await json(resolve(c,mode,'operator-exit.json'));assert.equal(p.packageHash,packageHash);assert.equal(p.caseName,basename(c));assert.equal(p.targetBindingDigest,bound.digest);assert.equal(p.action,mode==='inspect'?'Inspect':'Reset');assert.equal(p.status,status);assert.equal(e.exited,true);assert.equal(e.exitCode,0);assert.equal(e.stderrCharacters,0);return p;};
 const inspectReceipt=action==='Reset'?await prior('inspect','TARGET_INSPECTED_NO_CHANGE'):null;
 const resetReceipt=action==='VerifyLogin'?await prior('reset','PASSWORD_UPDATE_ACKNOWLEDGED_LOGIN_NOT_TESTED'):null;
 const {Client}=await import('pg'),{createClient}=await import('@supabase/supabase-js');let publicConfig;
 if(action==='VerifyLogin'){const path=resolve(root,b.publicConfigFile);await safeDirectory(dirname(path));const s=await lstat(path);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size<=65536);publicConfig=assertPublicConfig(parseEnv(await readFile(path,'utf8')),b);}
 const options=(fetcher)=>({auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,debug:false},global:{fetch:fetcher}});
 const response=await execute(action,{caseName:basename(c),bindingHash:bound?.digest,inspectReceipt,resetReceipt,
  ask:async name=>{ensureWindow();const value=await channel.ask(name);ensureWindow();return value;},phase:enter,record,ensureWindow,outcome:x=>{updateOutcome=x;},
  bind:async digest=>exclusive(resolve(c,'target-binding.json'),JSON.stringify({packageHash,caseName:basename(c),digest,projectRef})),
  makeDb:password=>connect(b,password,Client),makeAdmin:(key,id)=>createClient(projectUrl,key,options(targetFetch(action,id,record,ensureWindow))),makePublic:id=>createClient(publicConfig.url,publicConfig.key,options(targetFetch(action,id,record,ensureWindow))),
  notice:()=>emit({kind:'notice',status:'TARGET_PRECHECK_PASSED_NO_MUTATION'})});
 const finalBinding=await json(resolve(c,'target-binding.json'));
 await exclusive(resolve(o,'receipt.json'),JSON.stringify({packageHash,caseName:basename(c),targetBindingDigest:finalBinding.digest,action,finished:new Date().toISOString(),passwordUpdateOutcome:updateOutcome,...response},null,2));emit({kind:'result',caseDirectory:c,...response});
}
try{await main();}catch(e){const data={status:'PASSWORD_OPERATION_STOP_NO_RETRY',phase,...safeError(e),passwordUpdateOutcome:updateOutcome};if(journal)try{await exclusive(resolve(operationDir,'failure.json'),JSON.stringify(data,null,2));}catch{}emit({kind:'result',...data});process.exitCode=1;}
finally{clearTimeout(timer);channel?.close();if(journal)await journal.close();}
