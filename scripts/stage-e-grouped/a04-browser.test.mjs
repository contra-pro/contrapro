import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const captureScript = readFileSync(new URL('./a04-capture.browser.js', import.meta.url), 'utf8');
const replayScript = readFileSync(new URL('./a04-replay.browser.js', import.meta.url), 'utf8');
const id = '10000000-0000-4000-8000-000000000001';
const requestId = '10000000-0000-4000-8000-000000000002';
const data = { registration: 'E3-VEH-A04', make: 'Renault', model: 'Clio', year: '2021', mileage: '31000',
  category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
const rawBody = JSON.stringify({ action: 'create', requestId, data });
function fixture() {
  const storage = new Map();
  const context = vm.createContext({ URL, console: { info() {} },
    location: { origin: 'https://dev.smartrentsign.com', pathname: '/fr/app/vehicles/new', href: 'https://dev.smartrentsign.com/fr/app/vehicles/new' },
    sessionStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
  });
  context.window = context;
  return { storage, context };
}
const response = body => ({ status: 200, json: async () => body, clone: () => response(body) });

test('capture persists the untouched body before sending and prevents a second create', async () => {
  const { context, storage } = fixture();
  let sends = 0;
  context.fetch = async (_url, init) => {
    sends++;
    assert.equal(JSON.parse(storage.get('e3-a04-create')).rawBody, rawBody);
    assert.equal(init.body, rawBody);
    return response({ ok: true, id, version: 1 });
  };
  assert.equal(vm.runInContext(captureScript, context).status, 'A04_CAPTURE_ARMED_NO_REQUEST');
  assert.equal(sends, 0);
  await context.fetch('/fr/app/vehicle-action', { method: 'POST', body: rawBody });
  assert.equal(JSON.parse(storage.get('e3-a04-create')).id, id);
  await assert.rejects(context.fetch('/fr/app/vehicle-action', { method: 'POST', body: rawBody }));
  assert.equal(sends, 1);
});

test('capture refuses a different fixture without a network send', async () => {
  const { context } = fixture();
  context.fetch = async () => { throw new Error('MUST_NOT_SEND'); };
  vm.runInContext(captureScript, context);
  await assert.rejects(context.fetch('/fr/app/vehicle-action', { method: 'POST',
    body: JSON.stringify({ action: 'create', requestId, data: { ...data, registration: 'E3-VEH-A01' } }) }),
    /A04_CAPTURE_BLOCKED_SCOPE_OR_REPEAT/);
});

test('replay sends byte-identical body once, reads local v1 first and never retries an ambiguous response', async () => {
  const { context, storage } = fixture();
  context.location.pathname = '/fr/app/vehicles';
  storage.set('e3-a04-create', JSON.stringify({ rawBody, requestId, sent: true, httpStatus: 200, ok: true, id, version: 1 }));
  let creates = 0;
  context.fetch = async (_url, init) => {
    if (JSON.parse(init.body).action === 'detail') return response({ ok: true, vehicle: { id, version: 1, ...data } });
    creates++;
    assert.equal(init.body, rawBody);
    assert.equal(storage.get('e3-a04-replay-sent'), '1');
    throw new Error('SYNTHETIC_LOST_RESPONSE');
  };
  const run = () => vm.runInContext('(async () => { return ' + replayScript + ' })()', context);
  assert.equal((await run()).status, 'A04_REPLAY_STOP_NO_RETRY');
  assert.equal((await run()).status, 'A04_REPLAY_BLOCKED_NO_REQUEST');
  assert.equal(creates, 1);
});
