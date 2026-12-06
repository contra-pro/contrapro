// Offline derivative builder: old package/resources/evidence are read only.
import assert from 'node:assert/strict';import {readFile,writeFile,readdir} from 'node:fs/promises';import {resolve} from 'node:path';import {createHash} from 'node:crypto';
const dir=import.meta.dirname,root=resolve(dir,'../..'),old=resolve(dir,'../b2-isolated-restore-v1'),sha=b=>createHash('sha256').update(b).digest('hex'),original='4dedcf6e2fae9f9ef8e4781ac8051cfee4a41f55686392966c6388f938e2e2b3';
const pb=await readFile(resolve(old,'package.json'));assert.equal(sha(pb),original);const p=JSON.parse(pb);
for(const f of p.files)assert.equal(sha(await readFile(resolve(root,f.path))),f.sha256,'Original v1 changed');
for(const name of ['profile.mjs','restore.mjs','package.test.mjs','verify-powershell.ps1'])await writeFile(resolve(dir,name),await readFile(resolve(old,name)));
const b=JSON.parse(await readFile(resolve(old,'bindings.json')));b.version=2;b.reviewDirectoryName='b2-review-recovery-v2';b.reviewRecovery={originalDirectory:'b2-review-v1',originalPackageSha256:original,startedSha256:'2a6ae8eee9604c94da45993da2c257177571374d2c7d73156fd3a034b64e6a21',sidecarCiphertexts:{'before.enc':'149bd4bb306ffb4f2e0517eb53f6432948183150ebabc65aeb2e61949ef38a33','after.enc':'9fb60e65e07e5596541dc24707230ed79253f131c678b69af16c6546900d1e6c','preservation-before.enc':'9288454b0a5f9c771fa2ec5d69781e4c62bda82c4bf877bef1bd46680094a3c5','preservation-after.enc':'794477b5d30051871c03aff8839dbe436cbc7e85c7d757b408a9e7933dd153d4','dump-diagnostic.enc':'bc200e32c7b2c54cd116b3feabbaf01cde7ea06de237af916adad4201f087e95'}};
await writeFile(resolve(dir,'bindings.json'),JSON.stringify(b,null,2)+'\n');
let core=await readFile(resolve(old,'core.mjs'),'utf8');core="import {verifyFailureBinding} from './failure-binding.mjs';\n"+core;assert(core.includes(' return {b,up:up.policy,packageHash:hash};'));core=core.replace(' return {b,up:up.policy,packageHash:hash};',' await verifyFailureBinding(b);return {b,up:up.policy,packageHash:hash};');await writeFile(resolve(dir,'core.mjs'),core);
let runner=await readFile(resolve(old,'runner.mjs'),'utf8');runner=runner.replace('}catch{console.error(\'B2_STOP: retain private evidence; no retry; no raw diagnostic emitted.\');process.exitCode=1;}',"}catch(e){if(e.code==='B2_PRIVATE_REVIEW_FAILED')console.error(JSON.stringify({status:'PRIVATE_REVIEW_FAILED_NO_RETRY',stage:e.stage,diagnosticCode:e.diagnosticCode}));else console.error('B2_RECOVERY_STOP: retain private evidence; no retry; no raw diagnostic emitted.');process.exitCode=1;}");await writeFile(resolve(dir,'runner.mjs'),runner);
let session=await readFile(resolve(old,'session.ps1'),'utf8');const start=session.indexOf("if($Action -eq 'Review'){"),end=session.indexOf('\nif(-not($ReviewedProfileSha256',start);assert(start>0&&end>start);
const reviewBlock=`if($Action -eq 'Review'){
 Confirm 'B2-PRIVATE-REVIEW-RECOVERY-V2';New-Private $review
 $secret=$null;$ptr=[IntPtr]::Zero;$utf8=$null;$plain=$null;$transportStage='powershell-secret-input'
 try{
  $secret=Read-Host 'Existing backup passphrase (masked; never send to chat)' -AsSecureString
  $transportStage='powershell-secret-encode';$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret);$plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $utf8=[Text.UTF8Encoding]::new($false,$true).GetBytes($plain);$env:B2_REVIEW_SECRET_UTF8_B64=[Convert]::ToBase64String($utf8);$plain=$null
  $transportStage='node-review';& $node (Join-Path $PSScriptRoot 'runner.mjs') Review $PackageSha256
  $exit=$LASTEXITCODE;$stream=[IO.File]::Open((Join-Path $review 'operator-node-exit.json'),[IO.FileMode]::CreateNew)
  try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes((@{packageHash=$PackageSha256;exitCode=$exit;nativeInvocationReturned=$true;at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json));$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
  if($exit -ne 0){throw 'Private recovery stopped; inspect stage receipt; no retry'}
 }catch{
  $info=@{status='OPERATOR_FAILED_NO_RETRY';packageHash=$PackageSha256;stage=$transportStage;diagnosticClass=$_.Exception.GetType().Name;at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json
  $stream=[IO.File]::Open((Join-Path $review 'operator-failure.json'),[IO.FileMode]::CreateNew);try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($info);$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()};throw 'Recovery stopped; retain all evidence; no automatic retry'
 }finally{
  Remove-Item Env:B2_REVIEW_SECRET_UTF8_B64 -ErrorAction SilentlyContinue
  if($null -ne $utf8){[Array]::Clear($utf8,0,$utf8.Length)};$plain=$null
  if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)};if($null -ne $secret){$secret.Dispose()}
 };return
}`;
session=session.slice(0,start)+reviewBlock+session.slice(end);assert(!session.includes('$env:B2_REVIEW_PASSPHRASE'));await writeFile(resolve(dir,'session.ps1'),session);
const entries=new Map(p.files.map(f=>[f.path,f]));entries.set('scripts/b2-isolated-restore-v1/package.json',{path:'scripts/b2-isolated-restore-v1/package.json',sha256:original});
for(const name of (await readdir(dir)).filter(f=>f!=='package.json')){const path='scripts/b2-private-review-recovery-v2/'+name;entries.set(path,{path,sha256:sha(await readFile(resolve(root,path)))});}
const result={version:2,originalPackageSha256:original,scope:'new private review checkpoint, exact UTF8 transport and safe stage diagnostics; native guards unchanged',stageD:'BLOCKED',managedRecoveryProven:false,files:[...entries.values()].sort((a,b)=>a.path.localeCompare(b.path)),resources:p.resources};
const bytes=Buffer.from(JSON.stringify(result,null,2)+'\n');await writeFile(resolve(dir,'package.json'),bytes);console.log('B2_RECOVERY_PACKAGE_SHA256='+sha(bytes));
