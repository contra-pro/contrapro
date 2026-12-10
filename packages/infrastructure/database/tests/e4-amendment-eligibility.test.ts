import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {eligibilityFixture} from './fixtures/e4-eligibility';

describe('amendment renewal coverage — actual PostgreSQL engine, synthetic identity facade',()=>{
 const db=new PGlite();let f:Awaited<ReturnType<typeof eligibilityFixture>>;
 beforeAll(async()=>{
  f=await eligibilityFixture(db);
  const path=new URL('../../../../supabase/migration-candidates/sql-editor-0038-documentary-amendments/20261209003800_documentary_amendments.sql',import.meta.url);
  const sql=readFileSync(path,'utf8');
  const body=sql.split('-- AMENDMENT ELIGIBILITY BEGIN\n')[1]?.split('-- AMENDMENT ELIGIBILITY END')[0];
  if(!body)throw Error('AMENDMENT_ELIGIBILITY_ENGINE_MISSING');await db.exec(`BEGIN;${body}COMMIT;`);
 },120000);
 afterAll(()=>db.close());
 const renew=async(id:string)=>{
  const c=(await db.query<{version:number;expiry:string}>('SELECT version,licence_expiry_date::text AS expiry FROM tenancy.clients WHERE id=$1',[id])).rows[0]!;
  return f.asUser('SELECT public.contratpro_client_update($1,$2,$3,$4::jsonb) AS value',[f.agency,id,c.version,{
   firstName:'Synthetic',lastName:'E4 Driver',phone:'+12025550199',email:'',nationality:'',identityType:'none',identityNumber:'',
   licenceNumber:'SYNTHETIC-RENEWED',licenceIssueDate:f.dates.today,licenceExpiryDate:c.expiry,address:'',city:'',notes:'E4 SYNTHETIC ONLY'
  }]);
 };
 it.each([false,true])('accepts current renewed card issued after the historical start only with continuous captured coverage, secondary=%s',async secondary=>{
  const primary=await f.client(),target=secondary?await f.client():primary,r=await f.rental(primary,secondary?target:null,{start:new Date(Date.now()-86400000*3).toISOString(),end:new Date(Date.now()+3600000).toISOString()});
  const confirmed=await f.rpc('confirm',[f.agency,r.id,r.version,f.key()]);
  const before=await db.query('SELECT payload FROM app_private.rental_document_versions WHERE contract_id=$1 ORDER BY version',[r.id]);
  await renew(target);
  const extended=await f.rpc('extend',[f.agency,r.id,confirmed.version,f.key(),{end:new Date(Date.parse(r.end)+3600000).toISOString()}]);
  expect(extended).toMatchObject({id:r.id,version:Number(confirmed.version)+1});
  const after=await db.query('SELECT payload FROM app_private.rental_document_versions WHERE contract_id=$1 AND version<=$2 ORDER BY version',[r.id,confirmed.version]);
  expect(after.rows).toEqual(before.rows);
 });
 it.each([false,true])('does not accept a new card after the historical start without a captured valid interval, secondary=%s',async secondary=>{
  const target=await f.asUser<string>('SELECT public.contratpro_client_create($1,$2,$3::jsonb) AS value',[f.agency,f.key(),{firstName:'Synthetic',lastName:'E4 Driver',phone:'+12025550199',email:'',nationality:'',identityType:'none',identityNumber:'',licenceNumber:'SYNTHETIC-NEW-RIGHT',licenceIssueDate:f.dates.today,licenceExpiryDate:f.dates.valid,address:'',city:'',notes:'E4 SYNTHETIC ONLY'}]);
  const primary=secondary?await f.client():target,r=await f.rental(primary,secondary?target:null,{start:new Date(Date.now()-86400000*3).toISOString(),end:new Date(Date.now()+3600000).toISOString()});
  await renew(target);
  const before=await f.fingerprint();
  await expect(f.rpc('confirm',[f.agency,r.id,r.version,f.key()])).rejects.toMatchObject({code:secondary?'P4L06':'P4L05'});
  expect(await f.fingerprint()).toBe(before);
 });
 it('preserves administrative licence observations append-only and uses available historical coverage before confirmation',async()=>{
  const primary=await f.client(),r=await f.rental(primary,null,{start:new Date(Date.now()-86400000*3).toISOString(),end:new Date(Date.now()+3600000).toISOString()});
  await renew(primary);
  const rows=(await db.query<{snapshot:{licenceIssueDate:string}}>('SELECT snapshot FROM app_private.driver_licence_history WHERE client_id=$1 ORDER BY client_version',[primary])).rows;
  expect(rows.some(x=>x.snapshot.licenceIssueDate==='2020-01-01')).toBe(true);
  expect(await f.rpc('confirm',[f.agency,r.id,r.version,f.key()])).toMatchObject({state:'confirme'});
  await expect(db.query('UPDATE app_private.driver_licence_history SET snapshot=\'{}\' WHERE client_id=$1',[primary])).rejects.toMatchObject({code:'42501'});
 });
 it('interval union refuses a missing day and accepts adjacent local days without inventing continuity',async()=>{
  const sql='SELECT app_private.a38_licence_covers($1::jsonb,$2::date,$3::timestamptz,$4::timestamptz,$5::text) AS ok';
  const intervals=[{issueDate:'2026-01-01',expiryDate:'2026-01-10'},{issueDate:'2026-01-12',expiryDate:'2026-12-31'}];
  expect((await db.query<{ok:boolean}>(sql,[intervals,'2026-01-12','2026-01-02T00:00:00Z','2026-01-13T00:00:00Z','UTC'])).rows[0]!.ok).toBe(false);
  intervals[1]!.issueDate='2026-01-11';
  expect((await db.query<{ok:boolean}>(sql,[intervals,'2026-01-12','2026-01-02T00:00:00Z','2026-01-13T00:00:00Z','UTC'])).rows[0]!.ok).toBe(true);
 });
});
