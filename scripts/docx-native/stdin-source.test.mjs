import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';import {derive,originalHash} from './prepare-stdin-source.mjs';
test('original pinned source unchanged; successor differs only by bounded document stdin transport',async()=>{
 const source=await readFile(new URL('./WindowsDocxHost.cs',import.meta.url),'utf8');assert.equal(createHash('sha256').update(source).digest('hex'),originalHash);
 assert.equal(await readFile(new URL('./WindowsDocxHost.Stdin.cs',import.meta.url),'utf8'),derive(source));
 for(const invariant of ['TokenNumber(token,46)==1','MemoryLimit=512L*1024*1024','stopped=true','Require(profile.files.ContainsKey(rel))','WriteNew(Path.Combine(workspace,"input","contract.docx"),document)','Require(s.availablePhysical>=2UL*1024*1024*1024)','DOCX_NATIVE_STOP_NO_FALLBACK'])assert.ok(derive(source).includes(invariant));
 assert.ok(derive(source).includes('Require(output.Length+n<=10*1024*1024)'));
 assert.throws(()=>derive(source+'\n'));
});
