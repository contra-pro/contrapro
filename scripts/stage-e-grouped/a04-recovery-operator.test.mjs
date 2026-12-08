import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const entry = fileURLToPath(new URL('./a04-recovery-operator.ps1', import.meta.url));
test('the operator Check verifies all three files without clipboard operations or requests', () => {
  const result = spawnSync('pwsh.exe', ['-NoProfile', '-File', entry, '-Action', 'Check'], {
    encoding: 'utf8', timeout: 15000, windowsHide: true,
  });
  assert.equal(result.status, 0, result.error?.code ?? result.stderr);
  assert.equal(result.stdout.trim(), 'A04_V2_OPERATOR_FILES_SHA256_VERIFIED_NO_REQUEST');
});
const script = readFileSync(new URL('./a04-capture-v2.browser.js', import.meta.url), 'utf8');
function env() {
  const context = vm.createContext({ URL, Response, document: {}, console: { info() {} },
    fetch: () => { throw Error('NO_NETWORK_ALLOWED'); }, sessionStorage: { getItem: () => null },
    location: { origin: 'https://dev.smartrentsign.com', pathname: '/fr/app/vehicles/new' } });
  context.window = context;
  return context;
}
test('arming refuses a non-writable fetch explicitly rather than claiming to be armed', () => {
  const context = env();
  const original = context.fetch;
  Object.defineProperty(context, 'fetch', { value: original, writable: false, configurable: false });
  assert.equal(vm.runInContext(script, context).status, 'A04_V2_FETCH_INSTALL_FAILED_NO_SEND');
  assert.equal(context.fetch, original);
});
test('arming refuses the old capture context and leaves its fetch untouched', () => {
  const context = env(); context.e3A04CaptureInstalled = true;
  const original = context.fetch;
  assert.equal(vm.runInContext(script, context).status, 'A04_V2_ARM_BLOCKED_EXISTING_CONTEXT');
  assert.equal(context.fetch, original);
});
test('arming diagnoses an unreadable storage area without throwing into the form', () => {
  const context = env(); context.sessionStorage.getItem = () => { throw Error('SYNTHETIC_STORAGE_SECURITY_ERROR'); };
  assert.equal(vm.runInContext(script, context).status, 'A04_V2_ARM_FAILED_NO_REQUEST');
});
