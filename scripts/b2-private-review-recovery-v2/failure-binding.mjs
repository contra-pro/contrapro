import assert from 'node:assert/strict';import {readFile,readdir,lstat} from 'node:fs/promises';import {resolve} from 'node:path';import {createHash} from 'node:crypto';import {createReadStream} from 'node:fs';
const sha=b=>createHash('sha256').update(b).digest('hex');
async function hash(path){const h=createHash('sha256');for await(const b of createReadStream(path))h.update(b);return h.digest('hex');}
export async function verifyFailureBinding(b){
 const f=b.reviewRecovery,old=resolve(b.capture,f.originalDirectory),s=await lstat(old);assert(s.isDirectory()&&!s.isSymbolicLink());assert.deepEqual((await readdir(old)).sort(),['started.json'],'Original failure checkpoint changed');
 const path=resolve(old,'started.json'),stat=await lstat(path);assert(stat.isFile()&&!stat.isSymbolicLink());const bytes=await readFile(path);assert.equal(bytes.length,127);assert.equal(sha(bytes),f.startedSha256);const r=JSON.parse(bytes);assert.equal(r.packageHash,f.originalPackageSha256);assert.equal(r.status,'REVIEW_STARTED_NO_RETRY');
 for(const [name,expected]of Object.entries(f.sidecarCiphertexts)){const path=resolve(b.capture,name),s=await lstat(path);assert(s.isFile()&&!s.isSymbolicLink()&&s.size>=52&&s.size<=4194356);assert.equal(await hash(path),expected,'Sidecar ciphertext drift');const bytes=await readFile(path);assert.equal(bytes.subarray(0,8).toString(),'CPBACK01');}
 return {originalEvidencePreserved:true,durableAuthenticatedV1Outputs:0};
}
