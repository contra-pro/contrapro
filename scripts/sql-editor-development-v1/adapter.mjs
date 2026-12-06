// Pure offline SQL text derivation/parsing. No database/client/network imports.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {parse} from 'pgsql-parser';
export const sha=b=>createHash('sha256').update(b).digest('hex');
export const quote=s=>"'"+s.replaceAll("'","''")+"'";
export async function statements(sql){const bytes=Buffer.from(sql),ast=await parse(sql);return ast.stmts.map(s=>{const kind=Object.keys(s.stmt)[0];return {kind,node:s.stmt[kind],text:bytes.subarray(s.stmt_location??0,s.stmt_len?(s.stmt_location??0)+s.stmt_len:bytes.length).toString().trim()};});}
function once(sql,oldText,newText,kind){const index=sql.indexOf(oldText);assert(index>=0&&sql.indexOf(oldText,index+oldText.length)===-1,'Unique reviewed edit required');return {kind,originalStart:index,originalText:oldText,derivedText:newText};}
export async function derive(bytes,artifact,decisionHash){
 assert.equal(sha(bytes),artifact.sha256,'Immutable source changed');assert(/^[a-f0-9]{64}$/.test(decisionHash));assert(/^00(?:1[3-9]|2[0-8])$/.test(artifact.logical));
 const original=bytes.toString('utf8'),parts=await statements(original),target=parts.filter(s=>s.kind==='DoStmt'&&s.text.startsWith('DO $managed_target$'));
 assert.equal(target.length,1);assert(original.includes(target[0].text+';'));
 const newTarget=`SET LOCAL contratpro.dev_project_ref='gllsiklbvqpxzucvkehw';
SET LOCAL contratpro.dev_execution_channel='supabase-sql-editor-development';
SET LOCAL contratpro.dev_risk_decision_sha256=${quote(decisionHash)};
DO $sql_editor_target$ BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')<>'170011'
 OR current_setting('contratpro.dev_project_ref',true) IS DISTINCT FROM 'gllsiklbvqpxzucvkehw'
 OR current_setting('contratpro.dev_execution_channel',true) IS DISTINCT FROM 'supabase-sql-editor-development'
 OR current_setting('contratpro.dev_risk_decision_sha256',true) IS DISTINCT FROM ${quote(decisionHash)}
 THEN RAISE EXCEPTION 'SQL Editor development target/owner-decision binding mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname=current_user AND NOT rolsuper AND rolbypassrls AND rolcreaterole AND rolcreatedb AND rolreplication AND rolinherit AND rolcanlogin) THEN RAISE EXCEPTION 'Managed administrative principal attributes drifted';END IF;
 IF NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'Managed migration contender';END IF;
END $sql_editor_target$;`;
 const changes=[once(original,'-- MANAGED CURRENT-STATE CANDIDATE V1. PREPARED OFFLINE; EXECUTION NOT AUTHORIZED.','-- SQL EDITOR DEVELOPMENT ADAPTER V1. OWNER MANUAL EXECUTION ONLY AFTER PREFLIGHT.\n-- Original source comments below retain their historical meaning; see the new decision/manifest.','banner'),once(original,target[0].text+';',newTarget,'target-channel')];
 for(const name of ['managed_memberships','managed_default_acl','managed_auth_count']){
  const matches=parts.filter(s=>s.kind==='CreateTableAsStmt'&&s.node.into?.rel?.relname===name&&s.node.into.rel.relpersistence==='t');assert.equal(matches.length,1);assert.equal(matches[0].node.into.onCommit,'ONCOMMIT_NOOP');
  changes.push(once(original,'CREATE TEMP TABLE '+name+' AS ','CREATE TEMP TABLE '+name+' ON COMMIT DROP AS ','temp-lifetime'));
 }
 changes.sort((a,b)=>a.originalStart-b.originalStart);let sql=original,delta=0;for(const c of changes){c.derivedStart=c.originalStart+delta;delta+=c.derivedText.length-c.originalText.length;}for(const c of [...changes].reverse())sql=sql.slice(0,c.originalStart)+c.derivedText+sql.slice(c.originalStart+c.originalText.length);
 for(const c of changes){c.sourceSha256=artifact.sha256;c.derivedSha256=sha(sql);}
 await parse(sql);assert.equal(sha(reverseChanges(sql,changes)),artifact.sha256);return {sql,changes};
}
export function reverseChanges(sql,changes){assert.equal(sha(sql),changes[0].derivedSha256,'Derived bytes drifted');let text=sql;for(const c of [...changes].reverse()){assert.equal(text.slice(c.derivedStart,c.derivedStart+c.derivedText.length),c.derivedText);text=text.slice(0,c.derivedStart)+c.originalText+text.slice(c.derivedStart+c.derivedText.length);}assert.equal(sha(text),changes[0].sourceSha256);return Buffer.from(text);}
const foundation=`(SELECT count(*)=1 AND COALESCE(bool_and(id='0000_roles.sql' AND ordinal=0 AND checksum='21151a1df3618242132084c03f86916280e6c1503e3303b60c87a411beb098b7' AND runner_version=1),false) FROM migration_control.journal)`;
export function firstPreflight(manifest){
 const history=manifest.migrations[0].expectedHistory;
 return `-- READ ONLY. First confirm Dashboard project gllsiklbvqpxzucvkehw and SQL role postgres.
-- The project name below is the expected UI binding, not SQL proof of project identity.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='10s';
WITH h AS (
 SELECT ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version LIMIT 64) AS versions,
        (SELECT count(*) FROM supabase_migrations.schema_migrations) AS total
)
SELECT 'gllsiklbvqpxzucvkehw' AS project_ref_to_confirm_in_dashboard,
 current_database() AS database_name, current_user AS effective_role, session_user AS session_role,
 current_setting('server_version_num') AS postgres_version_num,
 current_setting('transaction_read_only') AS read_only,
 COALESCE((SELECT NOT rolsuper AND rolbypassrls AND rolcreaterole AND rolcreatedb AND rolreplication AND rolinherit AND rolcanlogin FROM pg_roles WHERE rolname=current_user),false) AS principal_matches_observed,
 h.total AS history_rows, h.versions AS observed_history,
 h.total=13 AND h.versions=ARRAY[${history.map(quote).join(',')}]::text[] AS history_exact_0000_0012,
 ${foundation} AS foundation_0000_checksum_matches,
 (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='r' AND n.nspname IN ('identity','tenancy','app_private','platform')) AS application_tables_including_platform,
 (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('identity','tenancy','app_private','platform') OR n.nspname='public' AND p.proname LIKE 'contratpro_%') AS application_functions,
 (SELECT count(*) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('identity','tenancy','app_private','platform','public')) AS application_rls_policies,
 (SELECT count(*) FROM auth.users) AS auth_user_count,
 (SELECT count(*) FROM storage.buckets) AS storage_bucket_count,
 (SELECT count(*) FROM storage.objects) AS storage_object_count
FROM h;
ROLLBACK;
`;
}
export async function semanticPreflight(source,storageSource,billingSource){
 const tags=['managed_baseline','managed_expressions','managed_role_baseline','managed_column_baseline','managed_default_guard','d2_history'];const parts=await statements(source),selected=[];
 for(const tag of tags){const matches=parts.filter(p=>p.kind==='DoStmt'&&p.text.startsWith('DO $'+tag+'$'));assert.equal(matches.length,1);selected.push(matches[0].text+';');}
 for(const [sql,tag] of [[storageSource,'managed_storage_authority'],[billingSource,'managed_platform_shape']]){const matches=(await statements(sql)).filter(p=>p.kind==='DoStmt'&&p.text.startsWith('DO $'+tag+'$'));assert.equal(matches.length,1);selected.push(matches[0].text+';');}
 return `-- READ ONLY semantic/current-authority preflight; no routine definitions returned.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='30s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='10s';
${selected.join('\n')}
DO $foundation_readonly$ BEGIN IF NOT ${foundation} THEN RAISE EXCEPTION 'Foundation journal mismatch; no repair';END IF;END $foundation_readonly$;
SELECT 'SEMANTIC_BASELINE_AND_CURRENT_CAPABILITIES_MATCH' AS status,
 42 AS expected_routines,305 AS expected_expressions,234 AS expected_column_contracts;
ROLLBACK;
`;
}
export function postcheck(manifest,artifact){
 const index=manifest.migrations.findIndex(a=>a.logical===artifact.logical);assert(index>=0);const prefix=manifest.migrations.slice(0,index+1),history=[...artifact.expectedHistory,artifact.file.match(/^([0-9]{14})_/)[1]],tables=[...new Set(prefix.flatMap(a=>a.expectedObjects.tables))],functions=[...new Set(prefix.flatMap(a=>a.expectedObjects.functions))],rls=prefix.flatMap(a=>a.expectedObjects.rls),newRoles=[...new Set(prefix.flatMap(a=>a.newRoles))];
 const tableSql=tables.map(t=>` IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(${quote(t)}) AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'Postcheck relation/owner mismatch';END IF;`).join('\n');
 const routineSql=functions.map(f=>{const [schema,name]=f.split('.');return ` IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname=${quote(schema)} AND p.proname=${quote(name)}) THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;`;}).join('\n');
 return `-- READ ONLY independent committed-state check after ${artifact.logical}; no migration replay.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='10s';
DO $sql_editor_postcheck$ BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' THEN RAISE EXCEPTION 'Postcheck principal/database mismatch';END IF;
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM ARRAY[${history.map(quote).join(',')}]::text[] THEN RAISE EXCEPTION 'Postcheck exact history mismatch; stop, no retry';END IF;
 IF NOT ${foundation} THEN RAISE EXCEPTION 'Postcheck original foundation journal mismatch';END IF;
${tableSql}
${routineSql}
${rls.map(r=>` IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(${quote(r.relation)}) AND ${r.flag}) THEN RAISE EXCEPTION 'Postcheck declared RLS mismatch';END IF;`).join('\n')}
${newRoles.map(r=>` IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname=${quote(r)}) THEN RAISE EXCEPTION 'Postcheck application role missing';END IF;`).join('\n')}
 IF EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace,LATERAL aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) a WHERE n.nspname||'.'||p.proname=ANY(ARRAY[${functions.map(quote).join(',')}]::text[]) AND p.prosecdef AND a.grantee=0 AND a.privilege_type='EXECUTE') THEN RAISE EXCEPTION 'Postcheck security-definer PUBLIC execute leak';END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=ANY(ARRAY[${newRoles.map(quote).join(',')}]::text[]) AND (rolsuper OR rolcanlogin OR rolbypassrls OR rolinherit OR rolcreaterole OR rolcreatedb OR rolreplication)) THEN RAISE EXCEPTION 'Postcheck application role widened';END IF;
END $sql_editor_postcheck$;
SELECT 'POSTCHECK_PASSED' AS status,${quote(artifact.logical)} AS logical_version,
 (SELECT count(*) FROM supabase_migrations.schema_migrations) AS history_rows,
 (SELECT count(*) FROM auth.users) AS auth_user_count,
 (SELECT count(*) FROM storage.buckets) AS storage_bucket_count,
 (SELECT count(*) FROM storage.objects) AS storage_object_count;
ROLLBACK;
`;
}
