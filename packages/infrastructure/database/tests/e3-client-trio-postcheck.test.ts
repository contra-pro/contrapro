import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { parse } from "pgsql-parser";
import { expect, it } from "vitest";

const sql = readFileSync(new URL("../../../../supabase/verification/stage-e-trio-client-postcheck.readonly.sql", import.meta.url), "utf8");
const grouped = readFileSync(new URL("../../../../supabase/verification/stage-e-fixture-integrity-postcheck.readonly.sql", import.meta.url), "utf8");

it("reads a unique E2 trio, requires archive version two and rejects duplicate identities or missing receipts", async () => {
  for (const query of [sql, grouped]) {
    const ast = await parse(query);
    expect(JSON.stringify(ast)).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|AlterTableStmt|intoClause|lockingClause)"/);
    expect(query).toMatch(/BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;/);
    expect(query).toMatch(/ROLLBACK;\s*$/);
  }

  const db = new PGlite();
  try {
    await db.exec(`
      CREATE SCHEMA tenancy;
      CREATE SCHEMA app_private;
      CREATE SCHEMA supabase_migrations;
      CREATE TABLE supabase_migrations.schema_migrations(version text PRIMARY KEY);
      INSERT INTO supabase_migrations.schema_migrations VALUES ('20261206003200');
      CREATE TABLE tenancy.agencies(id int PRIMARY KEY, state text, name text, created_by_user_id int);
      CREATE TABLE tenancy.clients(id int PRIMARY KEY, agency_id int, state text, version int, created_by_user_id int,
        creation_key int, last_name text, phone text, notes text);
      CREATE TABLE app_private.client_creation_receipts(agency_id int, client_id int, creation_key int,
        creator_user_id int, format_version int, original_digest bytea, PRIMARY KEY(agency_id,client_id));
      CREATE TABLE tenancy.vehicles(id int PRIMARY KEY, agency_id int, state text, version int, created_by_user_id int,
        creation_key int, registration_key text, registration text, make text, model text, model_year int, mileage int,
        category text, fuel_type text, transmission text, rental_status text,
        UNIQUE (agency_id,registration_key), UNIQUE (agency_id,creation_key));
      INSERT INTO tenancy.agencies VALUES (1,'active','ContratPro E2 TEST 01',10),(2,'active','Unrelated synthetic agency',20);
      INSERT INTO tenancy.clients VALUES
        (1,1,'active',2,10,101,'Acceptation E3 Client 01','+12025550123','SRS-E3-CLIENT-01'),
        (2,1,'active',1,10,102,'Acceptation E3 Conducteur 02','+12025550124','SRS-E3-DRIVER-02'),
        (3,1,'archived',2,10,103,'Acceptation E3 Archive 03','+12025550125','SRS-E3-ARCHIVE-03'),
        (4,2,'active',1,20,201,'Acceptation E3 Client 01','+12025550123','SRS-E3-CLIENT-01');
      INSERT INTO app_private.client_creation_receipts SELECT agency_id,id,creation_key,created_by_user_id,1,sha256('fixture'::bytea)
        FROM tenancy.clients;
      INSERT INTO tenancy.vehicles VALUES
        (11,1,'active',4,10,311,'E3-VEH-A01','E3-VEH-A01','Dacia','Sandero',2023,24010,'compact','petrol','manual','available'),
        (12,1,'archived',2,10,312,'E3-VEH-A02','E3-VEH-A02','Renault','clio',2021,36000,'economy','diesel','manual','maintenance'),
        (13,1,'active',1,10,313,'E3-VEH-A03','E3-VEH-A03','SYNTHETIC A03','TEST',2022,32000,'compact','petrol','manual','available'),
        (14,2,'active',1,20,314,'E3-VEH-A03','E3-VEH-A03','FOREIGN SYNTHETIC','TEST',2022,32000,'compact','petrol','manual','available');
    `);
    async function readback() {
      const result = (await db.exec(sql)).find(({ rows }) => rows.length)?.rows[0];
      return result?.e3_client_trio_postcheck as { passed: boolean; checks: Record<string, boolean> };
    }
    expect(await readback()).toMatchObject({ passed: true, status: "E3_CLIENT_TRIO_POSTCHECK_PASSED" });
    async function groupedReadback() {
      return (await db.exec(grouped)).find(({ rows }) => rows.length)?.rows[0]?.e3_fixture_integrity_postcheck;
    }
    expect(await groupedReadback()).toMatchObject({ passed: false, checks: { expected_clients_and_receipts: false } });
    await db.exec("UPDATE tenancy.clients SET version=3 WHERE id=1; UPDATE tenancy.clients SET version=2 WHERE id=2");
    const baseline = await groupedReadback();
    expect(baseline).toMatchObject({ passed: true, status: "E3_FIXTURE_INTEGRITY_POSTCHECK_PASSED", vehicles: [
      { fixture: "a01", observed_state: "active", observed_version: 4, candidates: 1 },
      { fixture: "a02", observed_state: "archived", observed_version: 2, candidates: 1 },
      { fixture: "a03", observed_state: "active", observed_version: 1, candidates: 1, expected_business_fields_bound: false },
    ] });
    expect(Object.keys(baseline.checks)).toHaveLength(12);
    expect(JSON.stringify(baseline)).not.toMatch(/FOREIGN SYNTHETIC|12025550123|311|SYNTHETIC A03/);
    await db.exec("UPDATE tenancy.vehicles SET state='active',model='Clio' WHERE id=12; DELETE FROM tenancy.vehicles WHERE id=13");
    expect(await groupedReadback()).toMatchObject({ passed: false, checks: { a02_archived_and_preserved: false, a03_creation_persisted: false }, vehicles: [
      { fixture: "a01", matches: true }, { fixture: "a02", matches: false }, { fixture: "a03", candidates: 0, matches: false },
    ] });
    await db.exec("UPDATE tenancy.clients SET version=3 WHERE id=3");
    expect(await readback()).toMatchObject({ passed: false, checks: { expected_fixtures_and_receipts: false } });
    await db.exec("UPDATE tenancy.clients SET version=2 WHERE id=3; UPDATE app_private.client_creation_receipts SET creator_user_id=20 WHERE client_id=3");
    expect(await readback()).toMatchObject({ passed: false, checks: { expected_fixtures_and_receipts: false } });
    expect(await groupedReadback()).toMatchObject({ passed: false, checks: { expected_clients_and_receipts: false } });
    await db.exec("UPDATE app_private.client_creation_receipts SET creator_user_id=10 WHERE client_id=3; UPDATE tenancy.clients SET phone='+12025550123' WHERE id=2");
    expect(await readback()).toMatchObject({ passed: false, checks: { expected_fixtures_and_receipts: false } });
  } finally {
    await db.close();
  }
}, 30_000);
