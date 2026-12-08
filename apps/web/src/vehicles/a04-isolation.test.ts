import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { webcrypto } from 'node:crypto';
import { createServer } from 'node:http';
import vm from 'node:vm';
import { NextRequest } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AgencyContext } from '../auth/identity';
import { handleVehicles } from './handler';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const source = readFileSync(resolve(process.cwd(), '../../scripts/stage-e-grouped/a04-isolation.browser.js'), 'utf8');
const origin = 'https://dev.smartrentsign.com';
const targetId = '10000000-0000-4000-8000-000000000001';
const ownId = '10000000-0000-4000-8000-000000000002';
const agencyA = '10000000-0000-4000-8000-000000000003';
const agencyB = '10000000-0000-4000-8000-000000000004';
const userId = '10000000-0000-4000-8000-000000000005';
const data = { registration: 'E3-VEH-A04', make: 'renault', model: 'clio', year: '2021', mileage: '31000',
  category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
const actualFetch = globalThis.fetch.bind(globalThis);
const store = (map: Map<string, string>) => ({ getItem: (key: string) => map.get(key) ?? null,
  setItem: (key: string, value: string) => map.set(key, value) });
function locks() {
  let tail = Promise.resolve();
  return { request: (_name: string, call: () => Promise<unknown>) => {
    const run = tail.then(call); tail = run.then(() => undefined, () => undefined); return run;
  } };
}
function page(pathname: string, send: typeof fetch, session = new Map<string, string>(), local = new Map<string, string>(), mutex = locks()) {
  const downloads: Blob[] = [];
  const inputs: { files: object[] | undefined; change: (() => Promise<void>) | undefined }[] = [];
  const context = vm.createContext({ TextEncoder, TextDecoder, Uint8Array, Blob, Response, crypto: webcrypto,
    fetch: send, location: { origin, pathname }, navigator: { locks: mutex },
    sessionStorage: store(session), localStorage: store(local), prompt: () => '', setTimeout: () => 0,
    URL: { createObjectURL: (blob: Blob) => { downloads.push(blob); return 'blob:synthetic-snapshot'; }, revokeObjectURL() {} },
    document: { body: { append() {}, prepend() {} }, createElement: (type: string) => {
      if (type !== 'input') return { remove() {}, click() {}, set textContent(_value: string) {} };
      const input = { remove() {}, click() {}, setAttribute() {},
        addEventListener: (_name: string, call: () => Promise<void>) => { input.change = call; },
        change: undefined as (() => Promise<void>) | undefined, files: undefined as object[] | undefined };
      inputs.push(input); return input;
    } },
  });
  context.window = context;
  expect(vm.runInContext(source, context).status).toBe('A04_ISOLATION_TOOL_READY_NO_REQUEST');
  return { context, api: context.e3A04Isolation, downloads, inputs, session, local,
    import: async (bytes: Uint8Array, sha: string) => {
      context.prompt = () => sha;
      expect(context.e3A04Isolation.loadSnapshot().status).toBe('A04_SNAPSHOT_FILE_CHOOSER_READY_NO_REQUEST');
      const input = inputs.at(-1)!;
      input.files = [{ size: bytes.byteLength, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }];
      await input.change!(); return context.e3A04Isolation.status();
    } };
}
afterEach(() => vi.unstubAllEnvs());
const reply = (body: object, status = 200) => Response.json(body, { status });
async function baseline() {
  const send = vi.fn<typeof fetch>().mockResolvedValue(reply({ ok: true, vehicle: { ...data, id: targetId, version: 1 } }));
  const a = page('/fr/app/vehicles', send);
  a.session.set('e3-a04-case-resume', JSON.stringify({ stage: 'A04_CASE_CREATE_CONFIRMED', httpStatus: 200, ok: true, id: targetId, version: 1 }));
  const ready = await a.api.snapshotA();
  expect(ready.status).toBe('A04_OWNER_SNAPSHOT_READY');
  return { a, send, bytes: new Uint8Array(await a.downloads[0]!.arrayBuffer()), sha: ready.sha256 };
}

it('installs without requests, exports a v1 owner snapshot privately and never overwrites the baseline on re-export', async () => {
  const { a, send } = await baseline();
  const original = a.session.get('e3-a04-isolation-owner-v1');
  const result = await a.api.snapshotA();
  expect(send).toHaveBeenCalledTimes(1);
  expect(a.session.get('e3-a04-isolation-owner-v1')).toBe(original);
  expect(JSON.stringify(result)).not.toContain(targetId);
  expect(result.version).toBe(1);
});

it('rejects changed or wrong-hash files before any B request', async () => {
  const { bytes, sha } = await baseline();
  const send = vi.fn<typeof fetch>(); const b = page('/fr/app/vehicles/' + ownId, send);
  expect((await b.import(bytes, '0'.repeat(64))).status).toBe('A04_SNAPSHOT_FILE_REJECTED_NO_REQUEST');
  expect(send).not.toHaveBeenCalled();
  expect(b.session.has('e3-a04-isolation-import-v1')).toBe(false);
  expect((await b.import(bytes, sha)).status).toBe('A04_SNAPSHOT_FILE_LOADED_SHA256_VERIFIED');
});

it('does not attempt a mutation when the B positive control fails or foreign direct read is not denied', async () => {
  const { bytes, sha } = await baseline();
  for (const ownFails of [true, false]) {
    const send = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      const body = JSON.parse(init!.body as string); expect(body.action).toBe('detail');
      if (body.id === ownId) return ownFails ? reply({ ok: false, code: 'not-found' }, 404) :
        reply({ ok: true, vehicle: { ...data, registration: 'B-WITNESS', id: ownId, version: 1 } });
      return reply({ ok: true, vehicle: { ...data, id: targetId, version: 1 } });
    });
    const b = page('/fr/app/vehicles/' + ownId, send); await b.import(bytes, sha);
    const result = await b.api.probeB();
    expect(result.status).toBe(ownFails ? 'A04_B_POSITIVE_CONTROL_FAILED_NO_MUTATION' : 'A04_FOREIGN_READ_UNEXPECTED_STOP_NO_MUTATION');
    expect(b.local.has('srs-e3-a04-b-to-a-update-v1')).toBe(false);
  }
});

