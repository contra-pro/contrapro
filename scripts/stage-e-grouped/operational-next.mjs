// File-only operational preparation: references existing keys; never decrypts, generates or loads them.
import assert from 'node:assert/strict';
import {readFile,lstat,open} from 'node:fs/promises';
import {resolve,dirname,basename,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {parseEnv} from 'node:util';
import fontkit from '@pdf-lib/fontkit';
import {verifyManifest} from '../stage-e-provision-input.mjs';
import {runtimeConflict} from '../stage-e-provision-v2/policy.mjs';
import {ancestors} from '../stage-e-hybrid-v1/evidence.mjs';
const root=resolve(import.meta.dirname,'../..'),sourceRoot='C:/Users/lenovo/AppData/Local/ContratPro-E-current',destinationRoot='C:/Users/lenovo/AppData/Local/ContratPro-E-runtime';
const hash=b=>createHash('sha256').update(b).digest('hex');
export const sourceHash='17fa30761f946c4ce664f86a3373fc89093d458322f6e6851a25c1df11870965';
export const keyNames=Object.freeze(['CONTRATPRO_AGENCY_OPERATIONS_SECRET','CONTRATPRO_DOCUMENT_RENDERER_SECRET','CONTRATPRO_SIGNING_SECRET',
 'CONTRATPRO_DELIVERY_GATEWAY_SECRET','CONTRATPRO_SHEETS_GATEWAY_SECRET','CONTRATPRO_MAINTENANCE_GATEWAY_SECRET',
 'CONTRATPRO_DELIVERY_ENCRYPTION_KEY','CONTRATPRO_DELIVERY_DERIVATION_KEY','CONTRATPRO_SHEETS_ENCRYPTION_KEY','CONTRATPRO_MAINTENANCE_ACCESS_SECRET']);
export function reviewProvision({receipt:r,exit,binding,events,artifacts}){
 assert.equal(binding.packageHash,sourceHash);assert.equal(binding.projectRef,'gllsiklbvqpxzucvkehw');assert.equal(binding.ownerAclVerified,true);
 assert.equal(r.manifestHash,sourceHash);assert.equal(r.action,'Provision');assert.equal(r.status,'CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL');
 for(const k of ['trialStarted','signerDesignated','flagsChanged','serverRestarted'])assert.equal(r[k],false);
 for(const k of ['catalogueOutcome','gatewaysOutcome','emailSendOutcome','emailVerifyOutcome'])assert.equal(r[k],'ACKNOWLEDGED');
 assert.equal(r.keysMatched,7);assert.equal(r.historyRows,31);assert.equal(r.preservationVerified,true);
 assert.equal(exit.exited,true);assert.equal(exit.exitCode,0);assert.equal(exit.stderrCharacters,0);assert.equal(exit.automaticRetry,false);
 for(const stage of ['encrypted-vault-durable','gateway-transaction-acknowledged','setup-postchecks-passed'])assert.ok(events.some(e=>e.stage===stage));
 assert.ok(events.some(e=>e.stage==='sql-connection-disposed'&&e.ok===true));assert.ok(!events.some(e=>e.ok===false));
 const sessions=events.filter(e=>e.stage==='private-session-disposed');assert.equal(sessions.length,2);assert.ok(sessions.every(e=>e.ok&&e.revoked&&e.loggedOut));
 assert.deepEqual(r.artifacts.map(x=>x.name).sort(),['gateway-vault.enc','runtime.env']);
 for(const f of r.artifacts){assert.equal(hash(artifacts[f.name]),f.sha256);assert.equal(artifacts[f.name].length,f.bytes);}
 const values=parseEnv(artifacts['runtime.env'].toString('utf8'));assert.deepEqual(Object.keys(values).sort(),[...keyNames].sort());
 assert.ok(Object.values(values).every(v=>/^[a-f0-9]{64}$/.test(v)));assert.equal(new Set(Object.values(values)).size,10);
 // Only binding metadata returned; secret strings never escape this validation function.
 return {keysMatched:7,historyRows:31,runtimeVariableCount:10,preservationVerified:true};
}
async function bytes(file,max=1024*1024){
 assert.ok(isAbsolute(file)&&!file.startsWith('\\\\'));await ancestors(dirname(file));const s=await lstat(file);
 assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size<=max);return readFile(file);
}
async function json(file,max){return JSON.parse(await bytes(file,max));}
async function writeNew(file,value){const f=await open(file,'wx',0o600);try{await f.writeFile(JSON.stringify(value,null,2)+'\n');await f.sync();}finally{await f.close();}}
export async function reviewSourceAssets(){
 const directory=resolve(root,'.verification/e-operational-33990334-a3d4-43b2-9b47-39079f1f64ce');
 const raw=await bytes(resolve(directory,'manifest.json'));assert.equal(hash(raw),'2d7cf3054abb4c59bc7838ac745a7b8d051dd0c8e7d9222990154d96d9e3ae2b');
 const m=JSON.parse(raw);assert.equal(m.files.length,6);
 for(const f of m.files){assert.ok(/^(template-(fr|ar)\.(pdf|docx)|config-(fr|ar)\.json)$/.test(f.name));const b=await bytes(resolve(directory,f.name));assert.equal(hash(b),f.sha256);assert.equal(b.length,f.bytes);}
 return {directory,manifestSha256:hash(raw),files:6,reused:true,uploaded:false,docxConverted:false};
}
async function prepare(source,dest){
 source=resolve(source);dest=resolve(dest);assert.equal(dirname(source),resolve(sourceRoot));assert.match(basename(source),/^attempt-[a-f0-9]{32}$/);
 assert.equal(dirname(dest),resolve(destinationRoot));assert.match(basename(dest),/^prepared-[a-f0-9]{32}$/);await ancestors(source);await ancestors(dest);
 const binding=await json(resolve(source,'operator-binding.json')),receipt=await json(resolve(source,'receipt.json')),exit=await json(resolve(source,'operator-exit.json'));
 const events=(await bytes(resolve(source,'events.jsonl'))).toString('utf8').trim().split('\n').map(s=>JSON.parse(s));
 const artifacts={};for(const name of ['runtime.env','gateway-vault.enc'])artifacts[name]=await bytes(resolve(source,name),65536);
 const reviewed=reviewProvision({receipt,exit,binding,events,artifacts});
 const used=await json(resolve(source,'used.json')),authorization=await json(resolve(source,'authorization.json'));
 assert.equal(used.packageHash,sourceHash);assert.equal(used.action,'Provision');assert.equal(authorization.packageHash,sourceHash);assert.equal(authorization.action,'Provision');
 assert.equal(authorization.token,'E-CATALOG-INITIAL-SEVEN-GATEWAYS-ONE-EMAIL-OTP-NO-TRIAL');assert.ok(used.start>=authorization.start&&used.start<authorization.end);
 assert.ok(Date.parse(receipt.finished)>=used.start);
 const options=await json(resolve(dest,'operator-binding.json'));assert.equal(options.ownerAclVerified,true);assert.equal(options.sourceCapture,source);assert.equal(options.projectRef,binding.projectRef);
 const assets=await reviewSourceAssets();let font={status:'NOT_BOUND',licenseBound:false,licenseApproved:false,glyphCoverage:false,visualAccepted:false};
 if(options.fontFile||options.fontLicenseFile){
  assert.ok(options.fontFile&&options.fontLicenseFile);const b=await bytes(resolve(options.fontFile),32*1024*1024),license=await bytes(resolve(options.fontLicenseFile));
  const face=fontkit.create(b),samples={fr:'ÀÂÆÇÉÈÊËÎÏÔŒÙÛÜŸàâæçéèêëîïôœùûüÿ ContratPro 0123456789 MAD',ar:'العربية وكالة عقد كراء سيارة العميل السائق توقيع ٠١٢٣٤٥٦٧٨٩'};
  const missing=Object.fromEntries(Object.entries(samples).map(([lang,t])=>[lang,[...new Set([...t])].filter(c=>!face.hasGlyphForCodePoint(c.codePointAt(0))).map(c=>'U+'+c.codePointAt(0).toString(16).toUpperCase())]));
  font={status:'GLYPH_METADATA_REVIEW_REQUIRED',file:resolve(options.fontFile),sha256:hash(b),licenseFile:resolve(options.fontLicenseFile),licenseSha256:hash(license),licenseBound:true,licenseApproved:false,glyphCoverage:Object.values(missing).every(a=>a.length===0),missingCodepoints:missing,visualAccepted:false};
 }
 const nativeSource=await bytes(resolve(root,'scripts/docx-native/WindowsDocxHost.cs'));assert.equal(hash(nativeSource),'948168daf7873eeafed9102b2ab687123d685dd410c5f008c77778e54c22f174');
 let libreOffice={status:'NOT_BOUND',executed:false};if(options.libreOfficeRoot){
  const dir=resolve(options.libreOfficeRoot),exe=await bytes(resolve(dir,'program/soffice.com'),256*1024*1024);
  libreOffice={status:'EXECUTABLE_BOUND_NOT_QUALIFIED',root:dir,executableSha256:hash(exe),productVersion:options.libreOfficeVersion,executed:false};
 }
 const proposal=await json(resolve(root,'scripts/stage-e-hybrid-v1/activation-profile.json'));assert.equal(proposal.executionAuthorized,false);assert.equal(proposal.buildsAuthorized,0);assert.equal(proposal.restartsAuthorized,0);
 const profile={status:'PRIVATE_RUNTIME_REFERENCED_NOT_LOADED',projectRef:binding.projectRef,sourceCapture:source,sourceManifestSha256:sourceHash,receiptSha256:hash(await bytes(resolve(source,'receipt.json'))),
 runtimeFile:resolve(source,'runtime.env'),runtimeSha256:hash(artifacts['runtime.env']),vaultFile:resolve(source,'gateway-vault.enc'),vaultSha256:hash(artifacts['gateway-vault.enc']),
 ...reviewed,assets,font,libreOffice,activationProposal:proposal,activationAuthorized:false,trialReady:false,signerReady:false,
 blockers:['NATIVE_DOCX_COMPILE_QUALIFICATION_AND_APP_ADAPTER','FONT_LICENSE_AND_FR_AR_RENDER_ACCEPTANCE','GUEST_STORAGE_AUTHORITY_AND_HTTPS','BUSINESS_PROVIDER_CONFIGURATION_AND_BUDGETS','EXPLICIT_FINAL_BUILD_RESTART_ACTIVATION_AUTHORIZATION'],
 nextOrder:['finish-resources','freeze-runtime-and-approved-flags','one-build-and-standalone-restart','founder-signature-grant','authorize-one-technical-trial','functional-and-tenant-acceptance']};
 const file=resolve(dest,'runtime-prepared.json');await writeNew(file,profile);for(const b of Object.values(artifacts))b.fill(0);
 return {status:'RUNTIME_KEYS_REFERENCED_ASSETS_REUSED_NO_ACTIVATION',directory:dest,profile:file,keysMatched:7,runtimeVariables:10,sourceAssets:6,fontBound:font.licenseBound,libreOfficeBound:libreOffice.status!=='NOT_BOUND',trialStarted:false,signerDesignated:false,flagsChanged:false,serverRestarted:false,providersContacted:false};
}
async function main(){try{
 assert.ok(!runtimeConflict(process.env)&&!Object.keys(process.env).some(k=>/^CONTRATPRO_/i.test(k)));await verifyManifest(sourceHash);
 const [action,source,dest]=process.argv.slice(2);assert.ok(['Check','Prepare'].includes(action));
 console.log(JSON.stringify(action==='Check'?{status:'OPERATIONAL_NEXT_TOOL_VERIFIED_NO_CONNECTION',sourceManifestSha256:sourceHash}:await prepare(source,dest)));
}catch{console.error('OPERATIONAL_PREPARE_STOP_NO_RETRY_NO_RAW_VALUES');process.exitCode=1;}}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await main();
