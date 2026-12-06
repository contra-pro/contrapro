// Offline SQL Editor adapter. No database/network/environment imports.
import assert from 'node:assert/strict';
import {statements,sha} from '../sql-editor-development-v1/adapter.mjs';
export {sha};
export const tempTables=['managed_memberships','managed_default_acl','managed_auth_count','managed_preservation','d2_authority'];
export const xidCheck="IF current_setting('contratpro.sql_editor_snapshot_xid',true) IS DISTINCT FROM pg_current_xact_id()::text THEN RAISE EXCEPTION 'SQL_EDITOR_SNAPSHOT_TRANSACTION_CHANGED';END IF;";
function patch(sql,originalText,derivedText,kind){const start=sql.indexOf(originalText);assert(start>=0&&sql.indexOf(originalText,start+originalText.length)===-1,'Unique reviewed edit required');return {kind,originalStart:start,originalText,derivedText};}
export async function derive(bytes,a){
 assert.equal(sha(bytes),a.sha256,'Pinned V2 input drift');assert(Number(a.logical)>=14&&Number(a.logical)<=28,'0013 is committed: never generate a replay');
 const original=bytes.toString(),parts=await statements(original),changes=[];
 assert.equal((original.match(/ON COMMIT DROP/g)||[]).length,5,'All five temporary-table lifetimes must be retained');
 assert.equal((original.match(/CREATE TEMP TABLE /g)||[]).length,5,'Complete known temporary inventory required');
 assert(parts.some(s=>s.kind==='DropStmt'&&s.text==='DROP FUNCTION pg_temp.d2_authorize(name)'),'Explicit temporary-function cleanup required');
 changes.push(patch(original,'-- SQL EDITOR DEVELOPMENT ADAPTER V2. OWNER MANUAL CONTINUATION ONLY AFTER CHECKPOINT.','-- SQL EDITOR DEVELOPMENT ADAPTER V3. OWNER MANUAL CONTINUATION ONLY AFTER CHECKPOINT.','banner'));
 for(const name of ['managed_preservation','d2_authority']){
  const found=parts.filter(s=>s.kind==='CreateStmt'&&s.node.relation?.relname===name);assert.equal(found.length,1);assert.equal(found[0].node.relation.relpersistence,'t');assert.equal(found[0].node.oncommit,'ONCOMMIT_DROP');
  const old=found[0].text+';',ddl=old.replace('CREATE TEMP TABLE '+name,'CREATE TEMP TABLE pg_temp.'+name);
  assert.notEqual(old,ddl);
  changes.push(patch(original,old,`DO $sql_editor_${name}$ BEGIN
 ${xidCheck}
 ${ddl}
 IF to_regclass('pg_temp.${name}') IS NULL THEN RAISE EXCEPTION 'SQL_EDITOR_TEMP_NOT_VISIBLE';END IF;
 EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION USING ERRCODE=SQLSTATE,MESSAGE='SQL_EDITOR_${name.toUpperCase()}_INIT_FAILED: '||SQLERRM;
END $sql_editor_${name}$;`,'temporary-table-declaration'));
 }
 const oldProbe=parts.find(s=>s.kind==='DoStmt'&&s.text.startsWith('DO $sql_editor_snapshots_ready$'));assert(oldProbe);
 changes.push(patch(original,oldProbe.text+';',`DO $sql_editor_snapshots_ready$ BEGIN
 ${xidCheck}
 IF ${tempTables.map(n=>"to_regclass('pg_temp."+n+"') IS NULL").join(' OR ')} THEN RAISE EXCEPTION 'SQL_EDITOR_TEMP_STATE_LOST_BEFORE_POSTCONDITIONS';END IF;
 IF to_regprocedure('pg_temp.d2_authorize(name)') IS NOT NULL THEN RAISE EXCEPTION 'SQL_EDITOR_TEMP_AUTHORITY_FUNCTION_NOT_REMOVED';END IF;
END $sql_editor_snapshots_ready$;`,'complete-lifetime-assertion'));
 changes.sort((a,b)=>a.originalStart-b.originalStart);let delta=0,sql=original;
 for(const c of changes){c.derivedStart=c.originalStart+delta;delta+=c.derivedText.length-c.originalText.length;}
 for(const c of [...changes].reverse())sql=sql.slice(0,c.originalStart)+c.derivedText+sql.slice(c.originalStart+c.originalText.length);
 for(const c of changes){c.sourceSha256=a.sha256;c.derivedSha256=sha(sql);}
 await statements(sql);assert.equal(sha(reverse(sql,changes)),a.sha256);return {sql,changes};
}
export function reverse(sql,changes){assert.equal(sha(sql),changes[0].derivedSha256);let out=sql;for(const c of [...changes].reverse()){assert.equal(out.slice(c.derivedStart,c.derivedStart+c.derivedText.length),c.derivedText);out=out.slice(0,c.derivedStart)+c.originalText+out.slice(c.derivedStart+c.derivedText.length);}assert.equal(sha(out),changes[0].sourceSha256);return Buffer.from(out);}
export async function inventory(sql){
 const parts=await statements(sql),lines=sql.split('\n');
 return {transactions:parts.filter(s=>s.kind==='TransactionStmt').map(s=>s.node.kind),topLevelTemporaryTables:parts.filter(s=>(s.kind==='CreateStmt'&&s.node.relation?.relpersistence==='t')||(s.kind==='CreateTableAsStmt'&&s.node.into?.rel?.relpersistence==='t')).map(s=>({kind:s.kind,text:s.text})),allTemporaryDeclarations:lines.flatMap((text,i)=>/CREATE\s+(?:TEMP|FUNCTION\s+pg_temp)/.test(text)?[{line:i+1,text}]:[]),referencesPathsAndRoles:lines.flatMap((text,i)=>/pg_temp\.|search_path|ON COMMIT|^SET (?:LOCAL )?ROLE|^RESET ROLE/.test(text)?[{line:i+1,text}]:[]),ctas:parts.filter(s=>s.kind==='CreateTableAsStmt').map(s=>s.text),tempAuthorityFunctionExplicitlyDropped:parts.some(s=>s.kind==='DropStmt'&&s.text==='DROP FUNCTION pg_temp.d2_authorize(name)')};
}
