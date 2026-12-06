import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { host } from './cloudflare-ingress.mjs';

const out = fileURLToPath(new URL('../../apps/web/.next-srs-team-roles-dev/', import.meta.url));
const staticRoot = join(out, 'static');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

async function verify() {
  const buildId = readFileSync(join(out, 'BUILD_ID'), 'utf8').trim();
  if (process.argv.length !== 3 || process.argv[2] !== buildId || !/^[A-Za-z0-9_-]{21}$/.test(buildId)) {
    throw new Error('TEAM_ROLES_LIVE_BUILD_BINDING');
  }
  const pageDirectories = ['chunks/app/[locale]/app/team', 'chunks/app/[locale]/reset-password'];
  for (const directory of pageDirectories) {
    const names = readdirSync(join(staticRoot, directory)).filter(name => /^page-[a-f0-9]+\.js$/.test(name));
    if (names.length !== 1) throw new Error('TEAM_ROLES_LIVE_ASSET_BINDING');
    const name = names[0];
    const expected = sha(readFileSync(join(staticRoot, directory, name)));
    const url = `https://${host}/_next/static/${directory.split('/').map(encodeURIComponent).join('/')}/${name}`;
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
    if (response.status !== 200 || sha(Buffer.from(await response.arrayBuffer())) !== expected) {
      throw new Error('TEAM_ROLES_LIVE_ENCODED_ASSET_MISMATCH');
    }
  }
  for (const locale of ['fr', 'ar']) {
    const response = await fetch(`https://${host}/${locale}/app/team`, {
      redirect: 'manual', signal: AbortSignal.timeout(8000),
    });
    const location = response.headers.get('location');
    const target = location && new URL(location, `https://${host}`);
    await response.body?.cancel();
    if (![302, 303, 307, 308].includes(response.status) ||
        !target || target.protocol !== 'https:' ||
        (target.hostname !== host && !target.hostname.endsWith('.cloudflareaccess.com')) ||
        !/^\/cdn-cgi\/access\/login(?:\/|$)/.test(target.pathname)) {
      throw new Error('TEAM_ROLES_LIVE_ACCESS_REQUIRED');
    }
  }
  console.log(JSON.stringify({ status: 'TEAM_ROLES_HTTPS_VERIFIED', buildId, encodedAssetsVerified: 2, protectedLocales: ['fr', 'ar'] }));
}

verify().catch(error => {
  console.error(error instanceof Error && /^TEAM_ROLES_LIVE_[A-Z_]+$/.test(error.message) ? error.message : 'TEAM_ROLES_LIVE_STOP');
  process.exitCode = 1;
});
