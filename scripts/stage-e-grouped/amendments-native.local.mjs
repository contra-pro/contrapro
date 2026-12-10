// Dedicated disposable loopback PostgreSQL. No remote URL/environment DB target.
// Exercises current implementation slices, NOT a guarded 0038 installation.
import {createHash,createHmac} from 'node:crypto';
import {readFileSync,mkdirSync,realpathSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import pg from 'pg';
import {build} from 'esbuild';
const root=realpathSync('.');assert.equal(realpathSync(new URL('../..',import.meta.url)),root);
const resources=JSON.parse(readFileSync('scripts/d2-native/resource-manifest.json','utf8'));
for(const file of resources.files)assert.equal(createHash('sha256').update(readFileSync(join(resources.resourceRoot,file.file))).digest('hex'),file.sha256);
const parent=resolve(root,'.tmp/amendments-native');mkdirSync(parent,{recursive:true});
const home=join(parent,`${Date.now()}-${process.pid}`);mkdirSync(home);const data=join(home,'data');
const reserve=createServer();await new Promise((yes,no)=>{reserve.once('error',no);reserve.listen(0,'127.0.0.1',yes);});const port=reserve.address().port;await new Promise(yes=>reserve.close(yes));
const env={...process.env};for(const key of Object.keys(env))if(/^PG/.test(key))delete env[key];
const run=(name,args)=>new Promise((yes,no)=>{
 const child=spawn(join(resources.resourceRoot,'bin',name+'.exe'),args,{env,windowsHide:true,stdio:['ignore','pipe','pipe']});let output='';
 child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>output+=x);
 const timer=setTimeout(()=>{child.kill();no(Error(name+' timeout'));},60000);
 child.on('error',e=>{clearTimeout(timer);no(e);});child.on('exit',code=>{clearTimeout(timer);code===0?yes():no(Error(name+': '+output));});
});
let started=false;const clients=[];const evidence=[];
try{
 await run('initdb',['-D',data,'-U','postgres','--auth-local=trust','--auth-host=trust','--encoding=UTF8','--locale=C']);
 await run('pg_ctl',['-D',data,'-l',join(home,'postgres.log'),'-o',`-h 127.0.0.1 -p ${port} -c max_connections=8 -c shared_buffers=16MB -c work_mem=1MB -c timezone=UTC`,'-w','-t','30','start']);started=true;
 const connect=async name=>{const c=new pg.Client({host:'127.0.0.1',port,user:'postgres',database:'postgres',application_name:name,connectionTimeoutMillis:5000,query_timeout:20000});await c.connect();clients.push(c);
  assert.equal((await c.query("SELECT current_setting('data_directory') AS dir")).rows[0].dir.replaceAll('\\','/'),data.replaceAll('\\','/'));await c.query("SET statement_timeout='15s';SET lock_timeout='10s'");return c;};
 const a=await connect('amendment-owner'),b=await connect('amendment-contender'),observer=await connect('amendment-observer');
 const entry=join(home,'fixture.mjs');await build({entryPoints:['packages/infrastructure/database/tests/fixtures/e4-amendments.ts'],bundle:true,platform:'node',format:'esm',packages:'external',outfile:entry,logLevel:'silent',plugins:[{name:'preserve-fixture-source-urls',setup(builder){builder.onLoad({filter:/\.ts$/},args=>({contents:readFileSync(args.path,'utf8').replaceAll('import.meta.url',JSON.stringify(pathToFileURL(args.path).href)),loader:'ts'}));}}]});
 const {amendmentFixture,SigningEngine}=await import(pathToFileURL(entry).href),f=await amendmentFixture({exec:sql=>a.query(sql),query:(sql,values)=>a.query(sql,values)});await f.activateAmendments();
 const secondSubject=f.key(),secondIdentity=f.key(),secondMember=f.key(),teamPlan=f.key();
 await a.query(`INSERT INTO app_private.billing_plans SELECT(jsonb_populate_record(NULL::app_private.billing_plans,to_jsonb(p)||jsonb_build_object('id',$1::text,'plan_key','amendment_native_ops','features',p.features||'["team"]'::jsonb))).* FROM app_private.billing_plans p WHERE plan_key='e44_documents'`,[teamPlan]);
 await a.query('UPDATE app_private.billing_subscriptions SET plan_id=$1 WHERE agency_id=$2',[teamPlan,f.agency]);
 await a.query('INSERT INTO auth.users VALUES($1)',[secondSubject]);await a.query("INSERT INTO identity.users(id,state) VALUES($1,'active')",[secondIdentity]);
 await a.query('INSERT INTO identity.supabase_users VALUES($1,$2)',[secondSubject,secondIdentity]);
 await a.query('INSERT INTO tenancy.memberships(id,agency_id,user_id) VALUES($1,$2,$3)',[secondMember,f.agency,secondIdentity]);
 await a.query('INSERT INTO tenancy.membership_roles VALUES($1,$2,$3)',[f.agency,secondMember,f.id(12)]);
 const user=async c=>{await c.query('BEGIN;SET LOCAL ROLE authenticated');await c.query("SELECT set_config('request.jwt.claim.sub',$1,true)",[c===b?secondSubject:f.subject]);};
 const bpid=(await b.query('SELECT pg_backend_pid() pid')).rows[0].pid;
 const waits=async()=>{const until=Date.now()+5000;while(Date.now()<until){if((await observer.query('SELECT cardinality(pg_blocking_pids($1))>0 AS waiting',[bpid])).rows[0].waiting)return;await new Promise(yes=>setTimeout(yes,25));}throw Error('Expected lock wait absent');};
 const pass=name=>{evidence.push(name);console.log('AMENDMENT_NATIVE_CASE_PASS '+name);};
 // Owner proposal holds the same vehicle lock until commit. A conflicting
 // confirmation must wait, then observe the committed provisional hold.
 const r=await f.root(),end=new Date(Date.parse(r.end)+86400000).toISOString();
 const second=await f.a1('rental-create',{requestId:f.key(),details:{clientId:await f.client(),vehicleId:r.vehicle,start:r.end,end,dailyRateMinor:35000,depositMinor:100000},locations:{pickup:'Synthetic pickup',returnLocation:'Synthetic return'}});
 const input={action:'propose',end,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}};
 await user(a);const proposed=(await a.query('SELECT public.synthetic_amendment_kernel($1,$2,$3,$4,$5) AS value',[f.agency,r.id,r.version,f.key(),input])).rows[0].value;
 await user(b);const blocked=b.query('SELECT public.contratpro_rental_confirm($1,$2,1,$3)',[f.agency,second.id,f.key()]).then(()=>({ok:true}),e=>({code:e.code}));
 await waits();await a.query('COMMIT');assert.equal((await blocked).code,'23P01');await b.query('ROLLBACK');pass('proposal-versus-conflicting-confirmation');
 await f.service.preview(r.id,f.key(),proposed.id);const artifact=await f.service.generate({rentalId:r.id,rentalVersion:r.version,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{},status:'issued',requestId:f.key(),amendmentId:proposed.id});
 let s=await f.signing.create(f.agency,{artifactId:artifact.id,requestId:f.key(),locale:'fr',assurance:'simple',providerId:null});s=await f.signAgency(s);s=await f.clientConsent(s);s=await f.signing.finalize(f.agency,s.id);
 assert.equal(s.state,'completed');pass('actual-consent-and-final-PDF-through-existing-engine-storage-fake');
 // Application versus application: the contender waits for the authoritative
 // rental version and cannot apply the same signed extension twice.
 await user(a);const applied=(await a.query('SELECT public.synthetic_amendment_kernel($1,$2,$3,$4,$5) AS value',[f.agency,r.id,r.version,f.key(),{action:'apply',amendmentId:proposed.id}])).rows[0].value;
 assert.equal(applied.state,'applied');await user(b);
 const twice=b.query('SELECT public.synthetic_amendment_kernel($1,$2,$3,$4,$5)',[f.agency,r.id,r.version,f.key(),{action:'apply',amendmentId:proposed.id}]).then(()=>({ok:true}),e=>({code:e.code}));
 await waits();await a.query('COMMIT');assert.equal((await twice).code,'40001');await b.query('ROLLBACK');pass('atomic-application-versus-application');
 const rows=await observer.query('SELECT version,total_minor::text AS total FROM tenancy.rental_contracts WHERE id=$1',[r.id]);assert.equal(rows.rows[0].version,r.version+1);assert.equal(rows.rows[0].total,proposed.newTotalMinor);
 assert.equal((await f.signing.get(f.agency,r.session.id)).final.checksum,r.session.final.checksum);pass('independent-version-price-and-original-evidence-readback');
 // A shortened TEST-ONLY default lets the native clock cross the deadline
 // without changing an immutable amendment or adding a production clock override.
 const pending=async()=>{
  const rental=await f.root();await a.query("ALTER TABLE app_private.rental_amendments ALTER COLUMN deadline SET DEFAULT(clock_timestamp()+interval '5 seconds')");
  let amendment;try{amendment=await f.kernel(rental,{action:'propose',end:new Date(Date.parse(rental.end)+86400000).toISOString(),templateVersionId:rental.template.id,issueDate:f.dates.today,custom:{}});}finally{await a.query("ALTER TABLE app_private.rental_amendments ALTER COLUMN deadline SET DEFAULT(clock_timestamp()+interval '24 hours')");}
  await f.service.preview(rental.id,f.key(),amendment.id);const art=await f.service.generate({rentalId:rental.id,rentalVersion:rental.version,templateVersionId:rental.template.id,issueDate:f.dates.today,custom:{},status:'issued',requestId:f.key(),amendmentId:amendment.id});
  let session=await f.signing.create(f.agency,{artifactId:art.id,requestId:f.key(),locale:'fr',assurance:'simple',providerId:null});session=await f.signAgency(session);
  const {token,verified}=await f.clientAccess(session),tokenHash=createHash('sha256').update(token).digest('hex');
  const payload=JSON.stringify({action:'client-sign',input:{tokenHash,version:verified.session.version,requestId:f.key(),challengeId:verified.challengeId,captureText:JSON.stringify(f.capture(verified.session,true)),fontHash:createHash('sha256').update('Helvetica-WinAnsi-v1').digest('hex')}});
  return {rental,amendment,payload,mac:createHmac('sha256',Buffer.from('b'.repeat(64),'hex')).update(payload).digest('hex')};
 };
 const first=await pending();await user(a);
 const consent=(await a.query('SELECT public.contratpro_signing_public($1,$2) AS value',[first.payload,first.mac])).rows[0].value;assert.equal(consent.ok,true);assert.equal(consent.value.state,'client_signed');
 await user(b);const expiry=b.query('SELECT public.synthetic_amendment_kernel($1,$2,$3,$4,$5)',[f.agency,first.rental.id,first.rental.version,f.key(),{action:'expire',amendmentId:first.amendment.id}]).then(()=>({ok:true}),e=>({code:e.code}));
 await waits();await observer.query('SELECT pg_sleep(greatest(0,extract(epoch FROM (deadline-clock_timestamp())))+0.05) FROM app_private.rental_amendments WHERE id=$1',[first.amendment.id]);await a.query('COMMIT');
 assert.equal((await expiry).code,'40001');await b.query('ROLLBACK');
 assert.deepEqual((await observer.query('SELECT state,pinned FROM app_private.rental_amendments WHERE id=$1',[first.amendment.id])).rows[0],{state:'consented',pinned:true});pass('second-consent-wins-against-expiration-across-deadline');
 const later=await pending();await a.query('SELECT pg_sleep(greatest(0,extract(epoch FROM (deadline-clock_timestamp())))+0.05) FROM app_private.rental_amendments WHERE id=$1',[later.amendment.id]);
 await user(a);await a.query('SELECT public.synthetic_amendment_kernel($1,$2,$3,$4,$5)',[f.agency,later.rental.id,later.rental.version,f.key(),{action:'expire',amendmentId:later.amendment.id}]);
 await user(b);const signing=b.query('SELECT public.contratpro_signing_public($1,$2) AS value',[later.payload,later.mac]).then(r=>({value:r.rows[0].value}),e=>({code:e.code}));
 await waits();await a.query('COMMIT');const lost=await signing;assert.ok(lost.code==='40001'||lost.value?.ok===false);await b.query('ROLLBACK');
 assert.deepEqual((await observer.query('SELECT state,pinned FROM app_private.rental_amendments WHERE id=$1',[later.amendment.id])).rows[0],{state:'expired',pinned:false});pass('expiration-wins-before-second-consent');
 // Application wins: a stale return is rejected atomically, then an explicit
 // fresh-version return remains possible without touching the signed PDF.
 let out=await f.root();const departed=await f.inspect(out,'departure');out={...out,version:Number(departed.version)};
 const signed=await f.signedAmendment(out),vehicle=await f.vehicle(out.vehicle);
 await user(a);await a.query('SELECT public.synthetic_amendment_kernel($1,$2,$3,$4,$5)',[f.agency,out.id,out.version,f.key(),{action:'apply',amendmentId:signed.a.id}]);
 await user(b);const returning=b.query('SELECT public.contratpro_rental_inspect($1,$2,$3,$4,$5,$6,$7)',[f.agency,out.id,out.version,f.key(),vehicle.version,'return',f.inspection({mileage:10020})]).then(()=>({ok:true}),e=>({code:e.code}));
 await waits();await a.query('COMMIT');assert.equal((await returning).code,'40001');await b.query('ROLLBACK');
 assert.equal((await f.inspect({...out,version:out.version+1},'return',{mileage:10020})).state,'termine');pass('application-wins-return-can-refresh-and-complete');
 // Physical return wins: the signed reservation and evidence remain, but the
 // future extension is resolution-required and cannot be applied to a return.
 let back=await f.root();const departure=await f.inspect(back,'departure');back={...back,version:Number(departure.version)};
 const accepted=await f.signedAmendment(back),beforeVehicle=await f.vehicle(back.vehicle);
 await user(a);const returned=(await a.query('SELECT public.contratpro_rental_inspect($1,$2,$3,$4,$5,$6,$7) AS value',[f.agency,back.id,back.version,f.key(),beforeVehicle.version,'return',f.inspection({mileage:10020})])).rows[0].value;
 await user(b);const applicationAfterReturn=b.query('SELECT public.synthetic_amendment_kernel($1,$2,$3,$4,$5)',[f.agency,back.id,back.version,f.key(),{action:'apply',amendmentId:accepted.a.id}]).then(()=>({ok:true}),e=>({code:e.code}));
 await waits();await a.query('COMMIT');assert.equal((await applicationAfterReturn).code,'40001');await b.query('ROLLBACK');
 assert.equal((await f.kernel({...back,version:returned.version},{action:'apply',amendmentId:accepted.a.id})).state,'resolution_required');
 assert.equal((await f.signing.get(f.agency,accepted.session.id)).final.checksum,accepted.session.final.checksum);pass('return-wins-retains-consent-and-requires-resolution');
 // Stage the real final PDF through SigningEngine, pausing only its last
 // repository call. Complete commits before an application blocked on its lock.
 const ending=await f.root(),proposal=await f.kernel(ending,{action:'propose',end:new Date(Date.parse(ending.end)+86400000).toISOString(),templateVersionId:ending.template.id,issueDate:f.dates.today,custom:{}});
 await f.service.preview(ending.id,f.key(),proposal.id);const finalArtifact=await f.service.generate({rentalId:ending.id,rentalVersion:ending.version,templateVersionId:ending.template.id,issueDate:f.dates.today,custom:{},status:'issued',requestId:f.key(),amendmentId:proposal.id});
 let finalSession=await f.signing.create(f.agency,{artifactId:finalArtifact.id,requestId:f.key(),locale:'fr',assurance:'simple',providerId:null});finalSession=await f.signAgency(finalSession);finalSession=await f.clientConsent(finalSession);
 await assert.rejects(()=>f.kernel(ending,{action:'apply',amendmentId:proposal.id}),e=>e.code==='40001');
 let captured,release,notify;const staged=new Promise(yes=>{notify=yes;}),gate=new Promise(yes=>{release=yes;});
 const paused=new SigningEngine({call:async(aid,action,input)=>{if(action==='complete'){captured=input;notify();await gate;}return f.signingRpc(aid,action,input);}},f.store,'b'.repeat(64));
 const finalizing=paused.finalize(f.agency,finalSession.id);finalizing.catch(()=>{});
 let stageTimer;try{await Promise.race([staged,finalizing.then(()=>{throw Error('Completion gate not reached');}),new Promise((_,no)=>{stageTimer=setTimeout(()=>no(Error('Final PDF staging timeout')),15000);})]);}finally{clearTimeout(stageTimer);}
 const payload=JSON.stringify({agencyId:f.agency,action:'complete',input:captured}),mac=createHmac('sha256',Buffer.from('b'.repeat(64),'hex')).update(payload).digest('hex');
 await user(a);assert.equal((await a.query('SELECT public.contratpro_signing_agency($1,$2) AS value',[payload,mac])).rows[0].value.value.state,'completed');
 await user(b);const applying=b.query('SELECT public.synthetic_amendment_kernel($1,$2,$3,$4,$5) AS value',[f.agency,ending.id,ending.version,f.key(),{action:'apply',amendmentId:proposal.id}]).then(r=>r.rows[0].value,e=>({error:e.code}));
 await waits();await a.query('COMMIT');const appliedLast=await applying;assert.equal(appliedLast.state,'applied');await b.query('COMMIT');release();assert.equal((await finalizing).state,'completed');pass('final-PDF-completion-serializes-before-application');
 writeFileSync(join(home,'result.json'),JSON.stringify({status:'AMENDMENT_NATIVE_INCREMENT_PASS',cases:evidence,limits:['implementation slices only','test-only kernel bridge','synthetic Auth and object Storage','not journal T1/T2 or full guarded installation qualification']},null,2));
}finally{
 for(const c of clients){await c.query('ROLLBACK').catch(()=>{});await c.end().catch(()=>{});}
 if(started){const pid=readFileSync(join(data,'postmaster.pid'),'utf8').split(/\r?\n/);assert.equal(pid[1].replaceAll('\\','/'),data.replaceAll('\\','/'));await run('pg_ctl',['-D',data,'-w','-t','30','-m','fast','stop']);console.log('AMENDMENT_LOCAL_CLUSTER_STOPPED');}
}
