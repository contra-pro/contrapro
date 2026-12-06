// Offline derivation only; no SQL client, network, environment or credentials.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {statements} from '../sql-editor-development-v1/adapter.mjs';import {parse} from 'pgsql-parser';
export const sha=b=>createHash('sha256').update(b).digest('hex');
export const snapshotTypes={
 managed_memberships:[['roleid','oid'],['member','oid'],['grantor','oid'],['admin_option','bool'],['inherit_option','bool'],['set_option','bool']],
 managed_default_acl:[['defaclrole','oid'],['defaclnamespace','oid'],['defaclobjtype','"char"'],['acl','text']],
 managed_auth_count:[['n','int8']]
};
const xidCheck=`IF current_setting('contratpro.sql_editor_snapshot_xid',true) IS DISTINCT FROM pg_current_xact_id()::text THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_TRANSACTION_CHANGED';END IF;`;
function edit(sql,originalText,derivedText,kind){const start=sql.indexOf(originalText);assert(start>=0&&sql.indexOf(originalText,start+originalText.length)===-1,'Unique original source statement required');return {kind,originalStart:start,originalText,derivedText};}
export async function deriveSnapshots(bytes,artifact){
 assert.equal(sha(bytes),artifact.sha256,'Immutable V1 input drift');const original=bytes.toString(),parts=await statements(original),changes=[];
 changes.push(edit(original,'-- SQL EDITOR DEVELOPMENT ADAPTER V1. OWNER MANUAL EXECUTION ONLY AFTER PREFLIGHT.','-- SQL EDITOR DEVELOPMENT ADAPTER V2. OWNER MANUAL CONTINUATION ONLY AFTER CHECKPOINT.','banner'));
 for(const [name,columns]of Object.entries(snapshotTypes)){
  const found=parts.filter(p=>p.kind==='CreateTableAsStmt'&&p.node.into?.rel?.relname===name);assert.equal(found.length,1);assert.equal(found[0].node.into.rel.schemaname,undefined);assert.equal(found[0].node.into.rel.relpersistence,'t');assert.equal(found[0].node.into.onCommit,'ONCOMMIT_DROP');
  const old=found[0].text+';',query=found[0].text.match(new RegExp('^CREATE TEMP TABLE '+name+' ON COMMIT DROP AS ([\\s\\S]+)$'))?.[1];assert(query&&query.startsWith('SELECT '));
  const ddl=`CREATE TEMP TABLE pg_temp.${name} (${columns.map(([column,type])=>column+' pg_catalog.'+type).join(',')}) ON COMMIT DROP;`;
  const block=`DO $sql_editor_${name}$ BEGIN
 ${name==='managed_memberships'?"PERFORM set_config('contratpro.sql_editor_snapshot_xid',pg_current_xact_id()::text,true);":xidCheck}
 ${ddl}
 INSERT INTO pg_temp.${name} ${query};
 IF to_regclass('pg_temp.${name}') IS NULL THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_NOT_VISIBLE';END IF;
 EXCEPTION WHEN OTHERS THEN
 RAISE EXCEPTION USING ERRCODE=SQLSTATE,MESSAGE='SQL_EDITOR_${name.toUpperCase()}_INIT_FAILED: '||SQLERRM;
END $sql_editor_${name}$;`;
  changes.push(edit(original,old,block,'snapshot-initializer'));
 }
 const marker='DO $managed_preserve_post$';assert.equal(original.split(marker).length,2);
 const probe=`DO $sql_editor_snapshots_ready$ BEGIN
 ${xidCheck}
 IF to_regclass('pg_temp.managed_memberships') IS NULL OR to_regclass('pg_temp.managed_default_acl') IS NULL OR to_regclass('pg_temp.managed_auth_count') IS NULL THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_STATE_LOST_BEFORE_POSTCONDITIONS';END IF;
END $sql_editor_snapshots_ready$;
${marker}`;
 changes.push(edit(original,marker,probe,'snapshot-visibility-assertion'));
 changes.sort((a,b)=>a.originalStart-b.originalStart);let delta=0,sql=original;for(const c of changes){c.derivedStart=c.originalStart+delta;delta+=c.derivedText.length-c.originalText.length;}for(const c of [...changes].reverse())sql=sql.slice(0,c.originalStart)+c.derivedText+sql.slice(c.originalStart+c.originalText.length);for(const c of changes){c.sourceSha256=artifact.sha256;c.derivedSha256=sha(sql);}
 await parse(sql);assert.equal(sha(reverse(sql,changes)),artifact.sha256);return {sql,changes};
}
export function reverse(sql,changes){assert.equal(sha(sql),changes[0].derivedSha256);let out=sql;for(const c of [...changes].reverse()){assert.equal(out.slice(c.derivedStart,c.derivedStart+c.derivedText.length),c.derivedText);out=out.slice(0,c.derivedStart)+c.originalText+out.slice(c.derivedStart+c.derivedText.length);}assert.equal(sha(out),changes[0].sourceSha256);return Buffer.from(out);}
export function checkpointSql(){return `-- READ ONLY: observe permanent state, never infer a past rollback from current-session temp tables.
-- Dashboard project must be gllsiklbvqpxzucvkehw, SQL role postgres.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='10s';
WITH h AS (
 SELECT count(*) AS n,ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version LIMIT 64) AS versions
 FROM supabase_migrations.schema_migrations
), t AS (
 SELECT count(*) FILTER(WHERE to_regclass(name) IS NOT NULL) AS present,
 jsonb_object_agg(name,to_regclass(name) IS NOT NULL) AS objects
 FROM (VALUES('tenancy.rental_contracts'),('app_private.rental_numbers'),('app_private.rental_creation_receipts'),('app_private.rental_confirmation_receipts')) v(name)
), f AS (
 SELECT count(DISTINCT n.nspname||'.'||p.proname) AS present FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname||'.'||p.proname=ANY(ARRAY['app_private.rental_member','app_private.rental_receipt_immutable','app_private.rental_history_guard','app_private.rental_price','app_private.rental_input','app_private.rental_number','app_private.rental_lock','app_private.rental_available','public.contratpro_rental_create','public.contratpro_rental_detail','public.contratpro_rental_list','app_private.rental_change','public.contratpro_rental_update_draft','public.contratpro_rental_confirm','public.contratpro_rental_start','public.contratpro_rental_complete','public.contratpro_rental_cancel','public.contratpro_rental_extend']::text[])
), b AS (
 SELECT ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200']::text[] AS versions
), l AS (
 SELECT count(*) AS holders FROM pg_locks WHERE locktype='advisory' AND classid=1129337680::oid AND objid=202611::oid AND objsubid=2 AND granted AND pid<>pg_backend_pid()
), r AS (SELECT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='contratpro_rental_writer') AS present)
SELECT current_database() AS database_name,current_user AS effective_role,session_user AS session_role,
 current_setting('server_version_num') AS postgres_version_num,h.n AS history_rows,h.versions AS observed_history,
 '20261120001300'=ANY(h.versions) AS version_0013_recorded,t.objects AS rental_tables,r.present AS rental_writer_role_exists,
 f.present AS rental_routine_names_present,l.holders AS other_migration_lock_holders,
 CASE WHEN current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' OR current_setting('server_version_num')<>'170011' OR l.holders<>0 THEN 'INCONSISTENT_OR_ACTIVE_STOP'
 WHEN h.n=13 AND h.versions=b.versions AND t.present=0 AND NOT r.present AND f.present=0 THEN 'NO_COMMITTED_0013_OBSERVED'
 WHEN h.n=14 AND h.versions=b.versions||ARRAY['20261120001300']::text[] AND t.present=4 AND r.present AND f.present=18 THEN '0013_PRESENT_RUN_POSTCHECK_DO_NOT_REAPPLY'
 ELSE 'INCONSISTENT_OR_ACTIVE_STOP' END AS checkpoint_status
FROM h CROSS JOIN t CROSS JOIN f CROSS JOIN b CROSS JOIN l CROSS JOIN r;
ROLLBACK;
`;}
