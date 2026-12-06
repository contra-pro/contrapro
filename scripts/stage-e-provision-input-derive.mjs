// Offline, narrowly scoped input/diagnostic derivative; never reads private attempts or credentials.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');
const digest=b=>createHash('sha256').update(b).digest('hex');
const parent='c0c6e49d3848a0974a191c575c3d3bbba3a7e158d04747019519b90f0071487c';
const raw=await readFile(new URL('scripts/stage-e-provision-bridge.manifest.json',root));assert.equal(digest(raw),parent);
for(const f of JSON.parse(raw).files)assert.equal(digest(await readFile(new URL(f.path,root))),f.sha256,f.path);
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique anchor required: '+a);return s.replace(a,()=>b);};
let main=await read('scripts/stage-e-provision-bridge.mjs');
main=once(main,"import assert from 'node:assert/strict';","import assert from 'node:assert/strict';\nimport {collectPrivateInputs,safeInputDiagnostic} from './stage-e-provision-input-policy.mjs';");
main=once(main,"'scripts/stage-e-provision-bridge.manifest.json'","'scripts/stage-e-provision-input.manifest.json'");
main=main.replace(/^const parents=.*;$/m,()=>"const parents=[['scripts/stage-e-provision-bridge.manifest.json','"+parent+"']];");
main=main.replace(/^const newFiles=.*;$/m,()=> 'const newFiles='+JSON.stringify([
 'scripts/stage-e-provision-input.mjs','scripts/stage-e-provision-input.ps1','scripts/stage-e-provision-input.test.mjs',
 'scripts/stage-e-provision-input-policy.mjs','scripts/stage-e-provision-input-policy.test.mjs',
 'scripts/stage-e-provision-input.integration.test.mjs','scripts/stage-e-provision-input-derive.mjs'])+';');
const start=main.indexOf("  const dbPassword=await d.ask('dbPassword'),email=");
const end=main.indexOf("  await mark('sql-preconditions');",start);assert.ok(start>0&&end>start);
main=main.slice(0,start)+`  const collected=await collectPrivateInputs(d.ask,d.record,mark);
  const {dbPassword,email,password}=collected;let vaultPass=collected.vaultPass;collected.vaultPass=null;
`+main.slice(end);
main=once(main,'primary.phase=phase;primary.databaseCode=', 'primary.phase=phase;primary.inputDiagnostic=safeInputDiagnostic(e.inputDiagnostic);primary.databaseCode=');
main=once(main,'authDiagnostic:e.authDiagnostic??null};','authDiagnostic:e.authDiagnostic??null,inputDiagnostic:safeInputDiagnostic(e.inputDiagnostic)};');
main=once(main,"   if(stage==='local-vault-input-rejected'",`   if(stage==='local-input-rejected'){
    const diagnostic=safeInputDiagnostic(meta);if(!diagnostic||!Number.isInteger(meta.remaining)||meta.remaining<0||meta.remaining>2)throw Error('E_CURRENT_INPUT_DIAGNOSTIC_INVALID');
    process.stdout.write(JSON.stringify({kind:'notice',code:'INPUT_REJECTED',...diagnostic,remaining:meta.remaining})+'\\n');
   }
   if(stage==='local-vault-input-rejected'`);
let ps=(await read('scripts/stage-e-provision-bridge.ps1')).replaceAll('stage-e-provision-bridge.manifest.json','stage-e-provision-input.manifest.json').replaceAll('stage-e-provision-bridge.mjs','stage-e-provision-input.mjs');
ps=once(ps,"adminPassword='Mot de passe Auth Admin existant'","adminPassword='Mot de passe Auth Admin existant : 1 à 128 unités UTF-16, saisir exactement sans ajout de guillemets'");
ps=once(ps,"if($plain.Length -eq 0 -or $plain.Length -gt 4096 -or $plain -match '[\\x00\\r\\n]'){throw 'Private input shape refused'}",`if($plain.Length -eq 0){throw ('Private input refused: field='+$message.name+';condition=EMPTY')}
    if($plain.Length -gt 4096){throw ('Private input refused: field='+$message.name+';condition=TOO_LONG')}
    if($plain -match '[\\x00\\r\\n]'){throw ('Private input refused: field='+$message.name+';condition=CONTROL')}`);
