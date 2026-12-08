import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../apps/web/.next-srs-e3-concurrency-dev/', import.meta.url));
const dist = '.next-srs-e3-concurrency-dev';
const buildId = readFileSync(join(root, 'BUILD_ID'), 'utf8').trim();
assert.equal(buildId, '6vNajJ4W7ezYwAwrbY99V');
assert.equal(readFileSync(join(root, 'standalone/apps/web', dist, 'BUILD_ID'), 'utf8').trim(), buildId);
const route = 'server/app/[locale]/app/vehicle-action/route.js';
const sourceRoute = readFileSync(join(root, route));
assert.ok(sourceRoute.equals(readFileSync(join(root, 'standalone/apps/web', dist, route))));
const server = sourceRoute.toString('utf8');
assert.ok(server.includes('not-found') && server.includes('stale-version') && server.includes('uncertain'));
const staticRoot = join(root, 'static');
const chunks = readdirSync(staticRoot, { recursive: true }).filter(name => name.endsWith('.js'));
const saveChunks = chunks.filter(name => {
  const js = readFileSync(join(staticRoot, name), 'utf8');
  return js.includes('/app/vehicle-action') && js.includes('JSON.stringify') && js.includes('uncertain');
});
assert.ok(saveChunks.length > 0);
const captureBytes = readFileSync(new URL('./a04-capture.browser.js', import.meta.url));
const captureSha = createHash('sha256').update(captureBytes).digest('hex');
assert.equal(captureSha, 'd5ea4a535e86f789e3b3351fef7f8ebdeda1645bc203a6b1fa2be9e46d618d08');
console.log(JSON.stringify({ status: 'A04_INCIDENT_LOCAL_ARTIFACT_AUDITED_NO_NETWORK', buildId,
  standaloneHandlerMatches: true, handlerFailureCodesPresent: true, saveChunks,
  originalCaptureSha256: captureSha }));
