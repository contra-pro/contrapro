// Offline derivative only. Never rewrites or regenerates the original package.
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'../..'),dir=import.meta.dirname,old=resolve(dir,'../same-project-upgrade-v1'),sha=b=>createHash('sha256').update(b).digest('hex');
const originalHash='6d1c3cb83ef4cb562f8b12af41763b5e52411b46b383615ef9c975d19f810e84';
const original=await readFile(resolve(old,'package.json'));assert.equal(sha(original),originalHash);
for(const f of JSON.parse(original).files)assert.equal(sha(await readFile(resolve(root,f.path))),f.sha256,'Original v1 changed');
// Unchanged copies preserve backup/SQL/runtime/policy semantics and limits.
for(const name of ['core.mjs','crypto.mjs','runtime.mjs','runner.mjs','policy.json','compatibility.sql','fingerprints.sql','package.test.mjs'])await writeFile(resolve(dir,name),await readFile(resolve(old,name)));
let operator=await readFile(resolve(old,'operator.ps1'),'utf8');
const start=operator.indexOf('function Assert-NoLinks('),end=operator.indexOf('Assert-NoLinks $base',start);
assert(start>0&&end>start);operator=operator.slice(0,start)+". (Join-Path $PSScriptRoot 'filesystem.ps1')\n"+operator.slice(end);
operator=operator.replace('if(-not(Test-Path -LiteralPath $base))','if($null -eq (Get-PrivateEntry -Path $base -AllowMissing))');
operator=operator.replace('if(Test-Path -LiteralPath (Join-Path $full $name))','if($null -ne (Get-PrivateEntry -Path (Join-Path $full $name) -AllowMissing))');
assert(!operator.includes('Test-Path'));assert(!operator.includes('function Assert-NoLinks'));
await writeFile(resolve(dir,'operator.ps1'),operator);
const entries=new Map(JSON.parse(original).files.map(f=>[f.path,f]));
entries.set('scripts/same-project-upgrade-v1/package.json',{path:'scripts/same-project-upgrade-v1/package.json',sha256:originalHash});
for(const name of (await readdir(dir)).filter(f=>f!=='package.json')){const path='scripts/same-project-upgrade-v2/'+name;entries.set(path,{path,sha256:sha(await readFile(resolve(root,path)))});}
const p={version:2,replacesForNewAttempts:'same-project-upgrade-v1',originalPackageSha256:originalHash,correction:'hidden-aware fail-closed filesystem inspection only; no original evidence reuse/overwrite',projectRef:'gllsiklbvqpxzucvkehw',managedMigrationAuthorized:false,faithfulUpgradeAccepted:false,files:[...entries.values()].sort((a,b)=>a.path.localeCompare(b.path))};
const bytes=Buffer.from(JSON.stringify(p,null,2)+'\n');await writeFile(resolve(dir,'package.json'),bytes);console.log('SAME_PROJECT_V2_PACKAGE_SHA256='+sha(bytes));
