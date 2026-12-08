import { readFileSync } from "node:fs";
import { loadSupabaseFoundation } from "./fixtures/supabase-foundation";
import { PGlite } from "@electric-sql/pglite";
import { parse } from "pgsql-parser";
import { expect, it } from "vitest";

it("preserves receipt migration ACLs and verifies the D04 postcheck against a real creation and replay", async () => {
  // In-memory PostgreSQL only: no network, credentials or Supabase connection.
  const db = new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE ROLE authenticator;
      CREATE ROLE unexpected_default_grantee;
      CREATE ROLE contratpro_migration_owner NOINHERIT;
      CREATE ROLE contratpro_runtime NOINHERIT; CREATE ROLE contratpro_platform_runtime NOINHERIT;
      CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$
        SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT 'authenticated'::text $$;
      CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
      GRANT USAGE ON SCHEMA auth TO PUBLIC;`);
    await loadSupabaseFoundation(db);
    await db.exec(`ALTER DEFAULT PRIVILEGES IN SCHEMA app_private GRANT ALL ON TABLES TO authenticator,unexpected_default_grantee WITH GRANT OPTION;
      ALTER DEFAULT PRIVILEGES IN SCHEMA app_private GRANT EXECUTE ON FUNCTIONS TO authenticator,unexpected_default_grantee WITH GRANT OPTION;`);
    const sql = readFileSync(new URL("../../../../supabase/migration-drafts/20261118000900_client_creation_idempotency.sql", import.meta.url), "utf8");
    await db.exec(`BEGIN; ${sql} COMMIT;`);
    const acl = await db.query<{ name: string; grantee: string; privilege_type: string; is_grantable: boolean }>(`
      SELECT p.proname AS name,pg_get_userbyid(a.grantee) AS grantee,a.privilege_type,a.is_grantable
      FROM pg_proc p,LATERAL aclexplode(p.proacl) a
      WHERE p.oid IN ('app_private.capture_client_creation()'::regprocedure,'app_private.match_client_creation(uuid,uuid,jsonb)'::regprocedure)
      AND a.grantee<>p.proowner`);
    expect(acl.rows).toEqual([{ name: "match_client_creation", grantee: "authenticated", privilege_type: "EXECUTE", is_grantable: false }]);

    const postcheck = readFileSync(new URL("../../../../supabase/verification/stage-e-d04-postcheck.readonly.sql", import.meta.url), "utf8");
    const diagnostic = readFileSync(new URL("../../../../supabase/verification/stage-e-d04-fields-diagnostic.readonly.sql", import.meta.url), "utf8");
    const privateMarker = "SELECT false AS include_private_replay";
    expect(postcheck.split(privateMarker)).toHaveLength(2);
    expect(diagnostic.split(privateMarker)).toHaveLength(2);
    const privatePostcheck = postcheck.replace(privateMarker, "SELECT true AS include_private_replay");
    const privateDiagnostic = diagnostic.replace(privateMarker, "SELECT true AS include_private_replay");
    for (const query of [postcheck, privatePostcheck, diagnostic, privateDiagnostic]) {
      expect(JSON.stringify(await parse(query))).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|AlterTableStmt|intoClause|lockingClause)"/);
      expect(query).toContain("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;");
      expect(query).toMatch(/ROLLBACK;\s*$/);
    }

    const agency = "10000000-0000-4000-8000-000000000001";
    const otherAgency = "10000000-0000-4000-8000-000000000002";
    const founder = "20000000-0000-4000-8000-000000000001";
    const auth = "30000000-0000-4000-8000-000000000001";
    const key = "40000000-0000-4000-8000-000000000001";
    await db.exec(`INSERT INTO auth.users(id) VALUES ('${auth}');
      INSERT INTO identity.users(id,state) VALUES ('${founder}','active');
      INSERT INTO identity.supabase_users(supabase_user_id,user_id) VALUES ('${auth}','${founder}');
      INSERT INTO tenancy.agencies(id,name,state,created_by_user_id,creation_key) VALUES
        ('${agency}','ContratPro E2 TEST 01','active','${founder}',gen_random_uuid()),
        ('${otherAgency}','Other synthetic agency','active','${founder}',gen_random_uuid());
      INSERT INTO tenancy.memberships(agency_id,user_id,state) SELECT id,'${founder}','active' FROM tenancy.agencies;
      INSERT INTO tenancy.roles(agency_id,key,name) SELECT id,'owner','Owner' FROM tenancy.agencies;
      INSERT INTO tenancy.role_permissions(agency_id,role_id,permission_key)
        SELECT agency_id,id,'agency.manage' FROM tenancy.roles;
      INSERT INTO tenancy.membership_roles(agency_id,membership_id,role_id)
        SELECT m.agency_id,m.id,r.id FROM tenancy.memberships m JOIN tenancy.roles r USING(agency_id);
      SET request.jwt.claim.sub='${auth}';`);
    const data = { firstName: "Lina", lastName: "Acceptation E3 Conducteur 04", phone: "+12025550126",
      email: "", nationality: "", identityType: "none", identityNumber: "", licenceNumber: "04/33001",
      licenceIssueDate: "2020-01-01", licenceExpiryDate: "2033-01-01", address: "", city: "Rabat", notes: "SRS-E3-REDIRECT-04" };
    async function create(agencyId: string, requestId: string, details: typeof data) {
      await db.exec("SET ROLE authenticated");
      try {
        const result = await db.query<{ id: string }>("SELECT public.contratpro_client_create($1,$2,$3) AS id",
          [agencyId, requestId, JSON.stringify(details)]);
        return result.rows[0]!.id;
      } finally {
        await db.exec("RESET ROLE");
      }
    }
    async function readback(query: string, resultColumn = "e3_d04_postcheck") {
      return (await db.exec(query)).find(({ rows }) => rows.length)?.rows[0]?.[resultColumn];
    }
    const unrelatedId = await create(otherAgency, key, data);
    expect(await readback(privatePostcheck)).toMatchObject({ passed: false, candidate_count: 0 });
    const id = await create(agency, key, data);
    expect(id).not.toBe(unrelatedId);
    const before = await readback(postcheck);
    expect(before).toMatchObject({ status: "E3_D04_POSTCHECK_PASSED", passed: true,
      candidate_count: 1, observed_state: "active", observed_version: 1, receipt_count: 1 });
    expect(JSON.stringify(before)).not.toMatch(new RegExp([id, unrelatedId, key, "33001", "private_replay"].join("|")));
    const privateResult = await readback(privatePostcheck);
    expect(privateResult.private_replay).toEqual({ clientId: id, body: { action: "create", requestId: key, data } });
    const { requestId, data: replayFields } = privateResult.private_replay.body;
    expect(await create(agency, requestId, replayFields)).toBe(id);
    expect(await readback(postcheck)).toEqual(before);

    const alteredReference = privatePostcheck.replace("'04/33001'", "'04/99999'");
    const mismatch = await readback(alteredReference);
    expect(mismatch).toMatchObject({ passed: false, field_matches: { licenceNumber: false },
      checks: { original_receipt_matches_fields: false } });
    expect(mismatch).not.toHaveProperty("private_replay");
    await db.query("DELETE FROM app_private.client_creation_receipts WHERE client_id=$1", [id]);
    const missingReceipt = await readback(privatePostcheck);
    expect(missingReceipt).toMatchObject({ passed: false, receipt_count: 0, checks: { fields_match: true } });
    expect(missingReceipt).not.toHaveProperty("private_replay");

    const readDiagnostic = (query = diagnostic) => readback(query, "e3_d04_fields_diagnostic");
    expect(await readDiagnostic(privateDiagnostic)).toMatchObject({ status: "E3_D04_STOP_RECONCILE_NO_REPLAY", receipt_count: 0 });
    expect(await readDiagnostic(privateDiagnostic)).not.toHaveProperty("private_replay");
    await db.query("DELETE FROM tenancy.clients WHERE id=$1", [id]);
    const observedFields = { ...data, city: "rabat", licenceExpiryDate: "2025-01-01" };
    const observedId = await create(agency, key, observedFields);
    const originalComparison = await readback(postcheck);
    expect(originalComparison).toMatchObject({ status: "E3_D04_REVIEW_REQUIRED", passed: false, receipt_count: 1,
      checks: { fields_match: false, original_receipt_matches_fields: false }, field_matches: { city: false, licenceExpiryDate: false } });
    const comparison = await readDiagnostic();
    expect(comparison).toMatchObject({ status: "E3_D04_PERSISTED_ORIGINAL_VERIFIED", observed_version: 1,
      other_eleven_fields_match: true, receipt_matches_planned_fields: false, receipt_matches_persisted_fields: true,
      city: { expected: "Rabat", persisted: "rabat", exact_match: false, matches_ignoring_ascii_case: true },
      licenceExpiryDate: { expected: "2033-01-01", persisted: "2025-01-01", exact_match: false } });
    expect(JSON.stringify(comparison)).not.toMatch(new RegExp([observedId, unrelatedId, key, "33001", "private_replay"].join("|")));
    const recovered = (await readDiagnostic(privateDiagnostic)).private_replay;
    expect(recovered).toEqual({ clientId: observedId, body: { action: "create", requestId: key, data: observedFields } });
    await expect(create(agency, key, data)).rejects.toMatchObject({ code: "40001" });
    expect(await create(agency, recovered.body.requestId, recovered.body.data)).toBe(observedId);
    expect(await readDiagnostic()).toEqual(comparison);
    expect(await readback(postcheck)).toEqual(originalComparison);

    await db.query("UPDATE app_private.client_creation_receipts SET original_digest=sha256('unmatched'::bytea) WHERE client_id=$1", [observedId]);
    const wrongDigest = await readDiagnostic(privateDiagnostic);
    expect(wrongDigest).toMatchObject({ status: "E3_D04_STOP_RECONCILE_NO_REPLAY", receipt_linked: true, receipt_matches_persisted_fields: false });
    expect(wrongDigest).not.toHaveProperty("private_replay");

    // The original fail-closed verifier must still detect later ACL drift.
    const verifier = sql.slice(sql.indexOf("DO $verify$"));
    await db.exec("GRANT EXECUTE ON FUNCTION app_private.capture_client_creation() TO authenticator");
    await expect(db.exec(verifier)).rejects.toThrow("Client receipt capability boundary mismatch");
  } finally {
    await db.close();
  }
}, 120_000);
