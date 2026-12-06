import { once } from 'node:events';
import { createConnection } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { createHash } from 'node:crypto';
import { createIngress, host } from './cloudflare-ingress.mjs';

const origin = `https://${host}`;
const guests = ['fr', 'ar'].flatMap(locale => ['sign', 'contract'].map(area => `/${locale}/${area}`));
const protectedPaths = ['fr', 'ar'].flatMap(locale => ['app', 'platform'].map(area => `/${locale}/${area}`));
const operatorChecks = new Map([
  ...protectedPaths.map(path => [path, 200]),
  ['/api/internal/maintenance/status', 404],
]);
const markers = {
  guest: 'SMARTRENTSIGN_INGRESS_PROBE_GUEST_NO_APP\n',
  operator: 'SMARTRENTSIGN_INGRESS_PROBE_OPERATOR_NO_APP\n',
};

function ensureBackendStopped() {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ host: '127.0.0.1', port: 3010 });
    socket.setTimeout(2_000, () => socket.destroy(new Error('check-timeout')));
    socket.once('connect', () => {
      socket.destroy();
      reject(new Error('BACKEND_ALREADY_LISTENING'));
    });
    socket.once('error', error => {
      if (error.code === 'ECONNREFUSED') resolve();
      else reject(new Error('BACKEND_ISOLATION_UNCONFIRMED'));
    });
  });
}

async function readProbe(path, options = {}) {
  const response = await fetch(origin + path, {
    method: options.method ?? 'GET',
    headers: { 'Cache-Control': 'no-cache, no-store', ...options.headers },
    body: options.body, redirect: 'manual', signal: AbortSignal.timeout(8_000),
  });
  const location = response.headers.get('location');
  let accessRedirect = false;
  if (location) {
    const target = new URL(location, origin);
    accessRedirect = target.protocol === 'https:' && (
      target.hostname.endsWith('.cloudflareaccess.com') ||
      (target.origin === origin && target.pathname.startsWith('/cdn-cgi/access/'))
    );
  }
  // The marker is the only response body retained, and it is never read from an Access login page.
  const reader = response.body?.getReader();
  let marker = null;
  if (reader) {
    try {
      const { value } = await reader.read();
      const prefix = value && Buffer.from(value).subarray(0, 128).toString('utf8');
      marker = Object.entries(markers).find(([, expected]) => prefix?.startsWith(expected))?.[0] ?? null;
    } finally { await reader.cancel(); }
  }
  return { status: response.status, accessRedirect, marker };
}

const denied = result => !result.marker && ([401, 403].includes(result.status) ||
  ([302, 303, 307, 308].includes(result.status) && result.accessRedirect));
const post = { method: 'POST', body: '{}', headers: { Origin: origin, 'Content-Type': 'application/json' } };
const cases = [
  ...guests.flatMap(path => [
    { path, check: result => result.status === 200 && result.marker === 'guest' },
    { path: path + '/action', options: post, check: result => result.status === 200 && result.marker === 'guest' },
  ]),
  { path: '/_next/static/chunks/srs-ingress-probe.js', check: result => result.status === 200 && result.marker === 'guest' },
  { path: '/favicon.ico', check: result => result.status === 200 && result.marker === 'guest' },
  { path: '/api/delivery/resend', options: post, check: result => result.status === 401 && result.marker === 'guest' },
  ...protectedPaths.map(path => ({ path, check: denied })),
  { path: '/fr/app', label: 'invalid-assertion-dashboard', options: { headers: { 'Cf-Access-Jwt-Assertion': 'invalid-probe' } }, check: denied },
  { path: '/fr/platform', label: 'invalid-assertion-platform', options: { headers: { 'Cf-Access-Jwt-Assertion': 'invalid-probe' } }, check: denied },
  { path: '/api/internal/maintenance/status', check: result => denied(result) || result.status === 404 && !result.marker },
  { path: '/api/health/ready', check: result => denied(result) || result.status === 404 && !result.marker },
];

