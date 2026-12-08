import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('./start-recovery.ps1', import.meta.url));
const run = args => spawnSync('pwsh.exe', ['-NoProfile', ...args], {
  encoding: 'utf8', timeout: 15000, windowsHide: true,
});

test('the cutover PowerShell parses without executing any launch or private read', () => {
  const result = run(['-Command',
    "$tokens=$null; $errors=$null; [void][System.Management.Automation.Language.Parser]::ParseFile('" +
    entry.replaceAll("'", "''") + "',[ref]$tokens,[ref]$errors); if($errors.Count){exit 1}",
  ]);
  assert.equal(result.status, 0, result.stderr);
});

test('concurrency cutover rejects mixed modes before reading the private runtime', () => {
  const result = run(['-File', entry, '-ExpectedBuildId', 'AHJTM3A3g8jTU7jaMXIB1',
    '-E3Concurrency', '-RollbackE3Concurrency']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Modes incompatibles/);
});

test('concurrency rollback accepts only the preserved lists build binding', () => {
  const result = run(['-File', entry, '-ExpectedBuildId', '23rFb1lDeC3v2QTqeJgIx',
    '-RollbackE3Concurrency']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Build de retour concurrence E3 inattendu/);
});
