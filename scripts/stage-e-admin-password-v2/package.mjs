// Local source-evidence binding and pin/check only. No credentials, environment loading or remote calls.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import assert from 'node:assert/strict';
import {sha,sourceDirectory,sourceFiles,parentHash,loadSource,bytes,ancestors,review} from './evidence.mjs';
const action=process.argv[2],root=resolve(import.meta.dirname,'../..');assert.ok(['create','check'].includes(action));
const parent='scripts/stage-e-admin-password-v1/manifest.json',raw=await readFile(resolve(root,parent));assert.equal(sha(raw),parentHash);
const recoveryFile=new URL('./recovery.json',import.meta.url);
if(action==='create'){
 await ancestors(sourceDirectory);const files=[],data={};for(const path of sourceFiles){const b=await bytes(resolve(sourceDirectory,path),1024*1024);files.push({path,sha256:sha(b)});data[path]=path.endsWith('.jsonl')?b.toString('utf8').trim().split('\n').map(x=>JSON.parse(x)):JSON.parse(b);}
 review(data,basename(sourceDirectory));
 await writeFile(recoveryFile,JSON.stringify({version:2,projectRef:'gllsiklbvqpxzucvkehw',sourceCaseName:basename(sourceDirectory),sourcePackageSha256:parentHash,files},null,2)+'\n',{flag:'wx'});
}
await loadSource(sourceDirectory,JSON.parse(await readFile(recoveryFile)));
const names=['core.mjs','input.mjs','evidence.mjs','runner.mjs','operator.ps1','reset.test.mjs','secret-probe.mjs','recovery.json','package.mjs'];
const paths=[...new Set([...names.map(n=>'scripts/stage-e-admin-password-v2/'+n),parent,...JSON.parse(raw).files.map(f=>f.path)])];
for(const n of names){const text=await readFile(new URL('./'+n,import.meta.url),'utf8');assert.ok(text.endsWith('\n')&&!/[ \t]+\r?$/m.test(text),n);}
const manifest=new URL('./manifest.json',import.meta.url);
if(action==='create'){
 const files=[];for(const path of paths){const b=await readFile(resolve(root,path));files.push({path,sha256:sha(b),bytes:b.length});}
 await writeFile(manifest,JSON.stringify({version:2,status:'OFFLINE_PREPARATION_NOT_EXECUTED',parentSha256:parentHash,sourceCaseName:basename(sourceDirectory),files},null,2)+'\n',{flag:'wx'});
}
const data=await readFile(manifest),m=JSON.parse(data);assert.deepEqual(m.files.map(f=>f.path),paths);for(const f of m.files)assert.equal(sha(await readFile(resolve(root,f.path))),f.sha256,'Package drift: '+f.path);
console.log(JSON.stringify({status:'PASSWORD_V2_PACKAGE_AND_NO_PUT_SOURCE_VERIFIED_NO_CONNECTION',sha256:sha(data),files:m.files.length,v1BindingsPreserved:50}));