export function operatorPage() {
  const script = `
    const checks = ${JSON.stringify([...operatorChecks])};
    const marker = ${JSON.stringify(markers.operator)};
    Promise.all(checks.map(async ([path, expected]) => {
      try {
        const response = await fetch(path, { cache: 'no-store', redirect: 'error', credentials: 'same-origin' });
        const correctOrigin = response.url === location.origin + path;
        const correctMarker = expected === 404 || await response.text() === marker;
        return { path, status: response.status, pass: correctOrigin && response.status === expected && correctMarker };
      } catch { return { path, status: 'unavailable', pass: false }; }
    })).then(rows => {
      document.querySelector('pre').textContent = rows.map(row =>
        row.path + ' ' + row.status + ' ' + (row.pass ? 'PASS' : 'FAIL')).join('\\n');
      document.querySelector('h1').textContent = rows.every(row => row.pass)
        ? 'SMARTRENTSIGN_OPERATOR_PROBE_PASSED_NO_APP'
        : 'SMARTRENTSIGN_OPERATOR_PROBE_INCOMPLETE';
    });
  `;
  const hash = createHash('sha256').update(script).digest('base64');
  return {
    headers: {
      'Cache-Control': 'no-store', 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': `default-src 'none'; script-src 'sha256-${hash}'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'`,
    },
    body: `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Sonde opérateur SmartRentSign</title><h1>Contrôles en cours</h1><pre></pre><script>${script}</script></html>`,
  };
}

export async function waitForOperator(server, { timeoutMs = 90_000, write = console.log } = {}) {
  const observed = new Set();
  const controller = new AbortController();
  const observe = (request, response) => {
    const path = request.url;
    const expected = operatorChecks.get(path);
    if (request.method !== 'GET' || expected === undefined || !request.headers['cf-access-jwt-assertion']) return;
    response.once('finish', () => {
      if (response.statusCode !== expected || observed.has(path)) return;
      observed.add(path);
      write(JSON.stringify({ case: path, status: expected, operatorAssertionPresent: true }));
      if (observed.size === operatorChecks.size) controller.abort();
    });
  };
  // Observe before the probe handler can end a response synchronously.
  server.prependListener('request', observe);
  try {
    await delay(timeoutMs, undefined, { signal: controller.signal }).catch(error => {
      if (error.name !== 'AbortError') throw error;
    });
  } finally {
    server.removeListener('request', observe);
  }
  const missing = [...operatorChecks.keys()].filter(path => !observed.has(path));
  return { signedOperatorSessionPassed: missing.length === 0, missingOperatorChecks: missing };
}

async function main() {
  const operatorWindow = process.argv.length === 3 && process.argv[2] === '--operator-window';
  if (process.argv.length !== 2 && !operatorWindow) throw new Error('PROBE_ARGUMENTS_REJECTED');
  const ports = operatorWindow ? [['operator', 3001]] : [['guest', 3000], ['operator', 3001]];
  const listeners = ports.map(([audience, port]) => ({
    server: createIngress({ audience, probe: true, ...(operatorWindow ? { operatorProbePage: operatorPage() } : {}) }), port,
  }));

  try {
    await ensureBackendStopped();
    for (const { server, port } of listeners) {
      server.listen(port, '127.0.0.1');
      await once(server, 'listening');
    }
    if (operatorWindow) {
      const pending = waitForOperator(listeners[0].server);
      console.log('OPERATOR_PROBE_90S_NO_APP');
      const result = await pending;
      // Let the last response reach the browser before closing the connections.
      if (result.signedOperatorSessionPassed) await delay(300);
      await ensureBackendStopped();
      console.log(JSON.stringify({ backendStopped: true, ...result }));
      if (!result.signedOperatorSessionPassed) process.exitCode = 1;
      return;
    }

    let ok = true;
    for (let offset = 0; offset < cases.length; offset += 4) {
      const batch = await Promise.all(cases.slice(offset, offset + 4).map(async item => {
        try {
          const result = await readProbe(item.path, item.options);
          return { case: item.label ?? item.path, method: item.options?.method ?? 'GET', pass: item.check(result), ...result };
        } catch {
          return { case: item.label ?? item.path, method: item.options?.method ?? 'GET', pass: false, error: 'NO_VERIFIABLE_RESPONSE' };
        }
      }));
      for (const result of batch) {
        console.log(JSON.stringify(result));
        ok &&= result.pass;
      }
    }
    await ensureBackendStopped();
    console.log(JSON.stringify({ backendStopped: true, anonymousCampaignPassed: ok, signedOperatorSessionTested: false }));
    if (!ok) process.exitCode = 1;
  } finally {
    for (const { server } of listeners) {
      if (server.listening) {
        server.close();
        server.closeAllConnections();
      }
    }
  }
}

if (import.meta.main) {
  await main().catch(error => {
    console.error(error.code === 'EADDRINUSE' ? 'PROBE_PORT_ALREADY_BOUND' :
      ['BACKEND_ALREADY_LISTENING', 'BACKEND_ISOLATION_UNCONFIRMED', 'PROBE_ARGUMENTS_REJECTED'].includes(error.message)
        ? error.message : 'PROBE_CAMPAIGN_STOPPED');
    process.exitCode = 1;
  });
}
