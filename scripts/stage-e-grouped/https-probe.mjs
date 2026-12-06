import { createServer } from 'node:http';

// Gives the private VS Code tunnel a target without loading the application.
export function createHttpsProbe() {
  const server = createServer({
    headersTimeout: 5_000,
    requestTimeout: 5_000,
    keepAliveTimeout: 1_000,
    maxHeaderSize: 8_192,
  }, (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'text/plain; charset=utf-8');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (request.url === '/' && (request.method === 'GET' || request.method === 'HEAD')) {
      response.end('CONTRATPRO_HTTPS_PROBE_NO_APP\n');
    } else {
      response.writeHead(404).end();
    }
  });
  server.maxConnections = 8;
  return server;
}

if (import.meta.main) {
  const server = createHttpsProbe();
  server.on('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? 'HTTPS_PROBE_PORT_OCCUPIED' : 'HTTPS_PROBE_LISTENER_FAILED');
    process.exitCode = 1;
  });
  server.listen(3000, '127.0.0.1', () => {
    console.log('HTTPS_PROBE_LISTENING 127.0.0.1:3000');
  });
}
