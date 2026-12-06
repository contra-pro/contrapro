import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {collectPrivateInputs,validatePrivateValue,safeInputDiagnostic} from './stage-e-provision-input-policy.mjs';
import {decodeFrame} from './stage-e-provision-v2/transport.mjs';
const values={dbPassword:'synthetic sql',adminEmail:' Private.Admin@Example.invalid ',adminPassword:'  SYNTHETIC-password-العربية  ',vaultPassphrase:'synthetic-vault-passphrase-12345',vaultConfirm:'synthetic-vault-passphrase-12345'};
test('old aggregate guard really occurs after adminPassword and before vault/SQL',async()=>{
 const source=await readFile(new URL('./stage-e-provision-bridge.mjs',import.meta.url),'utf8');
 assert.match(source,/password\.length>0&&password\.length<=128/);
 assert.ok(source.indexOf("password=await d.ask('adminPassword')")<source.indexOf('assert.ok(email.length<=320'));
 assert.ok(source.indexOf('assert.ok(email.length<=320')<source.indexOf("d.ask('vaultPassphrase')"));
 assert.ok(source.indexOf("d.ask('vaultPassphrase')")<source.indexOf('c=await openDb(dbPassword)'));
});
for(const [field,value,condition]of [
 ['adminEmail','not-an-email','FORMAT'],['adminEmail',' '.repeat(2),'EMPTY'],['adminEmail','x'.repeat(312)+'@host.invalid','TOO_LONG'],
 ['adminPassword','','EMPTY'],['adminPassword','x'.repeat(129),'TOO_LONG'],['adminPassword','secret\nline','CONTROL'],
 ['adminPassword',null,'TYPE'],['dbPassword','界'.repeat(3000),'FRAME_BYTES'],['vaultPassphrase','short','TOO_SHORT'],
])test('classifies only field/condition: '+field+'/'+condition,()=>{
 const d=validatePrivateValue(field,value);assert.deepEqual(d,{field,condition,remoteAttempted:false});
 assert.ok(!Object.values(d).includes(value));
});
test('preserves old normalization, 128-unit limit, Unicode and password whitespace',async()=>{
 assert.equal(validatePrivateValue('adminPassword','x'.repeat(128)),null);
 const actual=await collectPrivateInputs(async n=>values[n],async()=>{},async()=>{});
 assert.equal(actual.email,'private.admin@example.invalid');assert.equal(actual.password,values.adminPassword);assert.equal(actual.vaultPass,values.vaultPassphrase);
});
test('corrects email locally before asking the password, with a total of three tries',async()=>{
 const calls=[],records=[];let attempts=0;
 const actual=await collectPrivateInputs(async name=>{calls.push(name);return name==='adminEmail'&&++attempts<3?'bad':values[name];},async(s,d)=>records.push({s,...d}),async()=>{});
 assert.equal(actual.email,'private.admin@example.invalid');assert.deepEqual(calls.slice(0,5),['dbPassword','adminEmail','adminEmail','adminEmail','adminPassword']);
 assert.equal(records.length,2);assert.deepEqual(records.map(x=>x.remaining),[2,1]);
 assert.ok(records.every(x=>Object.keys(x).sort().join(',')==='condition,field,remaining,remoteAttempted,s'));
});
test('invalid password stops before vault and cannot leak even synthetic secrets in diagnostics',async()=>{
 const secret='SYNTHETIC_ONLY_DO_NOT_PRINT_'.repeat(8),calls=[],records=[];
 await assert.rejects(()=>collectPrivateInputs(async n=>{calls.push(n);return n==='adminPassword'?secret:values[n];},async(s,d)=>records.push({s,...d}),async()=>{}),e=>{
  assert.equal(e.message,'E_CURRENT_INPUT_ADMIN_PASSWORD_TOO_LONG');
  assert.deepEqual(e.inputDiagnostic,{field:'adminPassword',condition:'TOO_LONG',remoteAttempted:false});
  assert.ok(!JSON.stringify(e).includes(secret));return true;
 });
 assert.equal(calls.filter(n=>n==='adminPassword').length,3);assert.ok(!calls.includes('vaultPassphrase'));assert.equal(records.length,3);
});
test('transport failure retains the field and stops without local or remote retry',async()=>{
 let calls=0;await assert.rejects(()=>collectPrivateInputs(async()=>{calls++;throw Error('E_PRIVATE_INPUT_FRAME');},async()=>{},async()=>{}),e=>e.message==='E_CURRENT_INPUT_SQL_PASSWORD_TRANSPORT_FRAME');assert.equal(calls,1);
});
test('vault mismatch gives exact confirmation condition and preserves three-pair bound',async()=>{
 const records=[];await assert.rejects(()=>collectPrivateInputs(async n=>n==='vaultConfirm'?'different synthetic confirmation':values[n],async(s,d)=>records.push({s,...d}),async()=>{}),e=>e.message==='E_CURRENT_INPUT_VAULT_CONFIRM_MISMATCH');
 assert.equal(records.length,3);assert.ok(records.every(x=>x.field==='vaultConfirm'&&x.condition==='MISMATCH'));
});
test('sanitizer never forwards arbitrary fields, values, exception text or claimed remote results',()=>{
 assert.deepEqual(safeInputDiagnostic({field:'adminEmail',condition:'FORMAT',remoteAttempted:false,value:'PRIVATE',length:123}),{field:'adminEmail',condition:'FORMAT',remoteAttempted:false});
 assert.equal(safeInputDiagnostic({field:'PRIVATE',condition:'FORMAT',remoteAttempted:false}),null);
 assert.equal(safeInputDiagnostic({field:'adminEmail',condition:'PRIVATE',remoteAttempted:false}),null);
 assert.equal(safeInputDiagnostic({field:'adminEmail',condition:'FORMAT',remoteAttempted:true}),null);
});
test('existing UTF-8 secret frames preserve Unicode and whitespace up to the unchanged password boundary',()=>{
 const value=' '+ '🔒'.repeat(63)+' ';
 const frame=JSON.stringify({name:'adminPassword',base64:Buffer.from(value,'utf8').toString('base64')});
 const decoded=decodeFrame(frame,'adminPassword');assert.equal(decoded,value);assert.equal(decoded.length,128);
 assert.equal(validatePrivateValue('adminPassword',decoded),null);
 assert.equal(validatePrivateValue('adminPassword',decoded+'x').condition,'TOO_LONG');
});
