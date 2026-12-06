import { createHash } from 'node:crypto';
import { lstat, open, readFile, realpath } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { AUTH_PROJECT_URL, validatePublicConfig } from '../../apps/web/src/auth/config.ts';
import { validateCutoverEnvironment } from './cloudflare-start.mjs';
import { keyNames } from './operational-next.mjs';

const projectRef = 'gllsiklbvqpxzucvkehw';
const root = resolve(import.meta.dirname, '../..');
const fields = [
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'CONTRATPRO_AUTH_FLOW_SECRET',
  'CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY', 'CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY',
  'CONTRATPRO_RESEND_API_KEY', 'CONTRATPRO_RESEND_WEBHOOK_SECRETS',
  'CONTRATPRO_GOOGLE_CLIENT_ID', 'CONTRATPRO_GOOGLE_CLIENT_SECRET',
];
const optional = [
  'CONTRATPRO_EMAIL_REPLY_TO', 'CONTRATPRO_DELIVERY_KEY_ID', 'CONTRATPRO_DELIVERY_HISTORICAL_KEYS',
  'CONTRATPRO_SHEETS_KEY_ID', 'CONTRATPRO_SHEETS_HISTORICAL_KEYS',
];
const privateName = 'smartrentsign-private.env';
const maxBytes = 65_536;
const stop = code => { throw new Error(code); };
const pathMatches = (left, right) => process.platform === 'win32'
  ? resolve(left).toLowerCase() === resolve(right).toLowerCase()
  : resolve(left) === resolve(right);

async function ordinaryFile(file, allowMissing = false) {
  try {
    const stat = await lstat(file);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size > maxBytes ||
        !pathMatches(await realpath(file), file)) stop('PRIVATE_FILE_BINDING_REJECTED');
    return await readFile(file);
  } catch (error) {
    if (allowMissing && error.code === 'ENOENT') return null;
    throw error;
  }
}

function validateField(name, value) {
  if (typeof value !== 'string' || !value || value.length > 8_192 || /[\u0000-\u001f\u007f]/.test(value)) return false;
  if (name === 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') {
    try { validatePublicConfig(AUTH_PROJECT_URL, value); return true; } catch { return false; }
  }
  if (name.endsWith('_AUTH_FLOW_SECRET')) return value.length >= 32 && value.length <= 512;
  if (name.endsWith('_SERVICE_KEY')) {
    if (/^sb_secret_[A-Za-z0-9_-]+$/.test(value)) return true;
    try {
      const parts = value.split('.');
      const claims = JSON.parse(Buffer.from(parts[1] ?? '', 'base64url').toString('utf8'));
      return parts.length === 3 && parts.every(part => /^[A-Za-z0-9_-]+$/.test(part)) &&
        claims.role === 'service_role' && claims.ref === projectRef;
    } catch { return false; }
  }
  if (name === 'CONTRATPRO_RESEND_API_KEY') return /^re_[A-Za-z0-9_-]+$/.test(value);
  if (name === 'CONTRATPRO_RESEND_WEBHOOK_SECRETS') {
    return value.split(',').every(key => /^whsec_[A-Za-z0-9+/_-]+={0,2}$/.test(key) &&
      Buffer.from(key.slice(6), 'base64').length >= 16);
  }
  return !/\s/.test(value) && value.length <= 4096;
}

function dotenv(values) {
  const lines = Object.entries(values).map(([name, value]) => {
    if (/[\u0000-\u001f\u007f]/.test(value)) stop('PRIVATE_VALUE_FORMAT_REJECTED');
    const quote = ["'", '"', '`'].find(candidate => !value.includes(candidate));
    if (!quote) stop('PRIVATE_VALUE_FORMAT_REJECTED');
    return `${name}=${quote}${value}${quote}\n`;
  }).join('');
  const reparsed = parseEnv(lines);
  if (Object.keys(reparsed).length !== Object.keys(values).length ||
      Object.entries(values).some(([name, value]) => reparsed[name] !== value)) stop('PRIVATE_ENV_ENCODING_REJECTED');
  return lines;
}

