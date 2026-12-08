import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

test('existing-capture operator checks all three bound hashes without clipboard writes or requests', () => {
  const result = spawnSync('pwsh.exe', ['-NoProfile', '-File', fileURLToPath(new URL('./a04-case-operator.ps1', import.meta.url)), '-Action', 'Check'], {
    encoding: 'utf8', timeout: 15000, windowsHide: true,
  });
  assert.equal(result.status, 0, result.error?.code ?? result.stderr);
  assert.equal(result.stdout.trim(), 'A04_CASE_FILES_SHA256_VERIFIED_NO_REQUEST');
});
