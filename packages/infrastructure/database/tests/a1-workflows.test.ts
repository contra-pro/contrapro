import { readFileSync } from "node:fs";
import { loadSupabaseFoundation } from "./fixtures/supabase-foundation";
import { createHmac, createHash } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

// Actual SQL composition in a disposable embedded database. No network, native
// multi-session concurrency, managed Auth or production Storage is claimed.
it("A1–A5 compose through 0025: agency workflows, documents, recovery, billing and operations", async () => {
 const db = new PGlite(), root = new URL("../../../../", import.meta.url);
 const read = (p: string) => readFileSync(new URL(p, root), "utf8");
 const id = (n: number) => `80000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
 const owner=id(1),staff=id(2),foreign=id(3),joiner=id(4),aid=id(10),other=id(11),member=id(20),staffMember=id(21),ownerRole=id(30),staffRole=id(31),secret="9".repeat(64);
 let request=100;
 async function asUser(sql:string,params:unknown[]=[],sub=owner) {
  await db.exec("BEGIN; SET LOCAL ROLE authenticated;");
  try { await db.query("SELECT set_config('request.jwt.claim.sub',$1,true)",[sub]); const r=await db.query<{value:unknown}>(sql,params);await db.exec("COMMIT");if(sql.includes('contratpro_a1') && !r.rows.length) throw Error(`A1 returned no rows: ${JSON.stringify(r)}`);return r.rows[0]?.value; }
  catch(e){await db.exec("ROLLBACK");if(e instanceof Error)e.message+=` ${(e as {where?:string}).where??""}`;throw e;}
 }
 const rpc = <T=Record<string,unknown>>(action:string,input:object={},sub=owner,agency:string|null=aid) => {
  const payload=JSON.stringify({agencyId:agency,action,input}),tag=createHmac("sha256",Buffer.from(secret,"hex")).update(payload).digest("hex");
  return asUser("SELECT public.contratpro_a1($1,$2) AS value",[payload,tag],sub) as Promise<T>;
 };
 const mutate = <T=Record<string,unknown>>(action:string,input:object={},sub=owner,agency:string|null=aid) => rpc<T>(action,{requestId:id(request++),...input},sub,agency);
 try {
  await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE ROLE authenticator;
   CREATE ROLE contratpro_migration_owner NOINHERIT;CREATE ROLE contratpro_runtime NOINHERIT;CREATE ROLE contratpro_platform_runtime NOINHERIT;
   CREATE SCHEMA auth;CREATE TABLE auth.users(id uuid PRIMARY KEY);
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$SELECT 'authenticated'::text$$;
   CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$SELECT '{}'::jsonb$$;GRANT USAGE ON SCHEMA auth TO PUBLIC;
   CREATE SCHEMA storage;CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
   CREATE TABLE storage.objects(bucket_id text,name text,metadata jsonb NOT NULL DEFAULT '{"size":1}');ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
   GRANT USAGE ON SCHEMA storage TO authenticated;GRANT SELECT,INSERT,UPDATE,DELETE ON storage.objects TO authenticated;`);
  // The fixture builds the 0000–0007 baseline here. Later SQL Editor migrations have separate preconditions.
  await loadSupabaseFoundation(db);
  await db.exec(`BEGIN;${read("supabase/migration-drafts/20261118000800_vehicles.sql")} COMMIT;`);
  const receipt=read("supabase/migration-drafts/contratpro_0009_production_candidate_v3.sql");
  await db.exec(receipt.slice(receipt.indexOf("CREATE FUNCTION app_private.receipt_auth_uid()"),receipt.indexOf("-- Dedicated least-privilege owner:")));
  for(const f of ["20261120001300_rental_contracts.sql","20261122001400_vehicle_module.sql","20261122001500_rental_mvp.sql","20261124001600_contract_documents.sql","20261124001700_signing_engine.sql","20261124001800_delivery_orchestration.sql","20261124001900_google_sheets.sql"]) {
   const projection=read(`supabase/migration-drafts/${f}`).replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,"").replace(/ROLLBACK;\s*$/,"COMMIT;");
   await db.exec(f.includes("0014")?`BEGIN;${projection} COMMIT;`:projection);
  }
  for(const [sub,user,agency,mid,role,key] of [[owner,id(41),aid,member,ownerRole,"owner"],[staff,id(42),aid,staffMember,staffRole,"staff"],[foreign,id(43),other,id(22),id(32),"owner"]]) {
   await db.query("INSERT INTO auth.users VALUES($1)",[sub]);await db.query("INSERT INTO identity.users(id,state) VALUES($1,'active')",[user]);await db.query("INSERT INTO identity.supabase_users VALUES($1,$2)",[sub,user]);
   await db.query("INSERT INTO tenancy.agencies(id,name,state) VALUES($1,'Synthetic agency','active') ON CONFLICT DO NOTHING",[agency]);
   await db.query("INSERT INTO tenancy.memberships(id,agency_id,user_id) VALUES($1,$2,$3)",[mid,agency,user]);await db.query("INSERT INTO tenancy.roles(id,agency_id,key,name) VALUES($1,$2,$3,$3)",[role,agency,key]);
   await db.query("INSERT INTO tenancy.membership_roles VALUES($1,$2,$3)",[agency,mid,role]);
   if(key==="owner")await db.query("INSERT INTO tenancy.role_permissions VALUES($1,$2,'agency.manage')",[agency,role]);
  }
  await db.query("INSERT INTO auth.users VALUES($1)",[joiner]);await db.query("INSERT INTO identity.users(id,state) VALUES($1,'active')",[id(44)]);await db.query("INSERT INTO identity.supabase_users VALUES($1,$2)",[joiner,id(44)]);
  for(const f of ["20261124002000_billing.sql","20261125002100_agency_rental_workflows.sql"]) {
   try{await db.exec(read(`supabase/migration-drafts/${f}`).replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,"").replace(/ROLLBACK;\s*$/,"COMMIT;"));}
   catch(e){const err=e as {message:string;position?:string};throw Error(`${f}: ${err.message} position ${err.position}`);}
  }
  await db.query("INSERT INTO app_private.a1_gateway_key(secret) VALUES($1)",[secret]);
  const isolationPayload=JSON.stringify({agencyId:aid,action:"team",input:{}}),isolationMac=createHmac("sha256",Buffer.from(secret,"hex")).update(isolationPayload).digest("hex");
  await db.exec("BEGIN ISOLATION LEVEL REPEATABLE READ;SET LOCAL ROLE authenticated;");
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,true)",[owner]);
  await expect(db.query("SELECT public.contratpro_a1($1,$2)",[isolationPayload,isolationMac])).rejects.toMatchObject({code:"22023"});await db.exec("ROLLBACK;");
  await db.query(`INSERT INTO app_private.billing_plans(id,plan_key,version,name,description_fr,description_ar,interval,amount_minor,currency,features,limits) VALUES($1,'offline_a1',1,'Offline','Test','اختبار','month',0,'MAD','["contracts","team","vehicles","templates","documents","signatures","email","sheets","storage"]','{"team":3}')`,[id(50)]);
  for(const agency of [aid,other])await db.query("INSERT INTO app_private.billing_subscriptions(agency_id,plan_id,state,period_start,period_end) VALUES($1,$2,'active',clock_timestamp()-interval '1 day',clock_timestamp()+interval '30 days')",[agency,id(50)]);
  await expect(rpc("team",{},foreign)).rejects.toMatchObject({code:"42501"});
  await expect(asUser("SELECT * FROM app_private.agency_signers")).rejects.toMatchObject({code:"42501"});
  await expect(mutate("member-state",{membershipId:member,revision:0,state:"revoked"})).rejects.toMatchObject({code:"42501"});
  await expect(mutate("member-role",{membershipId:member,revision:0,roleId:staffRole},staff)).rejects.toMatchObject({code:"42501"});
  await mutate("role-save",{roleId:id(33),key:"cashier",name:"Cashier",permissions:["rentals.payments"]});
  await expect(mutate("role-save",{roleId:id(34),key:"escalate",name:"Escalate",permissions:["contracts.sign"]})).rejects.toMatchObject({code:"42501"});
  const token="f".repeat(64),digest=createHash("sha256").update(token).digest("hex");
  const invite=await mutate("invite",{email:"joiner@example.com",roleId:staffRole,digest});
  await expect(rpc("accept",{digest,verifiedEmail:"wrong@example.com"},joiner,null)).rejects.toMatchObject({code:"42501"});
  const accepted=await rpc("accept",{digest,verifiedEmail:"joiner@example.com"},joiner,null);
  expect(await rpc("accept",{digest,verifiedEmail:"joiner@example.com"},joiner,null)).toEqual(accepted);
  expect((await db.query<{n:number}>("SELECT count(*)::int AS n FROM tenancy.memberships WHERE agency_id=$1",[aid])).rows[0]!.n).toBe(3);
  const digest2="e".repeat(64);await mutate("invite",{email:"other@example.com",roleId:staffRole,digest:digest2});
  await expect(rpc("accept",{digest:digest2,verifiedEmail:"other@example.com"},foreign,null)).rejects.toMatchObject({code:"PBL01"});
  const deliverySecret="6".repeat(64);await db.query("INSERT INTO app_private.delivery_gateway_key(secret) VALUES($1)",[deliverySecret]);
  const delivery=async(action:string,input:object={})=>{const payload=JSON.stringify({agencyId:null,action,input}),tag=createHmac("sha256",Buffer.from(deliverySecret,"hex")).update(payload).digest("hex");return asUser("SELECT public.contratpro_delivery_worker($1,$2) AS value",[payload,tag]) as Promise<Record<string,unknown>|null>;};
  const emailContext=await rpc("invite-context",{invitationId:id(request-1)}),emailJob=id(request++);
  const emailInput={invitationId:emailContext.id,jobId:emailJob,envelope:{version:1,keyId:"offline",ciphertext:"synthetic encrypted fixture",expiresAt:emailContext.expiresAt}};
  expect(await mutate("invite-email",emailInput)).toEqual({state:"queued"});
  expect(await mutate("invite-email",emailInput)).toEqual({state:"queued"});
  const emailClaim=await delivery("claim");expect(emailClaim).toMatchObject({job:{id:emailJob,purpose:"team-invitation",sessionId:emailContext.id}});
  await delivery("arm",{jobId:emailJob,lease:emailClaim!.lease});
  expect(await delivery("result",{jobId:emailJob,lease:emailClaim!.lease,state:"accepted",providerId:"offline-team-email"})).toMatchObject({state:"accepted"});
  expect(await rpc("team")).toMatchObject({invitations:expect.arrayContaining([expect.objectContaining({id:emailContext.id,deliveryState:"accepted"})])});
  await expect(mutate("invite-revoke",{invitationId:invite.id})).rejects.toMatchObject({code:"P0002"});
  await mutate("member-state",{membershipId:accepted.membershipId,revision:0,state:"revoked"});
  await expect(rpc("accept",{digest,verifiedEmail:"joiner@example.com"},joiner,null)).rejects.toMatchObject({code:"42501"});
  await mutate("member-state",{membershipId:accepted.membershipId,revision:1,state:"active"});
  const revokedInvite=await mutate("invite",{email:"joiner@example.com",roleId:staffRole,digest:"d".repeat(64)});
  await db.query("UPDATE identity.users SET state='disabled' WHERE id=$1",[id(41)]);
  await expect(rpc("accept",{digest:"d".repeat(64),verifiedEmail:"joiner@example.com"},joiner,null)).rejects.toMatchObject({code:"42501"});
  await db.query("UPDATE identity.users SET state='active' WHERE id=$1",[id(41)]);
  await mutate("invite-revoke",{invitationId:revokedInvite.id});
  await expect(rpc("accept",{digest:"d".repeat(64),verifiedEmail:"joiner@example.com"},joiner,null)).rejects.toMatchObject({code:"22023"});
  // A queued but revoked invitation is cancelled by the shared worker, without a send.
  const cancelledInvite=await mutate("invite",{email:"joiner@example.com",roleId:staffRole,digest:"b".repeat(64)}),cancelledContext=await rpc("invite-context",{invitationId:cancelledInvite.id});
  await mutate("invite-email",{invitationId:cancelledInvite.id,jobId:id(request++),envelope:{expiresAt:cancelledContext.expiresAt,ciphertext:"synthetic"}});
  await mutate("invite-revoke",{invitationId:cancelledInvite.id});expect(await delivery("claim")).toBeNull();
  const expiredInvite=await mutate("invite",{email:"joiner@example.com",roleId:staffRole,digest:"c".repeat(64)});
  await db.query("UPDATE tenancy.membership_invitations SET created_at=clock_timestamp()-interval '8 days',expires_at=clock_timestamp()-interval '1 day' WHERE id=$1",[expiredInvite.id]);
  await expect(rpc("accept",{digest:"c".repeat(64),verifiedEmail:"joiner@example.com"},joiner,null)).rejects.toMatchObject({code:"22023"});
  expect(await rpc("team")).toMatchObject({invitations:expect.arrayContaining([expect.objectContaining({id:expiredInvite.id,state:"expired"})])});
  await mutate("signer-grant",{membershipId:member,revision:0,enabled:true,name:"Synthetic Owner"});
  expect(await rpc("team")).toMatchObject({canManage:true,members:expect.arrayContaining([expect.objectContaining({id:member,eligible:true})])});
  const profile={legalName:"Legal Atlas",commercialName:"Atlas",representativeName:"Synthetic Owner",representativeRole:"Owner",primary:"#173b56",accent:"#b68a35"};
  await mutate("branding-save",{revision:0,profile});
  const png="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=",logoReq=id(request++),logoHash=createHash("sha256").update(Buffer.from(png.slice(22),"base64")).digest("hex"),logoKey=`${aid}/originals/${logoReq}/${logoHash}.png`;
  await rpc("logo-reserve",{requestId:logoReq,revision:1,key:logoKey,checksum:logoHash});
  const competingLogo=id(request++);await expect(rpc("logo-reserve",{requestId:competingLogo,revision:1,key:`${aid}/originals/${competingLogo}/${logoHash}.png`,checksum:logoHash})).rejects.toMatchObject({code:"40001"});
  expect(await rpc("branding")).toMatchObject({unattachedUploads:1});
  await asUser("INSERT INTO storage.objects(bucket_id,name) VALUES('contract-documents',$1) RETURNING true AS value",[logoKey]);
  await expect(asUser("INSERT INTO storage.objects(bucket_id,name) VALUES('contract-documents',$1) RETURNING true AS value",[logoKey],foreign)).rejects.toMatchObject({code:"42501"});
  expect(await asUser("SELECT public.contratpro_agency_logo_access($1,false) AS value",[logoKey],foreign)).toBe(false);
  await mutate("logo-set",{revision:1,key:logoKey,checksum:logoHash,data:png});
  const client=await asUser("SELECT public.contratpro_client_create($1,$2,$3::jsonb) AS value",[aid,id(request++),JSON.stringify({firstName:"Test",lastName:"Driver",phone:"+212600000000",email:"",nationality:"",identityType:"none",identityNumber:"",licenceNumber:"",licenceIssueDate:"",licenceExpiryDate:"",address:"",city:"",notes:""})]);
  const vehicle=await asUser("SELECT public.contratpro_vehicle_create($1,$2,$3::jsonb) AS value",[aid,id(request++),JSON.stringify({registration:"A1-TEST",make:"Test",model:"Fixture",year:"2026",mileage:"0"})]);
  const created=await mutate("rental-create",{details:{clientId:client,vehicleId:vehicle,start:"2026-12-01T09:00:00Z",end:"2026-12-02T09:00:00Z",dailyRateMinor:10001,depositMinor:5000},locations:{pickup:"Rabat",returnLocation:"Aéroport"}});
  const rentalId=created.id;let op=await rpc("rental",{rentalId});expect(op).toMatchObject({locations:{pickup:"Rabat",returnLocation:"Aéroport"},revision:1,paidMinor:"0",remainingMinor:"10001"});
  const payment={kind:"advance",amountMinor:"3000",method:"cash",date:"2026-11-25",reference:"R-01",reason:"",reverses:null},payRequest=id(request++);
  await expect(mutate("payment",{rentalId,revision:1,payment},staff)).rejects.toMatchObject({code:"42501"});
  const record={rentalId,revision:1,payment,requestId:payRequest};expect(await rpc("payment",record)).toEqual(await rpc("payment",record));
  await expect(rpc("payment",{...record,payment:{...payment,amountMinor:"3001"}})).rejects.toMatchObject({code:"40001"});
  await expect(mutate("payment",{rentalId,revision:1,payment})).rejects.toMatchObject({code:"40001"});
  await mutate("payment",{rentalId,revision:2,payment:{...payment,kind:"deposit-in",amountMinor:"5000"}});
  await mutate("payment",{rentalId,revision:3,payment:{...payment,kind:"payment",amountMinor:"2001"}});
  op=await rpc("rental",{rentalId});expect(op).toMatchObject({paidMinor:"5001",remainingMinor:"5000",depositHeldMinor:"5000",revision:4});
  await mutate("payment",{rentalId,revision:4,payment:{...payment,kind:"reversal",amountMinor:"3000",reverses:payRequest,reason:"Correct entry"}});
  await expect(mutate("payment",{rentalId,revision:5,payment:{...payment,kind:"reversal",amountMinor:"3000",reverses:payRequest,reason:"Duplicate reversal"}})).rejects.toMatchObject({code:"22023"});
  await mutate("signer-select",{rentalId,revision:5,membershipId:member});
  const confirmed=await asUser("SELECT public.contratpro_rental_confirm($1,$2,1,$3) AS value",[aid,rentalId,id(request++)]) as {version:number};
  const snapshot=await asUser("SELECT public.contratpro_rental_document($1,$2) AS value",[aid,rentalId]);
  expect(snapshot).toMatchObject({parties:{agency:{legalName:"Legal Atlas",logoData:png}},terms:{pickup:"Rabat",returnLocation:"Aéroport",paidMinor:"2001",depositHeldMinor:"5000"}});
  await mutate("branding-save",{revision:2,profile:{...profile,legalName:"Changed later"}});
  await mutate("logo-remove",{revision:3});expect(await rpc("branding")).toMatchObject({logoData:null});
  expect(await asUser("SELECT public.contratpro_rental_document($1,$2) AS value",[aid,rentalId])).toEqual(snapshot);
  await db.exec("BEGIN;SET LOCAL ROLE contratpro_sheets_worker;");
  const sheetSnapshot=(await db.query<{value:{values:Record<string,string>}}>("SELECT app_private.sheets_snapshot($1,$2) AS value",[aid,rentalId])).rows[0]!.value;
  await db.exec("COMMIT;");expect(sheetSnapshot.values.pickup).toBe("Rabat");expect(JSON.parse(sheetSnapshot.values.payment!)).toMatchObject({paidMinor:"2001",depositHeldMinor:"5000"});
  await expect(mutate("locations",{rentalId,revision:6,locations:{pickup:"Changed",returnLocation:"Changed"}})).rejects.toMatchObject({code:"22023"});
  const prior=(await db.query<{n:number}>("SELECT count(*)::int AS n FROM app_private.sheets_events WHERE contract_id=$1",[rentalId])).rows[0]!.n;
  const returnedDepositRequest=id(request++);await rpc("payment",{requestId:returnedDepositRequest,rentalId,revision:6,payment:{...payment,kind:"deposit-out",amountMinor:"1000"}});
  expect((await db.query<{n:number}>("SELECT count(*)::int AS n FROM app_private.sheets_events WHERE contract_id=$1",[rentalId])).rows[0]!.n).toBe(prior+1);
  expect(await asUser("SELECT public.contratpro_rental_document($1,$2) AS value",[aid,rentalId])).toEqual(snapshot);
  expect(confirmed.version).toBe(2);
  // Synthetic metadata fixture exercises real session authorization and revocation;
  // it is not evidence that fixture appearances are valid electronic signatures.
  const templateId=id(800),templateVersion=id(801),artifactId=id(802),artifactRequest=id(803),historicalSession=id(804),pendingSession=id(805);
  await db.query("INSERT INTO app_private.contract_templates(agency_id,id,name,revision) VALUES($1,$2,'Fixture',1)",[aid,templateId]);
  await db.query("INSERT INTO app_private.contract_template_versions VALUES($1,$2,$3,1,'{}')",[aid,templateId,templateVersion]);
  await db.query("INSERT INTO app_private.contract_generation_jobs VALUES($1,$2,$3,2,$4,'{}',$5::jsonb)",[aid,artifactRequest,rentalId,templateVersion,JSON.stringify(snapshot)]);
  const artifact={id:artifactId,agencyId:aid,rentalId,rentalVersion:2,templateVersionId:templateVersion,status:"issued",createdAt:"2026-11-25T00:00:00Z",key:`${aid}/issued/${artifactId}/${"a".repeat(64)}.pdf`,checksum:"a".repeat(64),signing:{zones:[{party:"agency",page:1,x:10,y:10,width:100,height:20},{party:"client",page:1,x:200,y:10,width:100,height:20}]}};
  await db.query("INSERT INTO app_private.contract_artifacts VALUES($1,$2,$3,$4,2,$5::jsonb)",[aid,artifactId,artifactRequest,rentalId,JSON.stringify(artifact)]);
  await db.query("INSERT INTO app_private.signing_sessions(agency_id,id,rental_id,artifact_id,state,locale,assurance,original,client_id,client_name,expires_at,agency_member_id,agency_signature) VALUES($1,$2,$3,$4,'completed','fr','simple',$5::jsonb,$6,'Test Driver',clock_timestamp()+interval '1 day',$7,'{\"typedName\":\"Historical identity\"}')",[aid,historicalSession,rentalId,artifactId,JSON.stringify(artifact),client,member]);
  await db.query("SELECT set_config('contratpro.signing_agency',$1,false)",[aid]);await db.query("SELECT app_private.signing_event($1,$2,'fixture-history','{}')",[aid,historicalSession]);
  const historical=(await db.query("SELECT event,hash FROM app_private.signing_events WHERE session_id=$1 ORDER BY sequence",[historicalSession])).rows;
  const signSecret="7".repeat(64);await db.query("INSERT INTO app_private.signing_gateway_key(secret) VALUES($1)",[signSecret]);
  const signPayload=JSON.stringify({agencyId:aid,action:"create",input:{artifactId,requestId:pendingSession,locale:"fr",assurance:"simple",providerId:null}}),signTag=createHmac("sha256",Buffer.from(signSecret,"hex")).update(signPayload).digest("hex");
  expect(await asUser("SELECT public.contratpro_signing_agency($1,$2) AS value",[signPayload,signTag])).toMatchObject({ok:true,value:{state:"awaiting_agency"}});
  await mutate("signer-grant",{membershipId:member,revision:1,enabled:false,name:"Synthetic Owner"});
  expect((await db.query("SELECT state FROM app_private.signing_sessions WHERE id=$1",[pendingSession])).rows[0]).toEqual({state:"cancelled"});
  expect((await db.query("SELECT event,hash FROM app_private.signing_events WHERE session_id=$1 ORDER BY sequence",[historicalSession])).rows).toEqual(historical);
  expect((await db.query("SELECT state,agency_signature FROM app_private.signing_sessions WHERE id=$1",[historicalSession])).rows[0]).toEqual({state:"completed",agency_signature:{typedName:"Historical identity"}});
  await expect(asUser("SELECT public.contratpro_signing_agency($1,$2) AS value",[signPayload,signTag])).rejects.toMatchObject({code:"42501"});
  expect(await rpc("team")).toMatchObject({members:expect.arrayContaining([expect.objectContaining({id:member,eligible:false})])});
  await expect(db.query("UPDATE app_private.rental_payments SET amount_minor=1 WHERE id=$1",[payRequest])).rejects.toMatchObject({code:"42501"});
  await asUser("SELECT public.contratpro_rental_cancel($1,$2,2,$3) AS value",[aid,rentalId,id(request++)]);
  await mutate("payment",{rentalId,revision:7,payment:{...payment,kind:"reversal",amountMinor:"1000",reverses:returnedDepositRequest,reason:"Correct erroneous deposit refund"}});
  expect(await rpc("rental",{rentalId})).toMatchObject({state:"annule",depositHeldMinor:"5000",revision:8});
  await expect(mutate("payment",{rentalId,revision:8,payment:{...payment,kind:"payment",amountMinor:"1"}})).rejects.toMatchObject({code:"22023"});
  // Failure of the durable audit rolls back both accounting and the reused outbox.
  await db.exec("CREATE FUNCTION public.a1_test_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN IF NEW.action='a1.payment' THEN RAISE EXCEPTION 'Synthetic audit failure';END IF;RETURN NEW;END$$; CREATE TRIGGER a1_test_audit_failure BEFORE INSERT ON tenancy.audit_events FOR EACH ROW EXECUTE FUNCTION public.a1_test_audit_failure();");
  const beforeFailure=await rpc("rental",{rentalId});
  await expect(mutate("payment",{rentalId,revision:Number(beforeFailure.revision),payment:{...payment,kind:"deposit-out",amountMinor:"1"}})).rejects.toMatchObject({code:"P0001"});
  expect(await rpc("rental",{rentalId})).toEqual(beforeFailure);
  // A2 forward composition; all preceding A1 fixtures/assertions remain intact.
  await db.exec("DROP TRIGGER a1_test_audit_failure ON tenancy.audit_events");
  await db.exec(read("supabase/migration-drafts/20261125002200_contract_previews_clauses.sql").replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,"").replace(/ROLLBACK;\s*$/,"COMMIT;"));
  const doc = <T=Record<string,unknown>>(action:string,input:object={},sub=owner,agency=aid) => asUser("SELECT public.contratpro_documents($1,$2,$3::jsonb) AS value",[agency,action,JSON.stringify(input)],sub) as Promise<T>;
  const clause1=await doc("clause-save",{id:id(900),expectedRevision:0,title:"Fixture wording",fr:"Texte de test",ar:"نص اختبار",enabled:true});
  const clause2=await doc("clause-save",{id:id(900),expectedRevision:1,title:"Fixture wording",fr:"Texte modifié",ar:"نص معدل",enabled:true});
  expect(clause2.revision).toBe(2);
  await expect(doc("clause-save",{id:id(900),expectedRevision:1,title:"Stale",fr:"Test",ar:"اختبار",enabled:true})).rejects.toMatchObject({code:"40001"});
  await expect(doc("clauses",{},foreign)).rejects.toMatchObject({code:"42501"});
  expect(await doc("clauses")).toEqual([clause2,clause1]);
  await expect(doc("clause-save",{id:id(909),expectedRevision:0,title:"Denied fixture",fr:"Test",ar:"اختبار",enabled:true},staff)).rejects.toMatchObject({code:"42501"});
  const disabledClause=await doc("clause-save",{id:id(910),expectedRevision:0,title:"Disabled fixture",fr:"Ne pas inclure",ar:"لا تدرج",enabled:false});
  await expect(asUser("SELECT * FROM app_private.contract_clause_versions")).rejects.toMatchObject({code:"42501"});
  const originalKey=`${aid}/originals/${id(901)}/${"b".repeat(64)}.pdf`;
  await doc("reserve",{key:originalKey,kind:"originals",checksum:"b".repeat(64)});
  const selectedTemplate=await doc("save",{templateId:id(901),id:id(902),expectedRevision:0,name:"A2 fixture",format:"pdf",originalKey,checksum:"b".repeat(64),config:{locale:"fr",mappings:[],signatures:[],custom:["note"],clauseVersions:[clause1.id]}});
  expect(selectedTemplate.config).toMatchObject({clauses:[clause1]});
  await expect(doc("save",{templateId:id(903),id:id(904),expectedRevision:0,name:"Foreign fixture",format:"pdf",originalKey,checksum:"b".repeat(64),config:{locale:"fr",mappings:[],signatures:[],custom:[],clauseVersions:[clause1.id]}},foreign,other)).rejects.toMatchObject({code:"42501"});
  const draft=await mutate("rental-create",{details:{clientId:client,vehicleId:vehicle,start:"2027-01-01T09:00:00Z",end:"2027-01-02T09:00:00Z",dailyRateMinor:10001,depositMinor:5000},locations:{pickup:"Rabat",returnLocation:"Aéroport"}});
  const draftId=String(draft.id),draftInput={rentalId:draftId,templateVersionId:id(902),issueDate:"2026-11-25",custom:{note:"Valeur réelle"},clauseVersions:[disabledClause.id,clause1.id],expectedRevision:0};
  await expect(doc("draft-configure",{...draftInput,custom:{unsafe:"x"}})).rejects.toMatchObject({code:"22023"});
  await doc("draft-configure",draftInput);
  await mutate("payment",{rentalId:draftId,revision:1,payment:{...payment,amountMinor:"1230"}});
  await expect(asUser("SELECT public.contratpro_rental_confirm($1,$2,1,$3) AS value",[aid,draftId,id(request++)])).rejects.toMatchObject({code:"40001"});
  const previewRequest=id(905),job=await doc("preview-begin",{rentalId:draftId,requestId:previewRequest});
  expect(job).toMatchObject({artifact:null,snapshot:{number:"",parties:{primaryDriver:{fullName:"Test Driver"}},terms:{pickup:"Rabat",totalMinor:"10001",paidMinor:"1230",remainingMinor:"8771",paymentMethod:"cash"}},template:{config:{clauses:[disabledClause,clause1]}},input:{custom:{note:"Valeur réelle"}}});
  await expect(doc("preview-begin",{rentalId:draftId,requestId:previewRequest})).rejects.toMatchObject({code:"55000"});
  expect((await db.query("SELECT state,number_serial FROM tenancy.rental_contracts WHERE id=$1",[draftId])).rows[0]).toEqual({state:"brouillon",number_serial:null});
  expect((await db.query("SELECT count(*)::int n FROM app_private.contract_generation_jobs WHERE rental_id=$1",[draftId])).rows[0]).toEqual({n:0});
  await expect(doc("preview-begin",{rentalId:draftId,requestId:previewRequest},foreign)).rejects.toMatchObject({code:"42501"});
  await db.query("INSERT INTO app_private.document_renderer_key(secret) VALUES($1)",[secret]);
  const previewKey=`${aid}/drafts/${previewRequest}/${"c".repeat(64)}.pdf`,checksum="c".repeat(64);
  await doc("preview-reserve",{rentalId:draftId,requestId:previewRequest,key:previewKey,checksum,lease:job.lease});
  const attestation=createHmac("sha256",Buffer.from(secret,"hex")).update([aid,previewRequest,previewKey,checksum,"b".repeat(64),job.fingerprint].join("|")).digest("hex");
  const finish={rentalId:draftId,requestId:previewRequest,key:previewKey,checksum,attestation,lease:job.lease};
  expect(await doc("preview-finish",finish)).toMatchObject({status:"preview",stale:false});
  await expect(doc("preview-artifact",{rentalId:draftId,requestId:previewRequest},foreign)).rejects.toMatchObject({code:"42501"});
  await db.query("UPDATE app_private.contract_previews SET expires_at=clock_timestamp()-interval '1 second' WHERE request_id=$1",[previewRequest]);
  await expect(doc("preview-artifact",{rentalId:draftId,requestId:previewRequest})).rejects.toMatchObject({code:"40001"});
  await db.query("UPDATE app_private.contract_previews SET expires_at=clock_timestamp()+interval '1 day' WHERE request_id=$1",[previewRequest]);
  await mutate("locations",{rentalId:draftId,revision:2,locations:{pickup:"Casablanca",returnLocation:"Aéroport"}});
  expect(await doc("preview-state",{rentalId:draftId})).toMatchObject({stale:true});
  await expect(doc("preview-artifact",{rentalId:draftId,requestId:previewRequest})).rejects.toMatchObject({code:"40001"});
  await expect(doc("preview-finish",finish)).rejects.toMatchObject({code:"40001"});
  await expect(asUser("SELECT public.contratpro_rental_confirm($1,$2,2,$3) AS value",[aid,draftId,id(request++)])).rejects.toMatchObject({code:"40001"});
  expect(await asUser("SELECT public.contratpro_document_object_access($1,false) AS value",[previewKey])).toBe(false);
  const newRequest=id(906),newJob=await doc("preview-begin",{rentalId:draftId,requestId:newRequest});
  await doc("preview-fail",{rentalId:draftId,requestId:newRequest,lease:newJob.lease});
  const recovered=await doc("preview-begin",{rentalId:draftId,requestId:newRequest});
  expect(recovered.fingerprint).toBe(newJob.fingerprint);expect(recovered.lease).not.toBe(newJob.lease);
  await expect(doc("preview-reserve",{rentalId:draftId,requestId:newRequest,key:`${aid}/drafts/${newRequest}/${checksum}.pdf`,checksum,lease:newJob.lease})).rejects.toMatchObject({code:"40001"});
  const newKey=`${aid}/drafts/${newRequest}/${checksum}.pdf`;
  await doc("preview-reserve",{rentalId:draftId,requestId:newRequest,key:newKey,checksum,lease:recovered.lease});
  const newTag=createHmac("sha256",Buffer.from(secret,"hex")).update([aid,newRequest,newKey,checksum,"b".repeat(64),recovered.fingerprint].join("|")).digest("hex");
  await doc("preview-finish",{rentalId:draftId,requestId:newRequest,key:newKey,checksum,attestation:newTag,lease:recovered.lease});
  const currentVersion=(await db.query<{version:number}>("SELECT version FROM tenancy.rental_contracts WHERE id=$1",[draftId])).rows[0]!.version;
  await asUser("SELECT public.contratpro_rental_confirm($1,$2,$3,$4) AS value",[aid,draftId,currentVersion,id(request++)]);
  expect(await doc("confirmed-input",{rentalId:draftId})).toMatchObject({custom:{note:"Valeur réelle"},templateVersionId:id(902)});
  const finalSnapshot=await asUser("SELECT public.contratpro_rental_document($1,$2) AS value",[aid,draftId]);
  expect(finalSnapshot).toMatchObject({parties:(recovered.snapshot as Record<string,unknown>).parties,terms:{pickup:"Casablanca",totalMinor:"10001",paidMinor:"1230"}});
  expect(await asUser("SELECT public.contratpro_document_object_access($1,false) AS value",[newKey])).toBe(false);
  expect((await db.query("SELECT count(*)::int n FROM app_private.contract_artifacts WHERE rental_id=$1",[draftId])).rows[0]).toEqual({n:0});
  expect((await db.query("SELECT count(*)::int n FROM app_private.signing_sessions WHERE rental_id=$1",[draftId])).rows[0]).toEqual({n:0});
  await expect(doc("begin",{rentalId:draftId,rentalVersion:currentVersion+1,templateVersionId:id(902),requestId:id(907),status:"issued",issueDate:"2026-11-25",custom:{note:"Altered"}})).rejects.toMatchObject({code:"40001"});
  await doc("archive",{templateId:id(901)});
  const officialJob=await doc("begin",{rentalId:draftId,rentalVersion:currentVersion+1,templateVersionId:id(902),requestId:id(908),status:"issued",issueDate:"2026-11-25",custom:{note:"Valeur réelle"}});
  expect(officialJob).toMatchObject({snapshot:finalSnapshot,template:{config:{clauses:[disabledClause,clause1]}}});
  await expect(db.query("UPDATE app_private.contract_clause_versions SET payload='{}' WHERE agency_id=$1",[aid])).rejects.toMatchObject({code:"42501"});
  await expect(db.query("UPDATE app_private.contract_confirmed_inputs SET input='{}' WHERE agency_id=$1",[aid])).rejects.toMatchObject({code:"42501"});
  // A3: real outbox/reminder/recovery SQL over a clearly synthetic already-signed
  // agency appearance. This fixture is not legal or cryptographic evidence.
  await db.exec(read("supabase/migration-drafts/20261125002300_signing_reminders_recovery.sql").replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,"").replace(/ROLLBACK;\s*$/,"COMMIT;"));
  await db.query("INSERT INTO tenancy.role_permissions VALUES($1,$2,'contracts.deliver') ON CONFLICT DO NOTHING",[aid,ownerRole]);
  await mutate("signer-grant",{membershipId:member,revision:2,enabled:true,name:"Synthetic Owner"});
  const finalRequest=id(908),officialKey=`${aid}/issued/${finalRequest}/${"d".repeat(64)}.pdf`;
  await doc("reserve",{requestId:finalRequest,key:officialKey,kind:"issued",checksum:"d".repeat(64)});
  const issued=await doc("finish",{requestId:finalRequest,key:officialKey,checksum:"d".repeat(64),sourceChecksum:"b".repeat(64),attestation:createHmac("sha256",Buffer.from(secret,"hex")).update([aid,finalRequest,officialKey,"d".repeat(64),"b".repeat(64)].join("|")).digest("hex")});
  const a3sid=id(1000),tokenHash="e".repeat(64),invRequest=id(1001),seedJob=id(1002),reminderJob=id(1003),expiresAt=new Date(Date.now()+3600000).toISOString();
  await db.query("INSERT INTO app_private.signing_sessions(agency_id,id,rental_id,artifact_id,state,locale,assurance,original,client_id,client_name,expires_at,agency_member_id,agency_signature) VALUES($1,$2,$3,$4,'awaiting_client','fr','simple',$5::jsonb,$6,'Test Driver',clock_timestamp()+interval '2 days',$7,'{\"typedName\":\"Synthetic appearance\"}')",[aid,a3sid,draftId,issued.id,JSON.stringify(issued),client,member]);
  await db.query("INSERT INTO app_private.signing_invitations(agency_id,session_id,token_hash,code_hash,expires_at) VALUES($1,$2,$3,$4,$5)",[aid,a3sid,tokenHash,"f".repeat(64),expiresAt]);
  await db.query("INSERT INTO app_private.signing_receipts VALUES($1,$2,$3,'invite',$4,$5::jsonb,'{}')",[aid,a3sid,invRequest,member,JSON.stringify({tokenHash})]);
  const agencyDelivery=<T=Record<string,unknown>>(action:string,input:object={},sub=owner)=>{const payload=JSON.stringify({agencyId:aid,action,input}),tag=createHmac("sha256",Buffer.from(deliverySecret,"hex")).update(payload).digest("hex");return asUser("SELECT public.contratpro_delivery_agency($1,$2) AS value",[payload,tag],sub) as Promise<T>;};
  expect(await agencyDelivery("reminder-policy")).toBeNull();
  await agencyDelivery("reminder-policy-save",{revision:0,enabled:true,manualEnabled:true,intervals:[1,2],maxCount:2});
  await expect(agencyDelivery("reminder-policy-save",{revision:0,enabled:true,manualEnabled:true,intervals:[1],maxCount:1})).rejects.toMatchObject({code:"40001"});
  await expect(agencyDelivery("reminder-policy",{},foreign)).rejects.toMatchObject({code:"42501"});
  const envelope={version:1,keyId:"fixture",nonce:"fixture",tag:"fixture",ciphertext:"encrypted fixture only",expiresAt};
  const queued={id:seedJob,eventKey:`invitation:${tokenHash}`,purpose:"invitation",channel:"email",tokenHash,grantId:null,checksum:"d".repeat(64),intentHash:"a".repeat(64),envelope,expiresAt,delayMinutes:0};
  await agencyDelivery("queue",{sessionId:a3sid,jobs:[queued]});
  const seedClaim=await delivery("claim");expect(seedClaim).toMatchObject({job:{id:seedJob}});await delivery("arm",{jobId:seedJob,lease:seedClaim!.lease});await delivery("result",{jobId:seedJob,lease:seedClaim!.lease,state:"accepted",providerId:"a3-seed"});
  await db.query("UPDATE app_private.delivery_jobs SET not_before=clock_timestamp()-interval '10 minutes' WHERE id=$1",[seedJob]);
  const due=await delivery("reminder-claim");expect(due).toMatchObject({sessionId:a3sid,ordinal:1,seed:{id:seedJob}});expect(await delivery("reminder-claim")).toBeNull();
  const reminder={...queued,id:reminderJob,eventKey:`automatic-reminder:${tokenHash}:1`,purpose:"reminder"};
  const publish={sessionId:a3sid,tokenHash,ordinal:1,lease:due!.lease,jobs:[reminder]};
  // Worker publish needs explicit agency scope; no actor is fabricated.
  const workerScope=async(action:string,input:object={})=>{const payload=JSON.stringify({agencyId:aid,action,input}),tag=createHmac("sha256",Buffer.from(deliverySecret,"hex")).update(payload).digest("hex");return asUser("SELECT public.contratpro_delivery_worker($1,$2) AS value",[payload,tag]) as Promise<Record<string,unknown>>;};
  expect(await workerScope("reminder-publish",publish)).toMatchObject({id:reminderJob,state:"queued"});expect(await workerScope("reminder-publish",publish)).toMatchObject({id:reminderJob});
  expect((await db.query("SELECT count(*)::int n FROM app_private.billing_reservations WHERE agency_id=$1 AND metric='email' AND logical_key=$2",[aid,reminderJob])).rows[0]).toEqual({n:1});
  const reminderClaim=await delivery("claim");expect(reminderClaim).toMatchObject({job:{id:reminderJob}});await delivery("arm",{jobId:reminderJob,lease:reminderClaim!.lease});await delivery("result",{jobId:reminderJob,lease:reminderClaim!.lease,state:"uncertain"});
  expect(await delivery("reminder-claim")).toBeNull();
  const recovery={jobId:reminderJob,requestId:id(1004),disposition:"retain-uncertain",evidenceRef:"case-A3-001"};
  expect(await agencyDelivery("manual-resolve",recovery)).toMatchObject({state:"uncertain",providerId:null});expect(await agencyDelivery("manual-resolve",recovery)).toMatchObject({state:"uncertain"});
  await expect(agencyDelivery("retry",{jobId:reminderJob})).rejects.toMatchObject({code:"40001"});
  await delivery("webhook",{jobId:reminderJob,providerId:"recovered-provider-id",eventId:"a3-tagged-event",hash:"1".repeat(64),state:"delivered",at:new Date().toISOString()});
  expect((await agencyDelivery<{jobs:{id:string;state:string;providerId:string}[]}>("list",{sessionId:a3sid})).jobs.find(j=>j.id===reminderJob)).toMatchObject({state:"delivered",providerId:"recovered-provider-id"});
  expect(await delivery("webhook",{jobId:reminderJob,providerId:"recovered-provider-id",eventId:"a3-tagged-event",hash:"1".repeat(64),state:"delivered",at:new Date().toISOString()})).toMatchObject({duplicate:true});
  await delivery("webhook",{providerId:"recovered-provider-id",eventId:"a3-older-acceptance",hash:"2".repeat(64),state:"accepted",at:new Date().toISOString()});
  expect((await agencyDelivery<{jobs:{id:string;state:string}[]}>("list",{sessionId:a3sid})).jobs.find(j=>j.id===reminderJob)?.state).toBe("delivered");
  const secondDue=await delivery("reminder-claim");expect(secondDue).toMatchObject({ordinal:2});
  await agencyDelivery("reminder-policy-save",{revision:1,enabled:false,manualEnabled:true,intervals:[1,2],maxCount:2});
  await expect(workerScope("reminder-publish",{...publish,ordinal:2,lease:secondDue!.lease,jobs:[{...reminder,id:id(1005),eventKey:`automatic-reminder:${tokenHash}:2`}]})).rejects.toMatchObject({code:"22023"});
  await expect(asUser("SELECT * FROM app_private.reminder_policies")).rejects.toMatchObject({code:"42501"});
  await agencyDelivery("reminder-policy-save",{revision:2,enabled:true,manualEnabled:true,intervals:[1,2],maxCount:2});
  await db.query("UPDATE app_private.reminder_slots SET lease_until=clock_timestamp()-interval '1 second' WHERE session_id=$1 AND ordinal=2",[a3sid]);
  const retryDue=await delivery("reminder-claim");expect(retryDue).toMatchObject({ordinal:2});
  await workerScope("reminder-publish",{...publish,ordinal:2,lease:retryDue!.lease,jobs:[{...reminder,id:id(1005),eventKey:`automatic-reminder:${tokenHash}:2`}]});
  expect(await delivery("reminder-claim")).toBeNull();
  const lastClaim=await delivery("claim");expect(lastClaim).toMatchObject({job:{id:id(1005)}});
  const signCommand=async(action:string,input:object)=>{const payload=JSON.stringify({agencyId:aid,action,input}),tag=createHmac("sha256",Buffer.from(signSecret,"hex")).update(payload).digest("hex");return asUser("SELECT public.contratpro_signing_agency($1,$2) AS value",[payload,tag]) as Promise<{ok:boolean;value:{version:number}}>;};
  const revoked=await signCommand("revoke-invitation",{sessionId:a3sid,version:1,requestId:id(1006)});expect(revoked).toMatchObject({ok:true,value:{state:"awaiting_client",version:2}});
  await expect(delivery("arm",{jobId:id(1005),lease:lastClaim!.lease})).rejects.toMatchObject({code:"40001"});
  expect((await db.query("SELECT revoked FROM app_private.signing_invitations WHERE token_hash=$1",[tokenHash])).rows[0]).toEqual({revoked:true});
  expect(await signCommand("renew",{sessionId:a3sid,version:2,requestId:id(1007),tokenHash:"0".repeat(64),codeHash:"1".repeat(64)})).toMatchObject({ok:true,value:{state:"awaiting_client",version:3}});
  await signCommand("cancel",{sessionId:a3sid,version:3,requestId:id(1010)});
  const externalSid=id(1011),agencyOperation=id(1012),clientOperation=id(1013);
  await db.query("INSERT INTO app_private.signing_sessions(agency_id,id,rental_id,artifact_id,state,locale,assurance,provider_id,original,client_id,client_name,expires_at,agency_member_id) VALUES($1,$2,$3,$4,'awaiting_agency','fr','external-advanced','offline-fixture',$5::jsonb,$6,'Test Driver',clock_timestamp()+interval '2 days',$7)",[aid,externalSid,draftId,issued.id,JSON.stringify(issued),client,member]);
  let ext=await signCommand("provider-claim",{sessionId:externalSid,version:1,requestId:id(1014),providerId:"offline-fixture",operation:{id:agencyOperation,checksum:issued.checksum,party:"agency"}});
  ext=await signCommand("provider-result",{sessionId:externalSid,version:ext.value.version,requestId:id(1015),operationId:agencyOperation,outcome:"accepted",transactionId:"fixture-agency-transaction"});
  const proof={valid:true,providerId:"offline-fixture",transactionId:"fixture-agency-transaction",party:"agency",assurance:"external-advanced",originalChecksum:issued.checksum,previousChecksum:null,signedChecksum:"3".repeat(64),evidenceChecksum:"4".repeat(64),identityVerified:true,consentVerified:true,sequenceVerified:true,trustVerified:true,profileVersion:"fixture-v1"};
  const externalInput={sessionId:externalSid,operationId:agencyOperation,requestId:agencyOperation,version:ext.value.version,key:`${aid}/issued/${externalSid}/${proof.signedChecksum}.pdf`,checksum:proof.signedChecksum,proof};
  await expect(signCommand("external-stage",{...externalInput,proof:{...proof,trustVerified:false}})).rejects.toMatchObject({code:"22023"});
  await signCommand("external-stage",externalInput);
  ext=await signCommand("external-complete",externalInput);expect(ext).toMatchObject({ok:true,value:{state:"agency_signed",agencySignature:{method:"provider"}}});
  expect(await signCommand("external-complete",externalInput)).toEqual(ext);
  ext=await signCommand("provider-claim",{sessionId:externalSid,version:ext.value.version,requestId:id(1016),providerId:"offline-fixture",operation:{id:clientOperation,checksum:issued.checksum,party:"client"}});
  ext=await signCommand("provider-result",{sessionId:externalSid,version:ext.value.version,requestId:id(1017),operationId:clientOperation,outcome:"accepted",transactionId:"fixture-client-transaction"});
  const clientProof={...proof,transactionId:"fixture-client-transaction",party:"client",previousChecksum:proof.signedChecksum,signedChecksum:"5".repeat(64)},clientInput={...externalInput,operationId:clientOperation,requestId:clientOperation,version:ext.value.version,key:`${aid}/issued/${externalSid}/${clientProof.signedChecksum}.pdf`,checksum:clientProof.signedChecksum,proof:clientProof};
  await signCommand("external-stage",clientInput);const completed=await signCommand("external-complete",clientInput);expect(completed).toMatchObject({value:{state:"completed",final:{checksum:clientProof.signedChecksum}}});
  expect(await signCommand("external-complete",clientInput)).toEqual(completed);
  expect((await db.query("SELECT count(*)::int n FROM app_private.delivery_events WHERE session_id=$1",[externalSid])).rows[0]).toEqual({n:1});
  const sheetsHead=(await db.query("SELECT sequence FROM app_private.sheets_heads WHERE contract_id=$1",[draftId])).rows[0];
  await signCommand("external-complete",clientInput);expect((await db.query("SELECT sequence FROM app_private.sheets_heads WHERE contract_id=$1",[draftId])).rows[0]).toEqual(sheetsHead);
  expect((await db.query("SELECT count(*)::int n FROM app_private.billing_reservations WHERE agency_id=$1 AND metric='signatures' AND logical_key=$2",[aid,externalSid])).rows[0]).toEqual({n:1});
  await expect(db.query("UPDATE app_private.signing_sessions SET final='{}' WHERE id=$1",[externalSid])).rejects.toMatchObject({code:"42501"});
  expect((await db.query("SELECT revoked FROM app_private.signing_invitations WHERE token_hash=$1",[tokenHash])).rows[0]).toEqual({revoked:true});
  // A4 uses the same canonical rental/document/evidence records, not an archive copy.
  await db.exec(read("supabase/migration-drafts/20261126002400_archive_sheets_billing.sql").replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,"").replace(/ROLLBACK;\s*$/,"COMMIT;"));
  const archive=(input:object={},sub=owner)=>asUser("SELECT public.contratpro_archive($1,'search',$2::jsonb) AS value",[aid,JSON.stringify({page:1,query:"",...input})],sub) as Promise<{items:{id:string;client:string;vehicle:string}[];total:number;asOf:string}>;
  const found=await archive({query:"Test Driver"});expect(found.items.some(r=>r.id===draftId)).toBe(true);expect(JSON.stringify(found)).not.toContain("identityNumber");
  expect((await archive({signature:"completed"})).items.some(r=>r.id===draftId)).toBe(true);
  expect((await archive({payment:"partial"})).items.some(r=>r.id===draftId)).toBe(true);
  expect((await archive({query:"nonexistent fixture"})).total).toBe(0);
  await expect(archive({},foreign)).rejects.toMatchObject({code:"42501"});
  await expect(archive({page:0})).rejects.toMatchObject({code:"22023"});
  const beforeArchive=await asUser("SELECT public.contratpro_rental_document($1,$2) AS value",[aid,rentalId]);
  await asUser("SELECT public.contratpro_archive($1,'mark',$2::jsonb) AS value",[aid,JSON.stringify({rentalId,archived:true,requestId:id(1100)})]);
  expect((await archive({archived:"yes"})).items.map(r=>r.id)).toContain(rentalId);
  expect(await asUser("SELECT public.contratpro_rental_document($1,$2) AS value",[aid,rentalId])).toEqual(beforeArchive);
  const sheetSecret="8".repeat(64);await db.query("INSERT INTO app_private.sheets_gateway_key(secret) VALUES($1)",[sheetSecret]);
  await db.query("INSERT INTO tenancy.role_permissions VALUES($1,$2,'sheets.manage') ON CONFLICT DO NOTHING",[aid,ownerRole]);
  const sheet=<T=Record<string,unknown>>(action:string,input:object={},sub=owner)=>{const payload=JSON.stringify({agencyId:aid,action,input}),tag=createHmac("sha256",Buffer.from(sheetSecret,"hex")).update(payload).digest("hex");return asUser("SELECT public.contratpro_sheets_agency($1,$2) AS value",[payload,tag],sub) as Promise<T>;};
  const creation={requestId:id(1101),title:"Fixture export"};
  expect(await sheet("creation-claim",creation)).toMatchObject({send:true,state:"uncertain"});
  expect(await sheet("creation-claim",creation)).toMatchObject({send:false,state:"uncertain"});
  await expect(sheet("creation-claim",{...creation,requestId:id(1102)})).rejects.toMatchObject({code:"23505"});
  expect(await sheet("creation-list")).toMatchObject({unresolved:true});
  await expect(sheet("creation-list",{},foreign)).rejects.toMatchObject({code:"42501"});
  await sheet("creation-confirm",{requestId:creation.requestId,spreadsheetId:"synthetic_spreadsheet_a4"});
  expect(await sheet("creation-claim",creation)).toMatchObject({send:false,state:"confirmed",spreadsheetId:"synthetic_spreadsheet_a4"});
  expect(await sheet("dashboard-page",{page:1})).toMatchObject({page:1,total:2});
  await db.query("INSERT INTO tenancy.role_permissions VALUES($1,$2,'billing.view') ON CONFLICT DO NOTHING",[aid,ownerRole]);
  expect(await asUser("SELECT public.contratpro_billing_agency($1,'history','{\"page\":1}') AS value",[aid])).toMatchObject({items:[],total:0});
  await expect(asUser("SELECT public.contratpro_billing_platform('support-page','{\"page\":1,\"resource\":\"payments\"}') AS value")).rejects.toMatchObject({code:"42501"});
  await asUser("UPDATE tenancy.clients SET first_name='Changed' WHERE agency_id=$1 AND id=$2",[aid,client]);
  expect((await archive({query:"Test Driver"})).items.some(r=>r.id===draftId)).toBe(true);
  expect((await archive({page:2,asOf:found.asOf})).items).toEqual([]);
  await sheet("creation-claim",{requestId:id(1102),title:"Second fixture"});await sheet("creation-abandon",{requestId:id(1102),acknowledge:true});
  expect(await sheet("creation-list")).toMatchObject({unresolved:false});
  await sheet("resync",{contractId:draftId});
  await db.query("UPDATE app_private.sheets_jobs SET state='reconciliation-required',armed=true WHERE agency_id=$1 AND contract_id=$2",[aid,draftId]);
  await expect(sheet("resync",{contractId:draftId})).rejects.toMatchObject({code:"40001"});
  await db.exec("CREATE OR REPLACE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$ SELECT '{\"aal\":\"aal2\"}'::jsonb $$;");
  const platformSubject=id(1110);await db.query("INSERT INTO auth.users VALUES($1)",[platformSubject]);await db.query("INSERT INTO platform.admin_identities(id,state) VALUES($1,'active')",[id(1111)]);await db.query("INSERT INTO app_private.billing_admin_subjects VALUES($1,$2)",[platformSubject,id(1111)]);
  for(const resource of ["agencies","subscriptions","payments","usage","events","operations","audit"]){
   const support=await asUser("SELECT public.contratpro_billing_platform('support-page',$1::jsonb) AS value",[JSON.stringify({resource,page:1})],platformSubject) as {items:unknown[];total:number};expect(support.items.length).toBeLessThanOrEqual(20);expect(support.total).toBeGreaterThanOrEqual(support.items.length);
  }
  await expect(asUser("SELECT public.contratpro_billing_platform('support-page','{\"page\":1,\"resource\":\"secrets\"}') AS value",[],platformSubject)).rejects.toMatchObject({code:"22023"});
  await db.query("INSERT INTO tenancy.role_permissions VALUES($1,$2,'billing.manage') ON CONFLICT DO NOTHING",[aid,ownerRole]);
  const sub=(await db.query<{revision:number}>("SELECT revision FROM app_private.billing_subscriptions WHERE agency_id=$1",[aid])).rows[0]!;
  const requested=await asUser("SELECT public.contratpro_billing_agency($1,'renew',$2::jsonb) AS value",[aid,JSON.stringify({planId:id(50),revision:sub.revision,requestId:id(1120)})]) as {payments:{id:string}[]};
  const billingSecret="a".repeat(64);await db.query("INSERT INTO app_private.billing_gateway_key(secret) VALUES($1)",[billingSecret]);
  const gateway=async(input:object)=>{const payload=JSON.stringify(input),tag=createHmac("sha256",Buffer.from(billingSecret,"hex")).update(payload).digest("hex");await db.exec("BEGIN;SET LOCAL ROLE anon;");try{const r=await db.query<{value:Record<string,unknown>}>("SELECT public.contratpro_billing_gateway($1,$2) AS value",[payload,tag]);await db.exec("COMMIT");return r.rows[0]!.value;}catch(e){await db.exec("ROLLBACK");throw e;}};
  const paymentId=requested.payments[0]!.id,prepare={action:"prepare",provider:"a4-fixture",kind:"checkout",paymentId,operationId:id(1121)};
  expect(await gateway(prepare)).toMatchObject({send:true,amountMinor:"0",currency:"MAD"});
  expect(await gateway(prepare)).toMatchObject({send:false,amountMinor:"0",currency:"MAD"});
  expect(await gateway({action:"recovery-context",provider:"a4-fixture",paymentId})).toMatchObject({operations:[{operationId:id(1121),reference:null,state:"prepared"}]});
  await expect(gateway({action:"recovery-context",provider:"wrong-provider",paymentId})).rejects.toMatchObject({code:"42501"});
  for(let n=0;n<21;n++)await mutate("rental-create",{details:{clientId:client,vehicleId:vehicle,start:"2028-01-01T09:00:00Z",end:"2028-01-02T09:00:00Z",dailyRateMinor:100,depositMinor:0},locations:{pickup:"Fixture",returnLocation:"Fixture"}});
  const firstArchivePage=await archive(),secondArchivePage=await archive({page:2,asOf:firstArchivePage.asOf});expect(firstArchivePage.items).toHaveLength(20);expect(secondArchivePage.items).toHaveLength(3);expect(new Set([...firstArchivePage.items,...secondArchivePage.items].map(r=>r.id)).size).toBe(23);
  expect((await sheet<{jobs:unknown[];total:number}>("dashboard-page",{page:2})).jobs).toHaveLength(3);
  const receiptCount=(await db.query<{n:number}>("SELECT count(*)::int n FROM tenancy.audit_events WHERE action='rental.archive-mark' AND agency_id=$1",[aid])).rows[0]!.n;
  await asUser("SELECT public.contratpro_archive($1,'mark',$2::jsonb) AS value",[aid,JSON.stringify({rentalId,archived:true,requestId:id(1100)})]);expect((await db.query<{n:number}>("SELECT count(*)::int n FROM tenancy.audit_events WHERE action='rental.archive-mark' AND agency_id=$1",[aid])).rows[0]!.n).toBe(receiptCount);
  { // A5 is projected only in this disposable database; the draft remains guarded.
  await db.exec(read("supabase/migration-drafts/20261126002500_operational_readiness.sql").replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,"").replace(/ROLLBACK;\s*$/,"COMMIT;"));
  const opsSecret="b".repeat(64);await db.query("INSERT INTO app_private.maintenance_key(secret) VALUES($1)",[opsSecret]);
  const ops=async<T=unknown>(action:string,input:object={})=>{const payload=JSON.stringify({action,input}),mac=createHmac("sha256",Buffer.from(opsSecret,"hex")).update(payload).digest("hex");return asUser("SELECT public.contratpro_maintenance_worker($1,$2) AS value",[payload,mac]) as Promise<T>;};
  const admin=async(action:string,input:object={})=>asUser("SELECT public.contratpro_maintenance_platform($1,$2::jsonb) AS value",[action,JSON.stringify(input)],platformSubject);
  await expect(asUser("SELECT public.contratpro_maintenance_worker('{}','bad') AS value")).rejects.toMatchObject({code:"42501"});
  await expect(asUser("SELECT * FROM app_private.maintenance_inventory")).rejects.toMatchObject({code:"42501"});
  await expect(asUser("SELECT public.contratpro_maintenance_platform('overview','{}') AS value")).rejects.toMatchObject({code:"42501"});
  expect(await ops("claim")).toBeNull();
  await admin("schedule",{task:"health",enabled:true,intervalSeconds:60});
  const tick=await ops<{task:string;lease:string}>("claim");expect(tick.task).toBe("health");expect(await ops("claim")).toBeNull();
  expect(await ops("finish",{...tick,lease:id(1999),outcome:"ok"})).toBe(false);
  expect(await ops("finish",{...tick,outcome:"ok"})).toBe(true);
  expect(await ops("claim")).toBeNull();
  await db.exec("UPDATE app_private.maintenance_schedules SET due_at=clock_timestamp()-interval '1 day',lease_until=clock_timestamp()-interval '1 second' WHERE task='health'");
  const recoveredTick=await ops<{task:string;lease:string}>("claim");expect(recoveredTick.lease).not.toBe(tick.lease);
  expect(await ops("finish",{...tick,outcome:"ok"})).toBe(false);await ops("finish",{...recoveredTick,outcome:"ok"});
  await admin("policy",{agencyId:aid,retentionSeconds:86400,quarantineSeconds:86400,deleteEnabled:false});
  await ops("inventory");
  expect(await db.query("SELECT classification FROM app_private.maintenance_inventory WHERE agency_id=$1 AND key=$2",[aid,logoKey])).toMatchObject({rows:[{classification:"retained"}]});
  expect(await ops("cleanup-claim")).toBeNull();
  const orphanPreview=id(1300),orphanKey=`${aid}/drafts/${orphanPreview}/${checksum}.pdf`;
  const freeRental=(await db.query<{id:string}>("SELECT id FROM tenancy.rental_contracts WHERE agency_id=$1 AND state='brouillon' ORDER BY id LIMIT 1",[aid])).rows[0]!.id;
  await db.query("INSERT INTO app_private.contract_previews(agency_id,rental_id,request_id,created_by,input,snapshot,template,fingerprint,expires_at,lease_until) SELECT agency_id,$1,$2,created_by,input,snapshot,template,fingerprint,clock_timestamp()-interval '1 day',clock_timestamp()+interval '1 day' FROM app_private.contract_previews WHERE request_id=$3",[freeRental,orphanPreview,previewRequest]);
  await db.query("INSERT INTO app_private.contract_objects(agency_id,key,checksum,kind) VALUES($1,$2,$3,'drafts')",[aid,orphanKey,checksum]);
  await db.query("INSERT INTO storage.objects(bucket_id,name) VALUES('contract-documents',$1)",[orphanKey]);
  await ops("inventory");expect((await db.query("SELECT classification FROM app_private.maintenance_inventory WHERE key=$1",[orphanKey])).rows).toEqual([{classification:"pending"}]);
  await db.query("UPDATE app_private.contract_previews SET lease_until=NULL WHERE request_id=$1",[orphanPreview]);await ops("inventory");
  expect((await db.query("SELECT classification FROM app_private.maintenance_inventory WHERE key=$1",[orphanKey])).rows).toEqual([{classification:"expired-preview"}]);
  await admin("policy",{agencyId:aid,retentionSeconds:86400,quarantineSeconds:86400,deleteEnabled:true});
  expect(await ops("cleanup-claim")).toBeNull();await db.query("UPDATE app_private.maintenance_inventory SET quarantined_at=clock_timestamp()-interval '3 days' WHERE key=$1",[orphanKey]);
  const cleanup=await ops<{agencyId:string;key:string;lease:string}>("cleanup-claim");expect(cleanup.key).toBe(orphanKey);
  await expect(db.query("UPDATE app_private.contract_previews SET artifact=$1::jsonb WHERE request_id=$2",[JSON.stringify({key:orphanKey}),orphanPreview])).rejects.toMatchObject({code:"40001"});
  expect(await ops("cleanup-finish",{...cleanup,agencyId:other})).toBe(false);expect(await ops("cleanup-finish",cleanup)).toBe(false);
  await db.query("DELETE FROM storage.objects WHERE name=$1",[orphanKey]);expect(await ops("cleanup-finish",cleanup)).toBe(true);expect(await ops("cleanup-claim")).toBeNull();
  const rotateOld={version:1,keyId:"old",expiresAt:"2030-01-01T00:00:00Z",ciphertext:"fixture"},rotateNew={...rotateOld,keyId:"new",ciphertext:"rotated fixture"};
  await db.query("INSERT INTO app_private.delivery_payloads(job_id,agency_id,envelope) VALUES($1,$2,$3::jsonb) ON CONFLICT(job_id) DO UPDATE SET envelope=EXCLUDED.envelope",[emailJob,aid,JSON.stringify(rotateOld)]);
  await admin("rotation",{consumer:"delivery",target:"new",enabled:true});expect(await ops("rotation-next")).toMatchObject({consumer:"delivery",id:emailJob,target:"new"});
  expect(await ops("rotation-cas",{consumer:"delivery",id:emailJob,previous:{...rotateOld,ciphertext:"other"},envelope:rotateNew})).toBe(false);
  expect(await ops("rotation-cas",{consumer:"delivery",id:emailJob,previous:rotateOld,envelope:rotateNew})).toBe(true);
  expect(await ops("rotation-cas",{consumer:"delivery",id:emailJob,previous:rotateOld,envelope:rotateNew})).toBe(false);
  const recoveryReq=id(1310),pinned={rentalId:draftId,rentalVersion:currentVersion+1,templateVersionId:id(902),requestId:recoveryReq,status:"draft",issueDate:"2026-11-25",custom:{note:"Valeur réelle"}};
  await db.query("INSERT INTO app_private.contract_generation_jobs SELECT agency_id,$1,rental_id,rental_version,template_version_id,$2::jsonb,snapshot FROM app_private.contract_generation_jobs WHERE request_id=$3",[recoveryReq,JSON.stringify(pinned),finalRequest]);
  const recoveryClaim=await ops<{agencyId:string;lease:string;input:typeof pinned}>("generation-claim");expect(recoveryClaim.input).toEqual(pinned);
  const generationStep=(step:string,input:object={},lease=recoveryClaim.lease)=>ops("generation-step",{agencyId:aid,requestId:recoveryReq,lease,step,input});
  await expect(generationStep("begin",pinned,id(1999))).rejects.toMatchObject({code:"40001"});
  expect(await generationStep("begin",pinned)).toMatchObject({artifact:null,template:{config:{clauses:[disabledClause,clause1]}}});
  await expect(generationStep("reserve",{key:`${other}/issued/${recoveryReq}/${checksum}.pdf`,checksum})).rejects.toMatchObject({code:"22023"});
  const recoveryKey=`${aid}/drafts/${recoveryReq}/${checksum}.pdf`;await generationStep("reserve",{key:recoveryKey,checksum});
  const proof=createHmac("sha256",Buffer.from(secret,"hex")).update([aid,recoveryReq,recoveryKey,checksum,"b".repeat(64)].join("|")).digest("hex"),recoveryFinish={requestId:recoveryReq,key:recoveryKey,checksum,sourceChecksum:"b".repeat(64),attestation:proof};
  await expect(generationStep("finish",recoveryFinish)).rejects.toMatchObject({code:"40001"});await db.query("INSERT INTO storage.objects(bucket_id,name) VALUES('contract-documents',$1)",[recoveryKey]);
  const recoveredArtifact=await generationStep("finish",recoveryFinish);expect(recoveredArtifact).toMatchObject({key:recoveryKey,status:"draft"});expect(await generationStep("finish",recoveryFinish)).toEqual(recoveredArtifact);
  await ops("lifecycle");await ops("reconcile-next");expect(await ops("finalization-claim")).toBeNull();
  const finalizingId=id(1320),recoveryToken=createHash("sha256").update("a5 offline recovery invitation").digest("hex");
  await db.query("INSERT INTO app_private.signing_sessions(agency_id,id,rental_id,artifact_id,version,state,locale,assurance,provider_id,original,client_id,client_name,expires_at,agency_member_id,agency_signature,client_signature,intermediate,final) SELECT agency_id,$1,$2,artifact_id,version,'client_signed',locale,'simple',NULL,original,client_id,client_name,clock_timestamp()+interval '1 day',agency_member_id,'{\"method\":\"typed\",\"typedName\":\"Offline agency capture\"}','{\"method\":\"typed\",\"typedName\":\"Offline client capture\"}',intermediate,NULL FROM app_private.signing_sessions WHERE agency_id=$3 AND state='completed' AND assurance='simple' LIMIT 1",[finalizingId,freeRental,aid]);
  await db.query("INSERT INTO app_private.signing_invitations(agency_id,session_id,token_hash,code_hash,expires_at,consumed,revoked) VALUES($1,$2,$3,$3,clock_timestamp()+interval '1 day',true,true)",[aid,finalizingId,recoveryToken]);
  expect(await ops("finalization-claim")).toBeNull();await db.query("UPDATE app_private.signing_invitations SET revoked=false,expires_at=clock_timestamp()-interval '1 day' WHERE token_hash=$1",[recoveryToken]);expect(await ops("finalization-claim")).toBeNull();
  await db.query("UPDATE app_private.signing_invitations SET expires_at=clock_timestamp()+interval '1 day' WHERE token_hash=$1",[recoveryToken]);expect(await ops("finalization-claim")).toMatchObject({agencyId:aid,sessionId:finalizingId,tokenHash:recoveryToken});expect(await ops("finalization-claim")).toBeNull();
  expect(await admin("recovery-page",{agencyId:aid,page:0})).toEqual(expect.arrayContaining([expect.objectContaining({kind:"finalization",id:finalizingId})]));
  await expect(admin("recovery-retry",{agencyId:aid,kind:"finalization",id:finalizingId})).rejects.toMatchObject({code:"40001"});
  await db.query("UPDATE app_private.maintenance_finalization SET attempts=5,lease_until=clock_timestamp()-interval '1 second' WHERE session_id=$1",[finalizingId]);
  await expect(admin("recovery-retry",{agencyId:other,kind:"finalization",id:finalizingId})).rejects.toMatchObject({code:"40001"});await admin("recovery-retry",{agencyId:aid,kind:"finalization",id:finalizingId});
  await expect(admin("schedule",{task:"health",enabled:true,intervalSeconds:60,secret:"must not enter audit"})).rejects.toMatchObject({code:"22023"});
  await db.exec("UPDATE app_private.maintenance_schedules SET due_at=clock_timestamp()-interval '1 day' WHERE task='health'");const failedTick=await ops<{task:string;lease:string}>("claim");await ops("finish",{...failedTick,outcome:"failed"});
  const openIncident=(await db.query<{id:string}>("SELECT id FROM app_private.maintenance_incidents WHERE task='health' AND acknowledged_at IS NULL")).rows[0]!;await admin("incident-acknowledge",{id:openIncident.id});
  const overview=await admin("overview") as Record<string,unknown>;expect(overview).toHaveProperty("keyReferences");expect(JSON.stringify(overview)).not.toContain("synthetic encrypted");expect(JSON.stringify(overview)).not.toContain(opsSecret);
  await db.exec(read("scripts/operations/post-restore-quarantine.sql"));expect(await ops("claim")).toBeNull();
  expect((await db.query("SELECT state FROM app_private.billing_provider_operations WHERE id=$1",[id(1121)])).rows).toEqual([{state:"uncertain"}]);
  await db.exec("CREATE OR REPLACE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;");
  await expect(admin("overview")).rejects.toMatchObject({code:"42501"});
  }
  await db.exec(read("supabase/migration-drafts/20261126002600_navigation_capabilities.sql").replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,"").replace(/ROLLBACK;\s*$/,"COMMIT;"));
  const navigation=await asUser("SELECT public.contratpro_navigation($1) AS value",[aid]) as Record<string,boolean>;
  expect(navigation.team).toBe(true);expect(navigation.rentals).toBe(true);expect(Object.values(navigation).every(v=>typeof v==="boolean")).toBe(true);
  await expect(asUser("SELECT public.contratpro_navigation($1) AS value",[aid],foreign)).rejects.toMatchObject({code:"42501"});
  expect(await asUser("SELECT public.contratpro_navigation($1) AS value",[aid],staff)).toMatchObject({team:false,branding:false});
  const observed='2026-11-26T09:00:00Z';
  const tasks=await asUser("SELECT public.contratpro_dashboard($1,'rentals',$2::timestamptz) AS value",[aid,observed]) as Record<string,unknown[]>;
  expect(Object.keys(tasks).sort()).toEqual(['active','activity','drafts','pickups','returns']);
  expect(Object.values(tasks).every(rows=>rows.length<=20)).toBe(true);
  const referenceRental=(await db.query<{state:string;starts_at:Date}>("SELECT state,starts_at FROM tenancy.rental_contracts WHERE agency_id=$1 AND id=$2",[aid,draftId])).rows[0]!;
  expect(referenceRental.state).toBe('confirme');
  const boundary=new Date(new Date(referenceRental.starts_at).getTime()-86400000);
  const atBoundary=await asUser("SELECT public.contratpro_dashboard($1,'rentals',$2::timestamptz) AS value",[aid,boundary.toISOString()]) as {pickups:{id:string}[]};
  const insideBoundary=await asUser("SELECT public.contratpro_dashboard($1,'rentals',$2::timestamptz) AS value",[aid,new Date(boundary.getTime()+1).toISOString()]) as {pickups:{id:string}[]};
  expect(atBoundary.pickups.some(r=>r.id===draftId)).toBe(false);
  expect(insideBoundary.pickups.some(r=>r.id===draftId)).toBe(true);
  expect(insideBoundary.pickups.some(r=>r.id===rentalId)).toBe(false);
  await expect(asUser("SELECT public.contratpro_dashboard($1,'rentals',$2::timestamptz) AS value",[aid,observed],foreign)).rejects.toMatchObject({code:'42501'});
  for(const module of ['signing','delivery','sheets']) {
   const result=await asUser("SELECT public.contratpro_dashboard($1,$2,$3::timestamptz) AS value",[aid,module,observed]);
   expect(Array.isArray(result)).toBe(true);expect((result as unknown[]).length).toBeLessThanOrEqual(20);
   expect(JSON.stringify(result)).not.toMatch(/token|checksum|envelope|providerId|clientName/);
   await expect(asUser("SELECT public.contratpro_dashboard($1,$2,$3::timestamptz) AS value",[aid,module,observed],staff)).rejects.toMatchObject({code:'42501'});
   await expect(asUser("SELECT public.contratpro_dashboard($1,$2,$3::timestamptz) AS value",[aid,module,observed],foreign)).rejects.toMatchObject({code:'42501'});
  }
  await expect(asUser("SELECT public.contratpro_dashboard($1,'unknown',$2::timestamptz) AS value",[aid,observed])).rejects.toMatchObject({code:'22023'});
  // Registration/onboarding extends future snapshots; already issued bytes/payloads remain immutable.
  const historicalBefore0027=JSON.stringify((await db.query('SELECT * FROM app_private.rental_document_versions')).rows);
  await db.exec(read('supabase/migration-drafts/20261127002700_registration_onboarding.sql').replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,'').replace(/ROLLBACK;\s*$/,'COMMIT;'));
  expect(JSON.stringify((await db.query('SELECT * FROM app_private.rental_document_versions')).rows)).toBe(historicalBefore0027);
  expect((await db.query<{fn:string}>("SELECT pg_get_functiondef('app_private.a2_snapshot(uuid,uuid)'::regprocedure) fn")).rows[0]!.fn).toContain('businessStructure');
  expect(await asUser("SELECT public.contratpro_onboarding('load') AS value")).toBeNull();
  await db.exec(read('supabase/migration-drafts/20261127002800_internal_signature_representation.sql').replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,'').replace(/ROLLBACK;\s*$/,'COMMIT;'));
  expect(JSON.stringify((await db.query('SELECT * FROM app_private.rental_document_versions')).rows)).toBe(historicalBefore0027);
  expect((await db.query<{v:boolean}>("SELECT has_function_privilege('authenticated','app_private.signing_command(uuid,uuid,text,text,jsonb)','EXECUTE') v")).rows[0]!.v).toBe(false);

  const legacyMigration=read('supabase/migration-candidates/sql-editor-0031-team-roles/20261205003100_preserve_member_roles.sql');
  const migration=read('supabase/migration-candidates/sql-editor-0031-team-roles-v2/20261205003100_preserve_member_roles.sql');
  const expectedHistory=migration.match(/history_expected text\[\] := ARRAY\[(.*?)\];/)?.[1];
  expect(expectedHistory).toBeDefined();
  await db.exec(`CREATE SCHEMA supabase_migrations; CREATE TABLE supabase_migrations.schema_migrations(version text PRIMARY KEY);
   INSERT INTO supabase_migrations.schema_migrations SELECT unnest(ARRAY[${expectedHistory}]);`);
  const incidentSql=read('supabase/verification/stage-e-member-role-incident.readonly.sql');
  const readIncident=async()=>{
   const results=await db.exec(incidentSql);
   return results.find(r=>r.rows.length)?.rows[0] as {role_incident_metadata:Record<string,unknown>};
  };
  const memberRoles=async(mid=member)=> (await db.query<{key:string}>(`SELECT r.key FROM tenancy.membership_roles m
    JOIN tenancy.roles r ON r.agency_id=m.agency_id AND r.id=m.role_id WHERE m.membership_id=$1 ORDER BY r.key`,[mid])).rows.map(r=>r.key);
  const extraRole='e1000000-0000-4000-8000-000000000001';
  await db.query("UPDATE tenancy.agencies SET name='ContratPro E2 TEST 01',created_by_user_id=$2,creation_key=$3 WHERE id=$1",[aid,id(41),id(53)]);
  await mutate('role-save',{roleId:extraRole,key:'dev_acceptance_operator_v1',name:'Acceptance operator',permissions:['billing.manage','billing.view','contracts.deliver','sheets.manage','sheets.view']});
  await db.query('INSERT INTO tenancy.membership_roles VALUES($1,$2,$3)',[aid,member,extraRole]);
  expect(await memberRoles()).toEqual(['authorized_signer','dev_acceptance_operator_v1','owner']);
  const originalRevision=3;
  const legacy={requestId:id(request++),membershipId:member,revision:originalRevision,roleId:ownerRole};
  await expect(mutate('member-role-set',{...legacy,enabled:false})).rejects.toMatchObject({code:'22023'});
  expect(await rpc('member-role',legacy)).toEqual({revision:originalRevision+1});
  expect(await mutate('signer-grant',{membershipId:member,revision:originalRevision+1,enabled:true,name:'Signataire synthétique E2 01'})).toEqual({revision:originalRevision+2});
  expect(await memberRoles()).toEqual(['authorized_signer','owner']);
  const beforeFix=(await readIncident()).role_incident_metadata;
  expect(beforeFix).toMatchObject({revision:originalRevision+2,signer_enabled_name_matches:true,fix_history_recorded:false,actions:expect.arrayContaining([
   expect.objectContaining({action:'member-role',selected_role:'owner',requested_revision:originalRevision,resulting_revision:originalRevision+1,matching_audit_count:1}),
   expect.objectContaining({action:'signer-grant',requested_revision:originalRevision+1,resulting_revision:originalRevision+2,matching_audit_count:1}),
  ])});

  const versions=await db.query<{n:string}>('SHOW server_version_num');
  // Adapt only the engine patch version in the isolated fixture. The managed guard remains pinned to 17.11.
  const fixtureVersion=Object.values(versions.rows[0]!)[0];
  const localMigration=migration.replace("'170011'",`'${fixtureVersion}'`);
  // Check the actual standalone postcheck against this fixture's known pre-repair evidence.
  await db.exec('ALTER TABLE auth.users ADD COLUMN email_confirmed_at timestamptz');
  await db.query('UPDATE auth.users SET email_confirmed_at=statement_timestamp() WHERE id=$1',[owner]);
  const postcheck=read('supabase/verification/stage-e-0031-postcheck.readonly.sql')
   .replace("'170011'",`'${fixtureVersion}'`)
   .replace("'1b3969125b31531493297a8b2f9efb41c36c57f415c6e021bc5058e5862f7614'",`'${beforeFix.other_agency_security_sha256}'`)
   .replace('WHERE v.revision=2)',`WHERE v.revision=${originalRevision+2})`)
   .replace('(SELECT count(*) FROM receipts)=2','(SELECT count(*) FROM receipts)=5')
   .replace("=ARRAY['agency.manage','contracts.sign']",`=ARRAY[${(beforeFix.permission_keys as string[]).map(key=>`'${key}'`).join(',')}]`)
   .replace("payload->'revision'='0'::jsonb AND revision='1'::jsonb",`payload->'revision'='${originalRevision}'::jsonb AND revision='${originalRevision+1}'::jsonb`)
   .replace("payload->'revision'='1'::jsonb AND revision='2'::jsonb",`payload->'revision'='${originalRevision+1}'::jsonb AND revision='${originalRevision+2}'::jsonb`);
  const runPostcheck=async(sql=postcheck)=>{
   const results=await db.exec(sql);
   const row=results.find(result=>result.rows.length)?.rows[0] as {migration_0031_postcheck:{passed:boolean;checks:Record<string,boolean>;history_rows:number;fix_history_recorded:boolean}};
   return row.migration_0031_postcheck;
  };
  expect(await runPostcheck()).toMatchObject({passed:false,history_rows:31,fix_history_recorded:false,checks:{exact_history_0000_0031:false,corrected_a1_exact_body:false}});
  const withWindowsLineEndings=(sql:string)=>sql.replace(/\r?\n/g,'\r\n');
  const legacyWindows=withWindowsLineEndings(legacyMigration.replace("'170011'",`'${fixtureVersion}'`));
  const headers=Array.from(legacyWindows.matchAll(/\$old\$([\s\S]*?)\$old\$/g),m=>m[1]!);
  const originalSource=(await db.query<{body:string}>("SELECT replace(prosrc, E'\\r\\n', E'\\n') AS body FROM pg_proc WHERE oid='public.contratpro_a1(text,text)'::regprocedure")).rows[0]!.body;
  expect(headers).toHaveLength(6);
  expect(headers.filter(anchor=>!originalSource.includes(anchor))).toEqual([expect.stringMatching(/DELETE FROM tenancy\.membership_roles[^\r\n]*\r\n +INSERT INTO tenancy\.membership_roles/)]);
  expect(headers.every(anchor=>originalSource.split(anchor.replaceAll('\r\n','\n')).length===2)).toBe(true);
  await expect(db.exec(legacyWindows)).rejects.toMatchObject({
   code:'P0001', message:'0031_EXACT_ADAPTATION_ANCHOR_MISMATCH',
   where:expect.stringContaining('inline_code_block line 70 at RAISE'),
  });
  await db.exec('ROLLBACK');
  const afterLegacyFailure=await runPostcheck();
  expect(afterLegacyFailure).toMatchObject({passed:false,history_rows:31,fix_history_recorded:false,
   a1_source_sha256_lf:'4509a0aecb73da2768ec83dd4df8131eb8dc6d818444e1d95d0ff38b8482e3be',
   checks:{corrected_a1_exact_body:false,signer_and_revision_preserved:true,incident_receipts_and_audits_preserved:true,outside_agency_security_unchanged:true}});
  // Keep the transport normalization separate from the exact source and output guards.
  const badAnchor=localMigration.replace("q.key<>'authorized_signer';", "q.key<>'unexpected_role';");
  await expect(db.exec(withWindowsLineEndings(badAnchor))).rejects.toMatchObject({
   code:'P0001', message:'0031_EXACT_ADAPTATION_ANCHOR_MISMATCH', detail:'anchor=member_role_replacement matches=0',
  });
  await db.exec('ROLLBACK');
  const badReplacement=localMigration.replace('role_changed:=FOUND;$new$','role_changed:=NOT FOUND;$new$');
  await expect(db.exec(withWindowsLineEndings(badReplacement))).rejects.toMatchObject({code:'P0001',message:'0031_ADAPTED_SOURCE_MISMATCH'});
  await db.exec('ROLLBACK');
  expect(await runPostcheck()).toEqual(afterLegacyFailure);
  await db.exec(localMigration.replace(/COMMIT;\s*$/, 'ROLLBACK;'));
  expect(await runPostcheck()).toEqual(afterLegacyFailure);
  await db.exec(withWindowsLineEndings(localMigration));
  const afterSql=await runPostcheck();
  expect(afterSql).toMatchObject({passed:false,history_rows:32,fix_history_recorded:true});
  // The original A1 test fixture has a paid-state subscription by design.
  expect(Object.entries(afterSql.checks).filter(([, value])=>value!==true)).toEqual([['no_subscription_or_trial',false]]);
  expect(await runPostcheck(postcheck.replace('JOIN app_private.billing_subscriptions s ON s.agency_id=a.id','JOIN app_private.billing_subscriptions s ON s.agency_id=a.id AND false'))).toMatchObject({passed:true});
  expect((await db.query("SELECT version FROM supabase_migrations.schema_migrations WHERE version='20261205003100'")).rows).toHaveLength(1);
  await expect(db.exec(localMigration)).rejects.toMatchObject({message:expect.stringContaining('0031_HISTORY_MISMATCH')});
  await db.exec('ROLLBACK');
  expect(await rpc('member-role',legacy)).toEqual({revision:originalRevision+1});
  await expect(mutate('member-role',{membershipId:member,revision:5,roleId:ownerRole})).rejects.toMatchObject({code:'22023'});
  const restore={requestId:id(request++),membershipId:member,revision:5,roleId:extraRole,enabled:true};
  expect(await rpc('member-role-set',restore)).toEqual({revision:6});
  expect(await rpc('member-role-set',restore)).toEqual({revision:6});
  await expect(rpc('member-role-set',{...restore,enabled:false})).rejects.toMatchObject({code:'40001'});
  await expect(mutate('member-role-set',{...restore,requestId:id(request++),enabled:false})).rejects.toMatchObject({code:'40001'});
  expect(await mutate('member-role-set',{...restore,requestId:id(request++),revision:6})).toEqual({revision:6});
  expect(await memberRoles()).toEqual(['authorized_signer','dev_acceptance_operator_v1','owner']);
  expect((await readIncident()).role_incident_metadata).toMatchObject({
   other_agency_security_sha256:beforeFix.other_agency_security_sha256,fix_history_recorded:true,
   signer_enabled_name_matches:true, revision:6,
   permission_keys:expect.arrayContaining(['agency.manage','billing.manage','billing.view','contracts.deliver','contracts.sign','sheets.manage','sheets.view']),
   actions:expect.arrayContaining([expect.objectContaining({action:'member-role-set',selected_role:'dev_acceptance_operator_v1',resulting_revision:6,matching_audit_count:1})]),
  });
  const clear={membershipId:member,revision:6,roleId:extraRole,enabled:false};
  await expect(mutate('member-role-set',{...clear,roleId:ownerRole})).rejects.toMatchObject({code:'42501'});
  await expect(mutate('member-role-set',{...clear,roleId:id(32)})).rejects.toMatchObject({code:'22023'});
  await expect(mutate('member-role-set',{...clear,membershipId:id(22)})).rejects.toMatchObject({code:'P0002'});
  await expect(mutate('member-role-set',clear,foreign)).rejects.toMatchObject({code:'42501'});
  await expect(mutate('member-role-set',clear,staff)).rejects.toMatchObject({code:'42501'});
  const signerRole=(await db.query<{id:string}>("SELECT id FROM tenancy.roles WHERE agency_id=$1 AND key='authorized_signer'",[aid])).rows[0]!.id;
  await expect(mutate('member-role-set',{...clear,roleId:signerRole})).rejects.toMatchObject({code:'22023'});
  expect(await mutate('member-role-set',clear)).toEqual({revision:7});
  expect(await memberRoles()).toEqual(['authorized_signer','owner']);
  expect(await memberRoles(id(22))).toEqual(['owner']);
  await mutate('member-role-set',{...clear,revision:7,enabled:true});
  await mutate('signer-grant',{membershipId:member,revision:8,enabled:false,name:'Synthetic Owner'});
  expect(await memberRoles()).toEqual(['dev_acceptance_operator_v1','owner']);

  await mutate('member-role-set',{membershipId:staffMember,revision:0,roleId:extraRole,enabled:true});
  await mutate('signer-grant',{membershipId:staffMember,revision:1,enabled:true,name:'Synthetic Staff'});
  expect(await memberRoles(staffMember)).toEqual(['authorized_signer','dev_acceptance_operator_v1','staff']);
  await mutate('member-state',{membershipId:staffMember,revision:2,state:'revoked'});
  await mutate('member-state',{membershipId:staffMember,revision:3,state:'active'});
  expect(await memberRoles(staffMember)).toEqual(['dev_acceptance_operator_v1','staff']);
  expect(await rpc('team')).toMatchObject({members:expect.arrayContaining([expect.objectContaining({id:staffMember,state:'active',signer:false,eligible:false})])});
 } finally {await db.close();}
},120000);
