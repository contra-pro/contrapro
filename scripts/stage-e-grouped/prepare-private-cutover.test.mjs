import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import test from 'node:test';
import { keyNames } from './operational-next.mjs';
import { inspectPrivateCutover, preparePrivateCutover } from './prepare-private-cutover.mjs';

const profileUrl = new URL('../../docs/stage-e-resource-activation-profile.json', import.meta.url);
const check = fileURLToPath(new URL('./cloudflare-start.mjs', import.meta.url));

async function fixture(t) {
  const base = await realpath(tmpdir());
  const dir = await realpath(await mkdtemp(join(base, 'srs-private-test-')));
  assert.equal(dirname(dir), base);
  t.after(() => rm(dir, { recursive: true, force: false }));
  const local = join(dir, 'local');
  const workspace = join(dir, 'workspace');
  const privateDir = join(local, 'ContratPro-E-runtime', `prepared-${'a'.repeat(32)}`);
  const sourceDir = join(local, 'ContratPro-E-current', `attempt-${'b'.repeat(32)}`);
  for (const path of [privateDir, sourceDir, join(workspace, 'docs'), join(workspace, 'apps/web')]) {
    await mkdir(path, { recursive: true });
  }
  const runtimeFile = join(sourceDir, 'runtime.env');
  const runtime = keyNames.map((name, index) => `${name}=${index.toString(16).repeat(64)}\n`).join('');
  await writeFile(runtimeFile, runtime);
  const profile = JSON.parse(await readFile(profileUrl));
  profile.runtimeProfile = join(privateDir, 'runtime-prepared.json');
  await writeFile(profile.runtimeProfile, JSON.stringify({
    projectRef: profile.projectRef, keysMatched: 7, runtimeFile,
    runtimeSha256: createHash('sha256').update(runtime).digest('hex'),
  }));
  await writeFile(join(workspace, 'docs/stage-e-resource-activation-profile.json'), JSON.stringify(profile));
  await writeFile(join(workspace, 'apps/web/.env.local'), [
    `NEXT_PUBLIC_SUPABASE_URL=https://${profile.projectRef}.supabase.co`,
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_fixture',
    `CONTRATPRO_AUTH_FLOW_SECRET=${'a'.repeat(36)}`,
    'CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY=sb_secret_admin_fixture',
    'UNRELATED_PRIVATE_VALUE=never-copy-this',
  ].join('\n'));
  return { workspace, local, runtimeFile };
}

const inputs = {
  CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY: 'sb_secret_storage_fixture',
  CONTRATPRO_RESEND_API_KEY: 're_fixture',
  CONTRATPRO_RESEND_WEBHOOK_SECRETS: `whsec_${Buffer.alloc(32, 7).toString('base64')}`,
  CONTRATPRO_GOOGLE_CLIENT_ID: 'fixture.apps.googleusercontent.com',
  CONTRATPRO_GOOGLE_CLIENT_SECRET: 'fixture-google-secret',
};

test('prepares only missing bindings, then passes the existing Check with synthetic env files', async t => {
  const bound = await fixture(t);
  const state = await inspectPrivateCutover(bound.workspace, bound.local);
  assert.deepEqual(state.missing, Object.keys(inputs));
  await preparePrivateCutover(state, inputs);
  const prepared = parseEnv(await readFile(state.target, 'utf8'));
  assert.equal(prepared.CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY, 'sb_secret_admin_fixture');
  assert.equal(prepared.UNRELATED_PRIVATE_VALUE, undefined);
  assert.equal(prepared.CONTRATPRO_SIGNING_SECRET, undefined);
  assert.equal((await inspectPrivateCutover(bound.workspace, bound.local)).ready, true);
  await assert.rejects(preparePrivateCutover(state, inputs), { code: 'EEXIST' });
  const env = Object.fromEntries(Object.entries(process.env)
    .filter(([name]) => /^(SystemRoot$|NODE_OPTIONS$|LEAN_CTX_)/i.test(name)));
  const result = spawnSync(process.execPath, [`--env-file=${bound.runtimeFile}`, `--env-file=${state.target}`, check, 'Check'],
    { env, encoding: 'utf8', timeout: 10_000, windowsHide: true });
  assert.equal(result.status, 0);
  assert.equal(result.stdout.trim(), 'SMARTRENTSIGN_CUTOVER_ENV_PRESENT_NO_START');
  assert.equal(result.stderr, '');
});

test('rejects format errors before writing and refuses a changed runtime hash', async t => {
  const bound = await fixture(t);
  const state = await inspectPrivateCutover(bound.workspace, bound.local);
  await assert.rejects(preparePrivateCutover(state, { ...inputs, CONTRATPRO_RESEND_WEBHOOK_SECRETS: 're_wrong_field' }),
    /PRIVATE_INPUT_REJECTED CONTRATPRO_RESEND_WEBHOOK_SECRETS/);
  await assert.rejects(preparePrivateCutover(state, { ...inputs, CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY: 'sb_publishable_wrong' }),
    /PRIVATE_INPUT_REJECTED CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY/);
  assert.equal((await inspectPrivateCutover(bound.workspace, bound.local)).ready, false);
  await writeFile(bound.runtimeFile, 'tampered-fixture');
  await assert.rejects(inspectPrivateCutover(bound.workspace, bound.local), /PRIVATE_RUNTIME_HASH_REJECTED/);
});
