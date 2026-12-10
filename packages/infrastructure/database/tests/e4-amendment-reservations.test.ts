import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {eligibilityFixture} from './fixtures/e4-eligibility';

describe('amendment reservation primitives — local SQL, no signing ceremony claim',()=>{
 const db=new PGlite();let f:Awaited<ReturnType<typeof eligibilityFixture>>;
 beforeAll(async()=>{
  f=await eligibilityFixture(db);
  const sql=readFileSync(new URL('../../../../supabase/migration-candidates/sql-editor-0038-documentary-amendments/20261209003800_documentary_amendments.sql',import.meta.url),'utf8');
  const body=sql.split('-- AMENDMENT RESERVATIONS BEGIN\n')[1]?.split('-- AMENDMENT RESERVATIONS END')[0];
  if(!body)throw Error('AMENDMENT_RESERVATIONS_ENGINE_MISSING');await db.exec(`BEGIN;${body}COMMIT;`);
 },120000);
 afterAll(()=>db.close());
 it.each([
  ['proposed',false,'2000-01-01',false],['partially_signed',false,'2000-01-01',false],
  ['proposed',false,'2099-01-01',true],['partially_signed',false,'2099-01-01',true],
  ['consented',true,'2000-01-01',true],['finalized',true,'2000-01-01',true],
  ['resolution_required',true,'2000-01-01',true],['applied',true,'2000-01-01',false],
  ['cancelled',false,'2099-01-01',false],['declined',false,'2099-01-01',false]
 ])('reservation state=%s pinned=%s deadline=%s',async(state,pinned,deadline,expected)=>{
  const value=await db.query<{active:boolean}>('SELECT app_private.a38_hold_active($1,$2,$3::timestamptz,clock_timestamp()) AS active',[state,pinned,deadline]);
  expect(value.rows[0]!.active).toBe(expected);
 });
 it('new private predicates are not callable by an authenticated end user',async()=>{
  await expect(f.asUser("SELECT app_private.a38_hold_active('consented',true,clock_timestamp(),clock_timestamp()) AS value")).rejects.toMatchObject({code:'42501'});
 });
});
