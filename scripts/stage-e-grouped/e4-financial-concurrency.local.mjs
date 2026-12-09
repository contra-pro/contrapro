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
const parent=resolve(root,'.tmp/e4-financial');mkdirSync(parent,{recursive:true});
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
 const inspectInput=(mileage=10010)=>({mileage,fuelLevel:4,exterior:'good',interior:'good',damagePresent:false,damage:'',notes:'Synthetic local race',occurredAt:new Date().toISOString(),roadworthy:true,legacyAcknowledged:false});
 const inspectSQL='SELECT public.contratpro_rental_inspect($1,$2,$3,$4,$5,$6,$7::jsonb) AS value';
 const args=(r,stage,input,key=f.key())=>[f.agency,r.id,r.version,key,r.vehicleVersion,stage,input];
 const fresh=async()=>f.rental(await f.client());
 const confirmed=async()=>{const r=await fresh(),c=await f.rpc('confirm',[f.agency,r.id,r.version,f.key()]);return {...r,version:c.version,vehicleVersion:1};};

 // Reconstruct the current 0031 A1 source from its six pinned replacements.
 {const row=(await a.query("SELECT replace(prosrc,E'\\r\\n',E'\\n') AS body,pg_get_functiondef(oid) AS definition FROM pg_proc WHERE oid='public.contratpro_a1(text,text)'::regprocedure")).rows[0];
  assert.equal(createHash('sha256').update(row.body).digest('hex'),'4509a0aecb73da2768ec83dd4df8131eb8dc6d818444e1d95d0ff38b8482e3be');
  let body=row.body;const patch=readFileSync('supabase/migration-candidates/sql-editor-0031-team-roles-v2/20261205003100_preserve_member_roles.sql','utf8');
  for(const m of patch.matchAll(/\$old\$([\s\S]*?)\$old\$,\s*\$new\$([\s\S]*?)\$new\$/g)){assert.equal(body.split(m[1]).length,2);body=body.replace(m[1],()=>m[2]);}
  assert.equal(createHash('sha256').update(body).digest('hex'),'b06ae1c432ea85f5b52b71fa53e5967c063338a1b32724bf3e32138b4e26a39a');await a.query(row.definition.replace(row.body,()=>body));
 }
 const source35=readFileSync('supabase/migration-candidates/sql-editor-0035-rental-commands/20261209003500_rental_commands.sql','utf8');
 const financialCheck=async status=>{const results=await a.query(readFileSync('supabase/verification/stage-e-e4-financial.readonly.sql','utf8'));const value=results.find(x=>x.rows?.[0]?.e4_financial_installation)?.rows[0].e4_financial_installation;assert.equal(value?.status,status);assert.equal(value.passed,true);assert.ok(Object.values(value.checks).every(x=>x===true));return value;};
 const financialBefore=await financialCheck('E4_FINANCIAL_INSTALL_PRECHECK_READY');
 const authorities=async()=>JSON.stringify((await a.query("SELECT jsonb_build_object('edges',(SELECT jsonb_agg(to_jsonb(x) ORDER BY oid) FROM pg_auth_members x),'policies',(SELECT jsonb_agg(to_jsonb(x) ORDER BY schemaname,tablename,policyname) FROM pg_policies x WHERE tablename<>'rental_command_receipts')) AS value")).rows);
 const authorityBefore=await authorities(),businessBefore=await f.fingerprint();await a.query(source35);assert.equal(await f.fingerprint(),businessBefore);assert.equal(await authorities(),authorityBefore);
 const financialAfter=await financialCheck('E4_FINANCIAL_INSTALL_POSTCHECK_PASSED');for(const key of ['business_sha256','existing_policies_sha256','existing_authorizations_sha256'])assert.equal(financialAfter[key],financialBefore[key]);
 await assert.rejects(()=>a.query(source35),error=>error.message==='0035_PREDECESSOR_MISMATCH_NO_REPLAY');await a.query('ROLLBACK');
 console.log('E4_FINANCIAL_FORWARD_NATIVE_PASSED history=36 noReplay=true businessRowsUnchanged=true existingAuthoritiesUnchanged=true');
 const payment=(kind,amountMinor,extra={})=>({kind,amountMinor,method:'cash',date:f.dates.today,reference:'Synthetic native',reason:'',reverses:null,...extra});
 const api=(action,input)=>{const payload=JSON.stringify({agencyId:f.agency,action,input});return ['SELECT public.contratpro_a1($1,$2) AS value',[payload,createHmac('sha256',Buffer.from('7'.repeat(64),'hex')).update(payload).digest('hex')]];};
 const payArgs=async(r,p)=>api('payment',{requestId:f.key(),rentalId:r.id,revision:(await f.a1('rental',{rentalId:r.id})).revision,payment:p});
 const call=(c,q)=>c.query(...q);
 const lifecycle=(op,r,key=f.key(),details)=>['SELECT public.contratpro_rental_'+op+'($1,$2,$3,$4'+(details===undefined?'':',$5::jsonb')+') AS value',[f.agency,r.id,r.version,key,...(details===undefined?[]:[details])]];
 const money=async r=>f.a1('rental',{rentalId:r.id});
 let cases=0;
 const race=async(q1,q2,expectation)=>{await actor(a);const first=(await call(a,q1)).rows[0].value;await actor(b);const pending=call(b,q2).then(r=>({value:r.rows[0].value}),error=>({code:error.code}));await waiting(bpid);await a.query('COMMIT');const second=await pending;await b.query(second.code?'ROLLBACK':'COMMIT');expectation(first,second);cases++;return first;};
 // Same revision serializes financial writes; stale loser produces no ledger row.
 for(const kind of ['payment','deposit-out','reversal']){
  const r=await fresh();let p=payment('payment','20000');
  if(kind==='deposit-out'){await f.a1('payment',{requestId:f.key(),rentalId:r.id,revision:(await money(r)).revision,payment:payment('deposit-in','100000')});p=payment('deposit-out','60000');}
  if(kind==='reversal'){const k=f.key();await f.a1('payment',{requestId:k,rentalId:r.id,revision:(await money(r)).revision,payment:payment('payment','10000')});p=payment('reversal','10000',{reverses:k,reason:'Synthetic reason'});}
  const one=await payArgs(r,p),two=await payArgs(r,p);await race(one,two,(_x,y)=>assert.equal(y.code,'40001'));
  const current=await money(r);assert.equal(current.payments.length,kind==='payment'?1:2);
  const before=await f.fingerprint();const retry=await payArgs(r,p);await assert.rejects(()=>f.asUser(retry[0],retry[1]),error=>error.code==='22023');assert.equal(await f.fingerprint(),before);
 }
 // A concurrent identical financial command returns the same durable receipt.
 {const r=await fresh(),q=await payArgs(r,payment('payment','10000'));await race(q,q,(x,y)=>assert.deepEqual(y.value,x));assert.equal((await money(r)).payments.length,1);}
 for(const paymentFirst of [true,false]){
  const r=await confirmed(),p=await payArgs(r,payment('payment','10000')),extend=lifecycle('extend',r,f.key(),{end:new Date(Date.parse(r.start)+60*3600000).toISOString()});
  await race(paymentFirst?p:extend,paymentFirst?extend:p,(_x,y)=>assert.ok(y.value));const result=await money(r);assert.equal(result.totalMinor,'105000');assert.equal(result.paidMinor,'10000');
 }
 // Return changes operational state only, independent of the held deposit/price.
 for(const paymentFirst of [true,false]){
  const r=await confirmed();const s=await f.asUser(inspectSQL,args(r,'departure',inspectInput()));r.version=s.version;r.vehicleVersion=2;
  const p=await payArgs(r,payment('payment','10000')),ret=[inspectSQL,args(r,'return',inspectInput(10020))];
  await race(paymentFirst?p:ret,paymentFirst?ret:p,(_x,y)=>assert.ok(y.value));assert.equal((await money(r)).paidMinor,'10000');assert.equal((await money(r)).state,'termine');
 }
 // Distinct keys with an obsolete lifecycle version cannot double-transition.
 for(const operation of ['update_draft','confirm']){
  const r=await fresh();let details;
  if(operation==='update_draft'){const client=(await a.query('SELECT client_id FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0].client_id;details={clientId:client,vehicleId:r.vehicle,start:r.start,end:r.end,dailyRateMinor:35000,depositMinor:100000};}
  await race(lifecycle(operation,r,f.key(),details),lifecycle(operation,r,f.key(),details),(_x,y)=>assert.equal(y.code,'40001'));
 }
 for(const stage of ['departure','return']){
  const r=await confirmed();if(stage==='return'){const s=await f.asUser(inspectSQL,args(r,'departure',inspectInput()));r.version=s.version;r.vehicleVersion=2;}
  const q=[inspectSQL,args(r,stage,inspectInput(stage==='return'?10020:10010))];await race(q,q,(x,y)=>assert.deepEqual(y.value,x));
  assert.equal((await a.query('SELECT count(*)::int AS n FROM app_private.rental_inspections WHERE rental_id=$1 AND stage=$2',[r.id,stage])).rows[0].n,1);
 }
 // Lost reply after commit: reconnect/replay cannot add a second row.
 {const r=await fresh(),q=await payArgs(r,payment('advance','10000'));const original=await f.asUser(...q),before=await f.fingerprint();assert.deepEqual(await f.asUser(...q),original);assert.equal(await f.fingerprint(),before);cases++;}
 assert.equal(cases,13);
 writeFileSync(join(home,'result.json'),JSON.stringify({status:'E4_FINANCIAL_NATIVE_CONCURRENCY_PASSED',cases,syntheticOnly:true}));console.log('E4_FINANCIAL_NATIVE_CONCURRENCY_PASSED cases='+cases);
}finally{
 for(const c of connections){await c.query('ROLLBACK').catch(()=>{});await c.end().catch(()=>{});}
 if(started){const pid=readFileSync(join(data,'postmaster.pid'),'utf8').split(/\r?\n/);assert.equal(pid[1].replaceAll('\\','/'),data.replaceAll('\\','/'));await run('pg_ctl',['-D',data,'-w','-t','30','-m','fast','stop']);console.log('E4_FINANCIAL_LOCAL_CLUSTER_STOPPED');}
}
