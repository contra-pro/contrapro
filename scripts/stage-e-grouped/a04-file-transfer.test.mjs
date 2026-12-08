import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import test from 'node:test';

// Explicitly synthetic IDs only. Never load real browser state or clipboard data.
const id = '10000000-0000-4000-8000-000000000001';
const requestId = '10000000-0000-4000-8000-000000000002';
const repo = fileURLToPath(new URL('../../', import.meta.url));
const tool = fileURLToPath(new URL('./a04-postcheck-from-file.ps1', import.meta.url));
const exporter = readFileSync(new URL('./a04-binding-download.browser.js', import.meta.url), 'utf8');
const hash = bytes => createHash('sha256').update(bytes).digest('hex').toUpperCase();
const data = { registration: 'E3-VEH-A04', make: 'renault', model: 'clio', year: '2021', mileage: '31000',
  category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
function browserFixture() {
  const rawBody = JSON.stringify({ action: 'create', requestId, data });
  const sourceSnapshot = JSON.stringify({ rawBody, requestId });
  const capture = { format: 1, stage: 'A04_CASE_CREATE_CONFIRMED', sent: true, durable: true,
    replaySent: true, httpStatus: 200, ok: true, version: 1, id, requestId, rawBody, sourceSnapshot };
  const storage = new Map([['e3-a04-v2', sourceSnapshot], ['e3-a04-case-resume', JSON.stringify(capture)]]);
  const downloads = [];
  let blob;
  const context = vm.createContext({ TextEncoder, Uint8Array, Blob, crypto: webcrypto,
    location: { origin: 'https://dev.smartrentsign.com', pathname: '/fr/app/vehicles' },
    sessionStorage: { getItem: key => storage.get(key) ?? null, setItem: () => { throw Error('MUST_NOT_WRITE'); } },
    URL: { createObjectURL: value => { blob = value; return 'blob:synthetic-binding'; }, revokeObjectURL() {} },
    document: { createElement: () => ({ remove() {}, click() { downloads.push({ blob, name: this.download }); } }), body: { append() {} } },
    setTimeout: () => 0,
    fetch: () => { throw Error('MUST_NOT_REQUEST'); },
  });
  return { context, storage, capture, downloads,
    run: () => vm.runInContext('(async () => { return ' + exporter + ' })()', context) };
}
function workspace() {
  const root = mkdtempSync(join(tmpdir(), 'srs-a04-file-test-'));
  const input = join(root, 'srs-a04-binding.json');
  const output = join(root, 'SmartRentSign-A04-private');
  const run = (bytes, expected = hash(bytes), outputDirectory = output) => {
    writeFileSync(input, bytes);
    const result = spawnSync('pwsh.exe', ['-NoProfile', '-File', tool, '-BindingPath', input,
      '-ExpectedBindingSha256', expected, '-OutputDirectory', outputDirectory], {
      encoding: 'utf8', timeout: 20000, windowsHide: true,
    });
    for (const secret of [id, requestId]) assert.ok(!((result.stdout ?? '') + (result.stderr ?? '')).includes(secret), 'UUID leaked to process output');
    return result;
  };
  return { root, input, output, run, clean: () => {
    // Validate the absolute recursive cleanup target stays in the exact synthetic temp namespace.
    assert.equal(dirname(resolve(root)), resolve(tmpdir()));
    assert.ok(resolve(root).startsWith(join(resolve(tmpdir()), 'srs-a04-file-test-')));
    rmSync(root, { recursive: true, force: true });
  } };
}

test('browser exports only the private binding with its exact SHA, without requests or storage writes', async () => {
  const fixture = browserFixture(); const before = [...fixture.storage];
  const result = await fixture.run();
  assert.equal(result.status, 'A04_BINDING_DOWNLOAD_REQUESTED_NO_NETWORK');
  assert.equal(fixture.downloads.length, 1);
  const bytes = Buffer.from(await fixture.downloads[0].blob.arrayBuffer());
  assert.deepEqual(JSON.parse(bytes.toString('utf8')), { id, requestId });
  assert.equal(result.sha256, hash(bytes));
  assert.ok(!JSON.stringify(result).includes(id));
  assert.ok(!JSON.stringify(result).includes(requestId));
  assert.deepEqual([...fixture.storage], before);
});

test('browser refuses invalid UUIDs and mismatched original keys without a download', async () => {
  for (const change of [{ id: 'invalid' }, { id: id + '\n' }, { requestId: id }]) {
    const fixture = browserFixture();
    fixture.storage.set('e3-a04-case-resume', JSON.stringify({ ...fixture.capture, ...change }));
    assert.equal((await fixture.run()).status, 'A04_BINDING_EXPORT_CAPTURE_INVALID');
    assert.equal(fixture.downloads.length, 0);
  }
});

test('file transfer prepares the exact existing SQL repeatedly, outside Git and without clipboard input/output', async () => {
  const fixture = browserFixture(); await fixture.run();
  const bytes = Buffer.from(await fixture.downloads[0].blob.arrayBuffer());
  const area = workspace();
  try {
    const first = area.run(bytes);
    assert.equal(first.status, 0, first.error?.code ?? first.stderr);
    assert.match(first.stdout, /A04_PRIVATE_POSTCHECK_READY/);
    const sqlPath = join(area.output, 'a04-postcheck.private.sql');
    const expected = readFileSync(new URL('../../supabase/verification/stage-e-vehicle-a04-case-postcheck.readonly.sql', import.meta.url), 'utf8')
      .replace('__A04_ID__', id).replace('__A04_KEY__', requestId);
    assert.equal(readFileSync(sqlPath, 'utf8'), expected);
    const second = area.run(bytes);
    assert.equal(second.status, 0, second.stderr);
    assert.equal(readFileSync(sqlPath, 'utf8'), expected);
    assert.doesNotMatch(readFileSync(tool, 'utf8'), /Get-Clipboard|Set-Clipboard/);
    assert.equal(readFileSync(area.input, 'utf8'), bytes.toString('utf8'));
  } finally { area.clean(); }
});

test('file import refuses hash/schema/type/UUID errors without disclosing values or producing SQL', () => {
  const valid = Buffer.from(JSON.stringify({ id, requestId }));
  const variants = [
    [valid, '0'.repeat(64)],
    [Buffer.from(`{"id":"${id}",oops`)],
    [Buffer.from(JSON.stringify({ id, requestId: 42 }))],
    [Buffer.from(JSON.stringify({ id: id + ' ', requestId }))],
    [Buffer.from(JSON.stringify({ id: id + '\n', requestId }))],
    [Buffer.from(JSON.stringify({ id }))],
    [Buffer.from(`{"id":"${id}","id":"${id}","requestId":"${requestId}"}`)],
    [Buffer.from(JSON.stringify({ id, requestId, extra: true }))],
    [Buffer.from(JSON.stringify([{ id, requestId }]))],
    [Buffer.from([0xff, 0xfe])],
  ];
  for (const [bytes, expected] of variants) {
    const area = workspace();
    try {
      const result = area.run(bytes, expected);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /A04_(?:BINDING|PRIVATE_POSTCHECK)/);
      assert.equal(existsSync(join(area.output, 'a04-postcheck.private.sql')), false);
    } finally { area.clean(); }
  }
});

test('file preparation refuses a Git output path or overwriting different SQL', () => {
  const area = workspace(); const bytes = Buffer.from(JSON.stringify({ id, requestId }));
  try {
    const insideGit = area.run(bytes, hash(bytes), join(repo, '.verification', 'a04-private-forbidden'));
    assert.notEqual(insideGit.status, 0);
    assert.match(insideGit.stderr, /A04_PRIVATE_PATH_MUST_BE_OUTSIDE_REPOSITORY/);
    assert.equal(area.run(bytes).status, 0);
    const sqlPath = join(area.output, 'a04-postcheck.private.sql');
    writeFileSync(sqlPath, 'SYNTHETIC_OLDER_EVIDENCE');
    const conflict = area.run(bytes);
    assert.notEqual(conflict.status, 0);
    assert.match(conflict.stderr, /A04_PRIVATE_OUTPUT_ALREADY_EXISTS_DIFFERENT/);
    assert.equal(readFileSync(sqlPath, 'utf8'), 'SYNTHETIC_OLDER_EVIDENCE');
  } finally { area.clean(); }
});
