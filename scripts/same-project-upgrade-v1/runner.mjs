import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {verify,requireReadiness} from './core.mjs';
import {backup,authenticateArchive} from './runtime.mjs';
export async function main(args){
 if(args.length===2&&args[0]==='Check'){await verify(args[1]);return {status:'OFFLINE_BINDINGS_VERIFIED_NO_CONNECTION',stageD:'BLOCKED_RECOVERABILITY_UNBOUND'};}
 if(args.length===3&&args[0]==='Backup')return backup(args[1],args[2]);
 if(args.length===3&&args[0]==='AuthenticateArchive')return authenticateArchive(args[1],args[2]);
 if(args[0]==='Execute'){const {policy}=await verify(args.at(-1));requireReadiness(policy,{});}
 throw Error('Exact prepared action required; restore/managed execution not bound');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{console.log(JSON.stringify(await main(process.argv.slice(2))));}catch{console.error('SAME_PROJECT_STOP: retain private artifacts; no retry; no raw diagnostic emitted.');process.exitCode=1;}}
