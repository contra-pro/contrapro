// Offline pin/check, never asks credentials or loads env; preserves all V2 bindings.
import {readFile,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'../..'),hash=x=>createHash('sha256').update(x).digest('hex'),action=process.argv[2];assert.ok(['create','check'].includes(action));
const parent='scripts/stage-e-provision-v2/manifest.json',bytes=await readFile(resolve(root,parent));assert.equal(hash(bytes),'a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f');
const names=['core.mjs','input.mjs','runner.mjs','operator.ps1','reset.test.mjs','package.mjs','secret-probe.mjs'];
const sdk=['node_modules/@supabase/auth-js/package.json','node_modules/@supabase/auth-js/dist/main/GoTrueAdminApi.js','node_modules/@supabase/auth-js/dist/main/GoTrueClient.js','node_modules/@supabase/auth-js/dist/main/lib/fetch.js','node_modules/@supabase/supabase-js/package.json','node_modules/@supabase/supabase-js/dist/index.mjs'];
const paths=[...new Set([...names.map(n=>'scripts/stage-e-admin-password-v1/'+n),parent,...JSON.parse(bytes).files.map(f=>f.path),...sdk])];const file=new URL('./manifest.json',import.meta.url);
for(const name of names){const text=await readFile(new URL('./'+name,import.meta.url),'utf8');assert.ok(!/[ \t]+\r?$/m.test(text));assert.ok(text.endsWith('\n'));}
if(action==='create'){const files=[];for(const path of paths){const b=await readFile(resolve(root,path));files.push({path,sha256:hash(b),bytes:b.length});}await writeFile(file,JSON.stringify({version:1,status:'LOCAL_PREPARATION_NOT_EXECUTED',projectRef:'gllsiklbvqpxzucvkehw',parentV2Sha256:hash(bytes),files},null,2)+'\n',{flag:'wx'});}
const out=await readFile(file),m=JSON.parse(out);assert.deepEqual(m.files.map(f=>f.path),paths);for(const f of m.files)assert.equal(hash(await readFile(resolve(root,f.path))),f.sha256,'Drift: '+f.path);
console.log(JSON.stringify({status:'PASSWORD_PACKAGE_INTEGRITY_VERIFIED_NO_CONNECTION',sha256:hash(out),files:m.files.length,v2Preserved:true,executed:false}));
