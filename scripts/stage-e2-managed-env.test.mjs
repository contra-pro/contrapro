import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const source=readFileSync(new URL('./stage-e2-managed-env.cjs',import.meta.url),'utf8');
const dirname=fileURLToPath(new URL('.',import.meta.url));
const files={NEXT_PUBLIC_SUPABASE_URL:'https://gllsiklbvqpxzucvkehw.supabase.co',CONTRATPRO_APP_ORIGIN:'http://localhost:3000',CONTRATPRO_CLIENTS_VERIFIED:'true'};
function run({env={},fileValues=files,marker=false,loadError=false}={}){
 const runtime={NODE_ENV:'production',CONTRATPRO_E1_SESSION_DIAGNOSTICS:'0',HOSTNAME:'127.0.0.1',PORT:'3000',NODE_OPTIONS:'--require=synthetic-enforced-policy.cjs',...env};
 const lines=[],stdout=[],loads=[];
 const context={__dirname:dirname,process:{env:runtime},console:{info:value=>stdout.push(value),error:value=>lines.push(value)},Symbol,require:name=>{
   if(name==='node:path')return path;
   assert.equal(name,'@next/env');return {loadEnvConfig:(app,dev,logger)=>{loads.push({app,dev});if(loadError){logger.error('SYNTHETIC_PRIVATE_ERROR');throw Error('SYNTHETIC_PRIVATE_ERROR');}for(const [k,v]of Object.entries(fileValues))if(runtime[k]===undefined)runtime[k]=v;}};
 }};
 if(marker)context[Symbol.for('contratpro.isolated-verification')]=true;
 let error;try{runInNewContext(source,context);}catch(e){error=e;}
 return {runtime,lines,stdout,loads,error};
}
test('loads original app environment in production without a server or connection and preserves enforced NODE_OPTIONS',()=>{
 const r=run();assert.equal(r.error,undefined);assert.equal(r.loads.length,1);assert.equal(r.loads[0].app,path.resolve(dirname,'../apps/web'));assert.equal(r.loads[0].dev,false);
 assert.equal(r.runtime.NODE_OPTIONS,'--require=synthetic-enforced-policy.cjs');assert.equal(JSON.parse(r.lines[0]).e1DiagnosticsEnabled,false);assert.deepEqual(r.stdout,[]);
});
test('process-local diagnostic disable takes precedence over a file value, without enabling other flags or printing secrets',()=>{
 const r=run({fileValues:{...files,CONTRATPRO_E1_SESSION_DIAGNOSTICS:'1',CONTRATPRO_VEHICLES_VERIFIED:'false',CONTRATPRO_AUTH_FLOW_SECRET:'SYNTHETIC_PRIVATE_SECRET'}});
 assert.equal(r.error,undefined);assert.equal(r.runtime.CONTRATPRO_E1_SESSION_DIAGNOSTICS,'0');assert.equal(r.runtime.CONTRATPRO_VEHICLES_VERIFIED,'false');assert.ok(!r.lines.join().includes('SYNTHETIC_PRIVATE_SECRET'));
});
test('rejects an existing process flag override instead of activating Clients',()=>{
 const r=run({env:{CONTRATPRO_CLIENTS_VERIFIED:'false'}});assert.match(r.error.message,/CLIENTS_FLAG_NOT_ENABLED/);assert.equal(r.runtime.CONTRATPRO_CLIENTS_VERIFIED,'false');assert.equal(r.lines.length,0);
});
test('rejects review isolation and dist modes without clearing protections',()=>{
 for(const input of [{marker:true},{env:{A6_ISOLATED_REVIEW:'1'}},{env:{A6_AUTH_POLISH_VERIFY:'1'}},{fileValues:{...files,A6_ISOLATED_REVIEW:'1'}}]){
  const r=run(input);assert.match(r.error.message,/REVIEW_MODE_REJECTED/);assert.equal(r.runtime.NODE_OPTIONS,'--require=synthetic-enforced-policy.cjs');assert.equal(r.lines.length,0);
 }
});
test('rejects wrong project, origin, diagnostic state, host, port and mode',()=>{
 for(const env of [{NEXT_PUBLIC_SUPABASE_URL:'https://other.example.invalid'},{CONTRATPRO_APP_ORIGIN:'http://127.0.0.1:3000'},{CONTRATPRO_E1_SESSION_DIAGNOSTICS:'1'},{HOSTNAME:'0.0.0.0'},{PORT:'3330'},{NODE_ENV:'development'}]){
  const r=run({env});assert.ok(r.error);assert.equal(r.lines.length,0);
 }
});
test('fails closed on environment loader errors and does not disclose raw diagnostics',()=>{
 const r=run({loadError:true});assert.equal(r.error.message,'E2_MANAGED_ENV_LOAD_FAILED');assert.equal(r.lines.length,0);
});
