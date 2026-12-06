import { readFile } from "node:fs/promises";
import { parse } from "pgsql-parser";
import { describe, expect, it } from "vitest";

const root = new URL("../../../../", import.meta.url);
const read = (path: string) => readFile(new URL(path, root), "utf8");
const verification = "supabase/verification/";
const files = ["stage-e-founder-precheck.readonly.sql", "stage-e-founder-bootstrap.sql", "stage-e-founder-postcheck.readonly.sql"];
const withoutComments = (sql: string) => sql.replace(/--[^\n]*/g, "");
const versions = (sql: string) => [...sql.matchAll(/'([0-9]{14})'/g)].map(match => match[1]);

describe("current founder setup after the applied Email OTP policy", () => {
 it.each(files)("parses %s and binds the actual timestamp history through 0029", async file => {
  const sql = await read(verification + file);
  expect(await parse(sql)).toBeTruthy();
  const migration = await read("supabase/migration-candidates/sql-editor-0029-email-otp/20261201002900_platform_email_stepup.sql");
  const predecessor = versions(migration.split("-- END MANAGED TARGET GUARD")[0]!);
  expect(predecessor).toHaveLength(29);
  expect(versions(sql)).toEqual([...predecessor, "20261201002900"]);
  expect(sql).toContain("current_database()");
  expect(sql).toContain("session_user");
  expect(sql).toContain("170011");
  expect(sql).toContain("ContratPro E2 TEST 01");
  expect(sql).not.toMatch(/request\.jwt|\baal2\b|set_config|CREATE\s+(?:TEMP|FUNCTION)/i);
 });

 it.each([files[0], files[2]])("keeps %s non-mutating, bounded and independent of temporary state", async file => {
  const sql = withoutComments(await read(verification + file));
  const ast = JSON.stringify(await parse(sql));
  expect(ast).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|CreateStmt|CreateTableAsStmt|DoStmt|CallStmt|GrantStmt|AlterRoleStmt|LockStmt)"/);
  expect(sql.trimStart()).toMatch(/^BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;/);
  expect(sql.trimEnd()).toMatch(/ROLLBACK;$/);
  expect(sql).toContain("statement_timeout='10s'");
  expect(sql).toContain("lock_timeout='2s'");
  expect(sql).toContain("idle_in_transaction_session_timeout='30s'");
  expect(sql).not.toMatch(/\bFOR\s+(?:UPDATE|SHARE)\b|\bpg_(?:try_)?advisory_\w+\s*\(|pg_temp/i);
 });

 it("limits the atomic mutation to the original three tenant-role inserts and five permission keys", async () => {
  const sql = withoutComments(await read(verification + files[1]));
  const original = withoutComments(await read("scripts/stage-e-hybrid-v1/founder.bootstrap.sql"));
  const inserts = (source: string) => [...source.matchAll(/INSERT INTO ([a-z_.]+)/g)].map(match => match[1]);
  expect(inserts(sql)).toEqual(["tenancy.roles", "tenancy.role_permissions", "tenancy.membership_roles"]);
  expect(sql.slice(sql.indexOf(" INSERT INTO tenancy.roles"))).toBe(original.slice(original.indexOf(" INSERT INTO tenancy.roles")));
  expect(sql).toContain("statement_timeout='5s'");
  expect(sql).toContain("lock_timeout='1s'");
  expect(sql).toContain("pg_advisory_xact_lock");
  expect(sql).toContain("FOR UPDATE");
  expect(sql).toContain("billing_trial_history");
  expect(sql).toContain("Already initialized or drift; inspect, never replay");
  expect(sql).not.toMatch(/\b(?:UPDATE|DELETE|TRUNCATE|GRANT|REVOKE)\s+(?:auth|platform|app_private|tenancy)\./i);
  expect(sql.trimEnd()).toMatch(/COMMIT;$/);
 });

 it("requires existing independent authority and real, unexpired, email/session-bound proof before the mutation", async () => {
  for (const file of files.slice(0, 2)) {
   const sql = await read(verification + file);
   for (const predicate of ["platform_email_eligible", "p.state='verified'", "p.proof_expires_at>clock_timestamp()",
    "s.id=p.final_session AND s.user_id=p.subject", "s.not_after>clock_timestamp()", "p.email_binding=encode(sha256(convert_to(lower(u.email),'UTF8')),'hex')"])
    expect(sql).toContain(predicate);
  }
  const postcheck = await read(verification + files[2]);
  expect(postcheck).not.toContain("proof_expires_at");
  expect(postcheck).toContain("founder_only_assignment");
  expect(postcheck).toContain("exact_additive_permissions");
  expect(postcheck).toContain("NOT_ESTABLISHED_BY_SQL_ADMIN_METADATA");
 });
});
