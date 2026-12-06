import { readFile } from "node:fs/promises";
import { expect,it } from "vitest";
import { parse } from "pgsql-parser";

const source=new URL("../../../../supabase/verification/platform-email-bootstrap-readonly.sql",import.meta.url);
it("parses the complete read-only bootstrap diagnostic without any mutation or lock statement",async()=>{
 const sql=await readFile(source,"utf8"),ast=JSON.stringify(await parse(sql));
 expect(ast).toContain('"SelectStmt"');
 expect(ast).not.toMatch(/"(?:InsertStmt|UpdateStmt|DeleteStmt|MergeStmt|CreateStmt|CreateTableAsStmt|DoStmt|CallStmt|GrantStmt|AlterRoleStmt|LockStmt)"/);
});
it("keeps repeatable read-only bounds, rollback and non-locking observation",async()=>{
 const sql=(await readFile(source,"utf8")).replace(/--[^\n]*/g,"");
 expect(sql.trimStart()).toMatch(/^BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;/);
 expect(sql.trimEnd()).toMatch(/ROLLBACK;$/);
 expect(sql).toContain("statement_timeout = '10s'");expect(sql).toContain("lock_timeout = '2s'");
 expect(sql).not.toMatch(/\bFOR\s+(?:UPDATE|SHARE)\b|\bpg_(?:try_)?advisory_\w+\s*\(|\bset_config\s*\(/i);
});
