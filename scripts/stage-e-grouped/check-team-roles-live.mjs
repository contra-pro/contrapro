import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { host } from './cloudflare-ingress.mjs';

const mode = process.argv[3];
const concurrency = mode === '--e3-concurrency' || mode === '--e3-concurrency-check';
const lists = concurrency || mode === '--e3-lists' || mode === '--e3-lists-check';
const localOnly = mode === '--e3-feedback-check' || mode === '--e3-lists-check' || mode === '--e3-concurrency-check';
const e3 = lists || localOnly || mode === '--e3-feedback';
const dist = concurrency ? '.next-srs-e3-concurrency-dev' : lists ? '.next-srs-e3-lists-dev' : e3 ? '.next-srs-e3-feedback-dev' : '.next-srs-team-roles-dev';
const out = fileURLToPath(new URL(`../../apps/web/${dist}/`, import.meta.url));
const staticRoot = join(out, 'static');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const origin = `https://${host}`;
const get = path => fetch(`${origin}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(8000) });

async function verifyAsset(relativePath) {
  const expected = sha(readFileSync(join(staticRoot, relativePath)));
  const encoded = relativePath.split(/[\\/]/).map(encodeURIComponent).join('/');
  const response = await get(`/_next/static/${encoded}`);
  if (response.status !== 200) {
    await response.body?.cancel();
    throw new Error('TEAM_ROLES_LIVE_ENCODED_ASSET_MISMATCH');
  }
  if (sha(Buffer.from(await response.arrayBuffer())) !== expected) throw new Error('TEAM_ROLES_LIVE_ENCODED_ASSET_MISMATCH');
}

async function verify() {
  const buildId = readFileSync(join(out, 'BUILD_ID'), 'utf8').trim();
  if (process.argv.length !== (e3 ? 4 : 3) || process.argv[2] !== buildId || !/^[A-Za-z0-9_-]{21}$/.test(buildId) ||
      readFileSync(join(out, 'standalone', 'apps', 'web', dist, 'BUILD_ID'), 'utf8').trim() !== buildId) {
    throw new Error('TEAM_ROLES_LIVE_BUILD_BINDING');
  }
  const pageDirectories = ['chunks/app/[locale]/app/team', 'chunks/app/[locale]/reset-password', ...(e3 ? [
    'chunks/app/[locale]/app/clients', 'chunks/app/[locale]/app/clients/[clientId]',
    'chunks/app/[locale]/app/vehicles', 'chunks/app/[locale]/app/vehicles/[vehicleId]',
  ] : []), ...(lists ? ['chunks/app/[locale]/app/clients/new', 'chunks/app/[locale]/app/vehicles/new'] : [])];
  const encodedPages = pageDirectories.map(directory => {
    const names = readdirSync(join(staticRoot, directory)).filter(name => /^page-[a-f0-9]+\.js$/.test(name));
    if (names.length !== 1) throw new Error('TEAM_ROLES_LIVE_ASSET_BINDING');
    return join(directory, names[0]);
  });
  const assets = e3 ? readdirSync(staticRoot, { recursive: true }).filter(name => /\.(?:js|css|woff2?)$/.test(name)) : encodedPages;
  if (e3 && (assets.length <= encodedPages.length || encodedPages.some(name => !assets.includes(name)))) {
    throw new Error('TEAM_ROLES_LIVE_ASSET_BINDING');
  }
  if (localOnly) {
    for (const asset of assets) if (!readFileSync(join(staticRoot, asset)).length) throw new Error('TEAM_ROLES_LIVE_ASSET_BINDING');
    console.log(JSON.stringify({ status: concurrency ? 'E3_CONCURRENCY_ASSETS_VERIFIED_NO_HTTPS' : lists ? 'E3_LISTS_ASSETS_VERIFIED_NO_HTTPS' : 'E3_FEEDBACK_ASSETS_VERIFIED_NO_HTTPS', buildId,
      encodedAssetsVerified: encodedPages.length, staticAssetsVerified: assets.length }));
    return;
  }
  for (let i = 0; i < assets.length; i += 6) await Promise.all(assets.slice(i, i + 6).map(verifyAsset));
  const protectedPaths = e3 ? ['/app', '/app/clients', '/app/vehicles', '/app/rentals/new', '/app/team', '/platform', '/reset-password'] : ['/app/team'];
  if (lists) protectedPaths.push('/app/clients/new', '/app/vehicles/new');
  let guestPages = 0;
  for (const locale of ['fr', 'ar']) {
    for (const path of protectedPaths) {
      const response = await get(`/${locale}${path}`);
      const location = response.headers.get('location');
      const target = location && new URL(location, origin);
      await response.body?.cancel();
      if (![302, 303, 307, 308].includes(response.status) ||
          !target || target.protocol !== 'https:' ||
          (target.hostname !== host && !target.hostname.endsWith('.cloudflareaccess.com')) ||
          !/^\/cdn-cgi\/access\/login(?:\/|$)/.test(target.pathname)) {
        throw new Error('TEAM_ROLES_LIVE_ACCESS_REQUIRED');
      }
    }
    if (e3) for (const page of ['sign', 'contract']) {
      const response = await get(`/${locale}/${page}`);
      const html = await response.text();
      const htmlStart = html.match(/<html\b[^>]*>/i)?.[0];
      if (response.status !== 200 || !htmlStart?.includes(`lang="${locale}"`) ||
          !htmlStart.includes(`dir="${locale === 'ar' ? 'rtl' : 'ltr'}"`)) {
        throw new Error('TEAM_ROLES_LIVE_GUEST_LOCALE_REQUIRED');
      }
      guestPages++;
    }
  }
  console.log(JSON.stringify({ status: concurrency ? 'E3_CONCURRENCY_HTTPS_VERIFIED' : lists ? 'E3_LISTS_HTTPS_VERIFIED' : e3 ? 'E3_FEEDBACK_HTTPS_VERIFIED' : 'TEAM_ROLES_HTTPS_VERIFIED', buildId,
    encodedAssetsVerified: encodedPages.length, protectedLocales: ['fr', 'ar'],
    ...(e3 ? { staticAssetsVerified: assets.length, accessRedirectsVerified: protectedPaths.length * 2, guestPagesVerified: guestPages } : {}),
  }));
}

verify().catch(error => {
  console.error(error instanceof Error && /^TEAM_ROLES_LIVE_[A-Z_]+$/.test(error.message) ? error.message : 'TEAM_ROLES_LIVE_STOP');
  process.exitCode = 1;
});
