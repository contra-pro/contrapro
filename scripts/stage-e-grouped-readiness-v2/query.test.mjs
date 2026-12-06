import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {parse} from 'pgsql-parser';
function walk(value,visit){if(!value||typeof value!=='object')return;visit(value);for(const child of Object.values(value))walk(child,visit);}
async function contract(sql){
 const ast=await parse(sql),selects=ast.stmts.filter(s=>s.stmt.SelectStmt);assert.equal(selects.length,1,'exactly one top-level result SELECT');
 for(const s of ast.stmts)assert.ok(['TransactionStmt','VariableSetStmt','SelectStmt'].includes(Object.keys(s.stmt)[0]));
 const functions=new Set(['count','statement_timestamp','transaction_timestamp','current_database','current_setting','jsonb_build_object','jsonb_agg','jsonb_object_agg','jsonb_typeof','jsonb_array_length','to_jsonb','octet_length','pg_get_userbyid','pg_get_function_identity_arguments','has_function_privilege','has_table_privilege','has_schema_privilege','pg_has_role','to_regclass','extract','unnest']);
 walk(ast,node=>{
  assert.ok(!node.intoClause&&!node.lockingClause,'no SELECT INTO or row locks');
  for(const kind of ['InsertStmt','UpdateStmt','DeleteStmt','MergeStmt','CallStmt','DoStmt','CopyStmt','CreateStmt','DropStmt','GrantStmt','IntoClause','LockingClause','A_Star'])assert.ok(!node[kind],`forbidden ${kind}`);
  if(node.FuncCall){const names=node.FuncCall.funcname.map(x=>x.String.sval);assert.ok(names.length===1||names[0]==='pg_catalog');assert.ok(functions.has(names.at(-1)),`unapproved function ${names.join('.')}`);}
  if(node.RangeVar){assert.ok(!['auth','vault'].includes(node.RangeVar.schemaname));assert.ok(!(node.RangeVar.schemaname==='storage'&&node.RangeVar.relname==='objects'));}
  if(node.ColumnRef){const names=node.ColumnRef.fields.flatMap(x=>x.String?[x.String.sval]:[]);assert.ok(!names.some(n=>['secret','token','token_hash','code_hash','client_name','email','phone','payload','original','agency_signature','client_signature','final'].includes(n)),`private column ${names.join('.')}`);}
 });
 assert.match(sql,/REPEATABLE READ READ ONLY/);assert.match(sql,/statement_timeout = '5s'/);assert.match(sql,/lock_timeout = '1s'/);assert.match(sql,/idle_in_transaction_session_timeout = '30s'/);assert.match(sql,/ROLLBACK;\s*$/);
 return ast;
}
const read=()=>readFile(new URL('./readiness-readonly-v2.sql',import.meta.url),'utf8');
test('V2 has a single JSON result and all read-only safeguards',async()=>{const sql=await read();await contract(sql);assert.match(sql,/END AS readiness/);assert.match(sql,/octet_length\(report::text\)<=65536/);});
test('original multi-result package is rejected by the new restitution contract, never modified',async()=>{await assert.rejects(contract(await readFile(new URL('../stage-e-grouped/readiness-readonly.sql',import.meta.url),'utf8')),/exactly one/);});
test('all requested result sections exist without repeating the known bucket probe',async()=>{const sql=await read();for(const key of ['binding','agency_subscription','quotas','permissions','gateways','rpc_metadata','rls_metadata','execution_roles','documents_signatures','limitations'])assert.ok(sql.includes(`'${key}'`),key);assert.ok(!/FROM storage\.buckets/i.test(sql));assert.ok(!/ROLLBACK_(?:PASSED|CONFIRMED)/.test(sql));});
test('safety contract rejects nested writes, personal rows and side-effect functions',async()=>{
 const prefix="BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY; SET LOCAL statement_timeout = '5s'; SET LOCAL lock_timeout = '1s'; SET LOCAL idle_in_transaction_session_timeout = '30s'; ";
 for(const body of ["WITH x AS (DELETE FROM tenancy.agencies RETURNING id) SELECT count(id) FROM x;","SELECT email FROM auth.users;","SELECT secret FROM app_private.signing_gateway_key;","SELECT set_config('x','y',true);","SELECT public.contratpro_billing_agency(NULL,'dashboard','{}');","SELECT 1 INTO TEMP forbidden;","SELECT 1; SELECT 2;"]){await assert.rejects(contract(prefix+body+' ROLLBACK;'));}
});
test('new aggregate columns and all named routines match existing local migration contracts',async()=>{
 const base=new URL('../../supabase/migration-candidates/managed-current-state-v1/',import.meta.url);
 const manifest=JSON.parse(await readFile(new URL('manifest.json',base),'utf8'));
 const sources=new Map();for(const item of manifest.migrations)sources.set(item.logical,await readFile(new URL(item.file,base),'utf8'));
 const originalClients=await readFile(new URL('../../supabase/migrations/20261115000600_clients.sql',import.meta.url),'utf8');
 const text=[...sources.values(),originalClients].join('\n'),sql=await read();
 for(const match of sql.matchAll(/\('(public|app_private)','([a-z_]+)'\)/g))assert.match(text,new RegExp(`CREATE(?: OR REPLACE)? FUNCTION ${match[1]}\\.${match[2]}\\s*\\(`),`routine ${match[1]}.${match[2]}`);
 const contracts=[
  ['0020','billing_subscriptions',['agency_id','state','suspended','period_start','period_end','trial_end','grace_end','plan_id']],
  ['0020','billing_plans',['id','archived','features','limits']],['0020','billing_usage',['agency_id','metric','bucket','used','reserved']],
  ['0016','contract_templates',['agency_id','archived','is_default']],['0016','contract_template_versions',['agency_id']],
  ['0016','contract_objects',['agency_id','kind','state']],['0016','contract_generation_jobs',['agency_id']],['0016','contract_artifacts',['agency_id']],
  ['0022','contract_clause_versions',['agency_id']],['0022','contract_draft_inputs',['agency_id']],['0022','contract_confirmed_inputs',['agency_id']],['0022','contract_previews',['agency_id','expires_at']],
  ['0021','agency_signers',['agency_id','membership_id','enabled']],['0021','rental_operations',['agency_id','signer_id']],['0017','signing_sessions',['agency_id','expires_at','state']],
 ];
 const parsed=new Map();for(const version of new Set(contracts.map(c=>c[0])))parsed.set(version,await parse(sources.get(version)));
 for(const [version,table,columns]of contracts){const stmt=parsed.get(version).stmts.map(s=>s.stmt.CreateStmt).find(s=>s?.relation.schemaname==='app_private'&&s.relation.relname===table);assert.ok(stmt,table);const declared=stmt.tableElts.flatMap(e=>e.ColumnDef?[e.ColumnDef.colname]:[]);for(const column of columns)assert.ok(declared.includes(column),`${table}.${column}`);}
});
test('quota output is minimized and bounded, not a refresh or admission simulation',async()=>{
 const sql=await read();assert.match(sql,/invalid_limit_value_redacted/);assert.match(sql,/jsonb_typeof\(p\.limits->m\.metric\)='string'/);
 assert.match(sql,/m\.metric IN\('vehicles','team','templates','storage'\)/);assert.match(sql,/quota_rows_are_stored_counters_not_live_admission/);
 assert.match(sql,/LIMIT 81/);assert.match(sql,/LIMIT 80/);assert.match(sql,/OUTPUT_LIMIT_EXCEEDED_NO_GO/);
});
