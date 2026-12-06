import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {lstat} from 'node:fs/promises';import {verify,attemptSpec,boundAttempt} from './attempt.mjs';import {reviewPipeline} from './pipeline.mjs';import {runtimeGuard} from '../b2-private-review-recovery-v2/core.mjs';
export async function main(args){
 if(args.length===2&&args[0]==='Check'){await verify(args[1]);return {status:'V4_PACKAGE_AND_AUTHENTICATED_CHECKPOINTS_VERIFIED_NO_DECRYPTION',stageD:'BLOCKED'};}
 if(args.length===3&&args[0]==='Preflight'){const c=await verify(args[1]);runtimeGuard();const spec=attemptSpec(c.b.capture,args[2]);let exists=true;try{await lstat(spec.path);}catch(e){if(e.code==='ENOENT')exists=false;else throw e;}if(exists)throw Error('Existing attempt refused');return {status:'FRESH_V4_ATTEMPT_NOT_CREATED',attemptId:spec.id,stageD:'BLOCKED'};}
 if(args.length===3&&args[0]==='Review')return reviewPipeline(args[1],{prepare:hash=>boundAttempt(hash,args[2])});
 throw Error('Only Check/Preflight/explicit Review supported');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{console.log(JSON.stringify(await main(process.argv.slice(2))));}catch(e){console.error(JSON.stringify({status:'PRIVATE_REVIEW_FAILED_NO_RETRY',stage:e.code==='B2_PIPELINE_FAILED'?e.stage:'binding-or-runtime',diagnosticCode:e.code==='B2_PIPELINE_FAILED'?e.diagnosticCode:'V4_BINDING_OR_RUNTIME_REJECTED'}));process.exitCode=1;}}
