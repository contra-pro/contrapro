import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createServer, request } from 'node:http';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { createIngress, host } from './cloudflare-ingress.mjs';
import { operatorPage, waitForOperator } from './cloudflare-probe-check.mjs';

async function onLoopback(t, server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return server.address().port;
}

function call(port, path, headers = {}, method = 'GET', body) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method, headers: { Host: host, ...headers } }, async res => {
      try {
        const chunks = [];
        for await (const chunk of res) chunks.push(chunk);
        resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() });
      } catch (err) { reject(err); }
    });
    req.on('error', reject).end(body);
  });
}

test('FR/AR Next.js chunks keep their bracket and route-group encoding through the static relay', async t => {
  const received = [];
  const backendPort = await onLoopback(t, createServer((req, res) => {
    received.push(req.url);
    res.writeHead(200, { 'Content-Type': 'application/javascript', 'Set-Cookie': 'test=hidden' })
      .end('/* static chunk */');
  }));
  const port = await onLoopback(t, createIngress({ audience: 'guest', probe: false, backendPort, key: 'a'.repeat(64) }));
  const resetChunk = '/_next/static/chunks/app/%5Blocale%5D/reset-password/page-f00d.js';
  const paths = [
    [resetChunk, 'fr', 'GET'],
    [resetChunk, 'ar', 'GET'],
    ['/_next/static/chunks/app/%5blocale%5d/forgot-password/page-f00d.js', 'ar', 'HEAD'],
    ['/_next/static/chunks/app/%5Blocale%5D/app/clients/%5BclientId%5D/page-f00d.js', 'fr', 'GET'],
    ['/_next/static/chunks/app/(entry)/layout-f00d.js', 'fr', 'GET'],
    ['/_next/static/chunks/app/%28entry%29/page-f00d.js', 'ar', 'GET'],
  ];
  for (const [path, locale, method] of paths) {
    const result = await call(port, path, { 'accept-language': locale }, method);
    assert.equal(result.status, 200, path);
    assert.equal(result.headers['set-cookie'], undefined);
    if (method === 'GET') assert.equal(result.body, '/* static chunk */');
  }
  assert.deepEqual(received, paths.map(([path]) => path));
});

test('static bracket handling does not admit other escapes, ambiguous paths or POSTs', async t => {
  const port = await onLoopback(t, createIngress({ audience: 'guest', probe: true }));
  for (const [path, method] of [
    ['/_next/static/chunks/%255Blocale%255D.js', 'GET'],
    ['/_next/static/chunks/%5Clocale.js', 'GET'],
    ['/_next/static/chunks/%2e%2e/server.js', 'GET'],
    ['/_next/static/chunks/%2flocale.js', 'GET'],
    ['/_next/static/chunks/%5Blocale%5D/../server.js', 'GET'],
    ['/_next/static/chunks//%5Blocale%5D.js', 'GET'],
    ['/_next/static/chunks/%5Blocale%5D.js', 'POST'],
    ['/fr/app/%5Baccount%5D', 'GET'],
    ['/_next/server/chunks/%5Blocale%5D.js', 'GET'],
  ]) {
    assert.equal((await call(port, path, {}, method)).status, 404, path);
  }
});

test('the guest ingress refuses private, internal and ambiguous targets even with spoofed Access headers', async t => {
  const port = await onLoopback(t, createIngress({ audience: 'guest', probe: true }));
  for (const path of ['/fr/app', '/ar/platform', '/api/internal/delivery/run', '/fr/sign/../app', '/fr/sign/%2e%2e/app',
    '/fr/sign;app', '//fr/sign', '/_next/static/../server/app.js', '/_next/image', '/api/delivery/resend']) {
    assert.equal((await call(port, path, { 'cf-access-jwt-assertion': 'spoof' })).status, 404, path);
  }
  assert.equal((await call(port, '/ar/sign', { Host: 'wrong.example' })).status, 421);
  assert.equal((await call(port, '/ar/sign/action', { Origin: 'https://wrong.example' }, 'POST')).status, 403);
  assert.equal((await call(port, '/ar/contract')).status, 200);
  assert.equal((await call(port, '/api/delivery/resend', {}, 'POST', '{}')).status, 401);
  assert.equal((await call(port, '/_next/static/chunks/test.js')).status, 200);
  assert.equal((await call(port, '/fr/sign/action', { Origin: `https://${host}` }, 'POST')).status, 200);
});

