import {resolve} from 'node:path';
import {mkdir,cp,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
export const root=resolve(import.meta.dirname,'..');
export const guard=resolve(root,'scripts/stage-e2-managed-env-offline-guard.cjs');
export function syntheticEnvironment(source=process.env){
 const env={...source};
 for(const key of Object.keys(env))if(/^(CONTRATPRO_|SUPABASE_|NEXT_PUBLIC_SUPABASE_|RESEND_|GOOGLE_|STRIPE_)/.test(key))delete env[key];
 return {...env,NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SUPABASE_URL:'https://gllsiklbvqpxzucvkehw.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_e2_preload_build',CONTRATPRO_APP_ORIGIN:'http://localhost:3000',CONTRATPRO_CLIENTS_VERIFIED:'true',CONTRATPRO_E1_SESSION_DIAGNOSTICS:'0',HOSTNAME:'127.0.0.1',PORT:'3000'};
}
export async function fixture(){
 const dir=resolve(root,'.verification',`e2p-${randomUUID().slice(0,8)}`);
 await mkdir(resolve(dir,'scripts'),{recursive:true});await mkdir(resolve(dir,'apps/web'),{recursive:true});
 await cp(resolve(root,'scripts/stage-e2-managed-env.cjs'),resolve(dir,'scripts/stage-e2-managed-env.cjs'),{errorOnExist:true,force:false});
 await writeFile(resolve(dir,'package.json'),'{}\n',{flag:'wx'});
 await writeFile(resolve(dir,'apps/web/tsconfig.json'),JSON.stringify({compilerOptions:{strict:true},files:['fixture.ts']})+'\n',{flag:'wx'});
 await writeFile(resolve(dir,'apps/web/fixture.ts'),'export const synthetic = true;\n',{flag:'wx'});
 return dir;
}
export async function subprocess(args,{cwd=root,env=syntheticEnvironment(),limit=1024*1024,timeoutMs=30000}={}){
 const child=spawn(process.execPath,args,{cwd,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
 let stdout='',stderr='',exceeded=false;
 const timer=setTimeout(()=>{exceeded=true;child.kill('SIGTERM');},timeoutMs);
 for(const [s,key]of [[child.stdout,'stdout'],[child.stderr,'stderr']])s.on('data',b=>{
  if(Buffer.byteLength(stdout)+Buffer.byteLength(stderr)+b.length>limit){exceeded=true;child.kill('SIGTERM');}
  else if(key==='stdout')stdout+=b.toString();else stderr+=b.toString();
 });
 const code=await new Promise((done,reject)=>{child.once('error',reject);child.once('close',done);}).finally(()=>clearTimeout(timer));
 return {code,stdout,stderr,exceeded};
}
export async function writeWorkerFixture(dir){
 const worker=resolve(dir,'worker.cjs'),parent=resolve(dir,'parent.cjs');
 await writeFile(worker,`const cli=require(${JSON.stringify(resolve(root,'node_modules/next/dist/lib/typescript/runTypeScriptCli.js'))});
exports.inspect=async(base)=>{
 const config=require('node:path').join(base,'tsconfig.json');
 const tsc=${JSON.stringify(resolve(root,'node_modules/typescript/bin/tsc'))};
 const raw=await cli.runTypeScriptCli({cwd:base,tscPath:tsc,args:['--showConfig','--project',config,'--pretty','false'],captureOutput:true});
 let jsonOnly=false;try{JSON.parse(raw.stdout);jsonOnly=true;}catch{}
 let frameworkAccepted=false;try{await cli.getTypeScriptConfigurationCli({baseDir:base,tsConfigPath:config,tscPath:tsc});frameworkAccepted=true;}catch(error){if(error.message!=="Could not parse output from TypeScript's --showConfig.")throw Error('UNEXPECTED_FRAMEWORK_FAILURE');}
 return {exitCode:raw.exitCode,jsonOnly,stdoutDiagnostic:raw.stdout.includes('E2_MANAGED_ENV_VERIFIED'),stderrDiagnostic:raw.stderr.includes('E2_MANAGED_ENV_VERIFIED'),frameworkAccepted,offlineGuard:globalThis[Symbol.for('contratpro.e2.preload-offline-verification')]===true};
};\n`,{flag:'wx'});
 await writeFile(parent,`const {Worker}=require(${JSON.stringify(resolve(root,'node_modules/next/dist/lib/worker.js'))});
const worker=new Worker(${JSON.stringify(worker)},{exposedMethods:['inspect'],numWorkers:1,maxRetries:0,enableWorkerThreads:false});
(async()=>{try{const result=await worker.inspect(${JSON.stringify(resolve(dir,'apps/web'))});process.stdout.write(JSON.stringify({result})+'\\n');}finally{await worker.end();}})().catch(()=>{process.stderr.write('SYNTHETIC_WORKER_FAILURE\\n');process.exitCode=1;});\n`,{flag:'wx'});
 return parent;
}
