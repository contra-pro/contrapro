// Offline successor pinning only; no original package/evidence writes.
import assert from 'node:assert/strict';import {readFile,writeFile,readdir,lstat} from 'node:fs/promises';import {resolve} from 'node:path';import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'../..'),dir=import.meta.dirname,old=resolve(dir,'../b2-private-review-recovery-v2'),sha=b=>createHash('sha256').update(b).digest('hex'),upstream='70e81cb3393ec8a8c2aa4f222792ff75de83a3054a9354cb341b63eb0367b471';
const bytes=await readFile(resolve(old,'package.json'));assert.equal(sha(bytes),upstream);const p=JSON.parse(bytes);for(const f of p.files)assert.equal(sha(await readFile(resolve(root,f.path))),f.sha256,'Existing component drift');
const binding=JSON.parse(await readFile(resolve(old,'bindings.json'))),entries=new Map(p.files.map(f=>[f.path,f]));entries.set('scripts/b2-private-review-recovery-v2/package.json',{path:'scripts/b2-private-review-recovery-v2/package.json',sha256:upstream});
// Read-only fingerprints of six non-secret failure metadata files. No passphrase,
// decrypted sidecar, archive contents or raw error message is imported into source.
const expected=['failure-receipt.json','operator-failure.json','operator-node-exit.json','progress-0001.json','progress-0002.json','started.json'];
const previous=resolve(binding.capture,'b2-review-recovery-v2');assert.deepEqual((await readdir(previous)).sort(),expected);const previousAttemptFiles=[];
for(const name of expected){const path=resolve(previous,name),s=await lstat(path);assert(s.isFile()&&!s.isSymbolicLink()&&s.size<32768);previousAttemptFiles.push({path:'b2-review-recovery-v2/'+name,sha256:sha(await readFile(path))});}
for(const name of (await readdir(dir)).filter(f=>f!=='package.json')){const path='scripts/b2-fresh-attempt-v3/'+name;entries.set(path,{path,sha256:sha(await readFile(resolve(root,path)))});}
const result={version:3,scope:'explicit independent immutable Review attempt IDs only; validation/cryptography/review logic reused unchanged',upstreamPackageSha256:upstream,stageD:'BLOCKED',files:[...entries.values()].sort((a,b)=>a.path.localeCompare(b.path)),resources:p.resources,previousAttemptFiles};
const out=Buffer.from(JSON.stringify(result,null,2)+'\n');await writeFile(resolve(dir,'package.json'),out);console.log('B2_FRESH_ATTEMPT_PACKAGE_SHA256='+sha(out));