export async function inspectPrivateCutover(workspace = root, local = process.env.LOCALAPPDATA) {
  const profile = JSON.parse(await ordinaryFile(join(workspace, 'docs/stage-e-resource-activation-profile.json')));
  if (!local || profile.projectRef !== projectRef || profile.origin !== 'https://dev.smartrentsign.com' ||
      profile.httpsPreparation.checkpoint !== 'CLOSED_HTTPS_ACCESS_PROBES_24_PASSED' ||
      profile.providerPreparation.storage.serverKeyUseAuthorized !== true) stop('PRIVATE_PROFILE_BINDING_REJECTED');
  const prepared = resolve(profile.runtimeProfile);
  const dir = dirname(prepared);
  if (!pathMatches(dirname(dir), join(local, 'ContratPro-E-runtime')) ||
      !/^prepared-[a-f0-9]{32}$/.test(basename(dir)) || basename(prepared) !== 'runtime-prepared.json') {
    stop('PRIVATE_PROFILE_BINDING_REJECTED');
  }
  const receipt = JSON.parse(await ordinaryFile(prepared));
  const runtimeFile = resolve(receipt.runtimeFile);
  const sourceDir = dirname(runtimeFile);
  if (receipt.projectRef !== projectRef || receipt.keysMatched !== 7 || basename(runtimeFile) !== 'runtime.env' ||
      !pathMatches(dirname(sourceDir), join(local, 'ContratPro-E-current')) || !/^attempt-[a-f0-9]{32}$/.test(basename(sourceDir))) {
    stop('PRIVATE_RUNTIME_BINDING_REJECTED');
  }
  const rawRuntime = await ordinaryFile(runtimeFile);
  let runtime;
  try {
    if (createHash('sha256').update(rawRuntime).digest('hex') !== receipt.runtimeSha256) stop('PRIVATE_RUNTIME_HASH_REJECTED');
    runtime = parseEnv(rawRuntime.toString('utf8'));
  } finally { rawRuntime.fill(0); }
  if (Object.keys(runtime).length !== keyNames.length || !keyNames.every(name => /^[a-f0-9]{64}$/.test(runtime[name] ?? '')) ||
      new Set(Object.values(runtime)).size !== keyNames.length) stop('PRIVATE_RUNTIME_VALUES_REJECTED');

  const target = join(dir, privateName);
  const stored = await ordinaryFile(target, true);
  if (stored) {
    let values;
    try { values = parseEnv(stored.toString('utf8')); } finally { stored.fill(0); }
    validatePrivateEnv(runtime, values, profile);
    return { target, runtime, ready: true, missing: [], values };
  }

  const raw = await ordinaryFile(join(workspace, 'apps/web/.env.local'), true);
  let base = {};
  if (raw) {
    try { base = parseEnv(raw.toString('utf8')); } finally { raw.fill(0); }
  }
  if (base.NEXT_PUBLIC_SUPABASE_URL && base.NEXT_PUBLIC_SUPABASE_URL !== AUTH_PROJECT_URL) {
    stop('PRIVATE_EXISTING_PROJECT_REJECTED');
  }
  const values = fixedValues(profile);
  for (const name of fields) {
    if (validateField(name, base[name])) values[name] = base[name];
  }
  for (const name of optional) {
    if (base[name]) values[name] = base[name];
  }
  return { profile, target, runtime, values, ready: false, missing: fields.filter(name => !Object.hasOwn(values, name)) };
}

function fixedValues(profile) {
  return {
    NODE_ENV: 'production',
    NEXT_TELEMETRY_DISABLED: '1',
    NEXT_PUBLIC_SUPABASE_URL: AUTH_PROJECT_URL,
    CONTRATPRO_APP_ORIGIN: profile.origin,
    CONTRATPRO_EMAIL_FROM: profile.providerPreparation.resend.from,
    CONTRATPRO_E1_SESSION_DIAGNOSTICS: '0',
    CONTRATPRO_STORAGE_CLEANUP_VERIFIED: 'false',
    ...profile.docxLinux.runtimeBinding,
    ...Object.fromEntries([...profile.proposedBaseFlags, ...profile.modules.flatMap(module => module.flags)]
      .map(name => [`CONTRATPRO_${name}_VERIFIED`, 'true'])),
  };
}

function validatePrivateEnv(runtime, values, profile) {
  const fixed = fixedValues(profile);
  const allowed = new Set([...Object.keys(fixed), ...fields, ...optional]);
  if (Object.keys(values).some(name => !allowed.has(name)) ||
      Object.entries(fixed).some(([name, value]) => values[name] !== value)) stop('PRIVATE_ENV_BINDING_REJECTED');
  for (const name of fields) {
    if (!validateField(name, values[name])) stop(`PRIVATE_INPUT_REJECTED ${name}`);
  }
  validateCutoverEnvironment({ ...runtime, ...values });
}

async function readInput() {
  const chunks = [];
  let length = 0;
  for await (const chunk of process.stdin) {
    length += chunk.length;
    if (length > maxBytes) stop('PRIVATE_INPUT_LIMIT');
    chunks.push(chunk);
  }
  const combined = Buffer.concat(chunks);
  try {
    const value = JSON.parse(combined.toString('utf8').replace(/^\uFEFF/, ''));
    if (!value || typeof value !== 'object' || Array.isArray(value)) stop('PRIVATE_INPUT_REJECTED');
    return value;
  } finally {
    combined.fill(0);
    for (const chunk of chunks) chunk.fill(0);
  }
}

export async function preparePrivateCutover(state, input) {
  if (state.ready) stop('PRIVATE_ENV_ALREADY_EXISTS');
  if (Object.keys(input).length !== state.missing.length || state.missing.some(name => !Object.hasOwn(input, name))) {
    stop('PRIVATE_INPUT_SET_REJECTED');
  }
  const values = { ...state.values, ...input };
  validatePrivateEnv(state.runtime, values, state.profile);
  const bytes = Buffer.from(dotenv(values), 'utf8');
  if (bytes.length > maxBytes) stop('PRIVATE_INPUT_LIMIT');
  try {
    const file = await open(state.target, 'wx', 0o600);
    try { await file.writeFile(bytes); await file.sync(); } finally { await file.close(); }
  } finally { bytes.fill(0); }
}

async function main() {
  const action = process.argv[2];
  if (process.argv.length !== 3 || !['Inspect', 'Prepare'].includes(action)) stop('PRIVATE_ACTION_REJECTED');
  const state = await inspectPrivateCutover();
  if (action === 'Inspect') {
    console.log(JSON.stringify({ status: 'PRIVATE_INPUTS_INSPECTED', runtimeHashVerified: true, privateFilePresent: state.ready, missing: state.missing }));
    return;
  }
  await preparePrivateCutover(state, await readInput());
  console.log('SMARTRENTSIGN_PRIVATE_FILE_PREPARED');
}

if (import.meta.main) {
  await main().catch(error => {
    console.error(error.code === 'EEXIST' ? 'PRIVATE_ENV_ALREADY_EXISTS' :
      /^PRIVATE_[A-Z_]+(?: (?:CONTRATPRO|NEXT_PUBLIC)_[A-Z_]+)?$/.test(error.message) ? error.message :
        'PRIVATE_PREPARATION_STOPPED');
    process.exitCode = 1;
  });
}
