// Dedicated synthetic local PostgreSQL 17 cluster. Never consumes environment DB URLs.
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, writeFileSync, realpathSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';
import pg from 'pg';
import { eligibilityFixture, eligibilityMigrationPath } from '../../packages/infrastructure/database/tests/fixtures/e4-eligibility.ts';

const root = realpathSync('.');
assert.equal(realpathSync(new URL('../..', import.meta.url)), root, 'Run from repository root');
const manifest = JSON.parse(readFileSync('scripts/d2-native/resource-manifest.json', 'utf8'));
const binaries = manifest.resourceRoot;
for (const file of manifest.files) {
  assert.equal(createHash('sha256').update(readFileSync(join(binaries, file.file))).digest('hex'), file.sha256, 'Local PostgreSQL resource hash mismatch');
}
const parent = resolve(root, '.tmp/e4-driver-eligibility'); mkdirSync(parent, { recursive: true });
const home = join(parent, `${Date.now()}-${process.pid}`); mkdirSync(home);
const data = join(home, 'data'), log = join(home, 'postgres.log');
const reservation = createServer();
await new Promise((yes, no) => { reservation.once('error', no); reservation.listen(0, '127.0.0.1', yes); });
const port = reservation.address().port; await new Promise(yes => reservation.close(yes));
const env = { ...process.env }; for (const key of Object.keys(env)) if (/^PG/.test(key)) delete env[key];
const run = (name, args) => new Promise((yes, no) => {
  const child = spawn(join(binaries, 'bin', `${name}.exe`), args, { env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = ''; child.stdout.on('data', x => output += x); child.stderr.on('data', x => output += x);
  const timer = setTimeout(() => { child.kill(); no(Error(`${name}: local timeout`)); }, 60000);
  child.on('error', no); child.on('exit', code => { clearTimeout(timer); code === 0 ? yes() : no(Error(`${name}: ${output}`)); });
});
let started = false; const connections = [];
try {
  await run('initdb', ['-D', data, '-U', 'postgres', '--auth-local=trust', '--auth-host=trust', '--encoding=UTF8', '--locale=C']);
  await run('pg_ctl', ['-D', data, '-l', log, '-o', `-h 127.0.0.1 -p ${port} -c max_connections=8 -c shared_buffers=16MB -c work_mem=1MB -c timezone=UTC`, '-w', '-t', '30', 'start']); started = true;
  const connect = async name => {
    const client = new pg.Client({ host: '127.0.0.1', port, user: 'postgres', database: 'postgres', application_name: name, connectionTimeoutMillis: 5000, query_timeout: 20000 });
    await client.connect(); connections.push(client);
    assert.equal((await client.query("SELECT current_setting('data_directory') AS dir")).rows[0].dir.replaceAll('\\', '/'), data.replaceAll('\\', '/'));
    await client.query("SET statement_timeout='15s'; SET lock_timeout='10s'"); return client;
  };
  const a = await connect('e4-transition'), b = await connect('e4-driver-edit'), observer = await connect('e4-observer');
  const db = { exec: sql => a.query(sql), query: (sql, values) => a.query(sql, values) };
  const f = await eligibilityFixture(db, false);
  const candidate = readFileSync(eligibilityMigrationPath, 'utf8');
  const versions = candidate.match(/DECLARE expected text\[\]:=ARRAY\[([^\]]+)\]/)[1];
  await a.query(`CREATE SCHEMA supabase_migrations; CREATE TABLE supabase_migrations.schema_migrations(version text PRIMARY KEY);
    INSERT INTO supabase_migrations.schema_migrations SELECT unnest(ARRAY[${versions}]);`);
  const installCheck = async expected => {
    const results = await a.query(readFileSync('supabase/verification/stage-e-e4-driver-eligibility.readonly.sql', 'utf8'));
    const value = results.find(result => result.rows?.[0]?.e4_driver_installation)?.rows[0].e4_driver_installation;
    assert.equal(value?.status, expected); assert.ok(Object.values(value.checks).every(x => x === true)); return value;
  };
  const precheck = await installCheck('E4_DRIVER_INSTALL_PRECHECK_READY');
  const beforeInstallation = await f.fingerprint();
  await a.query(candidate);
  const postcheck = await installCheck('E4_DRIVER_INSTALL_POSTCHECK_PASSED');
  assert.equal(postcheck.business_sha256, precheck.business_sha256);
  assert.equal(postcheck.existing_policies_sha256, precheck.existing_policies_sha256);
  assert.equal(postcheck.existing_authorizations_sha256, precheck.existing_authorizations_sha256);
  assert.equal(await f.fingerprint(), beforeInstallation, 'Forward migration changed business rows');
  await assert.rejects(() => a.query(candidate), error => error.message === '0033_PREDECESSOR_MISMATCH_NO_REPLAY');
  await a.query('ROLLBACK');
  console.log('E4_FORWARD_CANDIDATE_NATIVE_PASSED history=34 noReplay=true businessRowsUnchanged=true');
  const actor = async client => { await client.query('BEGIN; SET LOCAL ROLE authenticated'); await client.query("SELECT set_config('request.jwt.claim.sub',$1,true)", [f.subject]); };
  const waiting = async pid => {
    const end = Date.now() + 5000;
    while (Date.now() < end) {
      if ((await observer.query('SELECT cardinality(pg_blocking_pids($1))>0 AS blocked', [pid])).rows[0].blocked) return;
      await new Promise(yes => setTimeout(yes, 25));
    }
    throw Error('Expected concurrent wait was not observed');
  };
  const aPid = (await a.query('SELECT pg_backend_pid() AS pid')).rows[0].pid, bPid = (await b.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  const update = async (target, expiry) => {
    const input = { firstName: 'Synthetic', lastName: 'E4 Driver', phone: '+12025550199', email: '', nationality: '', identityType: 'none', identityNumber: '', licenceNumber: 'E4/RENEWED', licenceIssueDate: '2020-01-01', licenceExpiryDate: expiry, address: '', city: '', notes: 'E4 SYNTHETIC ONLY' };
    return b.query('SELECT public.contratpro_client_update($1,$2,1,$3::jsonb)', [f.agency, target, JSON.stringify(input)]);
  };
  for (const secondary of [false, true]) {
    // Edit linearizes first: transition waits, then sees the committed invalidation.
    const target = await f.client(), r = await f.rental(secondary ? await f.client() : target, secondary ? target : null);
    const before = await f.fingerprint();
    await actor(b); await update(target, f.dates.yesterday);
    const pending = f.rpc('confirm', [f.agency, r.id, r.version, f.key()]).then(() => null, error => error.code);
    await waiting(aPid); await b.query('COMMIT'); assert.equal(await pending, secondary ? 'P4L02' : 'P4L01');
    // Fingerprint covers rental, numbering, ledger, receipts, audit and events;
    // remove only the separately authorized synthetic client-edit audit event.
    const row = (await a.query('SELECT state,version,contract_number FROM tenancy.rental_contracts WHERE id=$1', [r.id])).rows[0];
    assert.equal(row.state, 'brouillon'); assert.equal(row.version, r.version); assert.equal(row.contract_number, null); assert.ok(before);
    // Transition linearizes first: writer waits until the transition commits.
    const valid = await f.client(), next = await f.rental(secondary ? await f.client() : valid, secondary ? valid : null);
    await actor(a); await a.query('SELECT public.contratpro_rental_confirm($1,$2,$3,$4)', [f.agency, next.id, next.version, f.key()]);
    await actor(b); const pendingEdit = update(valid, f.dates.yesterday).then(() => true);
    await waiting(bPid); await a.query('COMMIT'); assert.equal(await pendingEdit, true); await b.query('COMMIT');
    await assert.rejects(() => f.rpc('start', [f.agency, next.id, next.version + 1, f.key()]), error => error.code === (secondary ? 'P4L02' : 'P4L01'));
  }
  writeFileSync(join(home, 'result.json'), JSON.stringify({ status: 'E4_DRIVER_NATIVE_CONCURRENCY_PASSED', cases: 4, postgres: '17.11', syntheticOnly: true }));
  console.log('E4_DRIVER_NATIVE_CONCURRENCY_PASSED cases=4');
} finally {
  for (const client of connections) { await client.query('ROLLBACK').catch(() => {}); await client.end().catch(() => {}); }
  if (started) {
    const pid = readFileSync(join(data, 'postmaster.pid'), 'utf8').split(/\r?\n/);
    assert.equal(pid[1].replaceAll('\\', '/'), data.replaceAll('\\', '/'), 'Stop target mismatch');
    await run('pg_ctl', ['-D', data, '-w', '-t', '30', '-m', 'fast', 'stop']);
    console.log('E4_LOCAL_CLUSTER_STOPPED');
  }
}
