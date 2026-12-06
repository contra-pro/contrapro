import assert from 'node:assert/strict';import {resolve,dirname} from 'node:path';import {readFile,readdir,lstat,realpath} from 'node:fs/promises';
import {verify as verifyV2,sha,hashFile} from '../b2-private-review-recovery-v2/core.mjs';
export const dir=import.meta.dirname,root=resolve(dir,'../..');
export function attemptSpec(capture,id){
 assert.equal(typeof id,'string');assert(/^[a-f0-9]{32}$/.test(id),'Canonical fresh attempt ID required');
 const parent=resolve(capture),name='b2-review-v3-'+id,path=resolve(parent,name);assert.equal(dirname(path),parent,'Immediate capture child required');return {id,name,path,capture:parent};
}
export async function verify(hash){
 const bytes=await readFile(resolve(dir,'package.json'));assert.equal(sha(bytes),hash,'Pinned V3 package');const p=JSON.parse(bytes);
 for(const f of p.files){const path=resolve(root,f.path);assert(!f.path.includes('..'));assert.equal(await hashFile(path),f.sha256,'Pinned component drift');}
 const upstream=await verifyV2(p.upstreamPackageSha256);
 for(const e of p.previousAttemptFiles){const path=resolve(upstream.b.capture,e.path),s=await lstat(path);assert(s.isFile()&&!s.isSymbolicLink());assert.equal(await hashFile(path),e.sha256,'Previous evidence drift');}
 const names=(await readdir(resolve(upstream.b.capture,'b2-review-recovery-v2'))).sort();assert.deepEqual(names,p.previousAttemptFiles.map(e=>e.path.split('/').at(-1)).sort(),'Previous attempt entry set changed');
 return {...upstream,packageHash:hash,upstreamPackageSha256:p.upstreamPackageSha256};
}
export async function boundAttempt(hash,id,{prepare=verify}={}){
 const context=await prepare(hash),spec=attemptSpec(context.b.capture,id),s=await lstat(spec.path);assert(s.isDirectory()&&!s.isSymbolicLink());assert.equal(await realpath(spec.path),spec.path);
 const path=resolve(spec.path,'attempt-binding.json'),stat=await lstat(path);assert(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<4096);
 const binding=JSON.parse(await readFile(path));assert.equal(binding.version,3);assert.equal(binding.action,'Review');assert.equal(binding.attemptId,id);assert.equal(binding.packageHash,hash);assert.equal(binding.upstreamPackageSha256,context.upstreamPackageSha256);assert.equal(resolve(binding.captureDirectory),spec.capture);assert.equal(resolve(binding.attemptDirectory),spec.path);
 // Rebind in memory only. Original V1/V2 bytes/bindings are never edited.
 return {...context,b:{...context.b,reviewDirectoryName:spec.name,freshAttemptId:id}};
}
