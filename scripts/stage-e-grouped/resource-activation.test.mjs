import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import { once } from 'node:events';
import { createHttpsProbe } from './https-probe.mjs';
const root=new URL('../../',import.meta.url),read=f=>readFile(new URL(f,root)),hash=b=>createHash('sha256').update(b).digest('hex');
test('all existing MVP modules and open acceptance requirements remain in the non-executable proposal',async()=>{
 const current=JSON.parse(await read('docs/stage-e-resource-activation-profile.json')),previous=JSON.parse(await read('scripts/stage-e-hybrid-v1/activation-profile.json'));
 assert.deepEqual(current.modules.map(m=>m.id),previous.modules.map(m=>m.id));
 assert.equal(current.status,'PREPARED_NOT_ACTIVATED');assert.equal(current.trialStarted,false);assert.equal(current.flagsChanged,false);assert.equal(current.providersContacted,false);
 assert.equal(current.oneBuildOneRestart.target,1);
 assert.equal(current.oneBuildOneRestart.scope,'development only on dev.smartrentsign.com');
 assert.equal(current.docx.nativeAccepted,false);assert.equal(current.font.visualAcceptance,'NOT_TESTED');
 assert.deepEqual(current.keepDisabled,previous.keepDisabled);assert.ok(current.preservedAcceptance.includes('cross-tenant-positive-negative'));
 assert.equal(current.providerBudgetsProposedNotAuthorized.workerCalls,0);
});
test('original provisioning pin109, six source assets and native V1 remain intact',async()=>{
 assert.equal(hash(await read('scripts/stage-e-provision-input.manifest.json')),'17fa30761f946c4ce664f86a3373fc89093d458322f6e6851a25c1df11870965');
 assert.equal(hash(await read('scripts/docx-native/WindowsDocxHost.cs')),'948168daf7873eeafed9102b2ab687123d685dd410c5f008c77778e54c22f174');
 assert.equal(hash(await read('.verification/e-operational-33990334-a3d4-43b2-9b47-39079f1f64ce/manifest.json')),'2d7cf3054abb4c59bc7838ac745a7b8d051dd0c8e7d9222990154d96d9e3ae2b');
});
test('pinned public font/license match the activation proposal',async()=>{
 const p=JSON.parse(await read('docs/stage-e-resource-activation-profile.json'));
 assert.equal(hash(await read(p.font.file)),p.font.sha256);assert.equal(hash(await read(p.font.licenseFile)),p.font.licenseSha256);
 assert.equal(hash(await read('scripts/docx-native/WindowsDocxHost.Stdin.cs')),p.docx.stdinHostSha256);
 assert.equal(hash(await read(p.docx.officeHostFile)),p.docx.officeHostSha256);
 assert.equal(hash(await read(p.ownerExecutableActions.entrypoint)),p.ownerExecutableActions.entrypointSha256);
 assert.equal(hash(await read(p.ownerExecutableActions.downloadTool)),p.ownerExecutableActions.downloadToolSha256);
});
test('native selection is wired into both request and worker generation without altering active environment',async()=>{
 for(const file of ['apps/web/src/documents/handler.ts','apps/web/src/maintenance/runtime.ts'])assert.ok((await read(file)).toString().includes('documentConverter('));
 const native=(await read('apps/web/src/documents/native-converter.ts')).toString();assert.ok(!native.includes('process.env['));assert.ok(!native.includes('console.'));assert.ok(!native.includes('fetch('));
});

test('the approved Linux engine is pinned for development with no native fallback or runtime activation', async () => {
 const profile = JSON.parse(await read('docs/stage-e-resource-activation-profile.json'));
 const linux = profile.docxLinux;
 const qualifiedImage = 'contratpro-docx@sha256:2a3ff6bb915abdb293fd0a00328bb3e57982fbeb036159411fdddd07a8645749';
 assert.equal(linux.status, 'LOCAL_SYNTHETIC_QUALIFICATION_PASSED');
 assert.equal(linux.image, qualifiedImage);
 assert.equal(linux.runtimeBinding.CONTRATPRO_DOCX_IMAGE, qualifiedImage);
 assert.ok(linux.runtimeBinding.CONTRATPRO_DOCUMENT_FONT_PATH.endsWith('/' + profile.font.file));
 assert.deepEqual(linux.mustBeAbsentAtCutover, [
  'CONTRATPRO_DOCX_NATIVE_ADMISSION_PATH', 'CONTRATPRO_DOCX_NATIVE_ADMISSION_SHA256',
 ]);
 assert.equal(linux.developmentEngineApproved, true);
 assert.equal(linux.windowsLpacInvestigationClosed, true);
 assert.equal(linux.developmentActivationAuthorized, profile.oneBuildOneRestart.authorized);
 assert.equal(linux.runtimeActivated, false);
 assert.equal(linux.futureVpsQualified, false);
 assert.equal(profile.httpsPreparation.accessMode, 'CLOUDFLARED_VALIDATED_ACCESS_FOR_OPERATOR_ROUTES');
 assert.equal(profile.httpsPreparation.publicExposureAuthorized, false);
 const https = profile.httpsPreparation;
 assert.equal(https.exactOrigin, 'https://dev.smartrentsign.com');
 assert.equal(profile.origin, https.exactOrigin);
 assert.equal(profile.brand, 'SmartRentSign');
 assert.equal(new URL(https.exactOrigin).origin, https.exactOrigin);
 assert.equal(new URL(https.exactOrigin).protocol, 'https:');
 assert.equal(https.proposedEndpoints.resendWebhook, https.exactOrigin + '/api/delivery/resend');
 assert.deepEqual(https.proposedEndpoints.googleSheetsRedirectUris, [
  https.exactOrigin + '/fr/app/sheets/callback',
  https.exactOrigin + '/ar/app/sheets/callback',
 ]);
 assert.equal(https.applicationHttpsVerified, false);
 assert.equal(https.publicRoutesVerified, false);
});

test('the HTTPS target exposes only a synthetic marker on loopback and never sets cookies', async t => {
 const server = createHttpsProbe().listen(0, '127.0.0.1');
 t.after(() => new Promise(resolve => server.close(resolve)));
 await once(server, 'listening');
 const { address, port } = server.address();
 assert.equal(address, '127.0.0.1');
 const origin = `http://${address}:${port}`;
 const response = await fetch(origin);
 assert.equal(response.status, 200);
 assert.equal(response.headers.get('cache-control'), 'no-store');
 assert.equal(response.headers.has('set-cookie'), false);
 assert.equal(await response.text(), 'CONTRATPRO_HTTPS_PROBE_NO_APP\n');
 for (const [path, method] of [['/api/delivery/resend', 'POST'], ['/fr/app', 'GET'], ['/', 'POST']]) {
  const denied = await fetch(origin + path, { method });
  assert.equal(denied.status, 404);
  assert.equal(await denied.text(), '');
 }
});
