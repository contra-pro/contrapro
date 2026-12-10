import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validatePublicConfig } from '../../apps/web/src/auth/config.ts';
import { createIngress, host } from './cloudflare-ingress.mjs';
import { flagNames } from './configuration.mjs';
import {prepareStart,freePorts} from './e4-dev-operations.mjs';

const required = [
  'CONTRATPRO_AUTH_FLOW_SECRET', 'CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY',
  'CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY', 'CONTRATPRO_RESEND_API_KEY',
  'CONTRATPRO_RESEND_WEBHOOK_SECRETS', 'CONTRATPRO_GOOGLE_CLIENT_ID',
  'CONTRATPRO_GOOGLE_CLIENT_SECRET', 'CONTRATPRO_DOCUMENT_FONT_PATH',
  'CONTRATPRO_DOCX_IMAGE', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
];

export function validateCutoverEnvironment(env) {
  if (env.NODE_ENV !== 'production' ||
      env.NEXT_PUBLIC_SUPABASE_URL !== 'https://gllsiklbvqpxzucvkehw.supabase.co' ||
      env.CONTRATPRO_APP_ORIGIN !== `https://${host}` ||
      env.CONTRATPRO_EMAIL_FROM !== 'SmartRentSign <notifications@mail.smartrentsign.com>' ||
      env.CONTRATPRO_DOCX_IMAGE !== 'contratpro-docx@sha256:2a3ff6bb915abdb293fd0a00328bb3e57982fbeb036159411fdddd07a8645749' ||
      env.CONTRATPRO_E1_SESSION_DIAGNOSTICS !== '0' || env.CONTRATPRO_STORAGE_CLEANUP_VERIFIED === 'true' ||
      env.CONTRATPRO_DOCX_NATIVE_ADMISSION_PATH || env.CONTRATPRO_DOCX_NATIVE_ADMISSION_SHA256 ||
      env.A6_ISOLATED_REVIEW === '1' || env.CONTRATPRO_GOOGLE_AUTH_ENABLED === 'true') {
    throw new Error('CUTOVER_FIXED_PROFILE_REJECTED');
  }
  for (const name of required) {
    if (!env[name] || /[\r\n]/.test(env[name])) throw new Error(`CUTOVER_ENV_REQUIRED ${name}`);
  }
  for (const name of flagNames) {
    if (name !== 'CONTRATPRO_STORAGE_CLEANUP_VERIFIED' && env[name] !== 'true') {
      throw new Error(`CUTOVER_FEATURE_REQUIRED ${name}`);
    }
  }
  try {
    validatePublicConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  } catch {
    throw new Error('CUTOVER_BROWSER_KEY_REJECTED');
  }
}

async function main() {
  const action = process.argv[2];
  const distributions = new Map([
    ['StartAfterAccessProof', '.next-srs-dev'],
    ['StartRecoveryAfterAccessProof', '.next-srs-recovery-dev'],
    ['StartTeamRolesAfterAccessProof', '.next-srs-team-roles-dev'],
    ['StartE3FeedbackAfterAccessProof', '.next-srs-e3-feedback-dev'],
    ['StartE3ListsAfterAccessProof', '.next-srs-e3-lists-dev'],
    ['StartE3ConcurrencyAfterAccessProof', '.next-srs-e3-concurrency-dev'],
    ['StartE4AfterAccessProof', '.next-srs-e4-dev'],
  ]);
  if (process.argv.length !== 3 || (action !== 'Check' && !distributions.has(action))) {
    throw new Error('CUTOVER_ACTION_REJECTED');
  }
  validateCutoverEnvironment(process.env);
  if(action==='StartE4AfterAccessProof'){
    prepareStart(process.env);
    await freePorts();
  }
  if (action === 'Check') {
    console.log('SMARTRENTSIGN_CUTOVER_ENV_PRESENT_NO_START');
    return;
  }
  const recovery = action === 'StartRecoveryAfterAccessProof';
  if (recovery !== (process.env.CONTRATPRO_RECOVERY_DIAGNOSTICS === '1')) {
    throw new Error('CUTOVER_RECOVERY_MODE_REJECTED');
  }
  const dist = distributions.get(action);
  const generated = new URL(`../../apps/web/${dist}/standalone/apps/web/`, import.meta.url);
  const entry = new URL('server.js', generated);
  if (!lstatSync(entry, { throwIfNoEntry: false })?.isFile() || !lstatSync(new URL('public/', generated), { throwIfNoEntry: false })?.isDirectory() ||
      !lstatSync(new URL(`${dist}/static/`, generated), { throwIfNoEntry: false })?.isDirectory()) throw new Error('CUTOVER_ASSETS_REQUIRED');
  const key = randomBytes(32).toString('hex');
  const listeners = [['guest', 3000], ['operator', 3001]].map(([audience, port]) => ({
    server: createIngress({ audience, key, probe: false }), port,
  }));
  const stop = () => {
    for (const { server } of listeners) {
      server.close();
      server.closeAllConnections();
    }
  };
  try {
    for (const { server, port } of listeners) {
      server.listen(port, '127.0.0.1');
      await once(server, 'listening');
    }
    const child = spawn(process.execPath, [fileURLToPath(entry)], {
      cwd: fileURLToPath(generated), stdio: 'inherit', windowsHide: true,
      env: { ...process.env, HOSTNAME: '127.0.0.1', PORT: '3010', CONTRATPRO_DEV_INGRESS_KEY: key },
    });
    const shutdown = () => { stop(); child.kill(); };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
    const [code] = await once(child, 'exit');
    process.exitCode = code ?? 1;
    process.removeListener('SIGINT', shutdown);
    process.removeListener('SIGTERM', shutdown);
  } finally {
    stop();
  }
}

if (import.meta.main) {
  main().catch(error => {
    const message = error instanceof Error && /^CUTOVER_[A-Z_]+(?: [A-Z0-9_]+)?$/.test(error.message)
      ? error.message : 'CUTOVER_STOP_NO_START_OR_RETRY';
    console.error(message);
    process.exitCode = 1;
  });
}
