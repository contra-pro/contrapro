import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const script = readFileSync(new URL('./a04-incident-recover.browser.js', import.meta.url), 'utf8');
const captureScript = readFileSync(new URL('./a04-capture.browser.js', import.meta.url), 'utf8');
test('capture arm status does not verify that a non-writable fetch was actually replaced', () => {
  const context = vm.createContext({ URL, location: { origin: 'https://dev.smartrentsign.com', pathname: '/fr/app/vehicles/new' },
    sessionStorage: { getItem: () => null } });
  context.window = context;
  const original = () => {};
  Object.defineProperty(context, 'fetch', { value: original, writable: false, configurable: false });
  assert.equal(vm.runInContext(captureScript, context).status, 'A04_CAPTURE_ARMED_NO_REQUEST');
  assert.equal(context.fetch, original);
});
test('original mounted React state can be inspected without any request, storage write or new key', () => {
  const requestId = '10000000-0000-4000-8000-000000000002';
  const review = { registration: 'E3-VEH-A04', make: 'Renault', model: 'clio', year: '2021', mileage: '31000' };
  const attrs = { category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
  let hooks = null;
  for (const value of [attrs, requestId, null, 'uncertain', false, { review }]) {
    hooks = { memoizedState: value, next: hooks };
  }
  const fiber = { memoizedProps: { persistence: { permissions: { create: true }, requestId } }, memoizedState: hooks, return: null };
  const root = { child: fiber, stateNode: { current: null } };
  root.stateNode.current = root;
  fiber.return = root;
  const context = vm.createContext({ location: { origin: 'https://dev.smartrentsign.com', pathname: '/fr/app/vehicles/new' },
    sessionStorage: { getItem: () => null, setItem: () => { throw new Error('MUST_NOT_WRITE'); } },
    document: { querySelectorAll: () => [{ '__reactFiber$fixture': fiber }] },
    fetch: () => { throw new Error('MUST_NOT_SEND'); },
  });
  context.window = context;
  const result = vm.runInContext(script, context);
  assert.equal(result.status, 'A04_CURRENT_MEMORY_RECOVERED_NOT_CAPTURED');
  assert.deepEqual([...result.mismatchedFields], ['model']);
  assert.equal(context.e3A04Recovered.body.requestId, requestId);
  assert.equal(context.e3A04Recovered.provenance, 'CURRENT_REACT_MEMORY_RECONSTRUCTION_NOT_CAPTURE');
  assert.equal(context.e3A04Recovered.body.data.model, 'clio');
});
test('memory recovery fails closed when the original component is no longer present', () => {
  const context = vm.createContext({ location: { origin: 'https://dev.smartrentsign.com', pathname: '/fr/app/vehicles/new' },
    sessionStorage: { getItem: () => null }, document: { querySelectorAll: () => [] } });
  context.window = context;
  assert.equal(vm.runInContext(script, context).status, 'A04_ORIGINAL_MEMORY_UNAVAILABLE');
});
