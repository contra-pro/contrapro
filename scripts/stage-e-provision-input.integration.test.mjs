import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {safeInputDiagnostic} from './stage-e-provision-input-policy.mjs';
test('corrected runner serializes only sanitized field/condition and replaces the deferred aggregate guard',async()=>{
 const source=await readFile(new URL('./stage-e-provision-input.mjs',import.meta.url),'utf8');
 assert.ok(source.includes('await collectPrivateInputs(d.ask,d.record,mark)'));
 assert.ok(source.includes('inputDiagnostic:safeInputDiagnostic(e.inputDiagnostic)'));
 assert.ok(source.includes("stage==='local-input-rejected'"));
 assert.ok(!source.includes('assert.ok(email.length<=320'));
});
test('PowerShell recognizes local notices without echoing any value and preserves secret transport controls',async()=>{
 const source=await readFile(new URL('./stage-e-provision-input.ps1',import.meta.url),'utf8');
 for(const s of ['INPUT_REJECTED','StandardInputEncoding','SecureStringToBSTR','ZeroFreeBSTR','8192','4096','automaticRetry=$false','never clear or override'])assert.ok(source.includes(s));
 assert.ok(source.includes('1 à 128'));assert.ok(!source.includes('Write-Host $plain'));
});
test('previous101bindings, sources and captures remain untouched',async()=>{
 const raw=await readFile(new URL('./stage-e-provision-bridge.manifest.json',import.meta.url));
 assert.equal(createHash('sha256').update(raw).digest('hex'),'c0c6e49d3848a0974a191c575c3d3bbba3a7e158d04747019519b90f0071487c');
 for(const f of JSON.parse(raw).files){const bytes=await readFile(new URL('../'+f.path,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256,f.path);}
});
test('actual CLI notice block emits one newline-delimited sanitized JSON frame',async()=>{
 const source=await readFile(new URL('./stage-e-provision-input.mjs',import.meta.url),'utf8');
 const start=source.indexOf("   if(stage==='local-input-rejected'){");
 const end=source.indexOf("   if(stage==='local-vault-input-rejected'",start);
 const block=source.slice(start,end),output=[];
 runInNewContext(block,{stage:'local-input-rejected',meta:{field:'adminEmail',condition:'FORMAT',remoteAttempted:false,remaining:2,value:'SYNTHETIC_NEVER_OUTPUT'},safeInputDiagnostic,process:{stdout:{write:s=>output.push(s)}}});
 assert.equal(output.length,1);assert.ok(output[0].endsWith('\n'));assert.equal(output[0].split('\n').length,2);
 assert.deepEqual(JSON.parse(output[0]),{kind:'notice',code:'INPUT_REJECTED',field:'adminEmail',condition:'FORMAT',remoteAttempted:false,remaining:2});
 assert.ok(!output.join('').includes('SYNTHETIC_NEVER_OUTPUT'));
});
