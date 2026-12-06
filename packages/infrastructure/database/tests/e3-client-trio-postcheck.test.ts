import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { parse } from "pgsql-parser";
import { expect, it } from "vitest";

const sql = readFileSync(new URL("../../../../supabase/verification/stage-e-trio-client-postcheck.readonly.sql", import.meta.url), "utf8");

it("reads a unique E2 trio, requires archive version two and rejects duplicate identities or missing receipts", async () => {
  const ast = await parse(sql);
  expect(JSON.stringify(ast)).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CreateStmt|AlterTableStmt|intoClause|lockingClause)"/);
  expect(sql).toMatch(/BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;/);
  expect(sql).toMatch(/ROLLBACK;\s*$/);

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
      INSERT INTO tenancy.agencies VALUES (1,'active','ContratPro E2 TEST 01',10),(2,'active','Unrelated synthetic agency',20);
      INSERT INTO tenancy.clients VALUES
        (1,1,'active',2,10,101,'Acceptation E3 Client 01','+12025550123','SRS-E3-CLIENT-01'),
        (2,1,'active',1,10,102,'Acceptation E3 Conducteur 02','+12025550124','SRS-E3-DRIVER-02'),
        (3,1,'archived',2,10,103,'Acceptation E3 Archive 03','+12025550125','SRS-E3-ARCHIVE-03'),
        (4,2,'active',1,20,201,'Acceptation E3 Client 01','+12025550123','SRS-E3-CLIENT-01');
      INSERT INTO app_private.client_creation_receipts SELECT agency_id,id,creation_key,created_by_user_id,1,sha256('fixture'::bytea)
        FROM tenancy.clients;
    `);
    async function readback() {
      const result = (await db.exec(sql)).find(({ rows }) => rows.length)?.rows[0];
      return result?.e3_client_trio_postcheck as { passed: boolean; checks: Record<string, boolean> };
    }
    expect(await readback()).toMatchObject({ passed: true, status: "E3_CLIENT_TRIO_POSTCHECK_PASSED" });
    await db.exec("UPDATE tenancy.clients SET version=3 WHERE id=3");
    expect(await readback()).toMatchObject({ passed: false, checks: { expected_fixtures_and_receipts: false } });
    await db.exec("UPDATE tenancy.clients SET version=2 WHERE id=3; UPDATE app_private.client_creation_receipts SET creator_user_id=20 WHERE client_id=3");
    expect(await readback()).toMatchObject({ passed: false, checks: { expected_fixtures_and_receipts: false } });
    await db.exec("UPDATE app_private.client_creation_receipts SET creator_user_id=10 WHERE client_id=3; UPDATE tenancy.clients SET phone='+12025550123' WHERE id=2");
    expect(await readback()).toMatchObject({ passed: false, checks: { expected_fixtures_and_receipts: false } });
  } finally {
    await db.close();
  }
}, 30_000);
