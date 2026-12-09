import {PGlite} from "@electric-sql/pglite";
import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import {afterAll,beforeAll,describe,expect,it} from "vitest";
import {financialFixture} from "./fixtures/e4-financial";
it("baseline before 0035 exposes a lost-response extension replay as stale",async()=>{
  const db=new PGlite();try{
    const f=await financialFixture(db,false),r=await f.rental(await f.client());const c=await f.confirm(r),key=f.key();
    const args=[f.agency,r.id,c.version,key,{end:new Date(Date.parse(r.end)+3600000).toISOString()}];
    await f.rpc("extend",args);await expect(f.rpc("extend",args)).rejects.toMatchObject({code:"40001"});
  }finally{await db.close();}
},120000);

describe('E4.3 exact financial engine and durable commands',()=>{
 const db=new PGlite();let f:Awaited<ReturnType<typeof financialFixture>>;
 beforeAll(async()=>{f=await financialFixture(db);},120000);afterAll(()=>db.close());
 const fresh=async()=>f.rental(await f.client(),null,{start:new Date(Date.now()-60000).toISOString(),end:new Date(Date.now()-60000+36*3600000).toISOString()});
 const reject=async(work:()=>Promise<unknown>,code:string)=>{const before=await f.fingerprint();await expect(work()).rejects.toMatchObject({code});expect(await f.fingerprint()).toBe(before);};
 it('36h=700MAD, advances/partials/full, independent 1000MAD deposit, extension60h=1050MAD',async()=>{
  const r=await fresh();expect(await f.read(r)).toMatchObject({totalMinor:'70000',depositPlannedMinor:'100000',paidMinor:'0'});
  await f.pay(r,f.payment('advance','10000'));await f.pay(r,f.payment('payment','20000'));await f.pay(r,f.payment('deposit-in','100000'));
  expect(await f.read(r)).toMatchObject({paidMinor:'30000',remainingMinor:'40000',depositHeldMinor:'100000'});
  await f.pay(r,f.payment('payment','40000'));expect(await f.read(r)).toMatchObject({paidMinor:'70000',remainingMinor:'0',depositHeldMinor:'100000'});
  const c=await f.confirm(r);await f.rpc('extend',[f.agency,r.id,c.version,f.key(),{end:new Date(Date.parse(r.start)+60*3600000).toISOString()}]);
  expect(await f.read(r)).toMatchObject({totalMinor:'105000',paidMinor:'70000',remainingMinor:'35000',depositHeldMinor:'100000'});
  await f.pay(r,f.payment('deposit-out','40000'));expect(await f.read(r)).toMatchObject({depositHeldMinor:'60000',paidMinor:'70000'});
 });
 it.each(['0','-1','01','1.1','1e3','1000000000000000000',1000,null])('rejects noncanonical payment %s atomically',async amount=>{const r=await fresh();await reject(()=>f.pay(r,f.payment('payment',amount as string)),'22023');});
 it('payment and deposit bounds preserve all rows after refusals',async()=>{
  const r=await fresh();await reject(()=>f.pay(r,f.payment('payment','70001')),'22023');await reject(()=>f.pay(r,f.payment('deposit-in','100001')),'22023');await reject(()=>f.pay(r,f.payment('deposit-out','1')),'22023');
 });
 it('existing terms guard refuses a draft price/deposit below recorded money',async()=>{
  const r=await fresh();await f.pay(r,f.payment('advance','60000'));await f.pay(r,f.payment('deposit-in','100000'));
  const client=(await db.query<{client_id:string}>('SELECT client_id FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0]!.client_id;
  const details={clientId:client,vehicleId:r.vehicle,start:r.start,end:r.end,dailyRateMinor:35000,depositMinor:100000};
  await reject(()=>f.rpc('update_draft',[f.agency,r.id,1,f.key(),{...details,dailyRateMinor:10000}]),'22023');
  await reject(()=>f.rpc('update_draft',[f.agency,r.id,1,f.key(),{...details,depositMinor:99999}]),'22023');
 });
 it('reasoned single whole reversal, immutable ledger and exact lost-response replay',async()=>{
  const r=await fresh(),key=f.key();const input={rentalId:r.id,revision:(await f.read(r)).revision,requestId:key,payment:f.payment('advance','10000')};
  const result=await f.a1('payment',input),before=await f.fingerprint();expect(await f.a1('payment',input)).toEqual(result);expect(await f.fingerprint()).toBe(before);
  expect(await f.a1('rental-command-result',{command:'payment',input})).toMatchObject({status:'confirmed',result});
  await reject(()=>f.a1('payment',{...input,payment:f.payment('payment','1')}),'40001');
  await reject(()=>f.pay(r,f.payment('reversal','10000',{reverses:key,reason:''})),'22023');
  await f.pay(r,f.payment('reversal','10000',{reverses:key,reason:'Synthetic correction'}));
  expect(await f.read(r)).toMatchObject({paidMinor:'0',remainingMinor:'70000'});
  await reject(()=>f.pay(r,f.payment('reversal','10000',{reverses:key,reason:'Again'})),'22023');
  await expect(db.query('UPDATE app_private.rental_payments SET reason=$1 WHERE id=$2',['changed',key])).rejects.toBeDefined();
 });
 it.each(['confirm','cancel','driver','update','extend'])('durable %s receipt, same replay, mismatch, stale and read reconciliation',async op=>{
  const r=await fresh();let version=r.version;let data:unknown;
  if(op==='extend'){version=Number((await f.confirm(r)).version);data={end:new Date(Date.parse(r.end)+3600000).toISOString()};}
  else if(op==='driver')data=await f.client();
  else if(op==='update')data={clientId:(await db.query<{client_id:string}>('SELECT client_id FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0]!.client_id,vehicleId:r.vehicle,start:r.start,end:r.end,dailyRateMinor:35000,depositMinor:100000};
  const args=[f.agency,r.id,version,f.key(),...(data===undefined?[]:[data])],rpc=op==='driver'?'set_driver':op==='update'?'update_draft':op;
  const first=await f.rpc(rpc,args),before=await f.fingerprint();expect(await f.rpc(rpc,args)).toEqual(first);expect(await f.fingerprint()).toBe(before);
  await reject(()=>f.rpc(rpc,[...args.slice(0,2),version+1,...args.slice(3)]),'40001');
  await reject(()=>f.rpc(rpc,[...args.slice(0,3),f.key(),...args.slice(4)]),'40001');
  const payload=op==='driver'?{clientId:data}:data??{};
  expect(await f.rpc('command_result',[...args.slice(0,4),op,payload])).toMatchObject({status:'confirmed',result:first});
  expect(await f.rpc('command_result',[f.agency,r.id,Number(first.version),f.key(),op,payload])).toMatchObject({status:'not-recorded'});
 });
 it('return allows outstanding price and held deposit without ledger mutation',async()=>{
  const r=await fresh();await f.pay(r,f.payment('advance','10000'));await f.pay(r,f.payment('deposit-in','100000'));
  const c=await f.confirm(r),s=await f.inspect({...r,version:Number(c.version)},'departure');
  const ledger=await f.read(r);await f.inspect({...r,version:Number(s.version)},'return',{mileage:10020});
  expect(await f.read(r)).toMatchObject({paidMinor:'10000',remainingMinor:'60000',depositHeldMinor:'100000',payments:ledger.payments,state:'termine'});
 });
 it('foreign membership cannot mutate or reconcile and direct receipt/ledger writes denied',async()=>{
  const r=await fresh();await reject(()=>f.rpc('cancel',[f.agency,r.id,1,f.key()],f.foreign),'42501');
  await reject(()=>f.rpc('command_result',[f.agency,r.id,1,f.key(),'cancel',{}],f.foreign),'42501');
  for(const table of ['rental_command_receipts','rental_payments'])await expect(f.asUser(`SELECT to_jsonb(x) AS value FROM app_private.${table} x`)).rejects.toMatchObject({code:'42501'});
 });
 it('active member lifecycle stays allowed, finance requires Owner or rentals.payments',async()=>{
  const sub=f.key(),uid=f.key(),member=f.key(),role=f.key(),r=await fresh();
  // Designate a local synthetic plan with Team enabled before adding a member;
  // retain the real entitlement trigger rather than bypassing it.
  const plan=f.key();await db.query(`INSERT INTO app_private.billing_plans SELECT (jsonb_populate_record(NULL::app_private.billing_plans,to_jsonb(p)||jsonb_build_object('id',$1::text,'plan_key','e43_team','features',p.features||'["team"]'::jsonb))).* FROM app_private.billing_plans p WHERE plan_key='e4_local'`,[plan]);
  await db.query('UPDATE app_private.billing_subscriptions SET plan_id=$1 WHERE agency_id=$2',[plan,f.agency]);
  await db.query('INSERT INTO auth.users VALUES($1)',[sub]);await db.query("INSERT INTO identity.users(id,state) VALUES($1,'active')",[uid]);await db.query('INSERT INTO identity.supabase_users VALUES($1,$2)',[sub,uid]);
  await db.query('INSERT INTO tenancy.memberships(id,agency_id,user_id) VALUES($1,$2,$3)',[member,f.agency,uid]);
  await f.rpc('confirm',[f.agency,r.id,1,f.key()],sub);
  const input={rentalId:r.id,revision:(await f.read(r)).revision,requestId:f.key(),payment:f.payment('payment','1')};
  await reject(()=>f.a1('payment',input,sub),'42501');
  await db.query("INSERT INTO tenancy.roles(id,agency_id,key,name) VALUES($1,$2,'e43-local-finance','Synthetic')",[role,f.agency]);
  await db.query("INSERT INTO tenancy.role_permissions VALUES($1,$2,'rentals.payments')",[f.agency,role]);await db.query('INSERT INTO tenancy.membership_roles VALUES($1,$2,$3)',[f.agency,member,role]);
  expect(await f.a1('payment',input,sub)).toMatchObject({id:r.id});
  await reject(()=>f.a1('payment',input,f.foreign,f.other),'P0002');
 });
 it('A1 create and locations replay their exact payload without duplicate effects',async()=>{
  const r=await fresh(),client=(await db.query<{client_id:string}>('SELECT client_id FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0]!.client_id;
  const input={requestId:f.key(),details:{clientId:client,vehicleId:r.vehicle,start:r.start,end:r.end,dailyRateMinor:35000,depositMinor:100000},locations:{pickup:'Synthetic',returnLocation:'Synthetic'}};
  const created=await f.a1('rental-create',input),before=await f.fingerprint();expect(await f.a1('rental-create',input)).toEqual(created);expect(await f.fingerprint()).toBe(before);
  await reject(()=>f.a1('rental-create',{...input,locations:{pickup:'Different',returnLocation:'Synthetic'}}),'40001');
  const locations={rentalId:created.id,revision:(await f.a1('rental',{rentalId:created.id})).revision,requestId:f.key(),locations:{pickup:'New',returnLocation:'New'}};
  const changed=await f.a1('locations',locations),after=await f.fingerprint();expect(await f.a1('locations',locations)).toEqual(changed);expect(await f.fingerprint()).toBe(after);
 });
 it('direct SQL rejects exact fractional rate with no JS precision conversion',async()=>{
  const r=await fresh(),client=(await db.query<{client_id:string}>('SELECT client_id FROM tenancy.rental_contracts WHERE id=$1',[r.id])).rows[0]!.client_id;
  const raw=JSON.stringify({agencyId:f.agency,action:'rental-create',input:{requestId:f.key(),details:{clientId:client,vehicleId:r.vehicle,start:r.start,end:r.end,dailyRateMinor:35000,depositMinor:100000},locations:{pickup:'Synthetic',returnLocation:'Synthetic'}}}).replace('"dailyRateMinor":35000','"dailyRateMinor":1000.00000000000001');
  await reject(()=>f.asUser('SELECT public.contratpro_a1($1,$2) AS value',[raw,createHmac('sha256',Buffer.from('7'.repeat(64),'hex')).update(raw).digest('hex')]),'22023');
 });
 it('independent private-bound SQL reads ledger and rejects a false expectation',async()=>{
  const r=await fresh();await f.pay(r,f.payment('advance','10000'));await f.pay(r,f.payment('deposit-in','100000'));
  let sql=readFileSync(new URL('../../../../supabase/verification/stage-e-e4-financial-postcheck.readonly.sql',import.meta.url),'utf8');
  const values:Record<string,string>={__E4_AGENCY_UUID__:f.agency,__E4_RENTAL_UUID__:r.id,__EXPECTED_VERSION__:'1',__EXPECTED_REVISION__:String((await f.read(r)).revision),__EXPECTED_TOTAL_CENTIMES__:'70000',__EXPECTED_PAID_CENTIMES__:'10000',__EXPECTED_HELD_CENTIMES__:'100000',__EXPECTED_LEDGER_COUNT__:'2',__EXPECTED_STATE__:'brouillon'};
  for(const [k,v] of Object.entries(values))sql=sql.replaceAll(k,v);
  const run=async(text:string)=>{const results=await db.exec(text);return results.find(x=>x.rows[0]?.e4_financial_readback)?.rows[0]?.e4_financial_readback as {passed:boolean;checks:Record<string,boolean>};};
  const result=await run(sql);expect(result.passed).toBe(true);expect(Object.values(result.checks).every(Boolean)).toBe(true);
  expect((await run(sql.replace("'10000'::bigint expected_paid","'10001'::bigint expected_paid"))).passed).toBe(false);
 });
});

it('0035 preserves historical numeric payment receipts while rejecting new non-string amounts',async()=>{
 const db=new PGlite();try{
  const f=await financialFixture(db,false),r=await f.rental(await f.client()),input={rentalId:r.id,revision:(await f.read(r)).revision,requestId:f.key(),payment:{...f.payment(),amountMinor:10000}};
  const original=await f.a1('payment',input),sql=readFileSync(new URL('../../../../supabase/migration-candidates/sql-editor-0035-rental-commands/20261209003500_rental_commands.sql',import.meta.url),'utf8');
  await db.exec(`BEGIN; ${sql.split('-- E4.3 IMPLEMENTATION BEGIN\n')[1]!.split('-- E4.3 IMPLEMENTATION END')[0]} COMMIT;`);
  const before=await f.fingerprint();expect(await f.a1('payment',input)).toEqual(original);expect(await f.fingerprint()).toBe(before);
  await expect(f.a1('payment',{...input,requestId:f.key(),revision:(await f.read(r)).revision})).rejects.toMatchObject({code:'22023'});
 }finally{await db.close();}
},120000);
it("E4.3 replays the exact extension receipt after a response lost after commit",async()=>{
  const db=new PGlite();try{
    const f=await financialFixture(db),r=await f.rental(await f.client());const c=await f.confirm(r),key=f.key();
    const args=[f.agency,r.id,c.version,key,{end:new Date(Date.parse(r.end)+3600000).toISOString()}];
    const first=await f.rpc("extend",args),before=await f.fingerprint();
    expect(await f.rpc("extend",args)).toEqual(first);expect(await f.fingerprint()).toBe(before);
  }finally{await db.close();}
},120000);
