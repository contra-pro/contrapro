// Integrated native journal qualification increment. No private-kernel bridge.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {randomBytes,randomUUID,createHmac,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {amendmentFixture} from '../../packages/infrastructure/database/tests/fixtures/e4-amendments.ts';
import {sealCommand,openCommand,canonicalCommand,envelopeDigest,attestCommand} from '../../apps/web/src/rentals/journal-crypto.ts';
export async function runJournalScenarios({a,b,observer,f,home}){
 const source=readFileSync('supabase/migration-candidates/sql-editor-0037-private-command-journal/20261209003700_private_command_journal.sql','utf8');
 await a.query(source);
 const encryption=randomBytes(32).toString('hex'),attestation=randomBytes(32).toString('hex'),encId='amendment-test-enc',attId='amendment-test-att';
 await a.query('INSERT INTO app_private.command_journal_keys(key_id,secret) VALUES($1,$2)',[attId,Buffer.from(attestation,'hex')]);
 const gateway=(await a.query('SELECT secret FROM app_private.a1_gateway_key WHERE singleton')).rows[0].secret;
 const call=(action,input,sub=f.subject)=>f.asUser('SELECT public.contratpro_command_journal($1,$2,$3::jsonb) AS value',[f.agency,action,input],sub);
 const family=k=>k==='create'?'creation':k==='payment'?'finance':k==='return'?'return':['driver','locations','signer-select','select','draft-configure','update'].includes(k)?'draft':'lifecycle';
 const packet=(kind,args)=>{
  const command={kind,arguments:{...args,requestId:args.requestId??randomUUID()}},binding={id:randomUUID(),agencyId:f.agency,userId:f.id(10),memberId:f.id(11),requestId:command.arguments.requestId,kind,family:family(kind),targetId:args.id??args.rentalId??null,vehicleId:kind==='create'?args.details.vehicleId:null,startsAt:kind==='create'?args.details.start:null,endsAt:kind==='create'?args.details.end:null,formatVersion:1,encryptionKeyId:encId,attestationKeyId:attId,commandDigest:''};
  const sealed=sealCommand(command,binding,encryption),ed=envelopeDigest(sealed.envelope);
  const signed=(purpose,revision)=>{const validUntil=Math.floor(Date.now()/1000)+120;return {keyId:attId,validUntil,mac:attestCommand(purpose,{binding:sealed.binding,envelopeDigest:ed,keyId:attId,validUntil,revision},attestation)};};
  return {id:binding.id,command,prepare:()=>({...sealed,...signed('prepare',0)}),execute:()=>{
   const input={id:binding.id,revision:1,payload:canonicalCommand(openCommand(sealed.envelope,sealed.binding,{[encId]:encryption})),...signed('execute',1)};
   if(['create','payment','locations','signer-select'].includes(kind)){
    const text=JSON.stringify({agencyId:f.agency,action:kind==='create'?'rental-create':kind,input:command.arguments});input.a1Payload=text;input.a1Mac=createHmac('sha256',Buffer.from(gateway,'hex')).update(text).digest('hex');
   }return input;
  }};
 };
 const run=async(kind,args)=>{const p=packet(kind,args);assert.equal((await call('prepare',p.prepare())).state,'prepared');const result=await call('execute',p.execute());assert.equal(result.state,'confirmed',JSON.stringify({kind,state:result.state,code:result.code}));return {packet:p,value:result.result};};
 const a1=async(action,input,...rest)=>{
  if(['rental-create','payment','locations','signer-select'].includes(action))return(await run(action==='rental-create'?'create':action,input)).value;
  return f.a1(action,input,...rest);
 };
 const rpc=async(operation,args,...rest)=>{
  if(operation==='confirm')return(await run('confirm',{id:args[1],version:args[2],requestId:args[3],data:{}})).value;
  if(operation==='set_driver')return(await run('driver',{id:args[1],version:args[2],requestId:args[3],data:{clientId:args[4]}})).value;
  return f.rpc(operation,args,...rest);
 };
 const rental=async(primary,secondary,period)=>{
  const vehicle=await f.asUser('SELECT public.contratpro_vehicle_create($1,$2,$3::jsonb) AS value',[f.agency,randomUUID(),{registration:'AM38-'+randomUUID().slice(0,8),make:'Synthetic',model:'Native',year:'2026',mileage:'10000',category:'economy',fuelType:'diesel',transmission:'manual',rentalStatus:'available'}]);
  const start=period.start,end=period.end,created=await a1('rental-create',{requestId:randomUUID(),details:{clientId:primary,vehicleId:vehicle,start,end,dailyRateMinor:35000,depositMinor:100000},locations:{pickup:'Synthetic pickup',returnLocation:'Synthetic return'}});let version=1;
  if(secondary){await rpc('set_driver',[f.agency,created.id,version,randomUUID(),secondary]);version++;}
  return {id:created.id,version,vehicle,start,end};
 };
 const base={...f,a1,rpc,rental,confirm:r=>rpc('confirm',[f.agency,r.id,r.version,randomUUID()])};
 const g=await amendmentFixture({exec:sql=>a.query(sql),query:(sql,values)=>a.query(sql,values)},{base,workflowActive:true,bridge:false,documentCommand:async(action,input)=>(await run(action,{...input,requestId:randomUUID()})).value});
 const predecessors=['app_private.e4_driver_eligibility()','app_private.rental_available(uuid,uuid,uuid,timestamptz,timestamptz)','app_private.signing_supersede()','public.contratpro_documents(uuid,text,jsonb)','public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)','app_private.signing_command_before_b1(uuid,uuid,text,text,jsonb)','app_private.signing_command_before_a3(uuid,uuid,text,text,jsonb)','public.contratpro_command_journal(uuid,text,jsonb)'];
 const pins=(await observer.query("SELECT oid::regprocedure::text AS signature,encode(sha256(convert_to(replace(prosrc,E'\\r\\n',E'\\n'),'UTF8')),'hex') AS sha FROM pg_proc WHERE oid=ANY($1::regprocedure[]) ORDER BY oid::regprocedure::text",[predecessors])).rows;
 assert.equal(pins.length,predecessors.length);writeFileSync(join(home,'amendment-predecessor-hashes.json'),JSON.stringify(pins,null,2));
 const beforeInstall=await g.fingerprint(),source38=readFileSync('supabase/migration-candidates/sql-editor-0038-documentary-amendments/20261209003800_documentary_amendments.sql','utf8');
 const installationCheck=async status=>{const rows=await a.query(readFileSync('supabase/verification/stage-e-e4-amendments.readonly.sql','utf8'));const value=rows.find(x=>x.rows?.[0]?.e4_amendment_installation)?.rows[0].e4_amendment_installation;assert.equal(value?.status,status,JSON.stringify(value?.checks));assert.equal(value.passed,true);return value;};
 const independentBefore=await installationCheck('E4_AMENDMENTS_INSTALL_PRECHECK_READY');
 await a.query(source38);assert.equal(await g.fingerprint(),beforeInstall);
 const independentAfter=await installationCheck('E4_AMENDMENTS_INSTALL_POSTCHECK_PASSED');assert.equal(independentAfter.business_sha256,independentBefore.business_sha256);
 writeFileSync(join(home,'amendment-installation-independent.json'),JSON.stringify({before:independentBefore,after:independentAfter},null,2));
 await assert.rejects(()=>a.query(source38),e=>e.message==='0038_PREDECESSOR_MISMATCH_NO_REPLAY');await a.query('ROLLBACK');
 const licence=await f.client();await f.changeLicence(licence,f.dates.valid);
 assert.equal((await observer.query('SELECT count(*)::int AS n FROM app_private.driver_licence_history WHERE agency_id=$1 AND client_id=$2',[f.agency,licence])).rows[0].n,1);
 await assert.rejects(()=>f.asUser('SELECT snapshot AS value FROM app_private.driver_licence_history'),e=>e.code==='42501');
 const postPins=(await observer.query("SELECT oid::regprocedure::text AS signature,encode(sha256(convert_to(replace(prosrc,E'\\r\\n',E'\\n'),'UTF8')),'hex') AS sha FROM pg_proc WHERE oid=ANY($1::regprocedure[]) ORDER BY oid::regprocedure::text",[predecessors])).rows;
 writeFileSync(join(home,'amendment-post-hashes.json'),JSON.stringify(postPins,null,2));
 assert.equal((await observer.query("SELECT to_regprocedure('public.synthetic_amendment_kernel(uuid,uuid,integer,uuid,jsonb)') IS NULL AS absent")).rows[0].absent,true);
 const r=await g.root(),input={amendment:{action:'propose',end:new Date(Date.parse(r.end)+86400000).toISOString(),templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}}};
 const proposal=packet('extend',{id:r.id,version:r.version,data:input}),before=await g.documentFingerprint(r.id);
 assert.equal((await call('prepare',proposal.prepare())).state,'prepared');assert.equal(await g.documentFingerprint(r.id),before);
 const proposed=await call('execute',proposal.execute());assert.equal(proposed.state,'confirmed');assert.equal(proposed.result.state,'proposed');assert.deepEqual(await call('execute',proposal.execute()),proposed);
 const amendment=proposed.result;await g.service.preview(r.id,randomUUID(),amendment.id);
 const artifact=await g.service.generate({rentalId:r.id,rentalVersion:r.version,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{},status:'issued',requestId:randomUUID(),amendmentId:amendment.id});
 let session=await g.signing.create(f.agency,{artifactId:artifact.id,requestId:randomUUID(),locale:'fr',assurance:'simple',providerId:null});session=await g.signAgency(session);session=await g.clientConsent(session);session=await g.signing.finalize(f.agency,session.id);
 await assert.rejects(()=>f.rpc('command',[f.agency,r.id,r.version,randomUUID(),'extend',{amendment:{action:'apply',amendmentId:amendment.id}}]),e=>e.code==='P3701');
 const application=await run('extend',{id:r.id,version:r.version,data:{amendment:{action:'apply',amendmentId:amendment.id}}});assert.equal(application.value.state,'applied');
 assert.equal((await call('execute',application.packet.execute())).result.appliedVersion,r.version+1);
 const checks=(await observer.query(`SELECT j.state='confirmed' AND j.execution_xid IS NULL AND c.result=j.result AND a.state='applied' AND a.applied_version=r.version AND r.version=$3 AND r.total_minor=a.new_total_minor AS atomic
  FROM app_private.command_journal j JOIN app_private.rental_command_receipts c ON c.agency_id=j.agency_id AND c.request_id=j.request_id
  JOIN app_private.rental_amendments a ON a.agency_id=j.agency_id AND a.id=$2 JOIN tenancy.rental_contracts r ON r.agency_id=a.agency_id AND r.id=a.rental_id WHERE j.id=$1`,[application.packet.id,amendment.id,r.version+1])).rows;
 assert.equal(checks.length,1);assert.equal(checks[0].atomic,true);assert.equal((await g.signing.get(f.agency,r.session.id)).final.checksum,r.session.final.checksum);
 const fixtureCheck=readFileSync('supabase/verification/stage-e-e4-amendment-applied.readonly.sql','utf8')
  .replaceAll('__RENTAL_ID__',r.id).replaceAll('__AMENDMENT_ID__',amendment.id).replaceAll('__EXPECTED_END_UTC__',input.amendment.end)
  .replaceAll('__EXPECTED_TOTAL_MINOR__',amendment.newTotalMinor).replaceAll('__EXPECTED_VERSION__',String(r.version+1))
  .replaceAll('__EXPECTED_LEDGER_SHA256__',createHash('sha256').update('[]').digest('hex'));
 const independentApplied=(await observer.query(fixtureCheck)).find(x=>x.rows?.[0]?.e4_amendment_applied_postcheck)?.rows[0].e4_amendment_applied_postcheck;
 assert.equal(independentApplied?.passed,true,JSON.stringify(independentApplied?.checks));
 writeFileSync(join(home,'amendment-applied-independent.json'),JSON.stringify(independentApplied,null,2));
 await assert.rejects(()=>f.asUser('SELECT public.contratpro_rental_amendments($1,$2) AS value',[f.agency,r.id],f.foreign),e=>e.code==='42501');
 const revoked=packet('extend',{id:r.id,version:r.version+1,data:{amendment:{...input.amendment,end:new Date(Date.parse(input.amendment.end)+86400000).toISOString()}}});
 assert.equal((await call('prepare',revoked.prepare())).state,'prepared');
 await a.query("UPDATE identity.users SET state='disabled' WHERE id=$1",[f.id(10)]);
 try{
  await assert.rejects(()=>call('execute',revoked.execute()),e=>e.code==='42501');
  assert.equal((await observer.query('SELECT state FROM app_private.command_journal WHERE id=$1',[revoked.id])).rows[0].state,'prepared');
 }finally{await a.query("UPDATE identity.users SET state='active' WHERE id=$1",[f.id(10)]);}
 assert.equal((await call('execute',revoked.execute())).state,'confirmed');
 writeFileSync(join(home,'amendment-journal-increment.json'),JSON.stringify({status:'AMENDMENT_JOURNAL_NATIVE_INCREMENT_PASS',checks:['full-guarded-0038-install-business-preservation','installation-replay-refused','T1-no-rental-document-effect','original-envelope-recovery','T2-proposal-receipt-result','direct-RPC-denial','T2-atomic-application-receipt-journal','lost-response-no-double-application','original-signed-PDF-preserved'],limits:['representative synthetic lineage, not managed Dev provenance','synthetic Auth facade and Storage']},null,2));
 console.log('AMENDMENT_JOURNAL_NATIVE_INCREMENT_PASS checks=9 bridge=false guardedInstall=true');
 void b;
}
