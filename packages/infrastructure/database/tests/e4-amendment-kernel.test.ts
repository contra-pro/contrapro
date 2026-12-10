import {PGlite} from '@electric-sql/pglite';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {amendmentFixture} from './fixtures/e4-amendments';

describe('amendment kernel — actual SQL and signed root, test-only private bridge',()=>{
 const db=new PGlite();let f:Awaited<ReturnType<typeof amendmentFixture>>;
 beforeAll(async()=>{f=await amendmentFixture(db);await f.activateAmendments();},120000);
 afterAll(()=>db.close());
 it('reserves proposed extra time without applying dates, price, version or a payment',async()=>{
  const r=await f.root(),before=await f.documentFingerprint(r.id),end=new Date(Date.parse(r.end)+86400000).toISOString();
  const oldRow=await db.query('SELECT to_jsonb(r) AS value FROM tenancy.rental_contracts r WHERE id=$1',[r.id]);
  const a=await f.kernel(r,{action:'propose',end,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}});
  expect(a).toMatchObject({state:'proposed',pinned:false,rentalId:r.id});
  expect(await f.documentFingerprint(r.id)).toBe(before);
  expect((await db.query('SELECT to_jsonb(r) AS value FROM tenancy.rental_contracts r WHERE id=$1',[r.id])).rows).toEqual(oldRow.rows);
  expect((await db.query<{n:number}>('SELECT count(*)::int AS n FROM app_private.rental_payments WHERE rental_id=$1',[r.id])).rows[0]!.n).toBe(0);
 });
 it('direct legacy extension cannot mutate a fully signed contract',async()=>{
  const r=await f.root(),before=await f.fingerprint();
  await expect(f.rpc('extend',[f.agency,r.id,r.version,f.key(),{end:new Date(Date.parse(r.end)+86400000).toISOString()}])).rejects.toMatchObject({code:'P3801'});
  expect(await f.fingerprint()).toBe(before);
 });
 it('foreign operator cannot propose and the root evidence stays unchanged',async()=>{
  const r=await f.root(),before=await f.documentFingerprint(r.id);
  await expect(f.kernel(r,{action:'propose',end:new Date(Date.parse(r.end)+86400000).toISOString(),templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}},f.key(),f.foreign)).rejects.toMatchObject({code:'42501'});
  expect(await f.documentFingerprint(r.id)).toBe(before);
 });
 it('a second rental cannot take a proposed extra slot; cancelling releases only that hold',async()=>{
  const r=await f.root(),end=new Date(Date.parse(r.end)+86400000).toISOString();
  const a=await f.kernel(r,{action:'propose',end,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}});
  const second=await f.a1('rental-create',{requestId:f.key(),details:{clientId:await f.client(),vehicleId:r.vehicle,start:r.end,end,dailyRateMinor:35000,depositMinor:100000},locations:{pickup:'Synthetic pickup',returnLocation:'Synthetic return'}});
  await expect(f.rpc('confirm',[f.agency,second.id,1,f.key()])).rejects.toMatchObject({code:'23P01'});
  const rootEvidence=await f.documentFingerprint(r.id);
  expect(await f.kernel(r,{action:'cancel',amendmentId:a.id})).toMatchObject({state:'cancelled',pinned:false});
  expect(await f.documentFingerprint(r.id)).toBe(rootEvidence);
  expect(await f.rpc('confirm',[f.agency,second.id,1,f.key()])).toMatchObject({state:'confirme'});
 });
 it('requires the amendment preview before issuing its own artifact through the existing service',async()=>{
  const r=await f.root(),end=new Date(Date.parse(r.end)+86400000).toISOString(),original=await f.documentFingerprint(r.id);
  const a=await f.kernel(r,{action:'propose',end,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}});
  const input={rentalId:r.id,rentalVersion:r.version,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{},status:'issued' as const,requestId:f.key(),amendmentId:String(a.id)};
  await expect(f.service.generate(input)).rejects.toMatchObject({code:'P4D01'});
  const preview=await f.service.preview(r.id,f.key(),String(a.id)).catch(e=>{throw Error('amendment-preview: '+e.message,{cause:e});});expect(preview.status).toBe('preview');
  expect(await f.documentFingerprint(r.id)).toBe(original);
  const artifact=await f.service.generate(input).catch(e=>{throw Error('amendment-issue: '+e.message,{cause:e});});expect(artifact.id).not.toBe(r.artifact.id);expect(artifact.checksum).not.toBe(r.artifact.checksum);
  expect(await f.service.generate(input).catch(e=>{throw Error('amendment-issue-reconcile: '+e.message,{cause:e});})).toEqual(artifact);
  const root=await f.signing.get(f.agency,r.session.id);expect(root).toMatchObject(r.session);
 });
 it('pins the hold at actual second consent and finalizes the amendment without changing the root',async()=>{
  const r=await f.root(),original=await f.signing.document(f.agency,r.session.id,undefined,true);
  const a=await f.kernel(r,{action:'propose',end:new Date(Date.parse(r.end)+86400000).toISOString(),templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}});
  await f.service.preview(r.id,f.key(),String(a.id));
  const artifact=await f.service.generate({rentalId:r.id,rentalVersion:r.version,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{},status:'issued',requestId:f.key(),amendmentId:String(a.id)});
  let s=await f.signing.create(f.agency,{artifactId:artifact.id,requestId:f.key(),locale:'fr',assurance:'simple',providerId:null});
  s=await f.signAgency(s);s=await f.clientConsent(s);
  expect((await db.query<{state:string;pinned:boolean}>('SELECT state,pinned FROM app_private.rental_amendments WHERE id=$1',[a.id])).rows[0]).toMatchObject({state:'consented',pinned:true});
  s=await f.signing.finalize(f.agency,s.id);expect(s.state).toBe('completed');
  expect((await db.query<{state:string}>('SELECT state FROM app_private.rental_amendments WHERE id=$1',[a.id])).rows[0]!.state).toBe('finalized');
  await expect(f.kernel(r,{action:'cancel',amendmentId:a.id})).rejects.toMatchObject({code:'40001'});
  expect(await f.signing.document(f.agency,r.session.id,undefined,true)).toEqual(original);
  const paidBefore=(await db.query('SELECT to_jsonb(p) AS value FROM app_private.rental_payments p WHERE rental_id=$1',[r.id])).rows;
  const applied=await f.kernel(r,{action:'apply',amendmentId:a.id});expect(applied).toMatchObject({state:'applied',appliedVersion:r.version+1});
  const current=(await db.query<{version:number;total:string}>('SELECT version,total_minor::text AS total FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0]!;
  expect(current.version).toBe(r.version+1);expect(current.total).toBe(a.newTotalMinor);
  expect((await db.query('SELECT to_jsonb(p) AS value FROM app_private.rental_payments p WHERE rental_id=$1',[r.id])).rows).toEqual(paidBefore);
  await expect(f.kernel({...r,version:r.version+1},{action:'apply',amendmentId:a.id})).rejects.toMatchObject({code:'40001'});
  expect(await f.signing.document(f.agency,r.session.id,undefined,true)).toEqual(original);
 });
 it('uses existing exact command receipts for amendment proposal and rejects altered reuse',async()=>{
  const r=await f.root(),request=f.key(),data={amendment:{action:'propose',end:new Date(Date.parse(r.end)+86400000).toISOString(),templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}}};
  const args=[f.agency,r.id,r.version,request,'extend',data];
  const first=await f.rpc('command',args);expect(first.state).toBe('proposed');
  const fingerprint=(await db.query('SELECT to_jsonb(a) AS value FROM app_private.rental_amendments a WHERE rental_id=$1',[r.id])).rows;
  expect(await f.rpc('command',args)).toEqual(first);
  expect((await db.query('SELECT to_jsonb(a) AS value FROM app_private.rental_amendments a WHERE rental_id=$1',[r.id])).rows).toEqual(fingerprint);
  await expect(f.rpc('command',[...args.slice(0,5),{amendment:{...data.amendment,end:new Date(Date.parse(r.end)+172800000).toISOString()}}])).rejects.toMatchObject({code:'40001'});
 });
 it('expiry before agency consent safely prevents signing and releases availability',async()=>{
  const r=await f.root();
  // Local fixture clock boundary only: future proposals start expired. No
  // production override, session forgery or alteration of an immutable row.
  await db.exec("ALTER TABLE app_private.rental_amendments ALTER COLUMN deadline SET DEFAULT '2000-01-01'::timestamptz");
  try{
   const a=await f.kernel(r,{action:'propose',end:new Date(Date.parse(r.end)+86400000).toISOString(),templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}});
   const history=await f.asUser<Array<{id:string;state:string}>>('SELECT public.contratpro_rental_amendments($1,$2) AS value',[f.agency,r.id]);
   expect(history.find(x=>x.id===a.id)?.state).toBe('expired');
   await expect(f.service.preview(r.id,f.key(),String(a.id))).rejects.toMatchObject({code:'40001'});
   expect(await f.kernel(r,{action:'expire',amendmentId:a.id})).toMatchObject({state:'expired',pinned:false});
  }finally{await db.exec("ALTER TABLE app_private.rental_amendments ALTER COLUMN deadline SET DEFAULT (clock_timestamp()+interval '24 hours')");}
 });
 it('preserves physical return, unpaid ledger and acquired consent while requiring explicit resolution',async()=>{
  let r=await f.root();const depart=await f.inspect(r,'departure');r={...r,version:Number(depart.version)};
  const {a,session}=await f.signedAmendment(r);
  await expect(f.signing.command(f.agency,'cancel',{sessionId:session.id,version:session.version,requestId:f.key()})).rejects.toMatchObject({code:'40001'});
  await f.pay(r,f.payment());const ledger=(await db.query('SELECT to_jsonb(p) value FROM app_private.rental_payments p WHERE rental_id=$1',[r.id])).rows;
  const returned=await f.inspect(r,'return',{mileage:10020});
  expect(returned.state).toBe('termine');
  expect((await db.query('SELECT state,pinned FROM app_private.rental_amendments WHERE id=$1',[a.id])).rows[0]).toEqual({state:'resolution_required',pinned:true});
  expect((await f.signing.get(f.agency,session.id)).final).toEqual(session.final);
  expect(await f.kernel({...r,version:Number(returned.version)},{action:'apply',amendmentId:a.id})).toMatchObject({state:'resolution_required',resolutionCode:'contract-base-or-lifecycle-changed'});
  expect((await db.query('SELECT to_jsonb(p) value FROM app_private.rental_payments p WHERE rental_id=$1',[r.id])).rows).toEqual(ledger);
 });
 it('chains successive applied amendments to the same immutable root and latest predecessor',async()=>{
  let r=await f.root();const first=await f.signedAmendment(r),applied=await f.kernel(r,{action:'apply',amendmentId:first.a.id});
  r={...r,version:Number(applied.appliedVersion),end:String(first.a.newEnd)};
  const second=await f.signedAmendment(r);expect(second.a).toMatchObject({predecessorId:first.a.id,rootSessionId:r.session.id});
  expect(await f.kernel(r,{action:'apply',amendmentId:second.a.id})).toMatchObject({state:'applied',appliedVersion:r.version+1});
  expect((await f.signing.get(f.agency,r.session.id)).final).toEqual(r.session.final);
 },30000); // Three actual SQL/PDF ceremonies; bounded independently of worker load.
 it('preserves partial evidence but restarts signatures after an unsigned contractual version changes',async()=>{
  const r=await f.documentRoot();let s=await f.signing.create(f.agency,{artifactId:r.artifact.id,requestId:f.key(),locale:'fr',assurance:'simple',providerId:null});s=await f.signAgency(s);
  const changed=await f.rpc('extend',[f.agency,r.id,r.version,f.key(),{end:new Date(Date.parse(r.end)+86400000).toISOString()}]);
  const old=await f.signing.get(f.agency,s.id);expect(old.state).toBe('cancelled');expect(old.agencySignature).toEqual(s.agencySignature);
  const artifact=await f.service.generate({rentalId:r.id,rentalVersion:Number(changed.version),templateVersionId:r.template.id,issueDate:f.dates.today,custom:{},status:'issued',requestId:f.key()});
  const fresh=await f.signing.create(f.agency,{artifactId:artifact.id,requestId:f.key(),locale:'fr',assurance:'simple',providerId:null});
  expect(fresh).toMatchObject({state:'awaiting_agency',agencySignature:null,clientSignature:null});expect(fresh.original.checksum).not.toBe(s.original.checksum);
 },30000);
 it('a real client refusal releases the unsigned hold and preserves the agency signature',async()=>{
  const r=await f.root(),a=await f.kernel(r,{action:'propose',end:new Date(Date.parse(r.end)+86400000).toISOString(),templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}});
  await f.service.preview(r.id,f.key(),String(a.id));const art=await f.service.generate({rentalId:r.id,rentalVersion:r.version,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{},status:'issued',requestId:f.key(),amendmentId:String(a.id)});
  let s=await f.signing.create(f.agency,{artifactId:art.id,requestId:f.key(),locale:'fr',assurance:'simple',providerId:null});s=await f.signAgency(s);
  const {token,verified}=await f.clientAccess(s),declined=await f.signing.command(null,'decline',{version:verified.session.version,requestId:f.key()},token);
  expect(declined).toMatchObject({state:'declined',agencySignature:s.agencySignature,clientSignature:null});
  expect((await db.query('SELECT state,pinned FROM app_private.rental_amendments WHERE id=$1',[a.id])).rows[0]).toEqual({state:'declined',pinned:false});
 },30000);
 it('eligibility lost after consent keeps evidence and requires explicit re-evaluation after correction',async()=>{
  const r=await f.root(),signed=await f.signedAmendment(r);
  const driver=(await db.query<{id:string}>('SELECT client_id AS id FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0]!.id;
  await f.changeLicence(driver,f.dates.yesterday);
  expect(await f.kernel(r,{action:'apply',amendmentId:signed.a.id})).toMatchObject({state:'resolution_required',pinned:true,resolutionCode:'P4L07'});
  expect((await f.signing.get(f.agency,signed.session.id)).final).toEqual(signed.session.final);
  await f.changeLicence(driver,f.dates.valid);
  expect((await db.query<{version:number}>('SELECT version FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0]!.version).toBe(r.version);
  expect(await f.kernel(r,{action:'apply',amendmentId:signed.a.id})).toMatchObject({state:'applied',appliedVersion:r.version+1});
 },30000);
});
