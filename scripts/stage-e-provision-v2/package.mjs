// Offline pin/check only. No environment loading, entropy, SQL or network.
import {readFile,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'../..'),digest=b=>createHash('sha256').update(b).digest('hex'),action=process.argv[2];assert.ok(['create','check'].includes(action));
const oldPath='scripts/stage-e-operational-v1/manifest.json',old=await readFile(resolve(root,oldPath));assert.equal(digest(old),'2c095c8652aeccfeed2edd3750eb2ab64ef9caa57c862a1120f8d41900322f1d');
const names=['bindings.json','policy.mjs','transport.mjs','auth.mjs','database.mjs','workflow.mjs','runner.mjs','operator.ps1','package.mjs','provision.test.mjs','secret-transport-probe.mjs'];
const paths=[...names.map(n=>'scripts/stage-e-provision-v2/'+n),oldPath,...JSON.parse(old).files.map(f=>f.path),'scripts/same-project-upgrade-v2/filesystem.ps1','package.json','package-lock.json'];
const unique=[...new Set(paths)];const file=new URL('./manifest.json',import.meta.url);
for(const name of names){const text=await readFile(new URL('./'+name,import.meta.url),'utf8');assert.ok(!/[ \t]+\r?$/m.test(text),'Trailing whitespace: '+name);assert.ok(text.endsWith('\n'),'Missing final newline: '+name);}
if(action==='create'){
 const files=[];for(const path of unique){const bytes=await readFile(resolve(root,path));files.push({path,sha256:digest(bytes),bytes:bytes.length});}
 await writeFile(file,JSON.stringify({version:2,status:'OFFLINE_PREPARATION_NOT_AUTHORIZED_FOR_EXECUTION',projectRef:'gllsiklbvqpxzucvkehw',parentSha256:digest(old),files},null,2)+'\n',{flag:'wx'});
}
const bytes=await readFile(file),m=JSON.parse(bytes);assert.deepEqual(m.files.map(f=>f.path),unique);
for(const f of m.files)assert.equal(digest(await readFile(resolve(root,f.path))),f.sha256,'Package drift: '+f.path);
console.log(JSON.stringify({status:'PROVISION_V2_OFFLINE_INTEGRITY_VERIFIED',sha256:digest(bytes),files:m.files.length,executionAuthorized:false}));
