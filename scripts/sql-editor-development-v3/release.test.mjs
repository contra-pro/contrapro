import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {resolve} from 'node:path';
import {sha,reverse,inventory} from './lifecycle.mjs';import {statements} from '../sql-editor-development-v1/adapter.mjs';
const root=resolve(import.meta.dirname,'../..'),dir=resolve(root,'supabase/migration-candidates/sql-editor-development-v3'),m=JSON.parse(await readFile(resolve(dir,'manifest.json')));
test('Pinned V3 artifacts and tooling, prior release, sources and unchanged independent postchecks remain intact',async()=>{
 assert.equal(sha(await readFile(resolve(root,m.previousRelease.path))),m.previousRelease.sha256);assert.equal(m.sqlExecuted,false);assert.equal(m.remoteConnection,false);assert.equal(m.finding.hostedRequestTransformationConfirmed,false);assert.equal(m.productionRecoveryQualificationRequired,true);
 for(const f of [m.checkpoint,m.adaptationDiff,m.temporaryInventory,...m.migrations.flatMap(a=>[a,a.verification])])assert.equal(sha(await readFile(resolve(dir,f.file))),f.sha256);
 for(const f of [...m.tooling,m.decision])assert.equal(sha(await readFile(resolve(root,f.path))),f.sha256);
 const diffs=JSON.parse(await readFile(resolve(dir,m.adaptationDiff.file)));assert.deepEqual(m.migrations.map(a=>a.logical),Array.from({length:15},(_,i)=>String(i+14).padStart(4,'0')));
 for(const a of m.migrations){assert.equal(sha(await readFile(resolve(root,a.sourceFile))),a.sourceSha256);assert.equal(sha(await readFile(resolve(root,a.inputV2File))),a.inputV2Sha256);
  assert.equal(sha(reverse(await readFile(resolve(dir,a.file),'utf8'),diffs.find(d=>d.logical===a.logical).changes)),a.inputV2Sha256);
  assert.equal(sha(await readFile(resolve(dir,a.verification.file))),sha(await readFile(resolve(root,'supabase/migration-candidates/sql-editor-development-v2',a.verification.file))));assert.equal(a.expectedHistoryBefore.length,Number(a.logical));
 }
});
test('Complete release SQL parses; exact checkpoint and all standalone postchecks remain READ ONLY with ROLLBACK',async()=>{
 for(const a of m.migrations){const sql=await readFile(resolve(dir,a.file),'utf8'),inv=await inventory(sql);assert.equal(inv.topLevelTemporaryTables.length,0);assert.equal(inv.allTemporaryDeclarations.length,6);}
 for(const f of [m.checkpoint,...m.migrations.map(a=>a.verification)]){const sql=await readFile(resolve(dir,f.file),'utf8'),parts=await statements(sql);assert(sql.includes('READ ONLY'));assert.deepEqual(parts.filter(s=>s.kind==='TransactionStmt').map(s=>s.node.kind),['TRANS_STMT_BEGIN','TRANS_STMT_ROLLBACK']);}
});
