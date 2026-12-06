import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {parse} from 'pgsql-parser';
test('supplemental snapshot parses offline and permits only bounded read-only statements',async()=>{
 const sql=await readFile(new URL('./readiness-readonly.sql',import.meta.url),'utf8'),ast=await parse(sql);
 for(const entry of ast.stmts)assert.ok(['TransactionStmt','VariableSetStmt','SelectStmt'].includes(Object.keys(entry.stmt)[0]));
 function walk(node){if(!node||typeof node!=='object')return;for(const [key,value]of Object.entries(node)){assert.ok(!['InsertStmt','UpdateStmt','DeleteStmt','CallStmt','DoStmt','CopyStmt','CreateStmt','DropStmt'].includes(key));walk(value);}}walk(ast);
 assert.match(sql,/REPEATABLE READ READ ONLY/);assert.match(sql,/statement_timeout = '5s'/);assert.match(sql,/lock_timeout = '1s'/);assert.match(sql,/ROLLBACK;\s*$/);
 assert.ok(!/\b(?:SELECT|select)\s+(?:\*|secret\b)|auth\.users|vault\.|pg_get_functiondef\s*\(/.test(sql));
});
test('gateway relation names match the immutable managed source definitions',async()=>{
 const files=[['20261125002100_agency_rental_workflows_managed_v1.sql','a1_gateway_key'],['20261124001600_contract_documents_managed_v1.sql','document_renderer_key'],['20261124001700_signing_engine_managed_v1.sql','signing_gateway_key'],['20261124001800_delivery_orchestration_managed_v1.sql','delivery_gateway_key'],['20261124001900_google_sheets_managed_v1.sql','sheets_gateway_key'],['20261124002000_billing_managed_v1.sql','billing_gateway_key'],['20261126002500_operational_readiness_managed_v1.sql','maintenance_key']];
 const query=await readFile(new URL('./readiness-readonly.sql',import.meta.url),'utf8');
 for(const [file,name]of files){const source=await readFile(new URL(`../../supabase/migration-candidates/managed-current-state-v1/${file}`,import.meta.url),'utf8');assert.match(source,new RegExp(`CREATE TABLE app_private\\.${name}\\s*\\(`));assert.ok(query.includes(`app_private.${name} WHERE singleton`));}
});
test('profile is a proposal, covers all modules and forbids dispatch/cleanup/worker activation',async()=>{
 const p=JSON.parse(await readFile(new URL('./profile.v1.json',import.meta.url),'utf8'));
 assert.equal(p.executionAuthorized,false);assert.equal(p.automaticActivation,false);assert.equal(p.migrationReplay,false);assert.equal(p.projectRef,'gllsiklbvqpxzucvkehw');
 assert.equal(p.moduleIds.length,21);assert.equal(new Set(p.moduleIds).size,21);
 for(const gate of ['RESEND','SHEETS','A5','STORAGE_CLEANUP'])assert.ok(p.readOnlyCandidate.keepFalse.includes(gate));
 assert.ok(!p.readOnlyCandidate.proposedTrueAfterApproval.some(k=>p.readOnlyCandidate.keepFalse.includes(k)));
});
