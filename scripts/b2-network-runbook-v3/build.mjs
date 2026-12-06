// Offline network-runbook pinning only. Never generates a B2 restore package/profile.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {readFile,readdir,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';
const dir=import.meta.dirname,root=resolve(dir,'../..'),hash=b=>createHash('sha256').update(b).digest('hex'),fileHash=async p=>hash(await readFile(p));
const b2PackageSha256='9bf4755406f68a9d44825c90891f9ac9a6cfed583318588d84e5cdc019addce1',b2ProfileSha256='80aa351ec1749dbc48bfa1339046f7c1b666eb7b1cb19cafad9c9ea5a28551d4';
assert.equal(await fileHash(resolve(root,'scripts/b2-integrated-restore-v2/package.json')),b2PackageSha256);
const b=JSON.parse(await readFile(resolve(root,'scripts/b2-integrated-restore-v2/bindings.json'))),profile=resolve(b.capture,b.profileDirectoryName,'profile.private.json');assert.equal(await fileHash(profile),b2ProfileSha256);
const preserved=[
 {path:resolve(root,'scripts/b2-integrated-restore-v2/package.json'),sha256:b2PackageSha256},
 {path:profile,sha256:b2ProfileSha256},
 {path:resolve(b.capture,'database.dump.enc'),sha256:b.archiveSha256},
 {path:resolve(b.capture,'authenticated-quarantine.dump'),sha256:b.quarantineSha256},
 {path:'C:/Users/lenovo/AppData/Local/ContratPro-B2-offline-session/da94110a0b5b4df0b07c2b03c1f65113/avant.json',sha256:'d069966b182eb0a3488efac306ddb678f3e45a4d0b3f0f5dac045232cf4b28c3'}
];
for(const path of [resolve(root,'docs/b2-session-proprietaire-hors-ligne-v2.md'),'C:/Users/lenovo/AppData/Local/ContratPro-B2-offline-session/da94110a0b5b4df0b07c2b03c1f65113/avant.sha256'])preserved.push({path,sha256:await fileHash(path)});
const oldPackage=JSON.parse(await readFile(resolve(root,'scripts/b2-integrated-restore-v2/package.json')));for(const f of oldPackage.files)assert.equal(await fileHash(resolve(root,f.path)),f.sha256);const prior=resolve(b.capture,b.previousProfileDirectoryName);for(const f of oldPackage.previousProfileFiles)assert.equal(await fileHash(resolve(prior,f.name)),f.sha256);for(const f of oldPackage.metadataFiles)assert.equal(await fileHash(resolve(b.capture,b.metadataDirectoryName,f.name)),f.sha256);
const migrations=JSON.parse(await readFile(resolve(root,'supabase/migration-candidates/managed-current-state-v1/manifest.json')));assert.equal(migrations.migrations.length,16);for(const f of migrations.migrations){const path=resolve(root,'supabase/migration-candidates/managed-current-state-v1',f.file);assert.equal(await fileHash(path),f.sha256);preserved.push({path,sha256:f.sha256});}
for(const f of preserved)assert.equal(await fileHash(f.path),f.sha256);
const paths=(await readdir(dir)).filter(n=>n!=='manifest.json').map(n=>'scripts/b2-network-runbook-v3/'+n);paths.push('scripts/same-project-upgrade-v2/filesystem.ps1');const files=[];for(const path of paths.sort())files.push({path,sha256:await fileHash(resolve(root,path))});
const manifest=Buffer.from(JSON.stringify({version:3,scope:'network runbook only; no B2 restore package/profile change',b2PackageSha256,b2ProfileSha256,deadlineMs:120000,pollMs:2000,maxPolls:61,files,preserved,stageD:'BLOCKED'},null,2)+'\n');await writeFile(resolve(dir,'manifest.json'),manifest);console.log(JSON.stringify({status:'NETWORK_V3_OFFLINE_PINNED',networkManifestSha256:hash(manifest),restorePackageUnchanged:true,restoreProfileUnchanged:true,managedCandidatesUnchanged:16,stageD:'BLOCKED'}));
