import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { existsSync, lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { validateCutoverEnvironment } from './cloudflare-start.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const app = join(repo, 'apps', 'web');
const concurrency = process.argv[2] === '--e3-concurrency';
const lists = concurrency || process.argv[2] === '--e3-lists';
const e3 = lists || process.argv[2] === '--e3-feedback';
const phase = concurrency ? 'e3-concurrency' : lists ? 'e3-lists' : e3 ? 'e3-feedback' : 'team-roles';
const dist = `.next-srs-${phase}-dev`;
const output = join(app, dist);
const active = concurrency ? '.next-srs-e3-lists-dev' : lists ? '.next-srs-e3-feedback-dev' : e3 ? '.next-srs-team-roles-dev' : '.next-srs-recovery-dev';
const activeRoot = join(app, active);
const activeStandalone = join(activeRoot, 'standalone', 'apps', 'web');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
let stage = 'boundary';

function readPlain(path) {
  if (!lstatSync(path).isFile()) throw new Error('TEAM_ROLES_FILE_BINDING');
  return readFileSync(path);
}

function validateArtifacts(publicConfig, privateValues, oldBuildId) {
  const bundled = join(output, 'standalone', 'apps', 'web');
  const bundledDist = join(bundled, dist);
  const buildId = readPlain(join(output, 'BUILD_ID')).toString('utf8').trim();
  if (!/^[A-Za-z0-9_-]{21}$/.test(buildId) || buildId === oldBuildId || readPlain(join(bundledDist, 'BUILD_ID')).toString('utf8').trim() !== buildId) {
    throw new Error('TEAM_ROLES_BUILD_ID_MISMATCH');
  }
  readPlain(join(bundled, 'server.js'));
  if (readdirSync(bundled).some(name => /^\.env(?:\.|$)/i.test(name))) throw new Error('TEAM_ROLES_STANDALONE_ENV_FILE');
  const staticRoot = join(output, 'static');
  const js = readdirSync(staticRoot, { recursive: true }).filter(name => name.endsWith('.js'));
  let browserAuthBound = false;
  for (const name of js) {
    const asset = readPlain(join(staticRoot, name));
    if (asset.includes(publicConfig.url) && asset.includes(publicConfig.key)) browserAuthBound = true;
    if (privateValues.some(value => asset.includes(value))) throw new Error('TEAM_ROLES_BROWSER_SECRET_REJECTED');
  }
  if (!browserAuthBound) throw new Error('TEAM_ROLES_BROWSER_AUTH_MISSING');
  const routePaths = [
    '[locale]/app/team/page_client-reference-manifest.js',
    '[locale]/reset-password/page_client-reference-manifest.js',
    '[locale]/auth/password-callback/route.js',
    ...(e3 ? ['clients', 'clients/[clientId]', 'vehicles', 'vehicles/[vehicleId]'].map(route => `[locale]/app/${route}/page_client-reference-manifest.js`) : []),
    ...(lists ? ['clients/new', 'vehicles/new'].map(route => `[locale]/app/${route}/page_client-reference-manifest.js`) : []),
  ];
  let manifestReferences = 0;
  for (const route of routePaths) {
    const content = readPlain(join(bundledDist, 'server', 'app', route)).toString('utf8');
    for (const match of content.matchAll(/static\/([A-Za-z0-9_%./\[\]-]+\.js)/g)) {
      readPlain(join(staticRoot, decodeURIComponent(match[1])));
      manifestReferences++;
    }
  }
  if (!manifestReferences) throw new Error('TEAM_ROLES_ASSET_REFERENCES_MISSING');
  if (e3) {
    for (const route of ['client-action', 'vehicle-action', 'rentals/new']) {
      readPlain(join(bundledDist, 'server', 'app', '[locale]', 'app', route, route.endsWith('-action') ? 'route.js' : 'page.js'));
    }
    for (const route of ['app', 'platform', 'forgot-password', 'reset-password']) {
      readPlain(join(bundledDist, 'server', 'app', '[locale]', route, 'page.js'));
    }
  }
  return { buildId, javascriptAssets: js.length, manifestReferences, browserAuthBound };
}

async function main() {
  if (process.argv.length !== (e3 ? 3 : 2) || existsSync(output) || process.env.A6_ISOLATED_REVIEW === '1' ||
      process.env.A6_AUTH_POLISH_VERIFY === '1') throw new Error('TEAM_ROLES_BUILD_BOUNDARY');
  const publicProfile = JSON.parse(readPlain(join(repo, 'docs', 'stage-e-resource-activation-profile.json')));
  stage = 'runtime-profile';
  const runtime = JSON.parse(readPlain(publicProfile.runtimeProfile));
  stage = 'runtime-file';
  const runtimeBytes = readPlain(runtime.runtimeFile);
  if (runtime.projectRef !== 'gllsiklbvqpxzucvkehw' || sha(runtimeBytes) !== runtime.runtimeSha256.toLowerCase()) {
    throw new Error('TEAM_ROLES_PRIVATE_BINDING');
  }
  const privateFile = join(dirname(publicProfile.runtimeProfile), 'smartrentsign-private.env');
  stage = 'private-file';
  const privateBytes = readPlain(privateFile);
  const runtimeEnv = { ...parseEnv(runtimeBytes.toString('utf8')), ...parseEnv(privateBytes.toString('utf8')) };
  stage = 'environment-validation';
  validateCutoverEnvironment(runtimeEnv);
  const publicConfig = { url: runtimeEnv.NEXT_PUBLIC_SUPABASE_URL, key: runtimeEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
  const activeFiles = [join(activeRoot, 'BUILD_ID'), join(activeStandalone, active, 'BUILD_ID'), join(activeStandalone, 'server.js')];
  stage = 'rollback-artifact';
  const activeEvidence = activeFiles.map(file => sha(readPlain(file)));
  const oldBuildId = readPlain(activeFiles[0]).toString('utf8').trim();
  const rollbackBuildId = concurrency ? 'AHJTM3A3g8jTU7jaMXIB1' : lists ? '23rFb1lDeC3v2QTqeJgIx' : 'etoXCqd-JKQhVpB35aQW8';
  if (e3 && (oldBuildId !== rollbackBuildId || readPlain(activeFiles[1]).toString('utf8').trim() !== oldBuildId)) {
    throw new Error('TEAM_ROLES_ACTIVE_ARTIFACT_MISMATCH');
  }
  // Next rewrites these development type pointers even with a separate output directory.
  const typePointers = e3 ? ['next-env.d.ts', 'tsconfig.json'].map(file => join(app, file)) : [];
  const originalPointers = typePointers.map(readPlain);
  stage = 'compilation';
  try {
    const child = spawn(process.execPath, [join(repo, 'node_modules', 'next', 'dist', 'bin', 'next'), 'build', '--webpack'], {
      cwd: app, stdio: 'inherit', windowsHide: true,
      env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1', CONTRATPRO_SRS_DEV_BUILD: phase,
        NEXT_PUBLIC_SUPABASE_URL: publicConfig.url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publicConfig.key },
    });
    const [exit] = await once(child, 'exit');
    if (exit !== 0) throw new Error('TEAM_ROLES_BUILD_STOP_NO_RETRY');
  } finally {
    for (const [i, file] of typePointers.entries()) {
      if (!readPlain(file).equals(originalPointers[i])) writeFileSync(file, originalPointers[i]);
    }
  }
  stage = 'artifact-validation';
  if (activeFiles.some((file, i) => sha(readPlain(file)) !== activeEvidence[i])) throw new Error('TEAM_ROLES_ACTIVE_ARTIFACT_CHANGED');
  if (!readPlain(runtime.runtimeFile).equals(runtimeBytes) || !readPlain(privateFile).equals(privateBytes)) throw new Error('TEAM_ROLES_PRIVATE_BINDING_CHANGED');
  const privateValues = Object.entries(runtimeEnv)
    .filter(([name, value]) => name.startsWith('CONTRATPRO_') && /(?:SECRET|KEY)/.test(name) && typeof value === 'string' && value.length >= 32)
    .map(([, value]) => value);
  console.log(JSON.stringify({ status: concurrency ? 'E3_CONCURRENCY_BUILD_VERIFIED_NO_START' : lists ? 'E3_LISTS_BUILD_VERIFIED_NO_START' : e3 ? 'E3_FEEDBACK_BUILD_VERIFIED_NO_START' : 'TEAM_ROLES_BUILD_VERIFIED_NO_START',
    ...validateArtifacts(publicConfig, privateValues, oldBuildId), activeArtifactPreserved: true }));
}

main().catch(error => {
  console.error(error instanceof Error && /^TEAM_ROLES_[A-Z_]+$/.test(error.message) ? error.message : 'TEAM_ROLES_CHECK_FAILED_NO_RETRY');
  console.error(JSON.stringify({ stage, code: ['ENOENT', 'EACCES', 'EPERM'].includes(error?.code) ? error.code : 'REDACTED' }));
  process.exitCode = 1;
});
