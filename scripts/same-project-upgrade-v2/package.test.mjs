import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,rmdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {Readable,Writable,PassThrough} from 'node:stream';
import {EventEmitter} from 'node:events';
import {pipeline} from 'node:stream/promises';
import {parse} from 'pgsql-parser';
import {parsePlPgSQL} from 'libpg-query';
import {digest,encryptBuffer,decryptor,byteLimit} from './crypto.mjs';
import {dir,root,verify,privateEnvironment,backupArgs,classifyCheck,migrationPlan,requireReadiness,saveNew} from './core.mjs';
import {executePrepared,encryptedDump} from './runtime.mjs';
const bytes=await readFile(resolve(dir,'package.json')),hash=digest(bytes),policy=JSON.parse(await readFile(resolve(dir,'policy.json'))),manifest=JSON.parse(await readFile(resolve(root,policy.candidateDirectory,'manifest.json')));
test('package pins target, binary/CA resources and every original candidate without rewriting pending historical flags',async()=>{
 await verify(hash);assert.equal(policy.target.projectRef,'gllsiklbvqpxzucvkehw');assert.equal(policy.target.host,'aws-0-eu-west-1.pooler.supabase.com');assert.equal(policy.target.port,5432);assert.equal(policy.tools.dump.sha256,'eaa2d00935e0dd55a6ad7aa2f106d013dcb4e793b7e7d2c6df64bf5b60fbdcd7');assert.equal(manifest.baselineAcceptance,'OWNER_APPROVAL_PENDING');assert.deepEqual(manifest.historicalProvenance,{'0008':'UNKNOWN','0009':'UNKNOWN'});assert.equal(policy.readinessBindings,null);
 await assert.rejects(()=>verify('0'.repeat(64)));assert.equal(digest(await readFile(resolve(root,policy.candidateDirectory,'manifest.json'))),policy.candidateManifestSha256);
});
test('minimal missing-evidence SQL parses including all reused read-only guards; no mutations/provider RPCs/user record projection',async()=>{
 const sql=await readFile(resolve(dir,'compatibility.sql'),'utf8'),ast=await parse(sql);assert(ast.stmts.length>8);await parsePlPgSQL(sql);
 assert(/BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;/.test(sql));assert(sql.trim().endsWith('ROLLBACK;'));assert(!/\b(?:INSERT|UPDATE|DELETE|ALTER|CREATE|DROP|COPY|TRUNCATE|GRANT|REVOKE|pg_sleep|dblink|set_config)\b/i.test(sql.replace(/'[^']*'/g,"''").replace(/--[^\n]*/g,'')));
 for(const name of ['platformId','platformState','policyConfigured','storageTriggers','providerOwners','requiredAuthority','history','externalDependencies','extensions'])assert(sql.includes("'"+name+"'"));
 assert(!/SELECT\s+\*\s+FROM\s+(auth|storage)\./i.test(sql));assert(!sql.includes('pg_authid'));assert(!sql.includes('vault.'));assert(!sql.includes('rolpassword'));
 for(const expected of ['5s','2s','10s','Managed observed routine baseline drift','Managed observed column contract drift','D2 exact predecessor history mismatch'])assert(sql.includes(expected));
});
test('backup argument vector is scoped, consistent custom archive with owner/ACL/data retained and no secrets/reset/trigger-disable',()=>{
 const args=backupArgs(policy);assert(args.includes('--format=custom'));for(const s of ['public','auth','storage','identity','tenancy','app_private','platform','migration_control','supabase_migrations'])assert(args.includes('--schema='+s));
 for(const forbidden of ['--schema=vault','--schema-only','--data-only','--no-owner','--no-acl','--enable-row-security','--clean','--create','--disable-triggers','--dbname','--password'])assert(!args.includes(forbidden));
 assert(args.includes('-w'));assert(args.includes('--lock-wait-timeout=2000'));assert(args.every(x=>!x.includes('://')));
});
test('private restore-comparison fingerprints generate only bounded SELECTs, include duplicate rows and remain in READ ONLY/ROLLBACK',async()=>{
 const sql=await readFile(resolve(dir,'fingerprints.sql'),'utf8');await parse(sql.replace(/^\\gexec$/m,';'));await parsePlPgSQL(sql.replace(/^\\gexec$/m,';'));
 assert(sql.includes('>128'));assert(sql.includes('string_agg(h'));assert(sql.includes('ORDER BY h'));assert(!sql.includes('DISTINCT'));assert(sql.includes('READ ONLY'));assert(sql.trim().endsWith('ROLLBACK;'));assert.equal((sql.match(/\\gexec/g)??[]).length,1);assert(!/COPY|INSERT INTO|UPDATE |DELETE |pg_authid|vault\./i.test(sql));
});
test('minimal child environment has exact verify-full route; no ambient env inheritance or policy override',()=>{
 const clean={PGPASSWORD:'synthetic-not-a-real-password',CP_BACKUP_PASSPHRASE:'synthetic-independent-long-passphrase',NODE_OPTIONS:'   ',UNRELATED_SECRET:'never inherit'};
 const e=privateEnvironment(clean,policy,'C:/private-synthetic',{execArgv:[]});assert.equal(e.PGHOST,policy.target.host);assert.equal(e.PGSSLMODE,'verify-full');assert.equal(e.PGSSLROOTCERT,policy.tools.ca.path);assert(!Object.hasOwn(e,'UNRELATED_SECRET'));assert(!Object.hasOwn(e,'CP_BACKUP_PASSPHRASE'));assert(!Object.hasOwn(e,'NODE_OPTIONS'));assert(e.PGOPTIONS.includes('default_transaction_read_only=on'));
 for(const extra of [{NODE_OPTIONS:'--require guard.cjs'},{NODE_OPTIONS:'--dns-result-order=ipv4first'},{NODE_DEBUG:''},{PGSERVICE:'other'},{PGSSLMODE:'disable'},{SUPABASE_URL:'synthetic'}])assert.throws(()=>privateEnvironment({...clean,...extra},policy,'C:/private-synthetic',{execArgv:[]}));
 assert.throws(()=>privateEnvironment(clean,policy,'C:/private-synthetic',{execArgv:['--require','enforced-policy.cjs']}));
 const w=privateEnvironment(clean,policy,'C:/private-synthetic',{write:true,recoveryHash:'a'.repeat(64),execArgv:[]});assert(w.PGOPTIONS.includes('contratpro.managed_recovery_receipt='));assert(w.PGOPTIONS.includes('contratpro.managed_client_tls=verify-full'));
});
test('AES-GCM envelope roundtrip authenticates header, payload and tag; wrong key/truncation/tamper never releases accepted plaintext',async()=>{
 const pass='synthetic-offline-test-passphrase-only',plain=Buffer.from('SYNTHETIC AUTH-STYLE FIXTURE; NO REAL DATA'),enc=encryptBuffer(plain,pass);
 const decode=async(b,p=pass)=>{const d=decryptor(b.subarray(0,36),b.subarray(-16),p),parts=[];await pipeline(Readable.from([b.subarray(36,-16)]),d,new Writable({write(chunk,_e,cb){parts.push(chunk);cb();}}));return Buffer.concat(parts);};
 assert.deepEqual(await decode(enc),plain);await assert.rejects(()=>decode(enc,'wrong-synthetic-passphrase'));
 for(const i of [0,8,24,36,enc.length-1]){const changed=Buffer.from(enc);changed[i]^=1;await assert.rejects(()=>decode(changed));}await assert.rejects(()=>decode(enc.subarray(0,-1)));
 assert.throws(()=>encryptBuffer(plain,'too-short'));await assert.rejects(()=>pipeline(Readable.from([Buffer.alloc(11)]),byteLimit(10),new Writable({write(_c,_e,cb){cb();}})));
});
test('streamed backup bounds, child failure and termination confirmation use no real process, credentials or connection',async()=>{
 const temp=await mkdtemp(resolve(tmpdir(),'contratpro-offline-stream-')),files=[];
 try{for(const mode of ['success','exit-error','timeout','overflow']){
  let kills=0;const launch=(_exe,_args,options)=>{assert.equal(options.shell,false);assert.equal(options.windowsHide,true);const child=new EventEmitter();child.pid=12345;child.stdout=new PassThrough();child.stderr=new PassThrough();child.unref=()=>{};child.kill=()=>{kills++;setImmediate(()=>{child.stdout.end();child.stderr.end();child.emit('close',null);});return true;};
   if(mode!=='timeout')setImmediate(()=>{child.stdout.end(Buffer.alloc(mode==='overflow'?1024:16));child.stderr.end();setImmediate(()=>child.emit('close',mode==='exit-error'?1:0));});return child;};
  const path=resolve(temp,mode+'.enc');files.push(path);
  const r=await encryptedDump('MOCK-ONLY',[],{},path,'synthetic-stream-passphrase-only',{dumpMs:50,dumpBytes:128,diagnosticBytes:128},{launch});
  assert.equal(r.terminationConfirmed,true);assert.equal(r.pid,12345);if(mode==='success')assert.equal(r.status,'ENCRYPTED_DUMP_CAPTURED');else assert.notEqual(r.status,'ENCRYPTED_DUMP_CAPTURED');if(mode==='timeout')assert(kills>0);
 }}finally{for(const p of files)await rm(p);await rmdir(temp);}
});
const good=()=>({id:'CP-COMPATIBILITY-V1',database:'postgres',session:'postgres',effective:'postgres',version:'170011',readOnly:'on',isolation:'repeatable read',history:policy.predecessor,authUsers:2,platformId:'uuid',platformState:'text',policyConfigured:true,requiredAuthority:true,incompleteTriggerDefinitions:0,storageTriggers:[],relevantRoles:[],memberships:[],storageObjects:0,storageBuckets:0,unexpectedSchemas:[],externalDependencies:0});
test('fresh target, Auth/data/Storage/authority drift fail closed rather than automatically adopting new evidence',()=>{
 assert.equal(classifyCheck(good(),policy).faithfulUpgradeAccepted,false);
 for(const delta of [{session:'service_role'},{database:'other'},{version:'170012'},{readOnly:'off'},{isolation:'read committed'},{authUsers:1},{authUsers:3},{history:[]},{platformId:'text'},{platformState:null},{policyConfigured:false},{requiredAuthority:false},{storageObjects:1},{storageBuckets:1},{incompleteTriggerDefinitions:1},{unexpectedSchemas:['unreviewed']},{externalDependencies:1}])assert.throws(()=>classifyCheck({...good(),...delta},policy));
});
test('ordered continuation never replays committed versions; history does not prove commit/authority/preservation postconditions',()=>{
 assert.equal(migrationPlan(policy,manifest,policy.predecessor).length,16);
 const history=[...policy.predecessor,...manifest.migrations.slice(0,10).map(m=>m.file.slice(0,14))];assert.throws(()=>migrationPlan(policy,manifest,history));
 const checkpoint={unknownCommit:false,validatedPostconditions:true,evidenceSha256:'a'.repeat(64),commits:manifest.migrations.slice(0,10).map(m=>({logical:m.logical,sha256:m.sha256}))};
 assert.equal(migrationPlan(policy,manifest,history,checkpoint)[0].logical,'0023');assert.throws(()=>migrationPlan(policy,manifest,history,{...checkpoint,unknownCommit:true}));assert.throws(()=>migrationPlan(policy,manifest,[...history,'unexpected'],checkpoint));assert.throws(()=>migrationPlan(policy,manifest,history,{...checkpoint,commits:[]}));
});
test('atomic history follows exact authority/default ACL and Auth/row preservation checks; managed SQL remains immutable',async()=>{
 for(const m of manifest.migrations){const sql=await readFile(resolve(root,policy.candidateDirectory,m.file),'utf8');assert.equal(digest(sql),m.sha256);assert(sql.includes('EXCEPT ALL'));assert(sql.includes('Managed Auth user cardinality changed'));assert(sql.includes('Managed exact default ACL restoration failed'));assert(sql.includes('Managed previous grantor edge changed'));assert(sql.indexOf('END $managed_preserve_post$;')<sql.indexOf('INSERT INTO supabase_migrations.schema_migrations(version)'));assert(sql.indexOf('INSERT INTO supabase_migrations.schema_migrations(version)')<sql.lastIndexOf('COMMIT;'));}
});
test('unbound export/integrity receipts cannot authorize managed execution; no credential access or transport before refusal',async()=>{
 assert.throws(()=>requireReadiness(policy,{recoveryProven:true}),/STAGE_D_BLOCKED/);let connections=0;await assert.rejects(()=>executePrepared('not-a-directory',hash,{},{env:{},transport:async()=>{connections++;}}),/STAGE_D_BLOCKED/);assert.equal(connections,0);
 const runtime=await readFile(resolve(dir,'runtime.mjs'),'utf8');assert(runtime.includes('STOPPED_COMMIT_STATE_REQUIRES_READONLY_RECONCILIATION'));assert(runtime.includes('No retry: commit outcome must be reviewed'));assert(runtime.includes('delete childEnv.PGPASSWORD'));assert(!runtime.includes('setInterval'));
});
test('exclusive receipts prevent overwrite and original evidence is never edited',async()=>{
 const temp=await mkdtemp(resolve(tmpdir(),'contratpro-offline-receipt-'));try{await saveNew(temp,'receipt.json',{synthetic:true});await assert.rejects(()=>saveNew(temp,'receipt.json',{synthetic:false}),e=>e.code==='EEXIST');assert.deepEqual(JSON.parse(await readFile(resolve(temp,'receipt.json'))),{synthetic:true});}finally{await rm(resolve(temp,'receipt.json'));await rmdir(temp);}
});
test('PowerShell operator keeps private ACL, masked secrets, nonce receipts and existing execution policies',async()=>{
 const ps=await readFile(resolve(dir,'operator.ps1'),'utf8');for(const text of ['-AsSecureString','ZeroFreeBSTR','CreateNew','Assert-NoLinks','Assert-PrivateAcl','SAME-PROJECT-BACKUP-V1:gllsiklbvqpxzucvkehw','SAME-PROJECT-ARCHIVE-INTEGRITY-V1','STAGE_D_BLOCKED','ConfirmQuiescence','ConfirmIndependentPassphraseEscrow'])assert(ps.includes(text));assert(!/Set-ExecutionPolicy|ExecutionPolicy\s+Bypass|\.env|Start-Process|service.role/i.test(ps));
 const cli=await readFile(resolve(dir,'runner.mjs'),'utf8');assert(!cli.includes('process.env.PGPASSWORD'));assert(!cli.includes('console.error(error'));
});
