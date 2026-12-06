// Offline immutable packet pin/check only. No secret generation, network, SQL or runtime activation.
import {readFile,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'../..'),action=process.argv[2],digest=b=>createHash('sha256').update(b).digest('hex');assert.ok(['create','check'].includes(action));
const dir='scripts/stage-e-operational-v1/';
const local=['campaign.json','gateways.json','owner-decisions.json','evidence.mjs','operations.mjs','operations.test.mjs','founder-role-bootstrap.proposal.sql','post-setup.readonly.sql','fixtures.mjs','fixtures.test.ts','prepare.mjs','package.mjs'].map(f=>dir+f);
const assetDir='.verification/e-operational-33990334-a3d4-43b2-9b47-39079f1f64ce';
const assetManifest=JSON.parse(await readFile(resolve(root,assetDir,'manifest.json'),'utf8'));
const paths=[...local,'scripts/same-project-upgrade-v2/crypto.mjs','.verification/stage-e-operational-vitest.config.mts',`${assetDir}/manifest.json`,...assetManifest.files.map(f=>`${assetDir}/${f.name}`)];
const manifestFile=new URL('./manifest.json',import.meta.url);
if(action==='create'){
 const files=[];for(const path of paths){const b=await readFile(resolve(root,path));files.push({path,sha256:digest(b),bytes:b.length});}
 await writeFile(manifestFile,JSON.stringify({version:1,status:'OPERATIONAL_OFFLINE_PREPARATION_ONLY_NOT_AUTHORIZED_FOR_EXECUTION',projectRef:'gllsiklbvqpxzucvkehw',ownerEvidenceSha256:'ab0c9bd414931e614f99258d6fcacdfba3aba33798bbb40cae589fb31ee41d08',existingPreparationManifestSha256:'a9a3177e3ec337b427e7f070735b9d0199aa1ab4881ac1ccf46702a2a12c6c0e',existingReadinessManifestSha256:'2c92a41902c78da7c7d10897bb8ca57aaf11233ece9122e91d920b5e4e3b9859',files},null,2)+'\n',{flag:'wx'});
}
const bytes=await readFile(manifestFile),m=JSON.parse(bytes);assert.equal(m.status,'OPERATIONAL_OFFLINE_PREPARATION_ONLY_NOT_AUTHORIZED_FOR_EXECUTION');assert.deepEqual(m.files.map(f=>f.path),paths);
for(const f of m.files)assert.equal(digest(await readFile(resolve(root,f.path))),f.sha256,`Packet drift: ${f.path}`);
assert.equal(digest(await readFile(resolve(root,'scripts/stage-e-grouped/manifest.v1.json'))),m.existingPreparationManifestSha256);
assert.equal(digest(await readFile(resolve(root,'scripts/stage-e-grouped-readiness-v2/manifest.json'))),m.existingReadinessManifestSha256);
console.log(JSON.stringify({status:'OFFLINE_OPERATIONAL_PACKET_VERIFIED',packageSha256:digest(bytes),files:m.files.length,executionAuthorized:false,secretsGenerated:false}));
