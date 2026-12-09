// E4.5 representative synthetic baseline: provider facades and historical markers are not deployed source provenance.
// E4.1–4.4 source bytes remain immutable. Sequential guarded candidate installation and independent checks.
// Synthetic PostgreSQL 17 only. No environment DB URL, existing cluster or remote access.
import {createHash,createHmac} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import assert from 'node:assert/strict';
import pg from 'pg';
import {eligibilityFixture,eligibilityMigrationPath} from '../../packages/infrastructure/database/tests/fixtures/e4-eligibility.ts';
const root=realpathSync('.');assert.equal(realpathSync(new URL('../..',import.meta.url)),root);
const manifest=JSON.parse(readFileSync('scripts/d2-native/resource-manifest.json','utf8')),binaries=manifest.resourceRoot;
for(const entry of manifest.files)assert.equal(createHash('sha256').update(readFileSync(join(binaries,entry.file))).digest('hex'),entry.sha256,'PostgreSQL resource mismatch');
const parent=resolve(root,'.tmp/e45-integration');mkdirSync(parent,{recursive:true});
const home=join(parent,`${Date.now()}-${process.pid}`);mkdirSync(home);const data=join(home,'data');
const reservation=createServer();await new Promise((yes,no)=>{reservation.once('error',no);reservation.listen(0,'127.0.0.1',yes);});
const port=reservation.address().port;await new Promise(yes=>reservation.close(yes));
const env={...process.env};for(const key of Object.keys(env))if(/^PG/.test(key))delete env[key];
const run=(name,args)=>new Promise((yes,no)=>{
 const child=spawn(join(binaries,'bin',`${name}.exe`),args,{env,windowsHide:true,stdio:['ignore','pipe','pipe']});let output='';
 child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>output+=x);
 const timer=setTimeout(()=>{child.kill();no(Error(`${name}: timeout`));},60000);
 child.on('error',error=>{clearTimeout(timer);no(error);});child.on('exit',code=>{clearTimeout(timer);code===0?yes():no(Error(`${name}: ${output}`));});
});
let started=false;const connections=[];
try{
 await run('initdb',['-D',data,'-U','postgres','--auth-local=trust','--auth-host=trust','--encoding=UTF8','--locale=C']);
 await run('pg_ctl',['-D',data,'-l',join(home,'postgres.log'),'-o',`-h 127.0.0.1 -p ${port} -c max_connections=8 -c shared_buffers=16MB -c work_mem=1MB -c timezone=UTC`,'-w','-t','30','start']);started=true;
 const connect=async name=>{const c=new pg.Client({host:'127.0.0.1',port,user:'postgres',database:'postgres',application_name:name,connectionTimeoutMillis:5000,query_timeout:20000});await c.connect();connections.push(c);
  assert.equal((await c.query("SELECT current_setting('data_directory') AS dir")).rows[0].dir.replaceAll('\\','/'),data.replaceAll('\\','/'));
  await c.query("SET statement_timeout='15s'; SET lock_timeout='10s'");return c;};
 const a=await connect('e4-transition'),b=await connect('e4-vehicle-edit'),observer=await connect('e4-observer');
 const db={exec:sql=>a.query(sql),query:(sql,values)=>a.query(sql,values)};
 const f=await eligibilityFixture(db,false),source33=readFileSync(eligibilityMigrationPath,'utf8');
 assert.equal(createHash('sha256').update(source33).digest('hex'),'ac023fc70f3c3cd2d09cf45f9049ae0b82d607c76189bd3636e2cf8fc084c925');
 const versions=source33.match(/DECLARE expected text\[\]:=ARRAY\[([^\]]+)\]/)[1];
 await a.query(`CREATE SCHEMA supabase_migrations; CREATE TABLE supabase_migrations.schema_migrations(version text PRIMARY KEY); INSERT INTO supabase_migrations.schema_migrations SELECT unnest(ARRAY[${versions}]);`);
 // Reconstruct the current 0031 A1 source from its six pinned replacements.
 {const row=(await a.query("SELECT replace(prosrc,E'\\r\\n',E'\\n') AS body,pg_get_functiondef(oid) AS definition FROM pg_proc WHERE oid='public.contratpro_a1(text,text)'::regprocedure")).rows[0];
  assert.equal(createHash('sha256').update(row.body).digest('hex'),'4509a0aecb73da2768ec83dd4df8131eb8dc6d818444e1d95d0ff38b8482e3be');
  let body=row.body;const patch=readFileSync('supabase/migration-candidates/sql-editor-0031-team-roles-v2/20261205003100_preserve_member_roles.sql','utf8');
  for(const m of patch.matchAll(/\$old\$([\s\S]*?)\$old\$,\s*\$new\$([\s\S]*?)\$new\$/g)){assert.equal(body.split(m[1]).length,2);body=body.replace(m[1],()=>m[2]);}
  assert.equal(createHash('sha256').update(body).digest('hex'),'b06ae1c432ea85f5b52b71fa53e5967c063338a1b32724bf3e32138b4e26a39a');await a.query(row.definition.replace(row.body,()=>body));
 }

 const check33=async status=>{const results=await a.query(readFileSync('supabase/verification/stage-e-e4-driver-eligibility.readonly.sql','utf8'));const v=results.find(r=>r.rows?.[0]?.e4_driver_installation)?.rows[0].e4_driver_installation;assert.equal(v?.status,status);assert.ok(Object.values(v.checks).every(x=>x===true));return v;};
 const before33=await check33('E4_DRIVER_INSTALL_PRECHECK_READY');await a.query(source33);const after33=await check33('E4_DRIVER_INSTALL_POSTCHECK_PASSED');for(const k of ['business_sha256','existing_policies_sha256','existing_authorizations_sha256'])assert.equal(before33[k],after33[k]);
 await assert.rejects(()=>a.query(source33),e=>e.message==='0033_PREDECESSOR_MISMATCH_NO_REPLAY');await a.query('ROLLBACK');console.log('E45_0033_INDEPENDENT_PRE_POST_NO_REPLAY_PASSED');
 const expectedHashes={"0033":"ac023fc70f3c3cd2d09cf45f9049ae0b82d607c76189bd3636e2cf8fc084c925","0034":"789bea6c13a241f27c6a4465d43c11f7a3ad3c8be1a1cbab3fed66bd0f5f582b","0035":"0835442491c2372544302826ac4089e6ab51d061a51faa862d4ccc65f9270525","0036":"7ff2df5d9fe8b1fba12ae3f2874eaabbfce824e63859a6d056d0197f7458dde9"};for(const [n,h] of Object.entries(expectedHashes)){const p=({'0033':'supabase/migration-candidates/sql-editor-0033-driver-eligibility/20261208003300_rental_driver_eligibility.sql','0034':'supabase/migration-candidates/sql-editor-0034-rental-inspections/20261208003400_rental_inspections.sql','0035':'supabase/migration-candidates/sql-editor-0035-rental-commands/20261209003500_rental_commands.sql','0036':'supabase/migration-candidates/sql-editor-0036-rental-workflow/20261209003600_rental_workflow.sql'})[n];assert.equal(createHash('sha256').update(readFileSync(p)).digest('hex'),h);}
 const source34=readFileSync('supabase/migration-candidates/sql-editor-0034-rental-inspections/20261208003400_rental_inspections.sql','utf8');
 const check=async expected=>{const results=await a.query(readFileSync('supabase/verification/stage-e-e4-operational.readonly.sql','utf8'));
  const result=results.find(r=>r.rows?.[0]?.e4_operational_installation)?.rows[0].e4_operational_installation;
  assert.equal(result?.status,expected);assert.ok(Object.values(result.checks).every(v=>v===true));return result;};
 const precheck=await check('E4_OPERATIONAL_INSTALL_PRECHECK_READY');
 const before=await f.fingerprint();await a.query(source34);assert.equal(await f.fingerprint(),before);
 const postcheck=await check('E4_OPERATIONAL_INSTALL_POSTCHECK_PASSED');
 for(const key of ['business_sha256','existing_policies_sha256','existing_authorizations_sha256'])assert.equal(postcheck[key],precheck[key]);
 await assert.rejects(()=>a.query(source34),error=>error.message==='0034_PREDECESSOR_MISMATCH_NO_REPLAY');await a.query('ROLLBACK');
 console.log('E4_OPERATIONAL_FORWARD_NATIVE_PASSED history=35 noReplay=true businessRowsUnchanged=true');
 const actor=async c=>{await c.query('BEGIN; SET LOCAL ROLE authenticated');await c.query("SELECT set_config('request.jwt.claim.sub',$1,true)",[f.subject]);};
 const apid=(await a.query('SELECT pg_backend_pid() AS pid')).rows[0].pid,bpid=(await b.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
 const waiting=async pid=>{const end=Date.now()+5000;while(Date.now()<end){if((await observer.query('SELECT cardinality(pg_blocking_pids($1))>0 AS blocked',[pid])).rows[0].blocked)return;await new Promise(yes=>setTimeout(yes,25));}throw Error('Expected concurrent wait absent');};
 const inspectInput=(mileage=10010)=>({mileage,fuelLevel:4,exterior:'good',interior:'good',damagePresent:false,damage:'',notes:'Synthetic local race',occurredAt:new Date().toISOString(),roadworthy:true,legacyAcknowledged:false});
 const inspectSQL='SELECT public.contratpro_rental_inspect($1,$2,$3,$4,$5,$6,$7::jsonb) AS value';
 const args=(r,stage,input,key=f.key())=>[f.agency,r.id,r.version,key,r.vehicleVersion,stage,input];
 const fresh=async()=>f.rental(await f.client());
 const confirmed=async()=>{const r=await fresh(),c=await f.rpc('confirm',[f.agency,r.id,r.version,f.key()]);return {...r,version:c.version,vehicleVersion:1};};

 const source35=readFileSync('supabase/migration-candidates/sql-editor-0035-rental-commands/20261209003500_rental_commands.sql','utf8');
 const financialCheck=async status=>{const results=await a.query(readFileSync('supabase/verification/stage-e-e4-financial.readonly.sql','utf8'));const value=results.find(x=>x.rows?.[0]?.e4_financial_installation)?.rows[0].e4_financial_installation;assert.equal(value?.status,status);assert.equal(value.passed,true);assert.ok(Object.values(value.checks).every(x=>x===true));return value;};
 const financialBefore=await financialCheck('E4_FINANCIAL_INSTALL_PRECHECK_READY');
 const authorities=async()=>JSON.stringify((await a.query("SELECT jsonb_build_object('edges',(SELECT jsonb_agg(to_jsonb(x) ORDER BY oid) FROM pg_auth_members x),'policies',(SELECT jsonb_agg(to_jsonb(x) ORDER BY schemaname,tablename,policyname) FROM pg_policies x WHERE tablename<>'rental_command_receipts')) AS value")).rows);
 const authorityBefore=await authorities(),businessBefore=await f.fingerprint();await a.query(source35);assert.equal(await f.fingerprint(),businessBefore);assert.equal(await authorities(),authorityBefore);
 const financialAfter=await financialCheck('E4_FINANCIAL_INSTALL_POSTCHECK_PASSED');for(const key of ['business_sha256','existing_policies_sha256','existing_authorizations_sha256'])assert.equal(financialAfter[key],financialBefore[key]);
 await assert.rejects(()=>a.query(source35),error=>error.message==='0035_PREDECESSOR_MISMATCH_NO_REPLAY');await a.query('ROLLBACK');
 console.log('E4_FINANCIAL_FORWARD_NATIVE_PASSED history=36 noReplay=true businessRowsUnchanged=true existingAuthoritiesUnchanged=true');

 const source36=readFileSync('supabase/migration-candidates/sql-editor-0036-rental-workflow/20261209003600_rental_workflow.sql','utf8');
 const workflowCheck=async status=>{const results=await a.query(readFileSync('supabase/verification/stage-e-e4-workflow.readonly.sql','utf8'));const value=results.find(x=>x.rows?.[0]?.e4_workflow_installation)?.rows[0].e4_workflow_installation;assert.equal(value?.status,status);assert.equal(value.passed,true);assert.ok(Object.values(value.checks).every(x=>x===true));return value;};
 const workflowBefore=await workflowCheck('E4_WORKFLOW_INSTALL_PRECHECK_READY');
 const business36=await f.fingerprint(),authority36=await authorities();await a.query(source36);assert.equal(await f.fingerprint(),business36);assert.equal(await authorities(),authority36);
 const workflowAfter=await workflowCheck('E4_WORKFLOW_INSTALL_POSTCHECK_PASSED');for(const key of ['business_sha256','policies_sha256','authorizations_sha256'])assert.equal(workflowBefore[key],workflowAfter[key]);
 await assert.rejects(()=>a.query(source36),error=>error.message==='0036_PREDECESSOR_MISMATCH_NO_REPLAY');await a.query('ROLLBACK');
 console.log('E4_WORKFLOW_FORWARD_NATIVE_PASSED history=37 noReplay=true businessRowsUnchanged=true existingAuthoritiesUnchanged=true');
 const integrated=await a.query(readFileSync('supabase/verification/stage-e-e4-integrated.readonly.sql','utf8'));const final=integrated.find(x=>x.rows?.[0]?.e4_integrated_installation)?.rows[0].e4_integrated_installation;assert.equal(final?.passed,true);writeFileSync(join(home,'integrated-installation.json'),JSON.stringify(final,null,2));console.log('E45_INTEGRATED_POSTCHECK_PASSED');
 const docSQL='SELECT public.contratpro_documents($1,$2,$3::jsonb) AS value';
 const doc=(action,input={})=>f.asUser(docSQL,[f.agency,action,input]);
 const plan=f.key();await a.query('INSERT INTO app_private.billing_plans SELECT (jsonb_populate_record(NULL::app_private.billing_plans,to_jsonb(p)||jsonb_build_object(\'id\',$1::text,\'plan_key\',\'e44_native\',\'features\',p.features||\'["storage"]\'::jsonb))).* FROM app_private.billing_plans p WHERE plan_key=\'e4_local\'',[plan]);
 await a.query('UPDATE app_private.billing_subscriptions SET plan_id=$1 WHERE agency_id=$2',[plan,f.agency]);
 const rendererSecret='6'.repeat(64);await a.query('INSERT INTO app_private.document_renderer_key(secret) VALUES($1)',[rendererSecret]);
 // SQL metadata fixtures only here. Real PDF rendering is separately exercised by e4-composed.test.ts.
 const template=async()=>{const tid=f.key(),vid=f.key(),checksum='b'.repeat(64),key=f.agency+'/originals/'+tid+'/'+checksum+'.pdf';
  await doc('reserve',{key,checksum,kind:'originals',templateId:tid});await a.query("INSERT INTO storage.objects(bucket_id,name,metadata) VALUES('contract-documents',$1,'{\"size\":128}')",[key]);
  await doc('save',{templateId:tid,id:vid,expectedRevision:0,name:'Synthetic native template',format:'pdf',originalKey:key,checksum,config:{locale:'fr',custom:[],mappings:[],signatures:[]}});return {tid,vid,checksum};};
 const ready=async()=>{const r=await fresh(),t=await template();await doc('draft-configure',{rentalId:r.id,templateVersionId:t.vid,issueDate:f.dates.today,custom:{},expectedRevision:0});
  const requestId=f.key(),job=await doc('preview-begin',{rentalId:r.id,requestId}),checksum='c'.repeat(64),key=f.agency+'/drafts/'+requestId+'/'+checksum+'.pdf';
  await doc('preview-reserve',{rentalId:r.id,requestId,key,checksum,lease:job.lease});await a.query("INSERT INTO storage.objects(bucket_id,name,metadata) VALUES('contract-documents',$1,'{\"size\":128}')",[key]);
  const attestation=createHmac('sha256',Buffer.from(rendererSecret,'hex')).update([f.agency,requestId,key,checksum,t.checksum,job.fingerprint].join('|')).digest('hex');await doc('preview-finish',{rentalId:r.id,requestId,key,checksum,lease:job.lease,attestation});return {...r,...t,requestId,primary:(await a.query('SELECT client_id FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0].client_id};
 };
 const confirmSQL='SELECT public.contratpro_rental_confirm($1,$2,$3,$4) AS value';
 const confirmArgs=r=>[f.agency,r.id,r.version,f.key()];
 const editClient=(connection,r,firstName)=>connection.query('SELECT public.contratpro_client_update($1,$2,1,$3::jsonb)',[f.agency,r.primary,{firstName,lastName:'E4 Driver',phone:'+12025550199',email:'',nationality:'',identityType:'none',identityNumber:'',licenceNumber:'E4/TEST',licenceIssueDate:'2020-01-01',licenceExpiryDate:f.dates.valid,address:'',city:'',notes:'Synthetic local concurrency'}]);
 let cases=0;
 // Archive commits first: a direct RPC cannot confirm its formerly fresh preview.
 {const r=await ready();await actor(b);await b.query(docSQL,[f.agency,'archive',{templateId:r.tid}]);const pending=f.rpc('confirm',confirmArgs(r)).then(()=>null,error=>error.code);await waiting(apid);await b.query('COMMIT');assert.equal(await pending,'P4D02');cases++;}
 // Confirmation owns the selected template row: archive waits until confirmed input is frozen.
 {const r=await ready();await actor(a);await a.query(confirmSQL,confirmArgs(r));await actor(b);const pending=b.query(docSQL,[f.agency,'archive',{templateId:r.tid}]);await waiting(bpid);await a.query('COMMIT');await pending;await b.query('COMMIT');assert.equal((await a.query('SELECT count(*)::int n FROM app_private.contract_confirmed_inputs WHERE rental_id=$1',[r.id])).rows[0].n,1);
  let sql=readFileSync('supabase/verification/stage-e-e4-workflow-postcheck.readonly.sql','utf8');for(const [key,value] of Object.entries({__E4_AGENCY_UUID__:f.agency,__E4_RENTAL_UUID__:r.id,__EXPECTED_VERSION__:'2',__EXPECTED_STATE__:'confirme',__EXPECTED_PREVIEW_COUNT__:'1',__EXPECTED_ARTIFACT_COUNT__:'0',__EXPECTED_CONFIRMED_INPUT_COUNT__:'1'}))sql=sql.replaceAll(key,value);
  const readback=async text=>{const results=await a.query(text);return results.find(x=>x.rows?.[0]?.e4_workflow_readback)?.rows[0].e4_workflow_readback;};assert.equal((await readback(sql)).passed,true);assert.equal((await readback(sql.replace("'2'::integer expected_version","'3'::integer expected_version"))).passed,false);cases++;}
 // Current client field edit first: the preview must be rejected after the edit commits.
 {const r=await ready();await actor(b);await editClient(b,r,'Changed synthetic');const pending=f.rpc('confirm',confirmArgs(r)).then(()=>null,error=>error.code);await waiting(apid);await b.query('COMMIT');assert.equal(await pending,'P4D01');cases++;}
 // Confirmation first freezes the old parties; a concurrent current-record edit waits.
 {const r=await ready();await actor(a);await a.query(confirmSQL,confirmArgs(r));await actor(b);const pending=editClient(b,r,'Later synthetic');await waiting(bpid);await a.query('COMMIT');await pending;await b.query('COMMIT');const value=(await a.query('SELECT payload FROM app_private.rental_document_versions WHERE contract_id=$1 ORDER BY version DESC LIMIT 1',[r.id])).rows[0].payload;assert.equal(value.parties.primaryDriver.fullName,'Synthetic E4 Driver');cases++;}
 // Preview state reads and current data edits share the same projection fence.
 {const r=await ready();await actor(a);await a.query(docSQL,[f.agency,'preview-state',{rentalId:r.id}]);await actor(b);const pending=editClient(b,r,'After read');await waiting(bpid);await a.query('COMMIT');await pending;await b.query('COMMIT');assert.equal((await doc('preview-state',{rentalId:r.id})).stale,true);cases++;}
 assert.equal(cases,5);writeFileSync(join(home,'result.json'),JSON.stringify({status:'E4_WORKFLOW_NATIVE_CONCURRENCY_PASSED',cases,syntheticOnly:true,pdfRendering:false}));console.log('E4_WORKFLOW_NATIVE_CONCURRENCY_PASSED cases=5');
}finally{
 for(const c of connections){await c.query('ROLLBACK').catch(()=>{});await c.end().catch(()=>{});}
 if(started){const pid=readFileSync(join(data,'postmaster.pid'),'utf8').split(/\r?\n/);assert.equal(pid[1].replaceAll('\\','/'),data.replaceAll('\\','/'));await run('pg_ctl',['-D',data,'-w','-t','30','-m','fast','stop']);console.log('E4_WORKFLOW_LOCAL_CLUSTER_STOPPED');}
}
