import {PGlite} from '@electric-sql/pglite';
import {PDFDocument} from 'pdf-lib';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {composedFixture} from './fixtures/e4-composed';

it('historical 0035 permits confirmation of a selection archived after its completed preview',async()=>{
 const db=new PGlite();try{
  const f=await composedFixture(db),r=await f.fresh(),t=await f.template();await f.configure(r.id,t.id);await f.service.preview(r.id,f.key());await f.doc('archive',{templateId:t.templateId});
  expect(await f.doc('preview-state',{rentalId:r.id})).toMatchObject({stale:false});expect(await f.confirm(r)).toMatchObject({state:'confirme'});
 }finally{await db.close();}
},120000);

describe('E4.4 composed PostgreSQL and actual local PDF renderer, fake Storage',()=>{
 const db=new PGlite();let f:Awaited<ReturnType<typeof composedFixture>>;
 beforeAll(async()=>{f=await composedFixture(db);await f.activateWorkflow();},120000);afterAll(()=>db.close());
 const denyUnchanged=async(work:()=>Promise<unknown>,code:string)=>{const before=await f.fingerprint();await expect(work()).rejects.toMatchObject({code});expect(await f.fingerprint()).toBe(before);};
 it('preserves the documented no-template confirmation mode',async()=>{
  const r=await f.fresh();expect(await f.doc('selection',{rentalId:r.id})).toBeNull();
  const before=await f.fingerprint();expect(await f.rpc('workflow',[f.agency,r.id])).toMatchObject({rentalVersion:r.version,document:{mode:'none',ready:true,reason:'no-template'},vehicleActive:true,vehicleStatus:'available',completedSignatures:null,pendingSignatures:null});expect(await f.fingerprint()).toBe(before);
  expect(await f.confirm(r)).toMatchObject({id:r.id,state:'confirme',version:r.version+1});
 });
 it('direct confirmation cannot bypass selected-template preview requirements',async()=>{
  const r=await f.fresh(),t=await f.template();await f.configure(r.id,t.id);
  expect(await f.rpc('workflow',[f.agency,r.id])).toMatchObject({document:{mode:'preview',ready:false,reason:'preview-required',templateVersionId:t.id}});
  await denyUnchanged(()=>f.confirm(r),'P4D01');
  expect((await db.query<{n:number}>('SELECT count(*)::integer AS n FROM app_private.rental_confirmation_receipts WHERE agency_id=$1 AND contract_id=$2',[f.agency,r.id])).rows[0]!.n).toBe(0);
 });
 it('renders and downloads an actual non-final PDF before confirmation without issuance effects',async()=>{
  const r=await f.fresh(true),t=await f.template();await f.configure(r.id,t.id);
  const key=f.key(),artifact=await f.service.preview(r.id,key),bytes=await f.service.downloadPreview(r.id,key);
  expect(artifact).toMatchObject({rentalId:r.id,rentalVersion:r.version,status:'preview',stale:false});expect((await PDFDocument.load(bytes)).getTitle()).toContain('UNSIGNED PREVIEW');
  expect(await f.rpc('workflow',[f.agency,r.id])).toMatchObject({document:{ready:true,reason:'preview-ready',previewRequestId:key}});
  expect((await db.query<{n:number}>('SELECT count(*)::integer AS n FROM app_private.contract_artifacts WHERE agency_id=$1 AND rental_id=$2',[f.agency,r.id])).rows[0]!.n).toBe(0);
  expect(await f.service.preview(r.id,key)).toEqual(artifact);
  expect((await db.query<{n:number}>('SELECT count(*)::integer AS n FROM app_private.contract_previews WHERE agency_id=$1 AND rental_id=$2',[f.agency,r.id])).rows[0]!.n).toBe(1);
 });
 it('invalidates a populated preview after persisted client details change',async()=>{
  const r=await f.fresh(),t=await f.template();await f.configure(r.id,t.id);const key=f.key();await f.service.preview(r.id,key);
  const primary=(await db.query<{client_id:string}>('SELECT client_id FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0]!.client_id;
  await f.changeLicence(primary,f.dates.valid);
  expect(await f.doc('preview-state',{rentalId:r.id})).toMatchObject({stale:true});
  await denyUnchanged(()=>f.confirm(r),'P4D01');await expect(f.service.downloadPreview(r.id,key)).rejects.toMatchObject({code:'40001'});
 });
 it.each(['dates','rate','deposit','locations','secondary'] as const)('invalidates a populated preview after authoritative %s changes',async kind=>{
  const r=await f.fresh(),t=await f.template();await f.configure(r.id,t.id);await f.service.preview(r.id,f.key());let version=r.version;
  if(kind==='locations'){
   await f.a1('locations',{rentalId:r.id,revision:(await f.read(r)).revision,requestId:f.key(),locations:{pickup:'Changed synthetic pickup',returnLocation:'Synthetic return'}});version++;
  }else if(kind==='secondary'){
   const result=await f.rpc('set_driver',[f.agency,r.id,version,f.key(),await f.client()]);version=Number(result.version);
  }else{
   const primary=(await db.query<{client_id:string}>('SELECT client_id FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0]!.client_id;
   const data={clientId:primary,vehicleId:r.vehicle,start:r.start,end:kind==='dates'?new Date(Date.parse(r.end)+3600000).toISOString():r.end,dailyRateMinor:kind==='rate'?35001:35000,depositMinor:kind==='deposit'?100001:100000};
   const result=await f.rpc('update_draft',[f.agency,r.id,version,f.key(),data]);version=Number(result.version);
  }
  expect(await f.doc('preview-state',{rentalId:r.id})).toMatchObject({stale:true});await denyUnchanged(()=>f.confirm({...r,version}),'P4D01');
 });
 it('preserves the selected immutable template version until an explicit reconfiguration invalidates preview',async()=>{
  const r=await f.fresh(),first=await f.template();await f.configure(r.id,first.id);await f.service.preview(r.id,f.key());
  const second=await f.service.save({templateId:first.templateId,expectedRevision:1,name:'Synthetic next immutable version',config:first.config,sourceVersionId:first.id});
  expect(second.revision).toBe(2);expect(await f.doc('preview-state',{rentalId:r.id})).toMatchObject({stale:false});
  await f.configure(r.id,second.id,1);expect(await f.doc('preview-state',{rentalId:r.id})).toMatchObject({stale:true});await denyUnchanged(()=>f.confirm(r),'P4D01');
 });
 it('foreign agency cannot configure or preview a domestic template/rental',async()=>{
  const r=await f.fresh(),t=await f.template();
  await denyUnchanged(()=>f.doc('draft-configure',{rentalId:r.id,templateVersionId:t.id,issueDate:f.dates.today,custom:{},expectedRevision:0},f.foreign),'42501');
  await expect(f.doc('draft-configure',{rentalId:r.id,templateVersionId:t.id,issueDate:f.dates.today,custom:{},expectedRevision:0},f.foreign,f.other)).rejects.toMatchObject({code:'40001'});
  const foreignTemplate=await f.template(f.other,f.foreign);
  await denyUnchanged(()=>f.configure(r.id,foreignTemplate.id),'P0002');
  await denyUnchanged(()=>f.rpc('workflow',[f.agency,r.id],f.foreign),'42501');await denyUnchanged(()=>f.rpc('workflow',[f.other,r.id],f.foreign),'P0002');
 });
 it('a rendered preview cannot bypass current expired licence or unavailable vehicle guards',async()=>{
  const expired=await f.fresh(),template=await f.template();await f.configure(expired.id,template.id);await f.service.preview(expired.id,f.key());
  const primary=(await db.query<{client_id:string}>('SELECT client_id FROM tenancy.rental_contracts WHERE id=$1',[expired.id])).rows[0]!.client_id;await f.changeLicence(primary,f.dates.yesterday);
  await denyUnchanged(()=>f.confirm(expired),'P4L01');
  const unavailable=await f.fresh();await f.configure(unavailable.id,template.id);await f.service.preview(unavailable.id,f.key());await f.edit(unavailable.vehicle,{rentalStatus:'maintenance'});
  await denyUnchanged(()=>f.confirm(unavailable),'P4V01');
 });
 it('a failed object upload cannot publish an artifact or confirm the rental',async()=>{
  const r=await f.fresh(),t=await f.template();await f.configure(r.id,t.id);const key=f.key();f.failUpload();
  try{await expect(f.service.preview(r.id,key)).rejects.toThrow('Synthetic storage unavailable');}finally{f.restoreUpload();}
  expect(await f.doc('preview-state',{rentalId:r.id})).toBeNull();await denyUnchanged(()=>f.confirm(r),'P4D01');
  expect((await db.query<{lease_until:unknown;artifact:unknown}>('SELECT lease_until,artifact FROM app_private.contract_previews WHERE agency_id=$1 AND request_id=$2',[f.agency,key])).rows[0]).toMatchObject({lease_until:null,artifact:null});
 });
 it('actual PDF renderer failure cannot publish a preview or confirmation',async()=>{
  const r=await f.fresh(),first=await f.template();
  const invalid=await f.service.save({templateId:f.key(),expectedRevision:0,name:'Synthetic out-of-page render',sourceVersionId:first.id,config:{...first.config,mappings:[{...first.config.mappings[0]!,x:590,width:100}]}});
  await f.configure(r.id,invalid.id);await expect(f.service.preview(r.id,f.key())).rejects.toMatchObject({code:'invalid'});
  expect(await f.doc('preview-state',{rentalId:r.id})).toBeNull();await denyUnchanged(()=>f.confirm(r),'P4D01');
  expect((await db.query<{n:number}>('SELECT count(*)::integer AS n FROM app_private.contract_artifacts WHERE rental_id=$1',[r.id])).rows[0]!.n).toBe(0);
 });
 it('recovers a committed preview after a lost reply with the same rendering key and no duplicate effect',async()=>{
  const r=await f.fresh(),t=await f.template();await f.configure(r.id,t.id);const key=f.key();f.losePreviewReply();
  await expect(f.service.preview(r.id,key)).rejects.toThrow('Synthetic preview response lost after commit');
  expect(await f.doc('preview-state',{rentalId:r.id})).toMatchObject({stale:false,requestId:key});const before=await f.fingerprint(),count=f.objects.size;
  expect(await f.service.preview(r.id,key)).toMatchObject({requestId:key,stale:false});expect(await f.fingerprint()).toBe(before);expect(f.objects.size).toBe(count);
 });
 it('0036 blocks a newly archived selected template and marks its former preview stale',async()=>{
  const r=await f.fresh(),t=await f.template();await f.configure(r.id,t.id);await f.service.preview(r.id,f.key());await f.doc('archive',{templateId:t.templateId});
  expect(await f.doc('preview-state',{rentalId:r.id})).toMatchObject({stale:true});expect(await f.rpc('workflow',[f.agency,r.id])).toMatchObject({document:{ready:false,reason:'template-unavailable'}});
  await denyUnchanged(()=>f.confirm(r),'P4D02');
 });
 it('archiving after confirmation cannot prohibit issuance of the already captured template version',async()=>{
  const r=await f.fresh(),t=await f.template();await f.configure(r.id,t.id);await f.service.preview(r.id,f.key());const confirmed=await f.confirm(r);await f.doc('archive',{templateId:t.templateId});
  const artifact=await f.service.generate({rentalId:r.id,rentalVersion:Number(confirmed.version),templateVersionId:t.id,requestId:f.key(),issueDate:f.dates.today,custom:{},status:'issued'});
  expect((await PDFDocument.load(await f.service.download(artifact.id))).getPageCount()).toBe(1);
 });
 it('reads real RLS-scoped pending/completed counts from explicitly synthetic signature metadata, not E6 evidence',async()=>{
  const r=await f.fresh(),t=await f.template();await f.configure(r.id,t.id);await f.service.preview(r.id,f.key());const confirmed=await f.confirm(r);
  const artifact=await f.service.generate({rentalId:r.id,rentalVersion:Number(confirmed.version),templateVersionId:t.id,requestId:f.key(),issueDate:f.dates.today,custom:{},status:'issued'});
  expect(await f.rpc('workflow',[f.agency,r.id])).toMatchObject({completedSignatures:null,pendingSignatures:null});
  await f.a1('signer-grant',{requestId:f.key(),membershipId:f.id(11),revision:0,enabled:true,name:'Synthetic E4 metadata witness'});
  // These rows are artificial read witnesses ONLY. They do not constitute a
  // completed signature ceremony, cryptographic verification or E6 acceptance.
  for(const state of ['completed','awaiting_agency'])await db.query(`INSERT INTO app_private.signing_sessions(agency_id,id,rental_id,artifact_id,state,locale,assurance,original,client_id,client_name,expires_at,agency_member_id)
   SELECT $1,$2,$3,$4,$5,'fr','simple',$6::jsonb,r.client_id,'SYNTHETIC METADATA - NOT SIGNATURE PROOF',clock_timestamp()+interval '1 day',$7 FROM tenancy.rental_contracts r WHERE r.id=$3`,[f.agency,f.key(),r.id,artifact.id,state,JSON.stringify(artifact),f.id(11)]);
  const before=await f.fingerprint();expect(await f.rpc('workflow',[f.agency,r.id])).toMatchObject({completedSignatures:1,pendingSignatures:1});expect(await f.fingerprint()).toBe(before);
  for(const role of ['anon','service_role']){
   await db.exec(`BEGIN; SET LOCAL ROLE ${role}`);
   try{await expect(db.query('SELECT public.contratpro_rental_workflow($1,$2)',[f.agency,r.id])).rejects.toMatchObject({code:'42501'});}finally{await db.exec('ROLLBACK');}
  }
  await f.a1('signer-grant',{requestId:f.key(),membershipId:f.id(11),revision:1,enabled:false,name:'Synthetic E4 metadata witness'});
  expect(await f.rpc('workflow',[f.agency,r.id])).toMatchObject({completedSignatures:null,pendingSignatures:null});
 });
 it('composes both drivers, 36h price, PDF, confirm, inspected departure, 60h extension, money and unpaid return',async()=>{
  const r=await f.fresh(true),t=await f.template();await f.configure(r.id,t.id);await f.service.preview(r.id,f.key());
  const confirmed=await f.confirm(r);expect(await f.read(r)).toMatchObject({totalMinor:'70000',depositPlannedMinor:'100000'});
  const official=await f.service.generate({rentalId:r.id,rentalVersion:Number(confirmed.version),templateVersionId:t.id,requestId:f.key(),issueDate:f.dates.today,custom:{},status:'issued'});
  expect((await PDFDocument.load(await f.service.download(official.id))).getTitle()??'').not.toContain('UNSIGNED PREVIEW');
  const originalBytes=await f.service.download(official.id),oldParties=(await f.rpc('document',[f.agency,r.id])).parties;
  const primary=(await db.query<{client_id:string}>('SELECT client_id FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0]!.client_id;await f.changeLicence(primary,f.dates.valid);
  const started=await f.inspect({...r,version:Number(confirmed.version)},'departure');
  const extensionKey=f.key(),args=[f.agency,r.id,started.version,extensionKey,{end:new Date(Date.parse(r.start)+60*3600000).toISOString()}];
  const extended=await f.rpc('extend',args),before=await f.fingerprint();expect(await f.rpc('extend',args)).toEqual(extended);expect(await f.fingerprint()).toBe(before);
  await f.pay(r,f.payment('advance','10000'));await f.pay(r,f.payment('deposit-in','100000'));
  const ledger=await f.read(r);const returned=await f.inspect({...r,version:Number(extended.version)},'return',{mileage:10020});
  expect(returned).toMatchObject({state:'termine'});expect(await f.read(r)).toMatchObject({totalMinor:'105000',paidMinor:'10000',remainingMinor:'95000',depositHeldMinor:'100000',payments:ledger.payments});
  expect((await f.rpc('document',[f.agency,r.id])).parties).toEqual(oldParties);expect(await f.service.download(official.id)).toEqual(originalBytes);
  expect((await db.query<{n:number}>('SELECT count(*)::integer AS n FROM app_private.rental_inspections WHERE agency_id=$1 AND rental_id=$2',[f.agency,r.id])).rows[0]!.n).toBe(2);
 });
});
