import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {readFile} from 'node:fs/promises';import {verify,compile} from './evidence.mjs';import {derived,prepareRuntime,initialize,lifecycle,authorize} from './runtime.mjs';import {networkIsolated} from './guards.mjs';import {runtimeGuard} from './core.mjs';import {nativeRestore} from './native.mjs';
export async function main(args){
 const [action,hash,profileHash]=args;
 runtimeGuard(process.env,process.execArgv,{allow:['Initialize','PgCtlStart','Restore'].includes(action)?['B2_BOOTSTRAP_PASSWORD']:[]});
 if(args.length===2&&action==='Check'){await verify(hash);return {status:'INTEGRATED_BINDINGS_VERIFIED_NO_CONNECTION_OR_SQL',nativeNetworkIsolated:networkIsolated(),stageD:'BLOCKED'};}
 if(args.length===2&&action==='RuntimeCheck'){await verify(hash);runtimeGuard();return {status:'PRIVATE_RUNTIME_VERIFIED_NO_CONNECTION'};}
 if(args.length===2&&action==='Compile')return compile(hash);
 if(args.length===3&&action==='Preflight'){await derived(hash,profileHash);runtimeGuard();return {status:'DERIVED_PROFILE_VERIFIED_NO_STARTUP',profileSha256:profileHash,nativeNetworkIsolated:networkIsolated(),stageD:'BLOCKED'};}
 if(args.length===3&&action==='PrepareRuntime')return prepareRuntime(hash,profileHash);
 if(args.length===3&&action==='Initialize')return initialize(hash,profileHash);
 if(args.length===2&&['PgCtlStart','PgCtlStop'].includes(action))return lifecycle(hash,action==='PgCtlStart'?'start':'stop');
 if(args.length===3&&action==='Restore'){await authorize(hash,profileHash);if(!networkIsolated())throw Error('Native isolation required');return nativeRestore(hash,profileHash);}
 throw Error('Exact bounded action required');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{console.log(JSON.stringify(await main(process.argv.slice(2))));}catch{console.error('B2_INTEGRATED_STOP: retain private receipts; no retry; no raw diagnostic emitted.');process.exitCode=1;}}
