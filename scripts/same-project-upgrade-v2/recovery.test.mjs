import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {resolve} from 'node:path';
import {digest} from './crypto.mjs';import {dir,root,verify} from './core.mjs';
const originalHash='6d1c3cb83ef4cb562f8b12af41763b5e52411b46b383615ef9c975d19f810e84';
test('original v1 and all original pinned sources remain byte-for-byte intact',async()=>{
 const old=await readFile(resolve(dir,'../same-project-upgrade-v1/package.json'));assert.equal(digest(old),originalHash);
 for(const f of JSON.parse(old).files)assert.equal(digest(await readFile(resolve(root,f.path))),f.sha256);
 const p=await readFile(resolve(dir,'package.json'));await verify(digest(p));assert.equal(JSON.parse(p).originalPackageSha256,originalHash);
});
test('only production path inspection changes; all SQL/runtime/policy/encryption/limits/tests copied unchanged',async()=>{
 for(const file of ['core.mjs','crypto.mjs','runtime.mjs','runner.mjs','policy.json','compatibility.sql','fingerprints.sql','package.test.mjs'])assert.deepEqual(await readFile(resolve(dir,file)),await readFile(resolve(dir,'../same-project-upgrade-v1',file)),file);
 const p=JSON.parse(await readFile(resolve(dir,'policy.json')));assert.equal(p.readinessBindings,null);assert.equal(p.baselineSha256,'de735e3d272d2640e443176ccd9b5a670599c2a9f4d16067f58e40643ba47703');
});
test('shared PS helper uses literal Force/Stop inspections, exact ACL/link checks and narrow absence classification',async()=>{
 const helper=await readFile(resolve(dir,'filesystem.ps1'),'utf8'),op=await readFile(resolve(dir,'operator.ps1'),'utf8');
 assert(helper.includes('Get-Item -LiteralPath $Literal -Force -ErrorAction Stop'));assert(helper.includes('ItemNotFoundException'));assert(helper.includes('ErrorCategory]::ObjectNotFound'));assert(helper.includes('throw\n'));
 for(const text of ['ReparsePoint','PSIsContainer','Get-Acl -LiteralPath $Path -ErrorAction Stop','AreAccessRulesProtected','GetOwner','IsInherited','FullControl','ContainerInherit,ObjectInherit','PropagationFlags'])assert(helper.includes(text));
 assert(!op.includes('Test-Path'));assert(op.includes(". (Join-Path $PSScriptRoot 'filesystem.ps1')"));assert(op.includes('Get-PrivateEntry -Path $base -AllowMissing'));assert(op.includes('Get-PrivateEntry -Path (Join-Path $full $name) -AllowMissing'));
 for(const text of ['CreateNew','-AsSecureString','ZeroFreeBSTR','GetDirectoryName($full) -cne $base','STAGE_D_BLOCKED','AuthorizeSensitiveAuthBackup','AcknowledgePostgresLogin','ConfirmQuiescence','ConfirmIndependentPassphraseEscrow'])assert(op.includes(text));
 assert(op.indexOf('STAGE_D_BLOCKED')<op.indexOf('Read-Host'));assert(!/Set-ExecutionPolicy|SeSecurityPrivilege.*Enable|ExecutionPolicy\s+Bypass/i.test(op+helper));
});