it('locks an uncertain update permanently for this B profile and never retries it', async () => {
  const { bytes, sha } = await baseline();
  let updates = 0;
  const send = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
    const body = JSON.parse(init!.body as string);
    if (body.action === 'update') { updates++; throw Error('SYNTHETIC_LOST_RESPONSE'); }
    if (body.id === ownId) return reply({ ok: true, vehicle: { ...data, registration: 'B-WITNESS', id: ownId, version: 1 } });
    return reply({ ok: false, code: 'not-found' }, 404);
  });
  const b = page('/fr/app/vehicles/' + ownId, send); await b.import(bytes, sha);
  expect((await b.api.probeB()).status).toBe('A04_B_TO_A_STOP_RECONCILE_NO_RETRY');
  const reloaded = page('/fr/app/vehicles/' + ownId, send, new Map(b.session), b.local);
  expect((await reloaded.api.probeB()).status).toBe('A04_B_TO_A_ALREADY_ISSUED_NO_RETRY');
  expect(updates).toBe(1);
});

it('owner verification detects changed version and fields instead of accepting unchanged identity alone', async () => {
  const { a, send } = await baseline();
  send.mockResolvedValue(reply({ ok: true, vehicle: { ...data, id: targetId, version: 2, mileage: '31010' } }));
  const result = await a.api.verifyA();
  expect(result).toMatchObject({ status: 'TARGET_REVIEW_REQUIRED', sameId: true, sameVersion: false, sameFields: false });
});

it.each([403, 409, 503])('does not accept an update HTTP %s as a tenant-denial PASS', async status => {
  const { bytes, sha } = await baseline();
  let updates = 0;
  const send = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
    const body = JSON.parse(init!.body as string);
    if (body.action === 'update') { updates++; return reply({ ok: false, code: status === 403 ? 'forbidden' : status === 409 ? 'stale-version' : 'uncertain' }, status); }
    return body.id === ownId ? reply({ ok: true, vehicle: { ...data, registration: 'B-WITNESS', id: ownId, version: 1 } }) : reply({ ok: false, code: 'not-found' }, 404);
  });
  const b = page('/fr/app/vehicles/' + ownId, send); await b.import(bytes, sha);
  expect((await b.api.probeB()).status).toBe('A04_B_TO_A_STOP_RECONCILE_NO_RETRY');
  await b.api.probeB(); expect(updates).toBe(1);
});

it('never sends the update if the persistent one-shot marker cannot be stored', async () => {
  const { bytes, sha } = await baseline();
  const actions: string[] = [];
  const send = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
    const body = JSON.parse(init!.body as string); actions.push(body.action);
    return body.id === ownId ? reply({ ok: true, vehicle: { ...data, registration: 'B-WITNESS', id: ownId, version: 1 } }) : reply({ ok: false, code: 'not-found' }, 404);
  });
  const b = page('/fr/app/vehicles/' + ownId, send); await b.import(bytes, sha);
  b.context.localStorage.setItem = () => { throw Error('SYNTHETIC_STORAGE_FAILURE'); };
  expect(await b.api.probeB()).toMatchObject({ status: 'A04_B_TO_A_BLOCKED_BEFORE_UPDATE', mutationAttempted: false });
  expect(actions).toEqual(['detail', 'detail']);
});

