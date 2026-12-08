import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
import { parse } from 'pgsql-parser';

it('A04 final-state SQL accepts only the scoped active v2 winner and detects stale overwrite, extra revision and other-field changes', async () => {
  const sql = readFileSync(new URL('../../../../supabase/verification/stage-e-vehicle-a04-concurrency-postcheck.readonly.sql', import.meta.url), 'utf8');
  expect(JSON.stringify(await parse(sql))).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|intoClause)"/);
  expect(sql).toContain('REPEATABLE READ READ ONLY'); expect(sql.trimEnd()).toMatch(/ROLLBACK;$/);
  const db = new PGlite();
  const agency = '10000000-0000-4000-8000-000000000001';
  const id = '10000000-0000-4000-8000-000000000002';
  const key = '10000000-0000-4000-8000-000000000003';
  try {
    await db.exec(`CREATE SCHEMA tenancy;
      CREATE TABLE tenancy.agencies(id uuid PRIMARY KEY,name text,state text,created_by_user_id uuid);
      CREATE TABLE tenancy.vehicles(id uuid PRIMARY KEY,agency_id uuid,state text,version integer,
        creation_key uuid,created_by_user_id uuid,registration_key text,registration text,make text,model text,
        model_year integer,mileage integer,category text,fuel_type text,transmission text,rental_status text,
        UNIQUE(agency_id,registration_key),UNIQUE(agency_id,creation_key));
      INSERT INTO tenancy.agencies VALUES('${agency}','ContratPro E2 TEST 01','active','${agency}');
      INSERT INTO tenancy.vehicles VALUES('${id}','${agency}','active',1,'${key}','${agency}',
        'E3-VEH-A04','E3-VEH-A04','renault','clio',2021,31000,'economy','diesel','manual','available');`);
    type Evidence = { passed: boolean; checks: Record<string, boolean> };
    const check = async () => (await db.exec(sql)).find(r => r.rows.length)?.rows[0]?.e3_vehicle_a04_concurrency_postcheck as Evidence;
    expect((await check()).passed).toBe(false);
    await db.exec('UPDATE tenancy.vehicles SET version=2,mileage=31010');
    const good = await check(); expect(good.passed).toBe(true); expect(Object.keys(good.checks)).toHaveLength(11);
    expect(JSON.stringify(good)).not.toContain(id); expect(JSON.stringify(good)).not.toContain(key);
    for (const change of ['mileage=31020', 'mileage=31030', 'version=3', "model='Clio'", "make='Renault'",
      "category='compact'", "fuel_type='petrol'", "transmission='automatic'", "rental_status='maintenance'",
      "state='archived'", 'creation_key=NULL', `created_by_user_id='${id}'`]) {
      await db.exec('UPDATE tenancy.vehicles SET ' + change);
      expect((await check()).passed).toBe(false);
      await db.exec(`UPDATE tenancy.vehicles SET version=2,mileage=31010,make='renault',model='clio',category='economy',
        fuel_type='diesel',transmission='manual',rental_status='available',state='active',creation_key='${key}',created_by_user_id='${agency}'`);
    }
    await db.exec(`INSERT INTO tenancy.agencies VALUES('${id}','ContratPro E2 TEST 01','active','${agency}')`);
    expect(await check()).toMatchObject({ passed: false, checks: { unique_active_agency: false } });
  } finally { await db.close(); }
}, 120_000);