ps=once(ps,"if($bytes.Length -gt 8192){throw 'Private input limit'}","if($bytes.Length -gt 8192){throw ('Private input refused: field='+$message.name+';condition=FRAME_BYTES')}");
ps=once(ps,"   if($message.code -eq 'EMAIL_CODE_8_DIGITS')",`   if($message.code -eq 'INPUT_REJECTED'){
    $fieldLabels=@{dbPassword='Mot de passe SQL';adminEmail='E-mail Admin';adminPassword='Mot de passe Admin';vaultPassphrase='Passphrase du coffre';vaultConfirm='Confirmation du coffre'}
    $conditionLabels=@{TYPE='type invalide';EMPTY='saisie vide';TOO_LONG='limite de longueur dépassée';FORMAT='format e-mail invalide';CONTROL='caractère de contrôle interdit';FRAME_BYTES='limite UTF-8 dépassée';TOO_SHORT='24 caractères minimum';MISMATCH='confirmation différente'}
    if(-not $fieldLabels.ContainsKey([string]$message.field) -or -not $conditionLabels.ContainsKey([string]$message.condition) -or $message.remoteAttempted -ne $false -or $message.remaining -notin @(0,1,2)){throw 'Unexpected local input diagnostic'}
    Write-Host ('Saisie locale refusée : '+$fieldLabels[[string]$message.field]+' — '+$conditionLabels[[string]$message.condition]+'. Corrections restantes : '+$message.remaining+'. Aucune connexion distante.')
   }elseif($message.code -eq 'EMAIL_CODE_8_DIGITS')`);
let tests=(await read('scripts/stage-e-provision-bridge.test.mjs')).replaceAll('./stage-e-provision-bridge.mjs','./stage-e-provision-input.mjs');
tests=once(tests,'return values[name];','return o.inputValues&&Object.hasOwn(o.inputValues,name)?o.inputValues[name]:values[name];');
tests+=`
for(const [name,inputValues]of [['email format',{adminEmail:'not-an-email'}],['password length',{adminPassword:'x'.repeat(129)}]])
test('reproduces the exact old generic private-input stop before vault or remote I/O: '+name,async()=>{
 const {executeProvision:previous}=await import('./stage-e-provision-bridge.mjs');const h=harness({inputValues});
 await assert.rejects(()=>previous(h.d),e=>e.message==='E_CURRENT_GUARD_STOP_NO_RETRY'&&e.phase==='private-input');
 assert.equal(h.promptCounts.adminPassword,1);assert.equal(h.promptCounts.vaultPassphrase,undefined);
 assert.equal(h.clients.length,0);assert.equal(h.auth.length,0);assert.equal(h.entropy,0);
});
for(const [name,inputValues,reason]of [
 ['email format',{adminEmail:'not-an-email'},'E_CURRENT_INPUT_ADMIN_EMAIL_FORMAT'],
 ['password length',{adminPassword:'x'.repeat(129)},'E_CURRENT_INPUT_ADMIN_PASSWORD_TOO_LONG'],
 ['vault short',{vaultPassphrase:'short'},'E_CURRENT_INPUT_VAULT_PASSPHRASE_TOO_SHORT'],
])test('local input failure has exact condition and performs zero SQL/Auth/OTP/key operations: '+name,async()=>{
 const h=harness({inputValues});await assert.rejects(()=>executeProvision(h.d),e=>{
  assert.equal(e.message,reason);assert.equal(e.inputDiagnostic.remoteAttempted,false);
  assert.equal(e.catalogueOutcome,'NOT_ATTEMPTED');assert.equal(e.gatewaysOutcome,'NOT_ATTEMPTED');
  assert.equal(e.emailSendOutcome,'NOT_ATTEMPTED');assert.equal(e.emailVerifyOutcome,'NOT_ATTEMPTED');return true;
 });
 assert.equal(h.clients.length,0);assert.equal(h.auth.length,0);assert.equal(h.entropy,0);assert.equal(h.files.size,0);
 assert.ok(h.events.filter(x=>x.stage==='local-input-rejected').every(x=>!Object.hasOwn(x,'value')&&!Object.hasOwn(x,'length')));
});
test('two local email corrections occur before password and still make only one remote OTP attempt',async()=>{
 const h=harness(),ask=h.d.ask;let count=0;
 h.d.ask=async name=>name==='adminEmail'&&++count<3?'invalid':ask(name);
 await executeProvision(h.d);assert.equal(count,3);
 assert.equal(h.auth.reduce((n,s)=>n+(s.send??0),0),1);assert.equal(h.auth.reduce((n,s)=>n+(s.verify??0),0),1);
});
`;
for(const [path,bytes]of [['scripts/stage-e-provision-input.mjs',main],['scripts/stage-e-provision-input.ps1',ps],['scripts/stage-e-provision-input.test.mjs',tests]])
 await writeFile(new URL(path,root),bytes,{flag:'wx'});
console.log('PRIVATE_INPUT_DIAGNOSTICS_DERIVED_OFFLINE_NO_CONNECTION');
