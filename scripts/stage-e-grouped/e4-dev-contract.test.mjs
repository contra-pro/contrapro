import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,writeFileSync,readFileSync,cpSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {artifact,assertGate,e4Dist,e4Flags,sha,validateE4Environment,verifyHttps,verifySeal} from './e4-dev-contract.mjs';
import {buildCandidate,freePorts,prepareStart,migrationHashes} from './e4-dev-operations.mjs';
const id='SYNTHETIC_E4_BUILD_01';
const fixture=(copied=true)=>{
 const root=mkdtempSync(join(tmpdir(),'e4-dev-synthetic-'));
 const put=(path,bytes)=>{mkdirSync(join(root,path,'..'),{recursive:true});writeFileSync(join(root,path),bytes);};
 put('BUILD_ID',id);put(`standalone/apps/web/${e4Dist}/BUILD_ID`,id);put('standalone/apps/web/server.js','// synthetic');
 for(const route of ['app/rentals/page.js','app/rentals/new/page.js','app/rentals/[rentalId]/page.js','app/rental-action/route.js','app/document-action/route.js','app/operations-action/route.js','app/journal-action/route.js','app/signing-action/route.js','sign/page.js','sign/action/route.js','contract/page.js','contract/action/route.js'])put(`standalone/apps/web/${e4Dist}/server/app/[locale]/${route}`,'// synthetic');
 const asset='static/chunks/app/[locale]/app/rentals/page-aabb.js';put(asset,'synthetic JS');if(copied)put(`standalone/apps/web/${e4Dist}/${asset}`,'synthetic JS');
 for(const route of ['app/rentals','app/rentals/new','app/rentals/[rentalId]','sign','contract'])put(`standalone/apps/web/${e4Dist}/server/app/[locale]/${route}/page_client-reference-manifest.js`,JSON.stringify({synthetic:asset}));
 return {root,put,asset};
};
test('exact assets, encoded paths, guest locales and Access redirects; no external requests',async()=>{
 const {root,asset}=fixture(),e=artifact(root),paths=[];
 const result=await verifyHttps(e,async path=>{
  paths.push(path);
  if(path.startsWith('/_next/'))return new Response('synthetic JS');
  if(/\/(sign|contract)$/.test(path)){const locale=path.split('/')[1];return new Response(`<html lang="${locale}" dir="${locale==='ar'?'rtl':'ltr'}">${id}`);}
  return new Response(null,{status:302,headers:{location:'https://synthetic.cloudflareaccess.com/cdn-cgi/access/login/dev.smartrentsign.com'}});
 });
 assert.equal(result.staticAssetsVerified,1);assert.equal(result.accessRedirectsVerified,22);assert.equal(result.guestPagesVerified,4);assert.ok(paths.some(p=>p.includes('%5Blocale%5D')));assert.equal(e.files[asset],sha('synthetic JS'));
});
test('mismatched copied bytes, leaked secret and changed source fail closed',()=>{
 const {root,put,asset}=fixture();put(`standalone/apps/web/${e4Dist}/${asset}`,'wrong');assert.throws(()=>artifact(root),/STATIC_COPY/);
 put(asset,'synthetic-secret-value');put(`standalone/apps/web/${e4Dist}/${asset}`,'synthetic-secret-value');assert.throws(()=>artifact(root,['synthetic-secret-value']),/PUBLIC_SECRET/);
 assert.throws(()=>verifySeal(root,{sources:[{path:'BUILD_ID',sha256:'0'.repeat(64)}],preservedReferences:{}}),/SOURCE_CHANGED/);
 assert.throws(()=>verifySeal(root,{sources:[{path:'../outside',sha256:'0'.repeat(64)}],preservedReferences:{}}),/PATH_ESCAPE/);
});
test('HTTPS rejects an unprotected app, changed asset and wrong guest language',async()=>{
 const e=artifact(fixture().root);
 await assert.rejects(()=>verifyHttps(e,async()=>new Response('wrong')),/HTTPS_ASSET/);
 await assert.rejects(()=>verifyHttps(e,async p=>new Response(p.startsWith('/_next/')?'synthetic JS':'open')),/HTTPS_ACCESS/);
 await assert.rejects(()=>verifyHttps(e,async p=>p.startsWith('/_next/')?new Response('synthetic JS'):p.endsWith('/sign')?new Response('<html lang="en">'):new Response(null,{status:302,headers:{location:'https://dev.smartrentsign.com/cdn-cgi/access/login/x'}})),/HTTPS_GUEST/);
});
const env=()=>({...Object.fromEntries(e4Flags.map(k=>[k,'true'])),NODE_ENV:'production',CONTRATPRO_APP_ORIGIN:'https://dev.smartrentsign.com',NEXT_PUBLIC_SUPABASE_URL:'https://gllsiklbvqpxzucvkehw.supabase.co',CONTRATPRO_JOURNAL_ENCRYPTION_KEY_ID:'synthetic-enc',CONTRATPRO_JOURNAL_ATTESTATION_KEY_ID:'synthetic-att',CONTRATPRO_JOURNAL_ENCRYPTION_KEYS:JSON.stringify({'synthetic-enc':'a'.repeat(64)}),CONTRATPRO_JOURNAL_ATTESTATION_KEY:'b'.repeat(64),CONTRATPRO_AGENCY_OPERATIONS_SECRET:'c'.repeat(64),CONTRATPRO_DOCUMENT_RENDERER_SECRET:'d'.repeat(64),CONTRATPRO_SIGNING_SECRET:'e'.repeat(64),CONTRATPRO_DOCUMENT_FONT_PATH:'synthetic-font',CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY:'synthetic-storage'});
test('runtime refuses missing/same encryption authority and attestation authority or capability',()=>{
 assert.equal(validateE4Environment(env()),true);
 assert.throws(()=>validateE4Environment({...env(),CONTRATPRO_JOURNAL_ENCRYPTION_KEYS:'{}'}),/KEY_CONFIGURATION/);
 assert.throws(()=>validateE4Environment({...env(),CONTRATPRO_JOURNAL_ATTESTATION_KEY:'a'.repeat(64)}),/KEY_CONFIGURATION/);
 assert.throws(()=>validateE4Environment({...env(),CONTRATPRO_RENTAL_AMENDMENTS_VERIFIED:'false'}),/CAPABILITY_MISSING/);
});
test('activation needs fresh exact attestation and independently tested recovery; never a rollback-to-E3 assumption',()=>{
 const context={buildId:id,artifactSha256:'a'.repeat(64),migrationSha256:['b'.repeat(64)],now:Date.parse('2026-12-10T00:00:00Z')};
 const gate={schemaVersion:1,projectRef:'gllsiklbvqpxzucvkehw',...context,checkedAt:'2026-12-10T00:00:00Z',...Object.fromEntries(['ownerAuthorized','writesSuspended','oldApplicationStopped','historyAndSourcesVerified','pgcryptoAndAuthoritiesVerified','keysRecoverable','backupCurrent','isolatedRestoreVerified','storageBackupVerified','catalogAndSubscriptionVerified','postchecksPassed'].map(k=>[k,true]))};
 assert.equal(assertGate(gate,context),true);
 assert.throws(()=>assertGate({...gate,isolatedRestoreVerified:false},context),/ACTIVATION_PREREQUISITE/);
 assert.throws(()=>assertGate(gate,{...context,now:context.now+3600001}),/ACTIVATION_BINDING/);
 assert.throws(()=>assertGate({...gate,buildId:'wrong'},context),/ACTIVATION_BINDING/);
});
test('build orchestration restores pointers on failure and never passes private runtime authorities to compiler',async()=>{
 const {root,put}=fixture();
 put('apps/web/next-env.d.ts','pointer A');put('apps/web/tsconfig.json','pointer B');
 put('apps/web/.next-srs-e3-concurrency-dev/BUILD_ID','6vNajJ4W7ezYwAwrbY99V');
 put('docs/stage-e-e4-amendments-qualified-sources.json',JSON.stringify({sources:[],preservedReferences:{}}));
 put('docs/stage-e-e4-final-inclusion-manifest.json',JSON.stringify({baseline:'6a8a436730bc8d2ce23c783df41ff25afe687f39',files:[],fileCount:1}));
 let invocations=0;
 const fakeSpawn=(_node,args,options)=>{
  invocations++;assert.deepEqual(args.slice(-2),['build','--webpack']);assert.equal(options.env.CONTRATPRO_SRS_DEV_BUILD,'e4');
  assert.ok(!Object.keys(options.env).some(k=>/SECRET|ENCRYPTION|ATTESTATION/.test(k)));put('apps/web/next-env.d.ts','Next mutated A');put('apps/web/tsconfig.json','Next mutated B');
  const child=new EventEmitter();queueMicrotask(()=>child.emit('exit',1));return child;
 };
 await assert.rejects(()=>buildCandidate({...env(),NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_public_key'},fakeSpawn,root),/BUILD_FAILED/);
 assert.equal(invocations,1);assert.equal(readFileSync(join(root,'apps/web/next-env.d.ts'),'utf8'),'pointer A');assert.equal(readFileSync(join(root,'apps/web/tsconfig.json'),'utf8'),'pointer B');
});
test('successful synthetic build is separate, copied and sealed; an existing candidate cannot be replaced',async()=>{
 const {root,put}=fixture(),candidate=fixture(false);
 put('apps/web/next-env.d.ts','A');put('apps/web/tsconfig.json','B');put('apps/web/public/synthetic.txt','public');
 put('apps/web/.next-srs-e3-concurrency-dev/BUILD_ID','6vNajJ4W7ezYwAwrbY99V');
 put('docs/stage-e-e4-amendments-qualified-sources.json',JSON.stringify({sources:[{path:'migration/sql-editor-0038-test.sql',sha256:sha('synthetic migration')}],preservedReferences:{}}));put('migration/sql-editor-0038-test.sql','synthetic migration');
 put('docs/stage-e-e4-final-inclusion-manifest.json',JSON.stringify({baseline:'6a8a436730bc8d2ce23c783df41ff25afe687f39',files:[],fileCount:1}));
 const fakeSpawn=()=>{cpSync(candidate.root,join(root,'apps/web',e4Dist),{recursive:true});const child=new EventEmitter();queueMicrotask(()=>child.emit('exit',0));return child;};
 const result=await buildCandidate({...env(),NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_public_key'},fakeSpawn,root);
 assert.equal(result.status,'E4_BUILD_VERIFIED_NO_START');assert.equal(result.buildId,id);
 assert.equal(JSON.parse(readFileSync(join(root,'apps/web',e4Dist,'e4-artifact.json'),'utf8')).artifactSha256,result.artifactSha256);
 const runtime={...env(),NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_public_key'};
 assert.throws(()=>prepareStart(runtime,root),/PRIVATE_GATE_REQUIRED/);
 const gate={schemaVersion:1,projectRef:'gllsiklbvqpxzucvkehw',buildId:result.buildId,artifactSha256:result.artifactSha256,migrationSha256:migrationHashes(root),checkedAt:new Date().toISOString(),...Object.fromEntries(['ownerAuthorized','writesSuspended','oldApplicationStopped','historyAndSourcesVerified','pgcryptoAndAuthoritiesVerified','keysRecoverable','backupCurrent','isolatedRestoreVerified','storageBackupVerified','catalogAndSubscriptionVerified','postchecksPassed'].map(k=>[k,true]))};
 put('.tmp/synthetic-gate.json',JSON.stringify(gate));
 const launchEnv={...runtime,CONTRATPRO_E4_ACTIVATION_ATTESTATION:join(root,'.tmp/synthetic-gate.json')};
 assert.equal(prepareStart(launchEnv,root).evidence.buildId,id);
 put('.tmp/synthetic-gate.json',JSON.stringify({...gate,keysRecoverable:false}));
 assert.throws(()=>prepareStart(launchEnv,root),/ACTIVATION_PREREQUISITE/);
 await assert.rejects(()=>buildCandidate({...env(),NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_public_key'},fakeSpawn,root),/BUILD_BOUNDARY/);
});
test('real local HTTP transport preserves encoded URLs and cleanly closes isolated listener',async()=>{
 const evidence=artifact(fixture().root),seen=[];
 const server=createServer((request,response)=>{
  const path=request.url;seen.push(path);
  if(path.startsWith('/_next/')){response.end('synthetic JS');return;}
  if(/\/(sign|contract)$/.test(path)){const locale=path.split('/')[1];response.end(`<html lang="${locale}" dir="${locale==='ar'?'rtl':'ltr'}">${id}`);return;}
  response.writeHead(302,{location:'https://dev.smartrentsign.com/cdn-cgi/access/login/test'});response.end();
 });
 await new Promise(yes=>server.listen(0,'127.0.0.1',yes));
 try{
  const port=server.address().port;
  await assert.rejects(()=>freePorts([port]),/PORT_OCCUPIED/);
  const result=await verifyHttps(evidence,p=>fetch(`http://127.0.0.1:${port}${p}`,{redirect:'manual',signal:AbortSignal.timeout(2000)}));assert.equal(result.status,'E4_HTTPS_VERIFIED');assert.equal(seen.length,27);
 }finally{server.closeAllConnections();await new Promise(yes=>server.close(yes));}
});
test('automatic Next env files cannot silently introduce a public variable or leak a local secret',async()=>{
 const {root,put}=fixture(),candidate=fixture(false),secret='synthetic-local-only-authority';
 put('apps/web/next-env.d.ts','A');put('apps/web/tsconfig.json','B');put('apps/web/public/synthetic.txt','public');
 put('apps/web/.next-srs-e3-concurrency-dev/BUILD_ID','6vNajJ4W7ezYwAwrbY99V');
 put('docs/stage-e-e4-amendments-qualified-sources.json',JSON.stringify({sources:[{path:'migration/sql-editor-0038-test.sql',sha256:sha('synthetic')}],preservedReferences:{}}));put('migration/sql-editor-0038-test.sql','synthetic');
 put('docs/stage-e-e4-final-inclusion-manifest.json',JSON.stringify({baseline:'6a8a436730bc8d2ce23c783df41ff25afe687f39',files:[],fileCount:1}));
 const runtime={...env(),NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_public_key'};
 put('apps/web/.env.local','NEXT_PUBLIC_UNREVIEWED=synthetic');
 await assert.rejects(()=>buildCandidate(runtime,()=>{throw Error('Compiler must not run');},root),/UNREVIEWED_PUBLIC_ENV/);
 put('apps/web/.env.local','LOCAL_AUTHORITY='+secret);
 candidate.put(candidate.asset,secret);
 const fakeSpawn=()=>{cpSync(candidate.root,join(root,'apps/web',e4Dist),{recursive:true});const child=new EventEmitter();queueMicrotask(()=>child.emit('exit',0));return child;};
 await assert.rejects(()=>buildCandidate(runtime,fakeSpawn,root),/PUBLIC_SECRET/);
 assert.equal(readFileSync(join(root,'apps/web/.env.local'),'utf8'),'LOCAL_AUTHORITY='+secret);
});
