import { readFileSync } from "node:fs";
import { loadSupabaseFoundation } from "./fixtures/supabase-foundation";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import { parse } from "pgsql-parser";

it("vehicle module: real PostgreSQL RPCs, tenant RLS, capabilities, uniqueness and archive", async () => {
  // Embedded PostgreSQL only. Auth claims are simulated, not live gateway evidence.
  const db = new PGlite();
  const uuid = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const agency = uuid(1), other = uuid(2), subject = uuid(3), foreignSubject = uuid(4), staff = uuid(5);
  const input = { registration: "AB-123", make: "Dacia", model: "Duster", year: "2026", mileage: "100" };
  async function asUser(sql: string, params: unknown[] = [], sub = subject) {
    await db.exec("BEGIN; SET LOCAL ROLE authenticated;");
    try {
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,true)", [sub]);
      const result = await db.query<{ value: unknown }>(sql, params);
      await db.exec("COMMIT"); return result.rows[0]?.value;
    } catch (error) { await db.exec("ROLLBACK"); (error as Error).message += ` [statement: ${sql}]`; throw error; }
  }
  const create = (a: string, key: number, data = input, sub = subject) => asUser("SELECT public.contratpro_vehicle_create($1,$2,$3::jsonb) AS value", [a, uuid(key), JSON.stringify(data)], sub);
  const detail = (a: string, id: unknown, sub = subject) => asUser("SELECT public.contratpro_vehicle_detail($1,$2) AS value", [a, id], sub);
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE ROLE authenticator;
      CREATE ROLE contratpro_migration_owner NOINHERIT; CREATE ROLE contratpro_runtime NOINHERIT; CREATE ROLE contratpro_platform_runtime NOINHERIT;
      CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT 'authenticated'::text $$;
      CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$; GRANT USAGE ON SCHEMA auth TO PUBLIC;`);
    await loadSupabaseFoundation(db);
    for (const file of ["20261118000800_vehicles.sql", "20261122001400_vehicle_module.sql"]) {
      await db.exec(`BEGIN; ${readFileSync(new URL(`../../../../supabase/migration-drafts/${file}`, import.meta.url), "utf8")} COMMIT;`);
    }
    for (const [index, sub, a, roleKey] of [[10, subject, agency, "owner"], [20, foreignSubject, other, "owner"], [30, staff, agency, "archiver"]] as const) {
      await db.query("INSERT INTO auth.users VALUES($1)", [sub]);
      await db.query("INSERT INTO identity.users(id,state) VALUES($1,'active')", [uuid(index)]);
      await db.query("INSERT INTO identity.supabase_users(supabase_user_id,user_id) VALUES($1,$2)", [sub, uuid(index)]);
      if (roleKey === "owner") await db.query("INSERT INTO tenancy.agencies(id,name,state,created_by_user_id,creation_key) VALUES($1,$2,'active',$3,$4)",
        [a, a === agency ? "ContratPro E2 TEST 01" : "Other test agency", uuid(index), uuid(index+40)]);
      await db.query("INSERT INTO tenancy.memberships(id,agency_id,user_id) VALUES($1,$2,$3)", [uuid(index+1), a, uuid(index)]);
      await db.query("INSERT INTO tenancy.roles(id,agency_id,key,name) VALUES($1,$2,$3,'Test')", [uuid(index+2), a, roleKey]);
      await db.query("INSERT INTO tenancy.membership_roles VALUES($1,$2,$3)", [a, uuid(index+1), uuid(index+2)]);
      for (const permission of roleKey === "owner" ? ["agency.manage"] : ["vehicles.read", "vehicles.archive"]) {
        await db.query("INSERT INTO tenancy.role_permissions VALUES($1,$2,$3)", [a, uuid(index+2), permission]);
      }
    }
    const id = await create(agency, 100);
    expect(await create(agency, 100)).toBe(id);
    expect(await detail(agency, id)).toMatchObject({ ...input, category: "unspecified", rentalStatus: "unknown", state: "active", version: 1 });
    await expect(create(agency, 101, { ...input, registration: "ab-123" })).rejects.toMatchObject({ code: "40001" });
    const foreign = await create(other, 102, input, foreignSubject);
    expect(await detail(agency, foreign)).toBeNull();
    expect(await detail(other, foreign)).toBeNull();
    await expect(create(other, 103)).rejects.toMatchObject({ code: "42501" });
    await expect(asUser("SELECT public.contratpro_vehicle_update($1,$2,1,$3::jsonb) AS value", [agency, foreign, JSON.stringify(input)])).rejects.toMatchObject({ code: "P0002" });
    await expect(create(agency, 104, input, staff)).rejects.toMatchObject({ code: "42501" });
    await expect(asUser("SELECT public.contratpro_vehicle_update($1,$2,1,$3::jsonb) AS value", [agency, id, JSON.stringify(input)], staff)).rejects.toMatchObject({ code: "42501" });
    const updated = { ...input, mileage: "250", category: "suv", fuelType: "diesel", transmission: "manual", rentalStatus: "available" };
    expect(await asUser("SELECT public.contratpro_vehicle_update($1,$2,1,$3::jsonb) AS value", [agency, id, JSON.stringify(updated)])).toBe(true);
    expect(await detail(agency, id)).toMatchObject({ ...updated, version: 2 });
    await expect(asUser("SELECT public.contratpro_vehicle_update($1,$2,1,$3::jsonb) AS value", [agency, id, JSON.stringify(input)])).rejects.toMatchObject({ code: "40001" });
    expect(await asUser("SELECT public.contratpro_vehicles_search($1,'Duster',1) AS value", [agency])).toMatchObject({ total: 1 });
    expect(await asUser("SELECT public.contratpro_vehicles_search($1,'%',1) AS value", [agency])).toMatchObject({ total: 0 });
    await expect(asUser("UPDATE tenancy.vehicles SET state='archived',model='Changed' WHERE id=$1", [id], staff)).rejects.toMatchObject({ code: "40001" });
    await expect(asUser("UPDATE tenancy.vehicles SET agency_id=$1 WHERE id=$2", [other, id])).rejects.toMatchObject({ code: "42501" });
    await expect(asUser("DELETE FROM tenancy.vehicles WHERE id=$1", [id])).rejects.toMatchObject({ code: "42501" });
    expect(await asUser("SELECT public.contratpro_vehicle_archive($1,$2,2) AS value", [agency, id], staff)).toBe(true);
    expect(await detail(agency, id)).toBeNull();
    expect(await asUser("SELECT count(*)::integer AS value FROM tenancy.vehicles WHERE id=$1", [id])).toBe(1);
    expect(await asUser("SELECT count(*)::integer AS value FROM tenancy.vehicles WHERE id=$1", [id], foreignSubject)).toBe(0);
    await expect(asUser("UPDATE tenancy.vehicles SET state='active' WHERE id=$1", [id])).resolves.toBeUndefined();
    expect((await db.query("SELECT state FROM tenancy.vehicles WHERE id=$1", [id])).rows).toEqual([{ state: "archived" }]);
    expect(await asUser("SELECT public.contratpro_vehicles_list($1,1) AS value", [agency])).toMatchObject({ total: 0, items: [] });
    await expect(create(agency, 105)).rejects.toMatchObject({ code: "40001" });
    await expect(create(agency, 107, { ...input, ...{ fuelType: "invalid" } })).rejects.toMatchObject({ code: "22023" });
    await expect(create(agency, 108, { ...input, ...{ agencyId: other } })).rejects.toMatchObject({ code: "22023" });
    const rented = await create(agency, 106, { ...input, registration: "RENTED", ...{ rentalStatus: "rented" } });
    await expect(asUser("SELECT public.contratpro_vehicle_archive($1,$2,1) AS value", [agency, rented])).rejects.toMatchObject({ code: "40001" });
    await db.query("UPDATE tenancy.memberships SET state='revoked' WHERE user_id=$1", [uuid(30)]);
    expect(await detail(agency, rented, staff)).toBeNull();
    await expect(asUser("SELECT public.contratpro_vehicle_archive($1,$2,1) AS value", [agency, rented], staff)).rejects.toMatchObject({ code: "42501" });
    expect((await db.query("SELECT relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid='tenancy.vehicles'::regclass")).rows).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);

    const snapshot = readFileSync(new URL("../../../../supabase/verification/stage-e-vehicle-a01-postcheck.readonly.sql", import.meta.url), "utf8");
    expect(JSON.stringify(await parse(snapshot))).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|SelectIntoStmt|intoClause)"/);
    expect(snapshot).toContain("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;");
    expect(snapshot.trimEnd()).toMatch(/ROLLBACK;$/);
    async function vehicleA01Check() { return (await db.exec(snapshot)).find(result => result.rows.length)?.rows[0]?.e3_vehicle_a01_postcheck; }
    const a01 = { registration: "E3-VEH-A01", make: "Dacia", model: "Sandero", year: "2023", mileage: "24000",
      category: "compact", fuelType: "petrol", transmission: "manual", rentalStatus: "available" };
    await create(other, 115, a01, foreignSubject);
    expect(await vehicleA01Check()).toMatchObject({ passed: false, matching_vehicle_count: 0 });
    const persisted = await create(agency, 116, a01);
    expect(await create(agency, 116, a01)).toBe(persisted);
    expect(await vehicleA01Check()).toMatchObject({ passed: true, matching_active_count: 1, matching_archived_count: 0, observed_version: 1 });
    const diagnostic = readFileSync(new URL("../../../../supabase/verification/stage-e-vehicle-a01-version-diagnostic.readonly.sql", import.meta.url), "utf8");
    expect(JSON.stringify(await parse(diagnostic))).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|AlterTableStmt|intoClause)"/);
    expect(diagnostic).toContain("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;");
    expect(diagnostic.trimEnd()).toMatch(/ROLLBACK;$/);
    async function reconcileA01() { return (await db.exec(diagnostic)).find(result => result.rows.length)?.rows[0]?.e3_vehicle_a01_version_diagnostic; }
    const confirmed = await reconcileA01();
    expect(confirmed).toMatchObject({ current_row: { version: 1, mileage: 24000 },
      original_check_components: { initial_version: true, creation_key_present: true, created_by_founder: true, all_initial_fields_match: true },
      version_guard_active: true, creation_evidence: { separate_vehicle_receipt_tables_found: 0 }, scoped_audit_events: [] });
    const updateA01 = (version: number, mileage = "24010") => asUser("SELECT public.contratpro_vehicle_update($1,$2,$3,$4::jsonb) AS value",
      [agency, persisted, version, JSON.stringify({ ...a01, mileage })]);
    expect(await updateA01(1)).toBe(true);
    await expect(updateA01(1)).rejects.toMatchObject({ code: "40001" });
    expect(await updateA01(2)).toBe(true);
    await expect(create(agency, 116, a01)).rejects.toMatchObject({ code: "40001" });
    expect(await create(agency, 116, { ...a01, mileage: "24010" })).toBe(persisted);
    expect(await vehicleA01Check()).toMatchObject({ passed: false, matching_active_count: 1, matching_archived_count: 0, observed_version: 3 });
    expect(await reconcileA01()).toMatchObject({ current_row: { version: 3, mileage: 24010 }, expected_creation: { version: 1, mileage: 24000 },
      original_check_components: { initial_version: false, fields_match: { mileage: false, make: true } }, scoped_audit_events: [] });
    await db.query("INSERT INTO tenancy.audit_events(agency_id,actor_membership_id,action,request_id,metadata) VALUES($1,$2,'vehicle.updated',$3,jsonb_build_object('vehicle_id',$4::text))",
      [agency, uuid(11), uuid(117), persisted]);
    const traced = await reconcileA01();
    expect(traced).toMatchObject({ scoped_audit_events: [{ action: "vehicle.updated", actor_is_founder: true, matches_creation_key: false }] });
    for (const identifier of [agency, other, persisted, uuid(11), uuid(116), uuid(117)]) expect(JSON.stringify(traced)).not.toContain(identifier);
    const concurrency = readFileSync(new URL("../../../../supabase/verification/stage-e-vehicle-a01-concurrency-postcheck.readonly.sql", import.meta.url), "utf8");
    expect(JSON.stringify(await parse(concurrency))).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|AlterTableStmt|intoClause)"/);
    expect(concurrency).toContain("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;");
    expect(concurrency.trimEnd()).toMatch(/ROLLBACK;$/);
    async function checkA01Concurrency() { return (await db.exec(concurrency)).find(result => result.rows.length)?.rows[0]?.e3_vehicle_a01_concurrency_postcheck; }
    expect(await checkA01Concurrency()).toMatchObject({ passed: false, observed_version: 3 });
    expect(await updateA01(3)).toBe(true);
    await expect(updateA01(3, "24020")).rejects.toMatchObject({ code: "40001", message: expect.stringContaining("Vehicle changed") });
    const winner = await checkA01Concurrency();
    expect(winner).toMatchObject({ status: "E3_VEHICLE_A01_CONCURRENCY_POSTCHECK_PASSED", passed: true, matching_vehicle_count: 1,
      matching_active_count: 1, matching_archived_count: 0, observed_version: 4, observed_mileage: 24010 });
    for (const identifier of [agency, other, persisted, uuid(116)]) expect(JSON.stringify(winner)).not.toContain(identifier);
    await asUser("SELECT public.contratpro_vehicle_archive($1,$2,4)", [agency, persisted]);
    expect(await checkA01Concurrency()).toMatchObject({ passed: false, matching_active_count: 0, matching_archived_count: 1, observed_version: 5 });
    expect(await vehicleA01Check()).toMatchObject({ passed: false, matching_vehicle_count: 1, matching_archived_count: 1, observed_version: 5 });

    const a02Check = readFileSync(new URL("../../../../supabase/verification/stage-e-vehicle-a02-postcheck.readonly.sql", import.meta.url), "utf8");
    expect(JSON.stringify(await parse(a02Check))).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|AlterTableStmt|intoClause)"/);
    expect(a02Check).toContain("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;");
    expect(a02Check.trimEnd()).toMatch(/ROLLBACK;$/);
    async function vehicleA02Check() { return (await db.exec(a02Check)).find(result => result.rows.length)?.rows[0]?.e3_vehicle_a02_postcheck; }
    const a02 = { registration: "E3-VEH-A02", make: "Renault", model: "Clio", year: "2021", mileage: "36000",
      category: "economy", fuelType: "diesel", transmission: "manual", rentalStatus: "maintenance" };
    const a02Diagnostic = readFileSync(new URL("../../../../supabase/verification/stage-e-vehicle-a02-fields-diagnostic.readonly.sql", import.meta.url), "utf8");
    expect(JSON.stringify(await parse(a02Diagnostic))).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|LockStmt|CallStmt|DoStmt|CreateStmt|AlterTableStmt|intoClause)"/);
    expect(a02Diagnostic).toContain("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;");
    expect(a02Diagnostic.trimEnd()).toMatch(/ROLLBACK;$/);
    async function diagnoseA02() { return (await db.exec(a02Diagnostic)).find(result => result.rows.length)?.rows[0]?.e3_vehicle_a02_fields_diagnostic; }
    const otherA02 = await create(other, 118, { ...a02, model: " clio " }, foreignSubject);
    expect(await detail(other, otherA02, foreignSubject)).toMatchObject({ model: "clio", version: 1 });
    expect(await vehicleA02Check()).toMatchObject({ passed: false, matching_vehicle_count: 0 });
    expect(await diagnoseA02()).toMatchObject({ status: "E3_A02_DIAGNOSTIC_VEHICLE_NOT_UNIQUE", matching_vehicle_count: 0,
      record_metadata: null, field_comparison: null, mismatched_fields: null });
    const archiveTarget = await create(agency, 119, a02);
    expect(await create(agency, 119, a02)).toBe(archiveTarget);
    const a02Result = await vehicleA02Check();
    expect(a02Result).toMatchObject({ status: "E3_VEHICLE_A02_POSTCHECK_PASSED", passed: true, matching_vehicle_count: 1,
      matching_active_count: 1, matching_archived_count: 0, observed_version: 1 });
    expect(Object.keys(a02Result.checks)).toHaveLength(10);
    for (const identifier of [agency, other, archiveTarget, uuid(119)]) expect(JSON.stringify(a02Result)).not.toContain(identifier);
    const fields = await diagnoseA02();
    expect(fields).toMatchObject({ status: "E3_A02_FIELDS_DIAGNOSTIC_READ_ONLY", record_metadata: { version: 1, created_by_founder: true },
      mismatched_fields: [], version_guard_active: true });
    expect(fields.field_comparison).toMatchObject({ model_year: { expected: 2021, observed: 2021, matches: true },
      rental_status: { expected: "maintenance", observed: "maintenance", matches: true } });
    expect(Object.keys(fields.field_comparison)).toHaveLength(9);
    expect(Object.values(fields.known_routines)).toEqual([true, true, true, true]);
    for (const identifier of [agency, other, archiveTarget, uuid(119)]) expect(JSON.stringify(fields)).not.toContain(identifier);
    await asUser("SELECT public.contratpro_vehicle_update($1,$2,1,$3::jsonb)", [agency, archiveTarget, JSON.stringify({ ...a02, mileage: "36001", rentalStatus: "unknown" })]);
    expect(await diagnoseA02()).toMatchObject({ record_metadata: { version: 2, state: "active" },
      mismatched_fields: ["mileage", "rental_status"], field_comparison: { mileage: { expected: 36000, observed: 36001, matches: false },
        rental_status: { expected: "maintenance", observed: "unknown", matches: false } } });
    await asUser("SELECT public.contratpro_vehicle_archive($1,$2,2)", [agency, archiveTarget]);
    expect(await vehicleA02Check()).toMatchObject({ passed: false, matching_vehicle_count: 1, matching_archived_count: 1, observed_version: 3 });
  } finally { await db.close(); }
}, 120_000);