it('uses real loopback HTTP and the real handler: B own positive, foreign read 404, one update 404, independent A readback unchanged', async () => {
  const ingress = 'c'.repeat(64); vi.stubEnv('CONTRATPRO_DEV_INGRESS_KEY', ingress);
  const bodies: { who: string; body: { action: string; id: string; version?: number; data?: object } }[] = [];
  let rpcWrites = 0;
  const record = { ...data, id: targetId, version: 1, agencyId: agencyA, state: 'active' };
  const witness = { ...data, registration: 'B-WITNESS', id: ownId, version: 3, agencyId: agencyB, state: 'active' };
  const server = createServer(async (req, res) => {
    try {
      const who = req.url === '/a' ? 'a' : 'b'; const agencyId = who === 'a' ? agencyA : agencyB;
      const chunks = []; for await (const chunk of req) chunks.push(chunk);
      const rawBody = Buffer.concat(chunks).toString('utf8'); bodies.push({ who, body: JSON.parse(rawBody) });
      const client = { rpc: async (name: string, args: Record<string, unknown>) => {
        expect(args.p_agency_id).toBe(agencyId);
        if (name === 'contratpro_vehicles_permissions') return { data: { read: true, create: true, update: true, archive: true, contractVersion: 2 }, error: null };
        if (name === 'contratpro_vehicle_detail') return { data: args.p_id === targetId && who === 'a' ? record : args.p_id === ownId && who === 'b' ? witness : null, error: null };
        rpcWrites++; throw Error('NO_MUTATION_RPC_SHOULD_RUN');
      } } as unknown as SupabaseClient;
      const context: AgencyContext = { access: { status: 'authorized', userId, agencyId, membershipId: userId, agencyName: who === 'a' ? 'ContratPro E2 TEST 01' : 'fhjklm' },
        canonical: { userId, subject: userId, expiresAt: 9999999999999 }, choices: [{ agencyId, name: 'fixture' }] };
      const response = await handleVehicles(new NextRequest(origin + '/fr/app/vehicle-action', { method: 'POST', body: rawBody,
        headers: { origin, 'content-type': 'application/json', host: 'dev.smartrentsign.com', 'x-forwarded-proto': 'https', 'x-contratpro-dev-ingress': ingress } }),
      'fr', { origin: () => origin, client: () => client, context: async () => context, ready: () => true });
      res.writeHead(response.status, { 'content-type': 'application/json' }); res.end(await response.text());
    } catch { res.writeHead(500); res.end('{}'); }
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address(); if (!address || typeof address === 'string') throw Error('LOCAL_PORT_MISSING');
  const transport = (who: string): typeof fetch => async (_url, init) => actualFetch(`http://127.0.0.1:${address.port}/${who}`, init);
  try {
    const a = page('/fr/app/vehicles', transport('a'));
    a.session.set('e3-a04-case-resume', JSON.stringify({ stage: 'A04_CASE_CREATE_CONFIRMED', httpStatus: 200, ok: true, id: targetId, version: 1 }));
    expect(bodies).toHaveLength(0);
    const snapshot = await a.api.snapshotA(); const bytes = new Uint8Array(await a.downloads[0]!.arrayBuffer());
    const local = new Map<string, string>(); const mutex = locks();
    const b = page('/fr/app/vehicles/' + ownId, transport('b'), new Map(), local, mutex);
    await b.import(bytes, snapshot.sha256);
    const b2 = page('/fr/app/vehicles/' + ownId, transport('b'), new Map(b.session), local, mutex);
    const [denied, duplicate] = await Promise.all([b.api.probeB(), b2.api.probeB()]);
    expect(denied).toMatchObject({ status: 'TENANT_UPDATE_DENIED', positiveControl: true, directReadDenied: true,
      directReadHttpStatus: 404, mutationAttempted: true, httpStatus: 404 });
    expect(duplicate.status).toBe('A04_B_TO_A_ALREADY_ISSUED_NO_RETRY');
    expect(bodies.filter(row => row.body.action === 'update')).toEqual([{ who: 'b', body: { action: 'update', id: targetId, version: 2000000000, data } }]);
    expect(rpcWrites).toBe(0);
    expect(await a.api.verifyA()).toMatchObject({ status: 'TARGET_UNCHANGED', sameId: true, sameVersion: true, sameFields: true });
    expect(record).toMatchObject({ version: 1, mileage: '31000', make: 'renault', model: 'clio' });
  } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
});
