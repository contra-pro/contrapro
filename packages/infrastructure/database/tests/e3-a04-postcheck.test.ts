import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
import { parse } from 'pgsql-parser';

it('A04 read-only check binds the exact original ID/key and refuses altered, archived or duplicate agency fixtures', async () => {
  const source = readFileSync(new URL('../../../../supabase/verification/stage-e-vehicle-a04-postcheck.readonly.sql', import.meta.url), 'utf8');
  const id = '10000000-0000-4000-8000-000000000001';
  const key = '10000000-0000-4000-8000-000000000002';
  const other = '10000000-0000-4000-8000-000000000003';
  const sql = source.replace('__A04_ID__', id).replace('__A04_KEY__', key);
  expect(JSON.stringify(await parse(sql))).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|intoClause)"/);
  const db = new PGlite();
  try {
    await db.exec(`CREATE SCHEMA tenancy;
      CREATE TABLE tenancy.agencies(id uuid PRIMARY KEY,name text,state text,created_by_user_id uuid);
      CREATE TABLE tenancy.vehicles(id uuid PRIMARY KEY,agency_id uuid,state text,version integer,
        creation_key uuid,created_by_user_id uuid,registration_key text,registration text,make text,model text,
        model_year integer,mileage integer,category text,fuel_type text,transmission text,rental_status text,
        UNIQUE(agency_id,registration_key),UNIQUE(agency_id,creation_key));
      INSERT INTO tenancy.agencies VALUES('${other}','ContratPro E2 TEST 01','active','${other}');
      INSERT INTO tenancy.vehicles VALUES('${id}','${other}','active',1,'${key}','${other}',
        'E3-VEH-A04','E3-VEH-A04','Renault','Clio',2021,31000,'economy','diesel','manual','available');`);
    const check = async (query = sql) => (await db.exec(query)).find(r => r.rows.length)?.rows[0]?.e3_vehicle_a04_postcheck;
    expect(await check()).toMatchObject({ passed: true, observed_version: 1, matching_creation_key_count: 1 });
    expect(await check(source.replace('__A04_ID__', other).replace('__A04_KEY__', key))).toMatchObject({ passed: false });
    expect(await check(source.replace('__A04_ID__', id).replace('__A04_KEY__', other))).toMatchObject({ passed: false });
    await db.exec("UPDATE tenancy.vehicles SET model='clio'");
    expect(await check()).toMatchObject({ passed: false, checks: { fixture_fields_match: false } });
    await db.exec("UPDATE tenancy.vehicles SET model='Clio',state='archived'");
    expect(await check()).toMatchObject({ passed: false, matching_vehicle_count: 1, matching_archived_count: 1 });
    await db.exec(`UPDATE tenancy.vehicles SET state='active'; INSERT INTO tenancy.agencies VALUES('${id}','ContratPro E2 TEST 01','active','${other}')`);
    expect(await check()).toMatchObject({ passed: false, checks: { unique_active_agency: false } });
  } finally { await db.close(); }
}, 120_000);
