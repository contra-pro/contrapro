import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const entry = fileURLToPath(new URL('./cloudflare-start.mjs', import.meta.url));
const profile = JSON.parse(readFileSync(new URL('../../docs/stage-e-resource-activation-profile.json', import.meta.url), 'utf8'));
const features = [...profile.proposedBaseFlags, ...profile.modules.flatMap(module => module.flags)];
const synthetic = {
  ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
  ...Object.fromEntries(Object.entries(process.env).filter(([name]) => /^(NODE_OPTIONS$|LEAN_CTX_)/i.test(name))),
  NODE_ENV: 'production',
  NEXT_PUBLIC_SUPABASE_URL: 'https://gllsiklbvqpxzucvkehw.supabase.co',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture',
  CONTRATPRO_APP_ORIGIN: 'https://dev.smartrentsign.com',
  CONTRATPRO_EMAIL_FROM: 'SmartRentSign <notifications@mail.smartrentsign.com>',
  CONTRATPRO_DOCX_IMAGE: 'contratpro-docx@sha256:2a3ff6bb915abdb293fd0a00328bb3e57982fbeb036159411fdddd07a8645749',
  CONTRATPRO_E1_SESSION_DIAGNOSTICS: '0',
  ...Object.fromEntries(features.map(name => [`CONTRATPRO_${name}_VERIFIED`, 'true'])),
  ...Object.fromEntries([
    'AUTH_FLOW_SECRET', 'PLATFORM_AUTH_SERVICE_KEY', 'SIGNING_STORAGE_SERVICE_KEY', 'RESEND_API_KEY',
    'RESEND_WEBHOOK_SECRETS', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'DOCUMENT_FONT_PATH',
  ].map(name => [`CONTRATPRO_${name}`, 'SYNTHETIC_PRIVATE_VALUE'])),
};

test('Check requires the new fixed profile and never prints private values or starts a listener', () => {
  const check = overrides => spawnSync(process.execPath, [entry, 'Check'], {
    env: { ...synthetic, ...overrides }, encoding: 'utf8', timeout: 5_000, windowsHide: true,
  });
  const ready = check();
  assert.equal(ready.status, 0);
  assert.equal(ready.stdout.trim(), 'SMARTRENTSIGN_CUTOVER_ENV_PRESENT_NO_START');
  assert.equal(ready.stderr, '');
  for (const [overrides, diagnostic] of [
    [{ CONTRATPRO_APP_ORIGIN: 'https://old.example' }, 'CUTOVER_FIXED_PROFILE_REJECTED'],
    [{ NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_fixture' }, 'CUTOVER_BROWSER_KEY_REJECTED'],
    [{ CONTRATPRO_GOOGLE_CLIENT_SECRET: '' }, 'CUTOVER_ENV_REQUIRED CONTRATPRO_GOOGLE_CLIENT_SECRET'],
    [{ CONTRATPRO_SHEETS_VERIFIED: 'false' }, 'CUTOVER_FEATURE_REQUIRED CONTRATPRO_SHEETS_VERIFIED'],
    [{ CONTRATPRO_A5_VERIFIED: '' }, 'CUTOVER_FEATURE_REQUIRED CONTRATPRO_A5_VERIFIED'],
    [{ CONTRATPRO_STORAGE_CLEANUP_VERIFIED: 'true' }, 'CUTOVER_FIXED_PROFILE_REJECTED'],
  ]) {
    const rejected = check(overrides);
    assert.equal(rejected.status, 1);
    assert.equal(rejected.stdout, '');
    assert.equal(rejected.stderr.trim(), diagnostic);
  }
});

test('the owner env block covers all grouped feature flags and the completed probe evidence is preserved', () => {
  const runbook = readFileSync(new URL('../../docs/stage-e-smartrentsign-cutover.md', import.meta.url), 'utf8');
  const listed = [...runbook.matchAll(/^CONTRATPRO_([A-Z0-9_]+)_VERIFIED=true$/gm)].map(match => match[1]);
  assert.deepEqual(listed.sort(), [...new Set(features)].sort());
  assert.equal(listed.length, 17);
  const evidence = profile.httpsPreparation.probeEvidence;
  assert.equal(profile.httpsPreparation.checkpoint, 'CLOSED_HTTPS_ACCESS_PROBES_24_PASSED');
  assert.equal(evidence.anonymousChecksPassed + evidence.operatorChecksPassed, evidence.checksPassed);
  assert.equal(evidence.checksPassed, 24);
  assert.deepEqual(evidence.missingOperatorChecks, []);
  assert.equal(evidence.exposedMfaFactorReplacedByOwnerReport, true);
  assert.equal(evidence.previousAccessSessionsRevokedByOwnerReport, true);
  assert.equal(profile.httpsPreparation.applicationHttpsVerified, false);
  assert.equal(profile.oneBuildOneRestart.target, 1);
  assert.equal(profile.oneBuildOneRestart.scope, 'development only on dev.smartrentsign.com');
  assert.equal(profile.providerPreparation.privateCheckPassedByOwnerReport, profile.oneBuildOneRestart.authorized);
  assert.equal(profile.trialStarted, false);
});

test('only the recovery cutover action can run with recovery diagnostics enabled', () => {
  for (const [action, diagnostics] of [
    ['StartAfterAccessProof', '1'],
    ['StartRecoveryAfterAccessProof', '0'],
    ['StartTeamRolesAfterAccessProof', '1'],
    ['StartE3FeedbackAfterAccessProof', '1'],
    ['StartE3ListsAfterAccessProof', '1'],
    ['StartE3ConcurrencyAfterAccessProof', '1'],
  ]) {
    const result = spawnSync(process.execPath, [entry, action], {
      env: { ...synthetic, CONTRATPRO_RECOVERY_DIAGNOSTICS: diagnostics },
      encoding: 'utf8', timeout: 5_000, windowsHide: true,
    });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr.trim(), 'CUTOVER_RECOVERY_MODE_REJECTED');
  }
});
