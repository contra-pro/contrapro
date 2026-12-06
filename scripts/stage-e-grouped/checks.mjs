// Offline checks only; no build, provider, SQL, environment loading or runtime activation.
import {readFile,readdir,lstat,writeFile} from 'node:fs/promises';
import {resolve,relative} from 'node:path';import {createHash,randomUUID} from 'node:crypto';import assert from 'node:assert/strict';
import ts from 'typescript';
const root=resolve(import.meta.dirname,'../..'),app=resolve(root,'apps/web');
const action=process.argv[2];assert.ok(['typecheck','lint','inventory','snapshot','compare'].includes(action));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const protectedFiles=['apps/web/.next/BUILD_ID','apps/web/.next/required-server-files.json','apps/web/.next/standalone/apps/web/server.js','apps/web/next-env.d.ts','scripts/stage-e2-managed-env.cjs'];
async function fingerprints(){return Object.fromEntries(await Promise.all(protectedFiles.map(async f=>[f,hash(await readFile(resolve(root,f)))])));}
if(action==='snapshot'){
 const out=resolve(root,'.verification',`grouped-${randomUUID()}.json`);await writeFile(out,JSON.stringify(await fingerprints()),{flag:'wx'});console.log(JSON.stringify({status:'ACTIVE_ARTIFACTS_SNAPSHOTTED',file:relative(root,out)}));
}else if(action==='compare'){
 const file=resolve(root,process.argv[3]??'');assert.ok(relative(resolve(root,'.verification'),file).match(/^grouped-[a-f0-9-]+\.json$/));
 assert.deepEqual(await fingerprints(),JSON.parse(await readFile(file,'utf8')));console.log('ACTIVE_ARTIFACTS_UNCHANGED');
}else if(action==='typecheck'){
 const file=resolve(app,'tsconfig.json'),loaded=ts.readConfigFile(file,ts.sys.readFile);if(loaded.error)throw Error('TYPECHECK_CONFIG');
 const parsed=ts.parseJsonConfigFileContent(loaded.config,ts.sys,app,{noEmit:true,incremental:false},file),program=ts.createProgram(parsed.fileNames,parsed.options);
 const errors=[...parsed.errors,...ts.getPreEmitDiagnostics(program)];
 if(errors.length){console.log(ts.formatDiagnosticsWithColorAndContext(errors,{getCanonicalFileName:f=>f,getCurrentDirectory:()=>app,getNewLine:()=> '\n'}));process.exitCode=1;}else console.log('GROUPED_TYPESCRIPT_PASSED_NO_EMIT_NO_BUILD');
}else if(action==='lint'){
 const {ESLint}=await import('eslint');const engine=new ESLint({cwd:app}),results=await engine.lintFiles(['.']);
 const errors=results.reduce((n,r)=>n+r.errorCount,0),warnings=results.reduce((n,r)=>n+r.warningCount,0);
 if(errors||warnings){console.log(await(await engine.loadFormatter('stylish')).format(results));process.exitCode=1;}else console.log(JSON.stringify({status:'GROUPED_ESLINT_PASSED',files:results.length,errors,warnings}));
}else{
 const managed='supabase/migration-candidates/managed-current-state-v1',editor='supabase/migration-candidates/sql-editor-development-v3';
 const manifestBytes=await readFile(resolve(root,editor,'manifest.json'));assert.equal(hash(manifestBytes),'a5c21e1a603297bf10c96796d09dc29e3c87226916ca6cd95b99c8b38bc5b638');
 const manifest=JSON.parse(manifestBytes),source=JSON.parse(await readFile(resolve(root,managed,'manifest.json'),'utf8'));
 assert.equal(source.migrations.length,16);assert.equal(manifest.migrations.length,15);
 for(const row of source.migrations)assert.equal(hash(await readFile(resolve(root,managed,row.file))),row.sha256,`Managed candidate ${row.logical} drift`);
 for(const row of manifest.migrations){assert.equal(hash(await readFile(resolve(root,editor,row.file))),row.sha256);assert.equal(hash(await readFile(resolve(root,row.sourceFile))),row.sourceSha256);assert.equal(hash(await readFile(resolve(root,editor,row.verification.file))),row.verification.sha256);}
 const missing=[];let count=0;
 async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const full=resolve(dir,entry.name);assert.ok(!(await lstat(full)).isSymbolicLink());if(entry.isDirectory())await walk(full);else if(entry.name==='page.tsx'){
  const source=ts.createSourceFile(full,await readFile(full,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  function visit(node){if(ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node)){if(['AgencyWorkspace','AreaShell'].includes(node.tagName.getText(source))){count++;const props=node.attributes.properties.filter(ts.isJsxAttribute).map(p=>p.name.getText(source));if(!props.includes('agencyScope')||!props.includes('agencyName'))missing.push(relative(app,full));}}ts.forEachChild(node,visit);}visit(source);
 }}}
 await walk(resolve(app,'src/app/[locale]/app'));
 console.log(JSON.stringify({status:'LOCAL_MANIFESTS_AND_CONTEXT_INVENTORY_VERIFIED',managedCandidates:16,editorV3Derivatives:15,workspacePageElements:count,missingContextPages:[...new Set(missing)],remoteStateObserved:false,sqlExecuted:false}));
}
