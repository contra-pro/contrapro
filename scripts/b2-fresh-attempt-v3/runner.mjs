import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {lstat} from 'node:fs/promises';
import {verify,attemptSpec,boundAttempt} from './attempt.mjs';
import {review} from '../b2-private-review-recovery-v2/review.mjs';import {runtimeGuard} from '../b2-private-review-recovery-v2/core.mjs';
export async function main(args){
 if(args.length===2&&args[0]==='Check'){await verify(args[1]);return {status:'FRESH_ATTEMPT_PACKAGE_VERIFIED_NO_DECRYPTION',stageD:'BLOCKED'};}
 if(args.length===3&&args[0]==='Preflight'){
  const {b}=await verify(args[1]);runtimeGuard();const spec=attemptSpec(b.capture,args[2]);let exists=true;try{await lstat(spec.path);}catch(e){if(e.code==='ENOENT')exists=false;else throw e;}if(exists)throw Error('Attempt already exists; no reuse');
  return {status:'FRESH_ATTEMPT_ID_VALIDATED_NOT_CREATED',attemptId:spec.id,stageD:'BLOCKED'};
 }
 if(args.length===3&&args[0]==='Review'){
  await boundAttempt(args[1],args[2]);runtimeGuard(process.env,process.execArgv,{allow:['B2_REVIEW_SECRET_UTF8_B64']});
  return review(args[1],{prepare:async hash=>{if(hash!==args[1])throw Error('Attempt package mismatch');return boundAttempt(hash,args[2]);}});
 }
 throw Error('Only Check/Preflight/authorized fresh Review supported; native actions remain separately gated');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{console.log(JSON.stringify(await main(process.argv.slice(2))));}catch(e){if(e.code==='B2_PRIVATE_REVIEW_FAILED')console.error(JSON.stringify({status:'PRIVATE_REVIEW_FAILED_NO_RETRY',stage:e.stage,diagnosticCode:e.diagnosticCode}));else console.error('FRESH_ATTEMPT_STOP: retain evidence; no retry; no raw diagnostic emitted.');process.exitCode=1;}}
