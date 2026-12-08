import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
import { parse } from 'pgsql-parser';

it('the actual SQL normalizer preserves make/model case and the exact-case postcheck retains all eleven controls', async () => {
  const source = readFileSync(new URL('../../../../supabase/verification/stage-e-vehicle-a04-case-postcheck.readonly.sql', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../../../../supabase/migration-drafts/20261122001400_vehicle_module.sql', import.meta.url), 'utf8');
  const normalizer = migration.match(/CREATE FUNCTION app_private\.normalize_vehicle\(p jsonb\)[\s\S]*?\n\$f\$;/)?.[0];
  expect(normalizer).toBeTruthy();
  const id = '10000000-0000-4000-8000-000000000001';
  const key = '10000000-0000-4000-8000-000000000002';
  const other = '10000000-0000-4000-8000-000000000003';
  const sql = source.replace('__A04_ID__', id).replace('__A04_KEY__', key);
  expect(JSON.stringify(await parse(sql))).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|intoClause)"/);
  const db = new PGlite();
  try {
    await db.exec(`CREATE SCHEMA app_private; ${normalizer}`);
    for (const [make, model] of [['renault', 'clio'], ['Renault', 'Clio']]) {
      const result = await db.query<{ value: object }>('SELECT app_private.normalize_vehicle($1::jsonb) AS value',
        [JSON.stringify({ registration: 'E3-VEH-A04', make, model, year: '2021', mileage: '31000',
          category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' })]);
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0]!.value).toMatchObject({ make, model });
    }
    await db.exec(`CREATE SCHEMA tenancy;
      CREATE TABLE tenancy.agencies(id uuid PRIMARY KEY,name text,state text,created_by_user_id uuid);
      CREATE TABLE tenancy.vehicles(id uuid PRIMARY KEY,agency_id uuid,state text,version integer,
        creation_key uuid,created_by_user_id uuid,registration_key text,registration text,make text,model text,
        model_year integer,mileage integer,category text,fuel_type text,transmission text,rental_status text,
        UNIQUE(agency_id,registration_key),UNIQUE(agency_id,creation_key));
      INSERT INTO tenancy.agencies VALUES('${other}','ContratPro E2 TEST 01','active','${other}');
      INSERT INTO tenancy.vehicles VALUES('${id}','${other}','active',1,'${key}','${other}',
        'E3-VEH-A04','E3-VEH-A04','renault','clio',2021,31000,'economy','diesel','manual','available');`);
    type Evidence = { passed: boolean; checks: Record<string, boolean> };
    const check = async (query = sql) => (await db.exec(query)).find(r => r.rows.length)?.rows[0]?.e3_vehicle_a04_case_postcheck as Evidence;
    const good = await check();
    expect(good.passed).toBe(true);
    expect(Object.keys(good.checks)).toHaveLength(11);
    expect(Object.values(good.checks).every(value => value === true)).toBe(true);
    expect(await check(source.replace('__A04_ID__', other).replace('__A04_KEY__', key))).toMatchObject({ passed: false });
    expect(await check(source.replace('__A04_ID__', id).replace('__A04_KEY__', other))).toMatchObject({ passed: false });
    for (const change of ["make='Renault'", "model='Clio'", 'version=2', 'mileage=31001', "rental_status='maintenance'", "state='archived'", `created_by_user_id='${id}'`]) {
      await db.exec('UPDATE tenancy.vehicles SET ' + change);
      expect((await check()).passed).toBe(false);
      await db.exec(`UPDATE tenancy.vehicles SET make='renault',model='clio',version=1,mileage=31000,rental_status='available',state='active',created_by_user_id='${other}'`);
    }
    await db.exec(`INSERT INTO tenancy.agencies VALUES('${id}','ContratPro E2 TEST 01','active','${other}')`);
    expect(await check()).toMatchObject({ passed: false, checks: { unique_active_agency: false } });
  } finally { await db.close(); }
}, 120_000);
