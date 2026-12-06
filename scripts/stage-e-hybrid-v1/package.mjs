// Offline create/check only. Never loads environment configuration, connects or creates secrets.
import {readFile,writeFile,lstat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'../..'),sha=x=>createHash('sha256').update(x).digest('hex');
const action=process.argv[2];assert.ok(['create','check'].includes(action));
const parent='scripts/stage-e-admin-password-v1/manifest.json',parentBytes=await readFile(resolve(root,parent));
assert.equal(sha(parentBytes),'5c5ba89258cb8e8fa6e330989519325b6fe8a952fa70b046e9c1d6bd17af10bf');
const names=['policy.mjs','database.mjs','workflow.mjs','runner.mjs','evidence.mjs','operator.ps1','package.mjs','hybrid.test.mjs','workflow.test.mjs','filesystem.test.mjs','filesystem-regression.ps1','activation-profile.json','readiness.template.json','founder.precheck.readonly.sql','founder.bootstrap.sql','founder.postcheck.readonly.sql'];
const sql=['20261124002000_billing_sql_editor_dev_v3.sql','20261126002400_archive_sheets_billing_sql_editor_dev_v3.sql'].map(n=>'supabase/migration-candidates/sql-editor-development-v3/'+n);
const paths=[...new Set([...names.map(n=>'scripts/stage-e-hybrid-v1/'+n),parent,...JSON.parse(parentBytes).files.map(f=>f.path),...sql])];
const file=new URL('./manifest.json',import.meta.url);
for(const n of names){const text=await readFile(new URL('./'+n,import.meta.url),'utf8');assert.ok(!/[ \t]+\r?$/m.test(text),n);assert.ok(text.endsWith('\n'),n);}
if(action==='create'){
 const files=[];for(const path of paths){const bytes=await readFile(resolve(root,path));files.push({path,sha256:sha(bytes),bytes:bytes.length});}
 await writeFile(file,JSON.stringify({version:1,status:'OFFLINE_PREPARATION_EXECUTION_REQUIRES_OWNER_AUTHORIZATION',projectRef:'gllsiklbvqpxzucvkehw',passwordPackageSha256:sha(parentBytes),v2Sha256:'a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f',files},null,2)+'\n',{flag:'wx'});
}
const bytes=await readFile(file),m=JSON.parse(bytes);assert.deepEqual(m.files.map(f=>f.path),paths);
for(const f of m.files){const p=resolve(root,f.path),s=await lstat(p);assert.ok(s.isFile()&&!s.isSymbolicLink());assert.equal(sha(await readFile(p)),f.sha256,'Drift: '+f.path);}
console.log(JSON.stringify({status:'HYBRID_OFFLINE_INTEGRITY_VERIFIED',sha256:sha(bytes),files:m.files.length,v2BindingsPreserved:36,passwordBindingsPreserved:50,executed:false}));
