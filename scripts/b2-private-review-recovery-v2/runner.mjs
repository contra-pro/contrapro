import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {readFile,unlink} from 'node:fs/promises';
import {verify,parseToc,assertExecutable,fresh,command,runtimeGuard} from './core.mjs';import {review} from './review.mjs';import {nativeRestore,networkIsolated} from './restore.mjs';
export async function main(args){
 if(args.length===2&&args[0]==='RuntimeCheck'){await verify(args[1]);runtimeGuard();return {status:'PRIVATE_RUNTIME_VERIFIED_NO_CONNECTION'};}
 if(args.length===2&&['PgCtlStart','PgCtlStop'].includes(args[0])){
  const {b}=await verify(args[1]),state=JSON.parse(await readFile(resolve(b.destination,'state.json')));if(state.packageHash!==args[1]||state.dataDirectory!==resolve(b.destination,'data')||state.port!==54339)throw Error('Lifecycle binding');
  const action=args[0]==='PgCtlStart'?'start':'stop';if(action==='start'&&state.status!=='INITIALIZED')throw Error('No startup replay');if(action==='stop'&&!(state.pid>0&&state.status==='RUNNING'))throw Error('No owned running server');
  const argv=action==='start'?['start','-D',resolve(b.destination,'data'),'-l',resolve(b.destination,'startup.private.log'),'-w','-t','30']:['stop','-D',resolve(b.destination,'data'),'-m','fast','-w','-t','30'];
  await command(resolve(b.resourceRoot,'bin/pg_ctl.exe'),argv,{SystemRoot:process.env.SystemRoot??'C:/Windows'},resolve(b.capture,b.reviewDirectoryName),'pgctl-'+action,{budgetMs:35000});return {status:action==='start'?'OWNED_START_COMMAND_COMPLETED':'OWNED_STOP_COMMAND_COMPLETED'};
 }
 if(args.length===2&&args[0]==='Check'){const {b}=await verify(args[1]);const entries=parseToc(await readFile(resolve(b.capture,'archive-toc.private'),'utf8'));return {status:'B1_CLOSED_B2_PACKAGE_VERIFIED_NO_DECRYPTION_OR_SQL',tocEntries:entries.length,schemas:entries.filter(e=>e.type==='SCHEMA').map(e=>e.name),nativeNetworkIsolated:networkIsolated(),stageD:'BLOCKED'};}
 if(args.length===2&&args[0]==='Review')return review(args[1]);
 if(args.length===3&&args[0]==='Preflight'){const {b}=await verify(args[1]);const p=JSON.parse(await readFile(resolve(b.capture,b.reviewDirectoryName,'profile.private.json')));assertExecutable(p,args[2]);if(!networkIsolated())throw Error('Offline native isolation prerequisite missing');return {status:'PROFILE_AND_OFFLINE_NETWORK_GATE_PASS',profileSha256:args[2]};}
 if(args.length===3&&args[0]==='Initialize'){
  runtimeGuard(process.env,process.execArgv,{allow:['B2_BOOTSTRAP_PASSWORD']});const {b}=await verify(args[1]);const p=JSON.parse(await readFile(resolve(b.capture,b.reviewDirectoryName,'profile.private.json')));assertExecutable(p,args[2]);if(!networkIsolated())throw Error('Offline native isolation prerequisite missing');
  const password=process.env.B2_BOOTSTRAP_PASSWORD;if(!/^[a-f0-9]{64}$/.test(password??''))throw Error('Fresh random local-only credential required');
  const pw=resolve(b.destination,'init-password.once');await fresh(pw,password+'\n');
  try{await command(resolve(b.resourceRoot,'bin/initdb.exe'),['-D',resolve(b.destination,'data'),'-U','postgres','--encoding=UTF8','--locale=C','--auth=scram-sha-256','--pwfile',pw],{SystemRoot:process.env.SystemRoot??'C:/Windows'},resolve(b.capture,b.reviewDirectoryName),'initdb',{budgetMs:60000});}finally{await unlink(pw);}
  return {status:'FRESH_LOCAL_CLUSTER_INITIALIZED_NOT_STARTED'};
 }
 if(args.length===3&&args[0]==='Restore')return nativeRestore(args[1],args[2]);
 throw Error('Exact bounded action required');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{console.log(JSON.stringify(await main(process.argv.slice(2))));}catch(e){if(e.code==='B2_PRIVATE_REVIEW_FAILED')console.error(JSON.stringify({status:'PRIVATE_REVIEW_FAILED_NO_RETRY',stage:e.stage,diagnosticCode:e.diagnosticCode}));else console.error('B2_RECOVERY_STOP: retain private evidence; no retry; no raw diagnostic emitted.');process.exitCode=1;}}
