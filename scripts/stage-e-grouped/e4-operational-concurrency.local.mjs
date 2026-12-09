// Synthetic PostgreSQL 17 only. No environment DB URL, existing cluster or remote access.
import {createHash} from 'node:crypto';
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
const parent=resolve(root,'.tmp/e4-operational');mkdirSync(parent,{recursive:true});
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
 await a.query(source33);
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
 const edit=async(vid,version,patch)=>{const v=(await observer.query('SELECT app_private.vehicle_payload(v) AS value FROM tenancy.vehicles v WHERE id=$1',[vid])).rows[0].value;
  return b.query('SELECT public.contratpro_vehicle_update($1,$2,$3,$4::jsonb)',[f.agency,vid,version,{...v,...patch}]);};
 const inspectInput=(mileage=10010)=>({mileage,fuelLevel:4,exterior:'good',interior:'good',damagePresent:false,damage:'',notes:'Synthetic local race',occurredAt:new Date().toISOString(),roadworthy:true,legacyAcknowledged:false});
 const inspectSQL='SELECT public.contratpro_rental_inspect($1,$2,$3,$4,$5,$6,$7::jsonb) AS value';
 const args=(r,stage,input,key=f.key())=>[f.agency,r.id,r.version,key,r.vehicleVersion,stage,input];
 const fresh=async()=>f.rental(await f.client());
 const confirmed=async()=>{const r=await fresh(),c=await f.rpc('confirm',[f.agency,r.id,r.version,f.key()]);return {...r,version:c.version,vehicleVersion:1};};
 const caseFor=async stage=>{const r=await confirmed();if(stage==='return'){const s=await f.asUser(inspectSQL,args(r,'departure',inspectInput()));r.version=s.version;r.vehicleVersion=2;}return r;};
 // Operational edit wins, then the waiting confirmation reads the new committed status.
 {const r=await fresh();await actor(b);await edit(r.vehicle,1,{rentalStatus:'maintenance'});
  const pending=f.rpc('confirm',[f.agency,r.id,r.version,f.key()]).then(()=>null,error=>error.code);await waiting(apid);await b.query('COMMIT');assert.equal(await pending,'P4V01');}
 // Confirmation wins; the next departure reevaluates the subsequent status edit.
 {const r=await fresh();await actor(a);await a.query('SELECT public.contratpro_rental_confirm($1,$2,1,$3)',[f.agency,r.id,f.key()]);
  await actor(b);const editPending=edit(r.vehicle,1,{rentalStatus:'maintenance'}).then(()=>true);await waiting(bpid);await a.query('COMMIT');await editPending;await b.query('COMMIT');
  await assert.rejects(()=>f.asUser(inspectSQL,args({...r,version:2,vehicleVersion:2},'departure',inspectInput())),error=>error.code==='P4V01');}
 for(const stage of ['departure','return']){
  // Vehicle edit first: stale version then the newly authoritative mileage floor.
  {const r=await caseFor(stage);await actor(b);await edit(r.vehicle,r.vehicleVersion,{mileage:'10200'});
   const pending=f.asUser(inspectSQL,args(r,stage,inspectInput(10100))).then(()=>null,error=>error.code);await waiting(apid);await b.query('COMMIT');assert.equal(await pending,'40001');
   await assert.rejects(()=>f.asUser(inspectSQL,args({...r,vehicleVersion:r.vehicleVersion+1},stage,inspectInput(10100))),error=>error.code==='P4V02');
   assert.equal((await a.query('SELECT count(*)::int AS n FROM app_private.rental_inspections WHERE rental_id=$1 AND stage=$2',[r.id,stage])).rows[0].n,0);}
  // Inspection first: old vehicle edit cannot overwrite the new odometer/version.
  {const r=await caseFor(stage);await actor(a);await a.query(inspectSQL,args(r,stage,inspectInput(10100)));
   await actor(b);const pending=edit(r.vehicle,r.vehicleVersion,{mileage:'10200'}).then(()=>null,error=>error.code);await waiting(bpid);await a.query('COMMIT');assert.equal(await pending,'40001');await b.query('ROLLBACK');
   const v=(await a.query('SELECT mileage,version FROM tenancy.vehicles WHERE id=$1',[r.vehicle])).rows[0];assert.equal(v.mileage,10100);assert.equal(v.version,r.vehicleVersion+1);}
 }
 // Strict same-key concurrent duplicate returns the single original receipt.
 {const r=await confirmed(),input=args(r,'departure',inspectInput());await actor(a);const winner=(await a.query(inspectSQL,input)).rows[0].value;
  await actor(b);const duplicate=b.query(inspectSQL,input);await waiting(bpid);await a.query('COMMIT');assert.deepEqual((await duplicate).rows[0].value,winner);await b.query('COMMIT');}
 // E4.1 still fences current driver edits inside the new inspected departure.
 for(const secondary of [false,true]){
  const target=await f.client(),r=await f.rental(secondary?await f.client():target,secondary?target:null);
  const confirmedResult=await f.rpc('confirm',[f.agency,r.id,r.version,f.key()]);
  await actor(b);
  await b.query('SELECT public.contratpro_client_update($1,$2,1,$3::jsonb)',[f.agency,target,{firstName:'Synthetic',lastName:'E4 Driver',phone:'+12025550199',email:'',nationality:'',identityType:'none',identityNumber:'',licenceNumber:'E4/TEST',licenceIssueDate:'2020-01-01',licenceExpiryDate:f.dates.yesterday,address:'',city:'',notes:'Synthetic local race'}]);
  const pending=f.asUser(inspectSQL,args({...r,version:confirmedResult.version,vehicleVersion:1},'departure',inspectInput())).then(()=>null,error=>error.code);
  await waiting(apid);await b.query('COMMIT');assert.equal(await pending,secondary?'P4L02':'P4L01');
  assert.equal((await a.query('SELECT count(*)::int AS n FROM app_private.rental_inspections WHERE rental_id=$1',[r.id])).rows[0].n,0);
 }
 // Distinct rentals keep the existing overlap/advisory exclusion protocol.
 {const first=await fresh();const other=await f.a1('rental-create',{requestId:f.key(),details:{clientId:await f.client(),vehicleId:first.vehicle,start:first.start,end:first.end,dailyRateMinor:35000,depositMinor:100000},locations:{pickup:'Synthetic',returnLocation:'Synthetic'}});
  await actor(a);await a.query('SELECT public.contratpro_rental_confirm($1,$2,1,$3)',[f.agency,first.id,f.key()]);await actor(b);
  const pending=b.query('SELECT public.contratpro_rental_confirm($1,$2,1,$3)',[f.agency,other.id,f.key()]).then(()=>null,error=>error.code);await waiting(bpid);await a.query('COMMIT');assert.equal(await pending,'23P01');await b.query('ROLLBACK');}
 assert.equal((await a.query('SELECT count(*)::int AS n FROM app_private.rental_inspection_pending')).rows[0].n,0);
 writeFileSync(join(home,'result.json'),JSON.stringify({status:'E4_OPERATIONAL_NATIVE_CONCURRENCY_PASSED',cases:10,syntheticOnly:true}));console.log('E4_OPERATIONAL_NATIVE_CONCURRENCY_PASSED cases=10');
}finally{
 for(const c of connections){await c.query('ROLLBACK').catch(()=>{});await c.end().catch(()=>{});}
 if(started){const pid=readFileSync(join(data,'postmaster.pid'),'utf8').split(/\r?\n/);assert.equal(pid[1].replaceAll('\\','/'),data.replaceAll('\\','/'));await run('pg_ctl',['-D',data,'-w','-t','30','-m','fast','stop']);console.log('E4_OPERATIONAL_LOCAL_CLUSTER_STOPPED');}
}