test('the operator ingress refuses a missing Access assertion and blocks worker routes', async t => {
  const port = await onLoopback(t, createIngress({ audience: 'operator', probe: true }));
  assert.equal((await call(port, '/fr/app')).status, 403);
  const headers = { 'cf-access-jwt-assertion': 'test-only-connector-accepted-assertion' };
  assert.equal((await call(port, '/fr/app', headers)).status, 200);
  assert.equal((await call(port, '/api/internal/maintenance/run', headers, 'POST')).status, 404);
  assert.equal((await call(port, '/fr/platform/maintenance', headers, 'POST')).status, 404);
});

test('the checklist exists only in operator probe mode and behind the connector assertion', async t => {
  const page = {
    headers: { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' },
    body: '<h1>operator checklist fixture</h1>',
  };
  const url = '/fr/app?ingress-acceptance=1';
  const guest = await onLoopback(t, createIngress({ audience: 'guest', probe: true, operatorProbePage: page }));
  const operator = await onLoopback(t, createIngress({ audience: 'operator', probe: true, operatorProbePage: page }));
  assert.equal((await call(guest, url)).status, 404);
  assert.equal((await call(operator, url)).status, 403);
  const headers = { 'cf-access-jwt-assertion': 'test-only-connector-accepted-assertion' };
  const result = await call(operator, url, headers);
  assert.equal(result.status, 200);
  assert.equal(result.body, page.body);
  for (const tracked of [url + '&utm_source=chatgpt.com', '/fr/app?utm_source=chatgpt.com&ingress-acceptance=1']) {
    assert.equal((await call(operator, tracked, headers)).body, page.body);
    assert.equal((await call(operator, tracked)).status, 403);
    assert.equal((await call(guest, tracked, headers)).status, 404);
  }
  for (const tracked of [url + '&utm_source=chatgpt.com', '/fr/app?utm_source=chatgpt.com&ingress-acceptance=1']) {
    assert.equal((await call(operator, tracked, headers)).body, page.body);
    assert.equal((await call(operator, tracked)).status, 403);
  }
  const plain = 'SMARTRENTSIGN_INGRESS_PROBE_OPERATOR_NO_APP\n';
  assert.equal((await call(operator, url + '&ingress-acceptance=1', headers)).body, plain);
  assert.equal((await call(operator, '/fr/app?ingress-acceptance=0', headers)).body, plain);
  assert.equal((await call(operator, '/fr/platform?ingress-acceptance=1', headers)).body, plain);
  assert.equal((await call(operator, '/fr/app', headers)).body, 'SMARTRENTSIGN_INGRESS_PROBE_OPERATOR_NO_APP\n');
});

test('the actual checklist script runs all five correlated checks from the tracked URL', async t => {
  const server = createIngress({ audience: 'operator', probe: true, operatorProbePage: operatorPage() });
  const port = await onLoopback(t, server);
  const logs = [];
  const observed = waitForOperator(server, { timeoutMs: 2_000, write: line => logs.push(line) });
  const assertion = { 'cf-access-jwt-assertion': 'synthetic-connector-assertion' };
  const page = await call(port, '/fr/app?ingress-acceptance=1&utm_source=chatgpt.com', assertion);
  assert.equal(page.status, 200);
  assert.match(page.headers['content-type'], /^text\/html/);
  const [, script] = /<script>([\s\S]+?)<\/script>/.exec(page.body);
  assert.ok(page.headers['content-security-policy'].includes(`'sha256-${createHash('sha256').update(script).digest('base64')}'`));
  const selectors = { h1: {}, pre: {} };
  await runInNewContext(script, {
    location: { origin: `https://${host}` },
    document: { querySelector: name => selectors[name] },
    fetch: async (path, options) => {
      assert.equal(options.credentials, 'same-origin');
      assert.equal(options.redirect, 'error');
      const result = await call(port, path, assertion);
      return { status: result.status, url: `https://${host}${path}`, text: async () => result.body };
    },
  });
  assert.equal(selectors.h1.textContent, 'SMARTRENTSIGN_OPERATOR_PROBE_PASSED_NO_APP');
  assert.deepEqual(selectors.pre.textContent.split('\n').map(line => line.split(' ').slice(-2).join(' ')),
    ['200 PASS', '200 PASS', '200 PASS', '200 PASS', '404 PASS']);
  assert.deepEqual(await observed, { signedOperatorSessionPassed: true, missingOperatorChecks: [] });
  assert.equal(logs.length, 5);
  assert.ok(logs.every(line => !line.includes(assertion['cf-access-jwt-assertion'])));
});

test('a missing assertion on a private route cannot complete an operator campaign', async t => {
  const server = createIngress({ audience: 'operator', probe: true, operatorProbePage: operatorPage() });
  const port = await onLoopback(t, server);
  const observed = waitForOperator(server, { timeoutMs: 500, write: () => {} });
  const assertion = { 'cf-access-jwt-assertion': 'synthetic-connector-assertion' };
  assert.equal((await call(port, '/ar/platform')).status, 403);
  await Promise.all(['/fr/app', '/ar/app', '/fr/platform', '/api/internal/maintenance/status'].map(path => call(port, path, assertion)));
  assert.deepEqual(await observed, { signedOperatorSessionPassed: false, missingOperatorChecks: ['/ar/platform'] });
});

test('the relay sends exact signed bytes and its own origin attestation to a local backend', async t => {
  const key = 'b'.repeat(64);
  let received;
  const backendPort = await onLoopback(t, createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    received = { headers: req.headers, body: Buffer.concat(chunks).toString() };
    res.writeHead(200, {
      'set-cookie': 'mock=private', 'x-contratpro-dev-ingress': key,
      'x-middleware-request-x-contratpro-dev-ingress': key,
    }).end();
  }));
  const port = await onLoopback(t, createIngress({ audience: 'guest', probe: false, key, backendPort }));
  const body = '{"fixture":"à préserver"}\n';
  const result = await call(port, '/api/delivery/resend', {
    'svix-signature': 'fixture-signature', 'content-length': Buffer.byteLength(body),
    'x-forwarded-host': 'wrong.example', 'x-forwarded-proto': 'http', 'x-contratpro-dev-ingress': 'spoof',
    'x-middleware-subrequest': 'spoof', 'cf-access-jwt-assertion': 'spoof', 'cookie': 'session=private',
  }, 'POST', body);
  assert.equal(result.status, 200);
  assert.equal(result.headers['set-cookie'], undefined);
  assert.equal(result.headers['x-contratpro-dev-ingress'], undefined);
  assert.equal(result.headers['x-middleware-request-x-contratpro-dev-ingress'], undefined);
  assert.equal(received.body, body);
  assert.equal(received.headers['svix-signature'], 'fixture-signature');
  assert.equal(received.headers['x-forwarded-host'], host);
  assert.equal(received.headers['x-forwarded-proto'], 'https');
  assert.equal(received.headers['x-contratpro-dev-ingress'], key);
  for (const name of ['x-middleware-subrequest', 'cf-access-jwt-assertion', 'cookie']) {
    assert.equal(received.headers[name], undefined);
  }
  assert.equal((await call(port, '/api/delivery/resend', { 'content-length': '65537' }, 'POST')).status, 413);
});
