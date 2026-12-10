import {PGlite} from '@electric-sql/pglite';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {amendmentFixture} from './fixtures/e4-amendments';
import {readFileSync} from 'node:fs';

// Additional composition evidence, not a rerun or replacement of historical suites.
// Actual SQL/PDF/signing engines; local synthetic Auth/Storage; private test bridge.
describe('final E4 composition: independent finance while documentary consent is pending',()=>{
 const db=new PGlite();let f:Awaited<ReturnType<typeof amendmentFixture>>;
 beforeAll(async()=>{f=await amendmentFixture(db);await f.activateAmendments();},120000);
 afterAll(()=>db.close());
 it('retains both signatures, applies exactly once and preserves payments recorded during consent',async()=>{
  const r=await f.root(),rootBytes=await f.signing.document(f.agency,r.session.id,undefined,true);
  const a=await f.kernel(r,{action:'propose',end:new Date(Date.parse(r.end)+86400000).toISOString(),templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}});
  await f.service.preview(r.id,f.key(),String(a.id));
  const artifact=await f.service.generate({rentalId:r.id,rentalVersion:r.version,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{},status:'issued',requestId:f.key(),amendmentId:String(a.id)});
  let s=await f.signing.create(f.agency,{artifactId:artifact.id,requestId:f.key(),locale:'fr',assurance:'simple',providerId:null});
  s=await f.signAgency(s);
  await f.pay(r,f.payment());
  expect((await f.signing.get(f.agency,s.id)).agencySignature).toEqual(s.agencySignature);
  s=await f.clientConsent(s);
  await f.pay(r,f.payment('deposit-in','20000'));
  s=await f.signing.finalize(f.agency,s.id);
  const ledger=async()=>JSON.stringify((await db.query('SELECT to_jsonb(p) AS value FROM app_private.rental_payments p WHERE rental_id=$1 ORDER BY id',[r.id])).rows);
  const before=await ledger(),commandKey=f.key();
  const args=[f.agency,r.id,r.version,commandKey,'extend',{amendment:{action:'apply',amendmentId:a.id}}];
  const applied=await f.rpc('command',args);
  expect(applied).toMatchObject({state:'applied',appliedVersion:r.version+1});
  expect(await f.rpc('command',args)).toEqual(applied);
  expect(await ledger()).toBe(before);
  expect((await f.signing.get(f.agency,s.id)).final).toEqual(s.final);
  expect(await f.signing.document(f.agency,r.session.id,undefined,true)).toEqual(rootBytes);
 },30000);
 it('executes the independent public platform inventory without disclosing authority values',async()=>{
  // Storage service metadata is a synthetic boundary of this local fixture.
  await db.exec("CREATE TABLE IF NOT EXISTS storage.buckets(id text PRIMARY KEY, public boolean); INSERT INTO storage.buckets VALUES('contract-documents',false) ON CONFLICT DO NOTHING; CREATE SCHEMA IF NOT EXISTS supabase_migrations; CREATE TABLE IF NOT EXISTS supabase_migrations.schema_migrations(version text PRIMARY KEY)");
  const sql=readFileSync(new URL('../../../../supabase/verification/stage-e-e4-final-platform.readonly.sql',import.meta.url),'utf8');
  const result=await db.exec(sql);
  const row=result.find(x=>(x.rows[0] as {e4_platform_metadata?:unknown})?.e4_platform_metadata)?.rows[0] as {e4_platform_metadata:{read_only:boolean;private_document_bucket:boolean;private_key_values:string}};
  expect(row.e4_platform_metadata).toMatchObject({read_only:true,private_document_bucket:true,private_key_values:'NEVER_SELECTED'});
 });
});
