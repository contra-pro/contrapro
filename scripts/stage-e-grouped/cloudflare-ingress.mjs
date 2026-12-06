import { createServer, request as forward } from 'node:http';
import { Transform } from 'node:stream';

export const host = 'dev.smartrentsign.com';
const publicPages = /^\/(fr|ar)\/(sign|contract)$/;
const publicActions = /^\/(fr|ar)\/(sign|contract)\/action$/;
// Next names split chunks after dynamic segments and route groups.
const staticAsset = /^\/_next\/static\/(?:[A-Za-z0-9_./()[\]-]|%5[bBdD]|%2[89])+$/;
const privateInternal = /^\/(api\/(internal|health)|dev|_next)(\/|$)/i;
const maintenance = /^\/(fr|ar)\/platform\/maintenance(\/|$)/i;
const forwarded = new Set([
  'accept', 'accept-encoding', 'accept-language', 'content-type', 'content-length',
  'cookie', 'origin', 'sec-fetch-site', 'user-agent', 'rsc', 'next-router-state-tree',
  'next-router-prefetch', 'next-router-segment-prefetch', 'if-none-match',
  'if-modified-since', 'range', 'svix-id', 'svix-timestamp', 'svix-signature',
]);
const hopHeaders = ['connection', 'transfer-encoding', 'keep-alive', 'upgrade', 'te', 'trailer'];
const maxAppBody = 14 * 1024 * 1024;

function isOperatorChecklist(url) {
  const prefix = '/fr/app?';
  if (!url.startsWith(prefix)) return false;
  const values = new URLSearchParams(url.slice(prefix.length)).getAll('ingress-acceptance');
  return values.length === 1 && values[0] === '1';
}

function classify(url, method, audience) {
  const path = url?.split('?', 1)[0];
  if (!path || url.length > 8_192 || path.includes('//') ||
      path.split('/').some(part => part === '.' || part === '..')) return null;
  if (!['GET', 'HEAD', 'POST'].includes(method)) return null;
  const read = method !== 'POST';
  if (read && (staticAsset.test(path) || path === '/favicon.ico')) return 'asset';
  if (!/^\/[A-Za-z0-9_./-]*$/.test(path)) return null;
  if (path === '/api/delivery/resend') return !read ? 'webhook' : null;
  if (audience === 'guest') {
    if (read && publicPages.test(path)) return 'guest';
    if (!read && publicActions.test(path)) return 'guest';
    return null;
  }
  if (privateInternal.test(path) || maintenance.test(path)) return null;
  return 'protected';
}

function deny(response, status) {
  response.writeHead(status, { 'Cache-Control': 'no-store', 'Connection': 'close' }).end();
}

export function createIngress({ audience, probe, key, backendPort = 3010, operatorProbePage }) {
  if (!['guest', 'operator'].includes(audience) || (!probe && !/^[a-f0-9]{64}$/.test(key ?? ''))) {
    throw new Error('INGRESS_CONFIGURATION_REJECTED');
  }
  const server = createServer({
    maxHeaderSize: 32_768, headersTimeout: 10_000, requestTimeout: 40_000,
    keepAliveTimeout: 2_000, connectionsCheckingInterval: 5_000,
  }, (request, response) => {
    if (request.headers.host !== host) return deny(response, 421);
    const kind = classify(request.url, request.method, audience);
    if (!kind) return deny(response, 404);
    // This port is for the separate cloudflared rule with Protect with Access.
    // cloudflared verifies the signature, issuer and audience. This check handles missing assertions only.
    if (audience === 'operator' && !request.headers['cf-access-jwt-assertion']) return deny(response, 403);
    if (request.method === 'POST' && kind !== 'webhook' && request.headers.origin !== `https://${host}`) {
      return deny(response, 403);
    }
    const limit = kind === 'webhook' ? 65_536 : maxAppBody;
    const length = Number(request.headers['content-length'] ?? '0');
    if (!Number.isSafeInteger(length) || length > limit) return deny(response, 413);
    if (request.method !== 'POST' && (length || request.headers['transfer-encoding'])) return deny(response, 400);
    if (probe) {
      if (audience === 'operator' && request.method === 'GET' && operatorProbePage &&
          isOperatorChecklist(request.url)) {
        response.writeHead(200, operatorProbePage.headers).end(operatorProbePage.body);
        return;
      }
      response.writeHead(kind === 'webhook' ? 401 : 200, { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' })
        .end(`SMARTRENTSIGN_INGRESS_PROBE_${audience.toUpperCase()}_NO_APP\n`);
      return;
    }

    const headers = Object.fromEntries(Object.entries(request.headers).filter(([name]) => forwarded.has(name)));
    if (audience === 'guest') {
      for (const name of ['cookie', 'rsc', 'next-router-state-tree', 'next-router-prefetch', 'next-router-segment-prefetch']) {
        delete headers[name];
      }
    } else if (headers.cookie) {
      headers.cookie = headers.cookie.split(';').filter(value => !/^\s*CF_/i.test(value)).join(';');
    }
    headers.host = host;
    headers['x-forwarded-host'] = host;
    headers['x-forwarded-proto'] = 'https';
    headers['x-forwarded-port'] = '443';
    headers['x-contratpro-dev-ingress'] = key;
    let oversized = false;
    const upstream = forward({
      host: '127.0.0.1', port: backendPort, path: request.url, method: request.method, headers,
      signal: AbortSignal.timeout(115_000),
    }, incoming => {
      const output = { ...incoming.headers };
      for (const name of Object.keys(output)) {
        if (hopHeaders.includes(name) || /^(x-middleware-|x-contratpro-|cf-access-)/.test(name)) delete output[name];
      }
      if (audience === 'guest') delete output['set-cookie'];
      // Preserve application security headers and never cache preview/session traffic through Cloudflare.
      output['cache-control'] = 'private, no-store';
      response.writeHead(incoming.statusCode ?? 502, output);
      incoming.on('error', () => response.destroy());
      incoming.pipe(response);
    });
    upstream.on('error', () => {
      if (response.headersSent) response.destroy();
      else deny(response, oversized ? 413 : 502);
    });
    response.on('close', () => upstream.destroy());
    let received = 0;
    const bounded = new Transform({
      transform(chunk, _encoding, callback) {
        received += chunk.length;
        if (received <= limit) callback(null, chunk);
        else {
          oversized = true;
          callback(new Error('INGRESS_BODY_LIMIT'));
        }
      },
    });
    bounded.on('error', error => upstream.destroy(error));
    request.on('error', error => upstream.destroy(error));
    request.pipe(bounded).pipe(upstream);
  });
  server.maxConnections = 24;
  server.maxRequestsPerSocket = 50;
  return server;
}

if (import.meta.main) {
  const probe = process.argv.length === 3 && process.argv[2] === '--probe';
  if (process.argv.length !== 2 && !probe) throw new Error('INGRESS_ARGUMENTS_REJECTED');
  const listeners = [['guest', 3000], ['operator', 3001]].map(([audience, port]) => ({
    server: createIngress({ audience, probe, key: process.env.CONTRATPRO_DEV_INGRESS_KEY }), port,
  }));
  for (const { server, port } of listeners) {
    server.once('error', () => {
      console.error(`INGRESS_LISTEN_REJECTED ${port}`);
      for (const listener of listeners) listener.server.close();
      process.exitCode = 1;
    });
    server.listen(port, '127.0.0.1', () => console.log(`INGRESS_LOOPBACK ${port} ${probe ? 'PROBE_NO_APP' : 'FORWARD'}`));
  }
}
