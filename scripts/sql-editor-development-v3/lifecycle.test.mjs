import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {resolve} from 'node:path';import {parsePlPgSQL} from 'libpg-query';
import {derive,reverse,inventory,sha,tempTables} from './lifecycle.mjs';import {statements} from '../sql-editor-development-v1/adapter.mjs';import {missingRls,appendRls} from './studio-rls-reference.mjs';
const root=resolve(import.meta.dirname,'../..'),v1=resolve(root,'supabase/migration-candidates/sql-editor-development-v1'),v2=resolve(root,'supabase/migration-candidates/sql-editor-development-v2'),m=JSON.parse(await readFile(resolve(v2,'manifest.json')));
test('Studio source-derived transformation reproduces post-COMMIT references to expired temp tables; V2 incompleteness is demonstrated',async()=>{
 for(const a of m.migrations){const old=await readFile(resolve(v1,a.file.replace('_v2.sql','_v1.sql')),'utf8'),sql=await readFile(resolve(v2,a.file),'utf8');
  assert.deepEqual(missingRls(old).filter(t=>tempTables.includes(t.tableName)).map(t=>t.tableName),tempTables);
  assert.deepEqual(missingRls(sql).filter(t=>tempTables.includes(t.tableName)).map(t=>t.tableName),['managed_preservation','d2_authority']);
  const rewritten=appendRls(sql,missingRls(sql)),parts=await statements(rewritten),commit=parts.findIndex(s=>s.kind==='TransactionStmt'&&s.node.kind==='TRANS_STMT_COMMIT');
  for(const name of ['managed_preservation','d2_authority'])assert(parts.findIndex((s,i)=>i>commit&&s.kind==='AlterTableStmt'&&s.node.relation.relname===name)>commit);
 }
});
test('All fifteen remaining migrations cover every temp relation, CTAS, function and transaction without changing business/security/history bytes',async()=>{
 for(const a of m.migrations.filter(a=>a.logical!=='0013')){const bytes=await readFile(resolve(v2,a.file)),{sql,changes}=await derive(bytes,a),inv=await inventory(sql);
  assert.equal(sha(reverse(sql,changes)),a.sha256);assert.equal(changes.length,4);assert.equal(inv.allTemporaryDeclarations.length,6);assert.equal(inv.topLevelTemporaryTables.length,0);assert.equal(inv.ctas.length,0);assert(inv.tempAuthorityFunctionExplicitlyDropped);assert.deepEqual(inv.transactions,['TRANS_STMT_BEGIN','TRANS_STMT_COMMIT']);
  assert.equal(missingRls(sql).filter(t=>tempTables.includes(t.tableName)).length,0);
  const parts=await statements(sql),rewritten=await statements(appendRls(sql,missingRls(sql))),commit=rewritten.findIndex(s=>s.kind==='TransactionStmt'&&s.node.kind==='TRANS_STMT_COMMIT');
  assert(rewritten.slice(commit+1).every(s=>s.kind==='AlterTableStmt'&&!tempTables.includes(s.node.relation.relname)),'No post-COMMIT reference to any expired temporary relation');
  for(const name of tempTables){assert(sql.includes(`CREATE TEMP TABLE pg_temp.${name}`));assert(sql.includes(`to_regclass('pg_temp.${name}') IS NULL`));}
  assert.equal(sql.match(/ON COMMIT DROP/g).length,5);assert(sql.indexOf('DROP FUNCTION pg_temp.d2_authorize(name)')<sql.indexOf('DO $sql_editor_snapshots_ready$'));
  assert(sql.indexOf('DO $managed_preserve_post$')<sql.lastIndexOf('INSERT INTO supabase_migrations.schema_migrations'));
  for(const c of changes.filter(c=>c.kind==='temporary-table-declaration'||c.kind==='complete-lifetime-assertion'))await parsePlPgSQL(c.derivedText);
  await parsePlPgSQL(sql);assert(parts.length>0);
 }
});
test('Refuse input drift, already committed 0013, missing declarations and unsafe lifetime changes',async()=>{
 const a=m.migrations.find(a=>a.logical==='0014'),bytes=await readFile(resolve(v2,a.file));
 await assert.rejects(derive(Buffer.concat([bytes,Buffer.from('\n')]),a),/input drift/);
 const committed=m.migrations[0];await assert.rejects(derive(await readFile(resolve(v2,committed.file)),committed),/0013 is committed/);
 for(const old of ['CREATE TEMP TABLE managed_preservation','CREATE TEMP TABLE d2_authority','ON COMMIT DROP;']){const bad=Buffer.from(bytes.toString().replace(old,'BROKEN'));await assert.rejects(derive(bad,{...a,sha256:sha(bad)}));}
 const good=await derive(bytes,a);assert.throws(()=>reverse(good.sql+'\n',good.changes));
});
test('Checkpoint uses permanent read-only observations, exact histories, permissions and locks; never infers rollback from missing temp objects',async()=>{
 const sql=await readFile(resolve(import.meta.dirname,'checkpoint.sql'),'utf8'),parts=await statements(sql);
 assert.deepEqual(parts.filter(s=>s.kind==='TransactionStmt').map(s=>s.node.kind),['TRANS_STMT_BEGIN','TRANS_STMT_ROLLBACK']);
 assert(sql.includes('REPEATABLE READ READ ONLY'));assert(sql.includes("statement_timeout='10s'"));assert(sql.includes('pg_locks'));assert(sql.includes('has_column_privilege'));assert(sql.includes('public_definer_leaks'));
 assert(!/pg_try_advisory|CREATE TEMP|INSERT INTO|UPDATE |DELETE FROM|DROP TABLE/i.test(sql));assert(sql.includes('h.rows=15'));assert(sql.includes('c.matching=5'));assert(sql.includes('DO_NOT_REPLAY'));
 assert(parts.every(s=>['TransactionStmt','VariableSetStmt','SelectStmt'].includes(s.kind)));
});
test('Reference preserves explicit permanent RLS, quoted identifiers, nested dollar bodies, and does not hide external temp declarations',()=>{
 assert.deepEqual(missingRls('CREATE TABLE tenancy.demo(id int);ALTER TABLE tenancy.demo ENABLE ROW LEVEL SECURITY;'),[]);
 assert.equal(missingRls('CREATE TEMP TABLE "mémoire"(id int) ON COMMIT DROP;')[0].tableName,'mémoire');
 assert.deepEqual(missingRls('DO $outer$ BEGIN CREATE TEMP TABLE pg_temp.t(id int); EXECUTE $inner$select 1;$inner$; END $outer$;'),[]);
 assert.equal(missingRls('DO $$ BEGIN NULL; END $$;CREATE TEMP TABLE external_temp(id int);')[0].tableName,'external_temp');
});
