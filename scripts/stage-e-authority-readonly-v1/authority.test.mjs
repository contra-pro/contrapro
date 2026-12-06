import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {parse} from 'pgsql-parser';
const sql=await readFile(new URL('./authority-readonly.sql',import.meta.url),'utf8');
function walk(x,fn){if(!x||typeof x!=='object')return;fn(x);for(const value of Object.values(x))walk(value,fn);}
test('one JSON SELECT with bounded repeatable READ ONLY and final ROLLBACK',async()=>{
 const ast=await parse(sql);assert.equal(ast.stmts.filter(s=>s.stmt.SelectStmt).length,1);
 for(const s of ast.stmts)assert.ok(['TransactionStmt','VariableSetStmt','SelectStmt'].includes(Object.keys(s.stmt)[0]));
 walk(ast,x=>{for(const k of ['InsertStmt','UpdateStmt','DeleteStmt','CallStmt','DoStmt','CreateStmt','GrantStmt','SelectIntoStmt','CopyStmt'])assert.ok(!Object.hasOwn(x,k));if(x.SelectStmt)assert.ok(!x.SelectStmt.intoClause&&!x.SelectStmt.lockingClause);});
 for(const t of ["REPEATABLE READ READ ONLY","statement_timeout='5s'","lock_timeout='1s'","idle_in_transaction_session_timeout='30s'"])assert.ok(sql.includes(t));assert.match(sql,/ROLLBACK;\s*$/);
});
test('candidate UUID is private input only; no tokens, PII or factor secrets selected',()=>{
 const body=sql.replace(/--[^\n]*/g,'');assert.equal(body.split('NULL::uuid /* OWNER_AUTH_SUBJECT */').length,2);
 assert.ok(!/\b(?:email|phone|password|secret|encrypted_password|raw_user_meta_data|raw_app_meta_data|refresh_token|access_token|sessions|mfa_challenges)\b/i.test(body));assert.ok(!/jsonb_agg|row_to_json|pg_get_functiondef|set_config|pg_read_file/i.test(body));
 assert.ok(!/jsonb_build_object\([\s\S]*?['"](?:subject|id|user_id)['"]\s*,/.test(body));
});
test('current JWT proof and mutation authorization are never inferred from factor metadata',()=>{
 assert.match(sql,/'current_jwt_aal2_verified',false/);assert.match(sql,/'authorization_to_bootstrap_or_provision',false/);
 for(const key of ['all_mapping_count','active_mapping_without_auth_count','candidate_active_mapping_count','candidate_is_test_founder','candidate_active_agency_membership_count','candidate_verified_totp_count','candidate_pending_factor_count'])assert.ok(sql.includes("'"+key+"'"));
});
test('canonical UUID substitution parses; template contains exactly one replace marker',async()=>{
 const marker='NULL::uuid /* OWNER_AUTH_SUBJECT */';assert.equal(sql.split(marker).length,2);
 const filled=sql.replace(marker,"'10000000-0000-4000-8000-000000000001'::uuid /* OWNER_AUTH_SUBJECT */");assert.equal((await parse(filled)).stmts.length,(await parse(sql)).stmts.length);
});
