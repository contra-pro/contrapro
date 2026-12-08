// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'node:http';
import vm from 'node:vm';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AgencyContext } from '../auth/identity';
import { handleVehicles } from '../vehicles/handler';
import { saveVehicle } from '../vehicles/save';
import { VehicleDraftForm } from './vehicle-draft';
import { vehicleMessages } from '../i18n/vehicles';
import { validateVehicleInput } from '../../../../packages/application/src/vehicles';

vi.mock('server-only', () => ({}));
const read = (file: string) => readFileSync(resolve(process.cwd(), '../../scripts/stage-e-grouped/' + file), 'utf8');
const v1 = read('a04-capture.browser.js');
const v2 = read('a04-capture-v2.browser.js');
const resume = read('a04-case-resume.browser.js');
const replay = read('a04-case-replay.browser.js');
const origin = 'https://dev.smartrentsign.com';
const requestId = '10000000-0000-4000-8000-000000000002';
const id = '10000000-0000-4000-8000-000000000001';
const agencyId = '10000000-0000-4000-8000-000000000003';
const userId = '10000000-0000-4000-8000-000000000004';
const data = { registration: 'E3-VEH-A04', make: 'renault', model: 'clio', year: '2021', mileage: '31000',
  category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' } as const;
const raw = JSON.stringify({ action: 'create', requestId, data });
const actualFetch = globalThis.fetch.bind(globalThis);
function context(storage: Map<string, string>, send: typeof fetch, pathname = '/fr/app/vehicles/new') {
  const result = vm.createContext({ URL, Response, document, console: { info() {} }, fetch: send,
    sessionStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) },
    location: { origin, pathname, href: origin + pathname } });
  result.window = result;
  return result;
}
function blocked(storage: Map<string, string>, send: typeof fetch = vi.fn()) {
  const page = context(storage, send);
  expect(vm.runInContext(v2, page).status).toBe('A04_V2_ARMED_NO_REQUEST');
  return { page, capture: async () => {
    await page.fetch('/fr/app/vehicle-action', { method: 'POST', body: raw });
    expect(page.e3A04V2.status().stage).toBe('A04_V2_FIELDS_BLOCKED_NO_SEND');
  } };
}
afterEach(() => { document.getElementById('srs-a04-capture-v2')?.remove(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('both casing variants are functionally valid and the business validator preserves their case', () => {
  expect(validateVehicleInput(data)).toEqual({ ok: true, value: data });
  const upper = { ...data, make: 'Renault', model: 'Clio' };
  expect(validateVehicleInput(upper)).toEqual({ ok: true, value: upper });
});

it('the same lowercase payload can explain V1 locally, without establishing historical Dev causation', async () => {
  const storage = new Map<string, string>(); const send = vi.fn<typeof fetch>(); const page = context(storage, send);
  expect(vm.runInContext(v1, page).status).toBe('A04_CAPTURE_ARMED_NO_REQUEST');
  expect(await saveVehicle('fr', { action: 'create', requestId, data }, page.fetch)).toEqual({ ok: false, code: 'uncertain' });
  expect(send).not.toHaveBeenCalled(); expect(storage.has('e3-a04-create')).toBe(false);
});

it('rejects extra fixture changes and key/body/source tampering without dispatch', async () => {
  const storage = new Map<string, string>(); const send = vi.fn<typeof fetch>(); const fixture = blocked(storage, send);
  await fixture.capture();
  const original = storage.get('e3-a04-v2')!;
  const altered = JSON.parse(original); altered.rawBody = JSON.stringify({ action: 'create', requestId, data: { ...data, mileage: '31001' } });
  storage.set('e3-a04-v2', JSON.stringify(altered));
  expect(vm.runInContext(resume, fixture.page).status).toBe('A04_CASE_PREPARATION_BLOCKED_NO_SEND');
  storage.set('e3-a04-v2', original);
  expect(vm.runInContext(resume, fixture.page).status).toBe('A04_CASE_PREPARED_NO_REQUEST');
  const list = context(storage, send, '/fr/app/vehicles');
  expect(vm.runInContext(resume, list).sameKey).toBe(true);
  const source = JSON.parse(original); source.requestId = id;
  storage.set('e3-a04-v2', JSON.stringify(source));
  expect((await list.e3A04CaseResume.sendOnce()).status).toBe('A04_CASE_SOURCE_OR_STORAGE_INVALID_NO_SEND');
  expect(send).not.toHaveBeenCalled();
});

it('preserves the original capture on storage failure and refuses dispatch from the old form context', async () => {
  const storage = new Map<string, string>(); const send = vi.fn<typeof fetch>(); const fixture = blocked(storage, send);
  await fixture.capture(); const original = storage.get('e3-a04-v2');
  expect(vm.runInContext(resume, fixture.page).status).toBe('A04_CASE_PREPARED_NO_REQUEST');
  expect((await fixture.page.e3A04CaseResume.sendOnce()).status).toBe('A04_CASE_SEND_BLOCKED_CONTEXT_NO_SEND');
  const list = context(storage, send, '/fr/app/vehicles'); vm.runInContext(resume, list);
  list.sessionStorage.setItem = () => { throw Error('SYNTHETIC_STORAGE_ERROR'); };
  expect((await list.e3A04CaseResume.sendOnce()).status).toBe('A04_CASE_STORAGE_FAILED_BEFORE_SEND');
  expect(storage.get('e3-a04-v2')).toBe(original); expect(send).not.toHaveBeenCalled();
});

it('locks a network-uncertain send without retry and preserves the original capture/key', async () => {
  const storage = new Map<string, string>(); const fixture = blocked(storage);
  await fixture.capture(); const original = storage.get('e3-a04-v2'); vm.runInContext(resume, fixture.page);
  const send = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('SYNTHETIC_NETWORK_ERROR'));
  const list = context(storage, send, '/fr/app/vehicles'); vm.runInContext(resume, list);
  expect((await list.e3A04CaseResume.sendOnce()).status).toBe('A04_CASE_NETWORK_UNCERTAIN_NO_RETRY');
  await list.e3A04CaseResume.sendOnce();
  expect(send).toHaveBeenCalledTimes(1);
  expect(storage.get('e3-a04-v2')).toBe(original);
  expect(list.e3A04CaseResume.exportCapture()).toMatchObject({ rawBody: raw, requestId, sent: true });
});

it('keeps an acknowledged result in memory if response storage fails, without changing the original capture', async () => {
  const storage = new Map<string, string>(); const fixture = blocked(storage);
  await fixture.capture(); const original = storage.get('e3-a04-v2'); vm.runInContext(resume, fixture.page);
  const list = context(storage, vi.fn(), '/fr/app/vehicles');
  list.fetch = vi.fn<typeof fetch>().mockImplementation(async () => {
    list.sessionStorage.setItem = () => { throw Error('SYNTHETIC_STORAGE_ERROR'); };
    return Response.json({ ok: true, id, version: 1 });
  });
  vm.runInContext(resume, list);
  expect((await list.e3A04CaseResume.sendOnce()).status).toBe('A04_CASE_RESPONSE_STORAGE_FAILED_NO_RETRY');
  expect(list.e3A04CaseResume.exportCapture()).toMatchObject({ rawBody: raw, requestId, id, version: 1, durable: false });
  expect(storage.get('e3-a04-v2')).toBe(original);
});

it('traces lowercase DOM input through the real React form and HTTP handler, reuses the existing capture/key and replays exactly once', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const ingress = 'b'.repeat(64); vi.stubEnv('CONTRATPRO_DEV_INGRESS_KEY', ingress);
  const bodies: string[] = [];
  let stored: object | null = null; let usedKey: unknown;
  const client = { rpc: async (name: string, args: Record<string, unknown>) => {
    if (name === 'contratpro_vehicles_permissions') return { data: { read: true, create: true, update: true, archive: true, contractVersion: 2 }, error: null };
    if (name === 'contratpro_vehicle_create') {
      if (!stored) { usedKey = args.p_key; stored = { ...(args.p_details as object), id, agencyId, version: 1, state: 'active' }; }
      expect(args.p_key).toBe(usedKey); expect(args.p_details).toEqual(data);
      return { data: id, error: null };
    }
    if (name === 'contratpro_vehicle_detail') return { data: stored, error: null };
    throw Error('UNEXPECTED_RPC');
  } } as unknown as SupabaseClient;
  const agency: AgencyContext = { access: { status: 'authorized', userId, agencyId, membershipId: requestId, agencyName: 'ContratPro E2 TEST 01' },
    canonical: { userId, subject: requestId, expiresAt: 9999999999999 }, choices: [{ agencyId, name: 'ContratPro E2 TEST 01' }] };
  const server = createServer(async (req, res) => {
    try {
      const chunks = []; for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks).toString('utf8'); bodies.push(body);
      const response = await handleVehicles(new NextRequest(origin + '/fr/app/vehicle-action', { method: 'POST', body,
        headers: { origin, 'content-type': 'application/json', host: 'dev.smartrentsign.com',
          'x-forwarded-proto': 'https', 'x-contratpro-dev-ingress': ingress } }), 'fr',
      { origin: () => origin, client: () => client, context: async () => agency, ready: () => true });
      res.writeHead(response.status, { 'content-type': 'application/json' }); res.end(await response.text());
    } catch { res.writeHead(500); res.end('{}'); }
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address(); if (!address || typeof address === 'string') throw Error('NO_LOCAL_PORT');
  const transport: typeof fetch = async (_url, init) => actualFetch(`http://127.0.0.1:${address.port}/fr/app/vehicle-action`, init);
  const storage = new Map<string, string>(); const page = context(storage, transport);
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host);
  const button = (label: string) => [...host.querySelectorAll('button')].find(b => b.textContent === label)!;
  try {
    expect(vm.runInContext(v2, page).status).toBe('A04_V2_ARMED_NO_REQUEST'); vi.stubGlobal('fetch', page.fetch);
    await act(async () => root.render(<VehicleDraftForm locale="fr" persistence={{ requestId,
      permissions: { read: true, create: true, update: true, archive: true } }} />));
    await act(async () => {
      for (const field of ['registration', 'make', 'model', 'year', 'mileage'] as const) {
        const input = host.querySelector<HTMLInputElement>(`#vehicle-${field}`)!;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, data[field]);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        expect(input.value).toBe(data[field]);
      }
      for (const field of ['category', 'fuelType', 'transmission', 'rentalStatus'] as const) {
        const select = host.querySelector<HTMLSelectElement>(`#vehicle-${field}`)!;
        select.value = data[field]; select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await act(async () => button(vehicleMessages('fr').confirm).click());
    expect(host.textContent).toContain('renault'); expect(host.textContent).toContain('clio');
    await act(async () => button(vehicleMessages('fr').save).click());
    const original = storage.get('e3-a04-v2')!;
    expect(JSON.parse(original).rawBody).toBe(raw); expect(bodies).toHaveLength(0);
    expect(vm.runInContext(resume, page).status).toBe('A04_CASE_PREPARED_NO_REQUEST'); expect(bodies).toHaveLength(0);
    // A hard navigation to the existing list creates a fresh global, not a new form/key.
    const list = context(storage, transport, '/fr/app/vehicles');
    expect(vm.runInContext(resume, list).sameSnapshot).toBe(true);
    const [first] = await Promise.all([list.e3A04CaseResume.sendOnce(), list.e3A04CaseResume.sendOnce()]);
    expect(first.status).toBe('A04_CASE_CREATE_CONFIRMED'); expect(bodies).toEqual([raw]);
    expect(storage.get('e3-a04-v2')).toBe(original); expect(usedKey).toBe(requestId);
    const reloadedList = context(storage, transport, '/fr/app/vehicles');
    const runReplay = () => vm.runInContext('(async () => { return ' + replay + ' })()', reloadedList);
    expect((await runReplay()).status).toBe('E3_A04_CASE_REPLAY_HTTP_PASSED');
    expect(bodies.filter(body => JSON.parse(body).action === 'create')).toEqual([raw, raw]);
    expect((await runReplay()).status).toBe('A04_CASE_REPLAY_BLOCKED_CAPTURE');
    expect(storage.get('e3-a04-v2')).toBe(original);
  } finally {
    await act(async () => root.unmount()); host.remove();
    server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
