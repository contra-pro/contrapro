// Offline-only deterministic derivative. Never opens a connection or reads a private capture.
import assert from 'node:assert/strict';
import {readFile,writeFile,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');
const originalHash='4e1ed20a1f2cb5f837dea976fab60d940df784aff2b60a46d6a81b8867f59479';
const hash=x=>createHash('sha256').update(x).digest('hex');
export function replaceOnce(source,a,b){assert.equal(source.split(a).length,2,'exact unique source anchor required: '+a);return source.replace(a,b);}
export function deriveMain(s){
 s=replaceOnce(s,"'./stage-e-gateway-email.mjs'","'./stage-e-gateway-email-0030.mjs'");
 s=replaceOnce(s,"'scripts/stage-e-provision-current.manifest.json'","'scripts/stage-e-provision-current-0030.manifest.json'");
 s=s.replace(/^const parents=.*;$/m,"const parents=[['scripts/stage-e-provision-current.manifest.json','"+originalHash+"']];");
 const files=['scripts/stage-e-provision-current-0030.mjs','scripts/stage-e-provision-current-0030.ps1',
 'scripts/stage-e-provision-current-0030.test.mjs','scripts/stage-e-gateway-email-0030.mjs','scripts/stage-e-gateway-email-0030.test.mjs',
 'scripts/stage-e-0030.test.mjs','scripts/stage-e-0030-derive.mjs',
 'supabase/migrations/20261202003000_billing_auth_schema_usage.sql','supabase/verification/stage-e-0030-postcheck.readonly.sql'];
 s=s.replace(/^const newFiles=.*;$/m,'const newFiles='+JSON.stringify(files)+';');
 s=replaceOnce(s,'ORDER BY version LIMIT 31','ORDER BY version LIMIT 32');
 s=replaceOnce(s,'historyRows:30','historyRows:31');
 return s;
}
export function deriveGuard(s){
 s=replaceOnce(s,"'20261127002800','20261201002900',","'20261127002800','20261201002900','20261202003000',");
 s=replaceOnce(s,'ORDER BY version LIMIT 31','ORDER BY version LIMIT 32');
 s=replaceOnce(s,'assert.deepEqual(history.rows.map(x=>x.version),currentHistory);',`assert.deepEqual(history.rows.map(x=>x.version),currentHistory);
   // Catch the demonstrated namespace failure before any password login or OTP request.
   const authority=await db.query("SELECT has_schema_privilege('contratpro_billing_writer','auth','USAGE') AND NOT has_schema_privilege('contratpro_billing_writer','auth','CREATE') AND has_function_privilege('contratpro_billing_writer','auth.uid()','EXECUTE') AND has_function_privilege('contratpro_billing_writer','auth.jwt()','EXECUTE') AS catalogue_authority_ready");
   assert.equal(authority.rows[0]?.catalogue_authority_ready,true);`);
 return s;
}
export function derivePs(s){return s.replaceAll('stage-e-provision-current.manifest.json','stage-e-provision-current-0030.manifest.json').replaceAll('stage-e-provision-current.mjs','stage-e-provision-current-0030.mjs');}
export function deriveWorkflowTest(s){
 s=s.replaceAll('./stage-e-provision-current.mjs','./stage-e-provision-current-0030.mjs').replaceAll('./stage-e-gateway-email.mjs','./stage-e-gateway-email-0030.mjs');
 s=replaceOnce(s,"if(text.includes('AS ok'))", "if(text.includes('AS catalogue_authority_ready'))return {rows:[{catalogue_authority_ready:!o.authorityDrift}]};\n  if(text.includes('AS ok'))");
 s=replaceOnce(s,"['history drift',{historyDrift:true}]","['missing auth schema USAGE',{authorityDrift:true}],['history drift',{historyDrift:true}]");
 s=replaceOnce(s,'output.historyRows,30','output.historyRows,31');
 s+=`\ntest('0030 namespace drift stops before password, OTP, catalogue, keys or private artifacts',async()=>{
 const h=harness({authorityDrift:true});await assert.rejects(()=>executeProvision(h.d));
 assert.equal(h.auth.length,0);assert.equal(h.entropy,0);assert.equal(h.files.size,0);assert.equal(h.rpcs.length,0);
 assert.ok(h.clients.every(c=>c.closed));
});
test('42501 catalogue refusal closes sessions and SQL, emits no keys, and never retries',async()=>{
 const h=harness();const original=h.d.makeAuth;h.d.makeAuth=()=>{const client=original();const rpc=client.rpc;
 client.rpc=async(name,args)=>name==='contratpro_billing_platform'?{error:{code:'42501',message:'synthetic permission denied for schema auth'}}:rpc(name,args);return client;};
 await assert.rejects(()=>executeProvision(h.d),e=>e.databaseCode==='42501'&&e.catalogueOutcome==='UNKNOWN'&&e.gatewaysOutcome==='NOT_ATTEMPTED');
 assert.equal(h.entropy,1);assert.equal(h.keys,0);assert.equal(h.files.size,0);assert.ok(h.clients.every(c=>c.closed));assert.ok(h.auth.every(s=>s.closed));
});\n`;
 return s;
}
export function deriveGuardTest(s){
 s=s.replaceAll('./stage-e-gateway-email.mjs','./stage-e-gateway-email-0030.mjs');
 s=replaceOnce(s,"if(text.includes('AS ok'))","if(text.includes('AS catalogue_authority_ready'))return {rows:[{catalogue_authority_ready:overrides.authority!==false}]};\n  if(text.includes('AS ok'))");
 s=s.replaceAll('stage-e-founder-precheck.readonly.sql','stage-e-0030-postcheck.readonly.sql').replaceAll('exact30 timestamp','exact31 timestamp')
 .replaceAll('currentHistory.length,30','currentHistory.length,31').replaceAll("currentHistory.at(-1),'20261201002900'","currentHistory.at(-1),'20261202003000'")
 .replaceAll("'missing0029'","'missing0030'").replaceAll("history:[...currentHistory,'20261202003000']","history:[...currentHistory,'20261203003100']");
 s=replaceOnce(s,"['agency role absent',{role:false}]","['missing auth schema USAGE',{authority:false}],['agency role absent',{role:false}]");
 return s;
}
if(process.argv[1]&&new URL('file:///'+process.argv[1].replaceAll('\\','/')).href===import.meta.url){
 const raw=await readFile(new URL('scripts/stage-e-provision-current.manifest.json',root));assert.equal(hash(raw),originalHash);
 for(const f of JSON.parse(raw).files)assert.equal(hash(await readFile(new URL(f.path,root))),f.sha256,f.path);
 const outputs=[
 ['scripts/stage-e-provision-current-0030.mjs',deriveMain(await read('scripts/stage-e-provision-current.mjs'))],
 ['scripts/stage-e-gateway-email-0030.mjs',deriveGuard(await read('scripts/stage-e-gateway-email.mjs'))],
 ['scripts/stage-e-provision-current-0030.ps1',derivePs(await read('scripts/stage-e-provision-current.ps1'))],
 ['scripts/stage-e-provision-current-0030.test.mjs',deriveWorkflowTest(await read('scripts/stage-e-provision-current.test.mjs'))],
 ['scripts/stage-e-gateway-email-0030.test.mjs',deriveGuardTest(await read('scripts/stage-e-gateway-email.test.mjs'))]];
 for(const [p]of outputs){let exists=true;try{await access(new URL(p,root));}catch(e){if(e.code!=='ENOENT')throw e;exists=false;}assert.equal(exists,false,'never overwrite: '+p);}
 for(const [p,s]of outputs)await writeFile(new URL(p,root),s,{flag:'wx'});
 console.log(JSON.stringify({status:'0030_DERIVATIVES_CREATED_OFFLINE',files:outputs.map(([path])=>path)}));
}
