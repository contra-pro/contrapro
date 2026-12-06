import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';
import {deriveOffice} from './prepare-office-source.mjs';
import {officialResponse} from './download-office.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex'),read=name=>readFile(new URL(name,import.meta.url),'utf8');
test('office extension preserves the pinned stdin host and only adds private resource staging',async()=>{
 const source=await read('WindowsDocxHost.Stdin.cs');assert.equal(hash(source),'bf91060fe8d3a271c97c7eff1a7e220d907f78b313b651ca6708fb9f3994d4b2');
 assert.equal(await read('WindowsDocxHost.Office.cs'),deriveOffice(source));
 const out=deriveOffice(source);for(const s of ['Require(s.availablePhysical>=2UL*1024*1024*1024)','TokenNumber(token,46)==1','DOCX_NATIVE_STOP_NO_FALLBACK','Require(output.Length+n<=10*1024*1024)','WriteNew(Path.Combine(fonts,"ContratPro-NotoSansArabic.ttf"),font)'])assert.ok(out.includes(s));
 assert.throws(()=>deriveOffice(source+'changed'));
});
test('official download is version/size/hash bound, exclusive, bounded and non-installing',async()=>{
 const source=await read('download-office.mjs');for(const s of ['0e6918c273eabbdbbd800ee0dacbbf130a14c13c2e4cec861b06dd59e015bf94','376311808','AbortSignal.timeout(600000)',"open(file,'wx')","flag:'wx'",'download.documentfoundation.org/libreoffice/stable/26.8.3/'])assert.ok(source.includes(s));
 assert.ok(!source.includes('spawn'));assert.ok(!source.includes('execFile'));assert.ok(!source.includes('dotenv'));
});
test('download follows HTTPS mirrors with one shared deadline and no downgrade/authentication',async()=>{
 const calls=[];const response=await officialResponse(async(url,options)=>{calls.push({url,options});return calls.length===1?new Response(null,{status:302,headers:{location:'https://mirror.example.invalid/official.msi'}}):new Response('synthetic');});
 assert.equal(await response.text(),'synthetic');assert.equal(calls.length,2);assert.equal(calls[0].options.signal,calls[1].options.signal);assert.equal(calls[1].options.redirect,'manual');
});
test('download rejects HTTP, credentials, redirect loops and failing mirrors without retry',async()=>{
 for(const location of ['http://mirror.example.invalid/file','https://user:secret@mirror.example.invalid/file']){let calls=0;await assert.rejects(officialResponse(async()=>{calls++;return new Response(null,{status:302,headers:{location}});}));assert.equal(calls,1);}
 let calls=0;await assert.rejects(officialResponse(async()=>{calls++;return new Response(null,{status:302,headers:{location:'https://mirror.example.invalid/loop'}});}));assert.equal(calls,6);
 calls=0;await assert.rejects(officialResponse(async()=>{calls++;return new Response(null,{status:503});}));assert.equal(calls,1);
});
test('owner entry exposes only fixed actions and leaves all parent/global security settings untouched',async()=>{
 const source=await read('operator.ps1');
 assert.ok(source.includes("ValidateSet('Check','InstallOffice','Compile','PrepareOffice','Qualify','Complete','Revision','RevisionResume','RevisionAssets','RevisionMeasure','RevisionStaging')"));
 assert.ok(!source.includes('[string]$Command)'));assert.ok(source.includes("$psi.Environment['LEAN_CTX_SHELL_ALLOWLIST']=$Binary"));
 assert.ok(!/\$env:[A-Za-z_]+\s*=|SetEnvironmentVariable|shell_security\s*=|LEAN_CTX_SHELL_ALLOWLIST_OVERRIDE'\]\s*=/.test(source));
 assert.ok(!source.includes('LEAN_CTX_ALLOWLIST_WARN_ONLY\']=\''));assert.ok(!source.includes('lean-ctx allow'));
 assert.ok(source.includes('StandardInput.Close()'));assert.ok(source.includes('OWNED_PROCESS_TERMINATION_UNCONFIRMED'));
 assert.ok(source.includes('qualification-consumed.json'));assert.ok(source.includes('FileMode]::CreateNew'));
 assert.ok(source.includes('REGISTER_NO_MSO_TYPES=1'));assert.ok(source.includes('/norestart REBOOT=ReallySuppress'));
 assert.ok(source.includes("$Value.Replace('\\','/')"));assert.ok(source.includes('function Quote-NativePath'));
 assert.ok(source.includes("$signature.Status -ne 'Valid'"));assert.ok(source.includes("SignerCertificate.Subject -notmatch 'The Document Foundation'"));
});
test('installed lean-ctx honors an additive child-only grant and denies the same fixture afterward',{skip:!!process.env.LEAN_CTX_WRAPPED},()=>{
 // No installer/compiler/native worker is executed. The deliberately nonexistent fixture
 // distinguishes an allowlist denial from a subsequent shell command-not-found failure.
 const lean='C:/Users/lenovo/AppData/Roaming/npm/node_modules/lean-ctx-bin/bin/lean-ctx.exe';
 const fixture='contratpro_nonexistent_scope_fixture_904bdc';const original=process.env.LEAN_CTX_SHELL_ALLOWLIST;
 assert.ok(!original);const run=env=>spawnSync(lean,['-c',fixture],{env:{...env,LEAN_CTX_SHELL_SECURITY:'enforce'},encoding:'utf8',timeout:20000,windowsHide:true,maxBuffer:65536});
 const before=run(process.env);assert.notEqual(before.status,0);assert.match(before.stdout+before.stderr,/not in the shell allowlist/);
 const allowed=run({...process.env,LEAN_CTX_SHELL_ALLOWLIST:fixture});assert.notEqual(allowed.status,0);assert.ok(!/not in the shell allowlist/.test(allowed.stdout+allowed.stderr));assert.ok(!allowed.error);
 const after=run(process.env);assert.match(after.stdout+after.stderr,/not in the shell allowlist/);assert.equal(process.env.LEAN_CTX_SHELL_ALLOWLIST,original);
});
test('fresh owner execution proves enforcement before any one-shot allowance; nested execution stops without clearing markers',async()=>{
 const source=await read('operator.ps1');assert.ok(source.includes('USE_FRESH_OWNER_POWERSHELL_NOT_AGENT_WRAPPED; never clear the marker.'));
 const gate=source.indexOf('if($ScopeEvidence){$reusedScope=Read-ExistingScopeEvidence $ScopeEvidence}else{Test-ScopedAuthorization}');
 assert.ok(gate>=0&&gate<source.indexOf("$token=switch"));
 assert.ok(source.includes('CHILD_ONLY_ALLOWANCE_NOT_PROVEN_NO_INSTALL_OR_NATIVE_EXECUTION'));
 assert.ok(source.includes("$info.Environment['LEAN_CTX_SHELL_SECURITY']='enforce'"));assert.ok(source.includes("$psi.Environment['LEAN_CTX_SHELL_SECURITY']='enforce'"));
});
test('global lean config and all prior provisioning bindings remain unchanged',async()=>{
 const config=await readFile('C:/Users/lenovo/.config/lean-ctx/config.toml');assert.equal(hash(config),'8c145c146ef756d55c7ed08f786d2ee660eb51d1c9038590f8942777d96b709c');
 const manifest=await readFile(new URL('../stage-e-provision-input.manifest.json',import.meta.url));assert.equal(hash(manifest),'17fa30761f946c4ce664f86a3373fc89093d458322f6e6851a25c1df11870965');
});
