import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
import { parse } from 'pgsql-parser';

it('A04 incident diagnostic distinguishes absent, active, archived and ambiguous scopes without exposing keys', async () => {
  const sql = readFileSync(new URL('../../../../supabase/verification/stage-e-vehicle-a04-incident.readonly.sql', import.meta.url), 'utf8');
  expect(JSON.stringify(await parse(sql))).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|intoClause)"/);
  const db = new PGlite();
  try {
    await db.exec(`CREATE SCHEMA tenancy;
      CREATE TABLE tenancy.agencies(id uuid PRIMARY KEY,name text,state text,created_by_user_id uuid);
      CREATE TABLE tenancy.vehicles(id uuid PRIMARY KEY,agency_id uuid,state text,version integer,
        created_at timestamptz,updated_at timestamptz,creation_key uuid,created_by_user_id uuid,
        registration_key text,registration text,make text,model text,model_year integer,mileage integer,
        category text,fuel_type text,transmission text,rental_status text);
      INSERT INTO tenancy.agencies VALUES('10000000-0000-4000-8000-000000000001','ContratPro E2 TEST 01','active',
        '10000000-0000-4000-8000-000000000001');`);
    const check = async () => (await db.exec(sql)).find(r => r.rows.length)?.rows[0]?.e3_vehicle_a04_incident;
    expect(await check()).toMatchObject({ status: 'E3_A04_NOT_PERSISTED_ALL_STATES', unique_active_agency: true, matching_vehicle_count: 0 });
    await db.exec(`INSERT INTO tenancy.vehicles VALUES('10000000-0000-4000-8000-000000000002',
      '10000000-0000-4000-8000-000000000001','active',1,now(),now(),
      '10000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001',
      'E3-VEH-A04','E3-VEH-A04','Renault','Clio',2021,31000,'economy','diesel','manual','available');`);
    const active = await check();
    expect(active).toMatchObject({ status: 'E3_A04_FOUND_RECONCILE_NO_REPLAY', matching_active_count: 1, mismatched_fields: [] });
    expect(JSON.stringify(active)).not.toContain('10000000-');
    await db.exec("UPDATE tenancy.vehicles SET state='archived',model='clio'");
    expect(await check()).toMatchObject({ status: 'E3_A04_FOUND_RECONCILE_NO_REPLAY', matching_archived_count: 1, mismatched_fields: ['model'] });
    await db.exec(`INSERT INTO tenancy.agencies VALUES('10000000-0000-4000-8000-000000000004','ContratPro E2 TEST 01','active',
      '10000000-0000-4000-8000-000000000001')`);
    expect(await check()).toMatchObject({ status: 'E3_A04_INCIDENT_SCOPE_UNVERIFIED', unique_active_agency: false });
  } finally { await db.close(); }
}, 120_000);
