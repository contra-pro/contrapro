// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'node:http';
import vm from 'node:vm';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AgencyContext } from '../auth/identity';
import { handleVehicles } from '../vehicles/handler';
import { VehicleDraftForm } from './vehicle-draft';
import { vehicleMessages } from '../i18n/vehicles';

vi.mock('server-only', () => ({}));
const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock('../agency/mutation-feedback', async original => ({
  ...await original<typeof import('../agency/mutation-feedback')>(), navigateAfterMutation: navigate,
}));
const captureSource = readFileSync(resolve(process.cwd(), '../../scripts/stage-e-grouped/a04-capture-v2.browser.js'), 'utf8');
const replaySource = readFileSync(resolve(process.cwd(), '../../scripts/stage-e-grouped/a04-replay-v2.browser.js'), 'utf8');
const origin = 'https://dev.smartrentsign.com';
const id = '10000000-0000-4000-8000-000000000001';
const requestId = '10000000-0000-4000-8000-000000000002';
const agencyId = '10000000-0000-4000-8000-000000000003';
const userId = '10000000-0000-4000-8000-000000000004';
const data = { registration: 'E3-VEH-A04', make: 'Renault', model: 'Clio', year: '2021', mileage: '31000',
  category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' } as const;
const raw = JSON.stringify({ action: 'create', requestId, data });
const actualFetch = globalThis.fetch.bind(globalThis);
let root: Root | undefined;
let host: HTMLDivElement | undefined;
function environment(send: typeof fetch) {
  const storage = new Map<string, string>();
  let writes = 0;
  let failAt = Infinity;
  const storageApi = { getItem: (name: string) => storage.get(name) ?? null,
    setItem: (name: string, value: string) => {
      if (++writes >= failAt) throw new Error('SIMULATED_STORAGE_FAILURE');
      storage.set(name, value);
    } };
  const context = vm.createContext({ URL, Response, document, fetch: send,
    console: { info() {} }, sessionStorage: storageApi,
    location: { origin, pathname: '/fr/app/vehicles/new', href: origin + '/fr/app/vehicles/new' },
  });
  context.window = context;
  return { context, storage, storageApi, failWrites: () => { failAt = writes + 1; },
    arm: () => vm.runInContext(captureSource, context),
    tool: () => context.e3A04V2 };
}
async function prepare(env: ReturnType<typeof environment>, model = 'Clio') {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  expect(env.arm().status).toBe('A04_V2_ARMED_NO_REQUEST');
  vi.stubGlobal('fetch', env.context.fetch);
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
  await act(async () => root!.render(<VehicleDraftForm locale="fr" persistence={{ requestId,
    permissions: { read: true, create: true, update: true, archive: true } }} />));
  await act(async () => {
    for (const field of ['registration', 'make', 'model', 'year', 'mileage'] as const) {
      const input = host!.querySelector<HTMLInputElement>(`#vehicle-${field}`)!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, field === 'model' ? model : data[field]);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    for (const field of ['category', 'fuelType', 'transmission', 'rentalStatus'] as const) {
      const select = host!.querySelector<HTMLSelectElement>(`#vehicle-${field}`)!;
      select.value = data[field]; select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await act(async () => button(vehicleMessages('fr').confirm).click());
}
function button(label: string) { return [...host!.querySelectorAll('button')].find(b => b.textContent === label)!; }
async function clickOnce() { await act(async () => button(vehicleMessages('fr').save).click()); }
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  root = undefined; host?.remove(); host = undefined;
  document.getElementById('srs-a04-capture-v2')?.remove();
  vi.unstubAllGlobals(); vi.unstubAllEnvs(); navigate.mockReset();
});

it('captures the original key/body before rejecting a case difference, visibly and without uncertainty or a transport send', async () => {
  const send = vi.fn<typeof fetch>(); const env = environment(send);
  await prepare(env, 'clio'); await clickOnce();
  const saved = JSON.parse(env.storage.get('e3-a04-v2')!);
  expect(saved.requestId).toBe(requestId);
  expect(saved.rawBody).toBe(JSON.stringify({ action: 'create', requestId, data: { ...data, model: 'clio' } }));
  expect([...env.tool().status().mismatchedFields]).toEqual(['model']);
  expect(env.tool().status().status).toBe('A04_V2_FIELDS_BLOCKED_NO_SEND');
  expect(document.getElementById('srs-a04-capture-v2')?.textContent).toContain('A04_V2_FIELDS_BLOCKED_NO_SEND');
  expect(host!.textContent).not.toContain(vehicleMessages('fr').uncertain);
  expect(send).not.toHaveBeenCalled();
  expect(navigate).not.toHaveBeenCalled();
});

it('retains raw body/key in memory and explicitly blocks a storage failure before sending', async () => {
  const send = vi.fn<typeof fetch>(); const env = environment(send);
  await prepare(env); env.failWrites(); await clickOnce();
  expect(env.tool().status().status).toBe('A04_V2_STORAGE_FAILED_NO_SEND');
  expect(env.tool().exportCapture().rawBody).toBe(raw);
  expect(env.tool().exportCapture().requestId).toBe(requestId);
  expect(host!.textContent).not.toContain(vehicleMessages('fr').uncertain);
  expect(send).not.toHaveBeenCalled();
  await env.tool().releaseOnce(); expect(send).not.toHaveBeenCalled();
});

it('prepares without sending, refuses double UI submits and releases only once before recording a real network failure', async () => {
  const send = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('SIMULATED_NETWORK_FAILURE'));
  const env = environment(send); await prepare(env);
  await act(async () => { button(vehicleMessages('fr').save).click(); button(vehicleMessages('fr').save).click(); });
  expect(send).not.toHaveBeenCalled();
  expect(env.tool().status().stage).toBe('A04_V2_PREPARED_NO_REQUEST');
  expect(env.tool().exportCapture().rawBody).toBe(raw);
  await act(async () => { await Promise.all([env.tool().releaseOnce(), env.tool().releaseOnce()]); });
  expect(send).toHaveBeenCalledTimes(1);
  expect(env.tool().status().stage).toBe('A04_V2_NETWORK_UNCERTAIN_NO_RETRY');
  expect(JSON.parse(env.storage.get('e3-a04-v2')!).rawBody).toBe(raw);
  expect(host!.textContent).toContain(vehicleMessages('fr').uncertain);
  expect(navigate).not.toHaveBeenCalled();
});

it('blocks storage loss at release before transport, retaining the prepared original body', async () => {
  const send = vi.fn<typeof fetch>(); const env = environment(send);
  await prepare(env); await clickOnce(); env.failWrites();
  await act(async () => { await env.tool().releaseOnce(); });
  expect(env.tool().status().status).toBe('A04_V2_STORAGE_FAILED_BEFORE_SEND');
  expect(env.tool().exportCapture().rawBody).toBe(raw);
  expect(send).not.toHaveBeenCalled();
  expect(host!.textContent).not.toContain(vehicleMessages('fr').uncertain);
});

it('retains the acknowledged ID in memory and prevents success navigation if response storage fails', async () => {
  const send = vi.fn<typeof fetch>().mockImplementation(async () => {
    env.failWrites(); return Response.json({ ok: true, id, version: 1 });
  });
  const env = environment(send); await prepare(env); await clickOnce();
  await act(async () => { await env.tool().releaseOnce(); });
  expect(env.tool().status().status).toBe('A04_V2_RESPONSE_STORAGE_FAILED_RECONCILE_NO_RETRY');
  expect(env.tool().exportCapture()).toMatchObject({ id, requestId, rawBody: raw, sent: true });
  expect(navigate).not.toHaveBeenCalled();
  expect(send).toHaveBeenCalledTimes(1);
});

it('uses actual loopback HTTP, the actual handler and React form, preserves capture across a fresh realm and replays byte-identically once', async () => {
  const syntheticIngressKey = 'a'.repeat(64);
  vi.stubEnv('CONTRATPRO_DEV_INGRESS_KEY', syntheticIngressKey);
  const bodies: string[] = [];
  let stored: object | null = null;
  let originalKey: unknown;
  const client = { rpc: async (name: string, args: Record<string, unknown>) => {
    if (name === 'contratpro_vehicles_permissions') return { data: { read: true, create: true, update: true, archive: true, contractVersion: 2 }, error: null };
    if (name === 'contratpro_vehicle_create') {
      if (!stored) { originalKey = args.p_key; stored = { ...(args.p_details as object), id, agencyId, state: 'active', version: 1 }; }
      expect(args.p_key).toBe(originalKey); return { data: id, error: null };
    }
    if (name === 'contratpro_vehicle_detail') return { data: stored, error: null };
    throw new Error('UNEXPECTED_RPC');
  } } as unknown as SupabaseClient;
  const context: AgencyContext = { access: { status: 'authorized', userId, agencyId, membershipId: requestId, agencyName: 'ContratPro E2 TEST 01' },
    canonical: { userId, subject: requestId, expiresAt: 9999999999999 }, choices: [{ agencyId, name: 'ContratPro E2 TEST 01' }] };
  const server = createServer(async (req, res) => {
    try {
      const chunks = []; for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks).toString('utf8'); bodies.push(body);
      const response = await handleVehicles(new NextRequest(origin + '/fr/app/vehicle-action', {
        method: 'POST', headers: { origin, 'content-type': 'application/json', host: 'dev.smartrentsign.com',
          'x-forwarded-proto': 'https', 'x-contratpro-dev-ingress': syntheticIngressKey }, body,
      }), 'fr', { origin: () => origin, client: () => client, context: async () => context, ready: () => true });
      res.writeHead(response.status, { 'content-type': 'application/json' }); res.end(await response.text());
    } catch { res.writeHead(500); res.end('{}'); }
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address(); if (!address || typeof address === 'string') throw Error('NO_LOCAL_PORT');
  const transport: typeof fetch = async (_url, init) => actualFetch(`http://127.0.0.1:${address.port}/fr/app/vehicle-action`, init);
  try {
    const env = environment(transport); await prepare(env); await clickOnce();
    expect(bodies).toHaveLength(0);
    await act(async () => { await env.tool().releaseOnce(); });
    expect(bodies).toEqual([raw]);
    const durable = JSON.parse(env.storage.get('e3-a04-v2')!);
    expect(durable.httpStatus, `handler response: ${durable.code}`).toBe(200);
    expect(durable).toMatchObject({ stage: 'A04_V2_CREATE_CONFIRMED', id, requestId, rawBody: raw, version: 1 });
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/fr/app/vehicles');
    // New page/global after the form's normal navigation; only session storage survives.
    const nextPage = vm.createContext({ fetch: transport, sessionStorage: env.storageApi,
      location: { origin, pathname: '/fr/app/vehicles' } });
    const replay = () => vm.runInContext('(async () => { return ' + replaySource + ' })()', nextPage);
    expect((await replay()).status).toBe('E3_A04_V2_REPLAY_HTTP_PASSED');
    expect(bodies.filter(body => JSON.parse(body).action === 'create')).toEqual([raw, raw]);
    expect((await replay()).status).toBe('A04_V2_REPLAY_BLOCKED_CAPTURE_NO_SEND');
    expect(bodies.filter(body => JSON.parse(body).action === 'create')).toHaveLength(2);
  } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
});
