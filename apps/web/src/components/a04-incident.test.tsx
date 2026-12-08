// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { VehicleDraftForm } from './vehicle-draft';
import { saveVehicle } from '../vehicles/save';
import { vehicleMessages } from '../i18n/vehicles';

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock('../agency/mutation-feedback', async original => ({
  ...await original<typeof import('../agency/mutation-feedback')>(), navigateAfterMutation: navigate,
}));
const source = readFileSync(resolve(process.cwd(), '../../scripts/stage-e-grouped/a04-capture.browser.js'), 'utf8');
const recoverySource = readFileSync(resolve(process.cwd(), '../../scripts/stage-e-grouped/a04-incident-recover.browser.js'), 'utf8');
const key = '10000000-0000-4000-8000-000000000002';
const data = { registration: 'E3-VEH-A04', make: 'Renault', model: 'Clio', year: '2021', mileage: '31000',
  category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' } as const;
function capture(send: typeof fetch, failStorage = false) {
  const storage = new Map<string, string>();
  const context = vm.createContext({ URL, console: { info() {} }, fetch: send,
    location: { origin: 'https://dev.smartrentsign.com', pathname: '/fr/app/vehicles/new', href: 'https://dev.smartrentsign.com/fr/app/vehicles/new' },
    sessionStorage: { getItem: (name: string) => storage.get(name) ?? null, setItem: (name: string, value: string) => {
      if (failStorage) throw new Error('SYNTHETIC_QUOTA_ERROR');
      storage.set(name, value);
    } },
  });
  context.window = context;
  expect(vm.runInContext(source, context).status).toBe('A04_CAPTURE_ARMED_NO_REQUEST');
  return { storage, context, send: context.fetch as typeof fetch };
}
afterEach(() => { vi.unstubAllGlobals(); navigate.mockReset(); });

it('the actual form shows uncertainty with no capture and zero transport calls when the capture rejects a model-case difference', async () => {
  const transport = vi.fn<typeof fetch>();
  const guarded = capture(transport);
  vi.stubGlobal('fetch', guarded.send);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  const button = (label: string) => [...host.querySelectorAll('button')].find(b => b.textContent === label)!;
  try {
    await act(async () => root.render(<VehicleDraftForm locale="fr" persistence={{ requestId: key,
      permissions: { read: true, create: true, update: true, archive: true } }} />));
    await act(async () => {
      for (const field of ['registration', 'make', 'model', 'year', 'mileage'] as const) {
        const input = host.querySelector<HTMLInputElement>(`#vehicle-${field}`)!;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, field === 'model' ? 'clio' : data[field]);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      for (const field of ['category', 'fuelType', 'transmission', 'rentalStatus'] as const) {
        const select = host.querySelector<HTMLSelectElement>(`#vehicle-${field}`)!;
        select.value = data[field]; select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await act(async () => button(vehicleMessages('fr').confirm).click());
    await act(async () => button(vehicleMessages('fr').save).click());
    expect(host.querySelector('[role="alert"]')?.textContent).toBe(vehicleMessages('fr').uncertain);
    expect(button(vehicleMessages('fr').save).disabled).toBe(true);
    expect(guarded.storage.has('e3-a04-create')).toBe(false);
    expect(transport).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    guarded.context.document = document;
    const recovered = vm.runInContext(recoverySource, guarded.context);
    expect(recovered.status).toBe('A04_CURRENT_MEMORY_RECOVERED_NOT_CAPTURED');
    expect(recovered.formStatus).toBe('uncertain');
    expect([...recovered.mismatchedFields]).toEqual(['model']);
    expect(guarded.context.e3A04Recovered.body.requestId).toBe(key);
    expect(guarded.context.e3A04Recovered.body.data.model).toBe('clio');
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it('a sessionStorage write failure also produces uncertainty before any send', async () => {
  const transport = vi.fn<typeof fetch>();
  const guarded = capture(transport, true);
  expect(await saveVehicle('fr', { action: 'create', requestId: key, data }, guarded.send)).toEqual({ ok: false, code: 'uncertain' });
  expect(transport).not.toHaveBeenCalled();
  expect(guarded.storage.has('e3-a04-create')).toBe(false);
});

it('a real transport rejection occurs after capture and cannot alone explain a missing capture', async () => {
  const transport = vi.fn<typeof fetch>().mockRejectedValue(new Error('SYNTHETIC_NETWORK_ERROR'));
  const guarded = capture(transport);
  expect(await saveVehicle('fr', { action: 'create', requestId: key, data }, guarded.send)).toEqual({ ok: false, code: 'uncertain' });
  expect(transport).toHaveBeenCalledOnce();
  expect(guarded.storage.has('e3-a04-create')).toBe(true);
});

it('a normal HTTP 404 not-found response is not rendered as uncertainty by saveVehicle', async () => {
  const transport = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ ok: false, code: 'not-found' }, { status: 404 }));
  const guarded = capture(transport);
  expect(await saveVehicle('fr', { action: 'create', requestId: key, data }, guarded.send)).toEqual({ ok: false, code: 'not-found' });
  expect(guarded.storage.has('e3-a04-create')).toBe(true);
});
