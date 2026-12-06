// Offline inventory only; never connects to a database or reads environment files.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {statements,sha} from '../sql-editor-development-v1/adapter.mjs';
const root=resolve(import.meta.dirname,'../..'),dir=resolve(root,'supabase/migration-candidates/sql-editor-development-v2');
const m=JSON.parse(await readFile(resolve(dir,'manifest.json'))),inventory=[];
for(const a of m.migrations){
 const sql=await readFile(resolve(dir,a.file),'utf8'),parts=await statements(sql);
 const relevant=sql.split('\n').flatMap((text,i)=>/CREATE\s+(?:TEMP|FUNCTION\s+pg_temp)|pg_temp\.|search_path|ON COMMIT|^BEGIN;|^COMMIT;|^ROLLBACK|^SET (?:LOCAL )?ROLE|^RESET ROLE/.test(text)?[{line:i+1,text}]:[]);
 inventory.push({logical:a.logical,file:a.file,sha256:sha(sql),temporaryDeclarations:relevant.filter(r=>/CREATE\s+(?:TEMP|FUNCTION\s+pg_temp)/.test(r.text)),ctas:parts.filter(s=>s.kind==='CreateTableAsStmt').map(s=>s.text),transactions:parts.filter(s=>s.kind==='TransactionStmt').map(s=>s.node.kind),referencesAndPaths:relevant});
}
await statements(await readFile(resolve(import.meta.dirname,'checkpoint.sql'),'utf8'));
await writeFile(resolve(import.meta.dirname,'inventory-v2.json'),JSON.stringify(inventory,null,2)+'\n',{flag:'wx'});
const a=m.migrations.find(a=>a.logical==='0014');
console.log(JSON.stringify({checkpointParsed:true,migration0014:{file:a.file,sha256:a.sha256,verification:a.verification},inventory:inventory.map(a=>({logical:a.logical,declarations:a.temporaryDeclarations.map(r=>r.text),ctas:a.ctas.length,transactions:a.transactions}))}));
