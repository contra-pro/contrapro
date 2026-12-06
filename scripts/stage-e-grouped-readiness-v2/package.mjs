// Local immutable package pin/check; never connects, loads an environment or executes SQL.
import {readFile,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const action=process.argv[2];assert.ok(['create','check'].includes(action));const digest=b=>createHash('sha256').update(b).digest('hex');
const files=['readiness-readonly-v2.sql','query.test.mjs','package.mjs'];
const oldBytes=await readFile(new URL('../stage-e-grouped/readiness-readonly.sql',import.meta.url));
assert.equal(digest(oldBytes),'6885c80f2f471a9b0b7650bc1abc84f8244f80afa872a8bc1ff9c15acc048e64');
const manifestUrl=new URL('./manifest.json',import.meta.url);
if(action==='create'){
 const artifacts=[];for(const file of files){const bytes=await readFile(new URL(file,import.meta.url));artifacts.push({file,sha256:digest(bytes),bytes:bytes.length});}
 await writeFile(manifestUrl,JSON.stringify({version:2,status:'PREPARED_SINGLE_JSON_READONLY_NOT_EXECUTED',projectRef:'gllsiklbvqpxzucvkehw',sourceQuerySha256:digest(oldBytes),ownerReportedPriorEvidence:{contract_document_bucket_count:1,bucket_private:true,otherResultSets:'NOT_OBSERVABLE_NOT_ACCEPTED'},artifacts},null,2)+'\n',{flag:'wx'});
}
const bytes=await readFile(manifestUrl),m=JSON.parse(bytes);assert.equal(m.status,'PREPARED_SINGLE_JSON_READONLY_NOT_EXECUTED');assert.deepEqual(m.artifacts.map(a=>a.file),files);
for(const item of m.artifacts)assert.equal(digest(await readFile(new URL(item.file,import.meta.url))),item.sha256);
console.log(JSON.stringify({status:'SINGLE_RESULT_READONLY_PACKAGE_VERIFIED_NO_EXECUTION',packageSha256:digest(bytes),sqlSha256:m.artifacts[0].sha256,sqlBytes:m.artifacts[0].bytes,originalQueryUnchanged:true}));
