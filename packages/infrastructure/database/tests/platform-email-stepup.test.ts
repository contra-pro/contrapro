import { beforeAll,afterAll,beforeEach,expect,it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { parse } from "pgsql-parser";
const migration=new URL("../../../../supabase/migration-candidates/sql-editor-0029-email-otp/20261201002900_platform_email_stepup.sql",import.meta.url);
const admin="10000000-0000-4000-8000-000000000001",founder="10000000-0000-4000-8000-000000000002";
const session="20000000-0000-4000-8000-000000000001",next="20000000-0000-4000-8000-000000000002",other="20000000-0000-4000-8000-000000000003";
const id="30000000-0000-4000-8000-000000000001",hash="a".repeat(64),nextHash="b".repeat(64);
let db:PGlite,sql:string;
const oldBody=`DECLARE actor uuid;BEGIN
 IF auth.jwt()->>'aal' IS DISTINCT FROM 'aal2' THEN RAISE EXCEPTION 'MFA required' USING ERRCODE='42501';END IF;
 SELECT a.id INTO actor FROM app_private.billing_admin_subjects s JOIN platform.admin_identities a ON a.id=s.admin_id WHERE s.subject=auth.uid() AND a.state='active';
 IF actor IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;RETURN actor;
END`;
const foundation=()=>`CREATE ROLE anon NOLOGIN;CREATE ROLE authenticated NOLOGIN;CREATE ROLE service_role NOLOGIN BYPASSRLS;CREATE ROLE contratpro_billing_writer NOLOGIN NOINHERIT;
 CREATE SCHEMA auth;CREATE SCHEMA app_private;CREATE SCHEMA identity;CREATE SCHEMA tenancy;CREATE SCHEMA platform;CREATE SCHEMA supabase_migrations;
 CREATE TABLE supabase_migrations.schema_migrations(version text PRIMARY KEY);INSERT INTO supabase_migrations.schema_migrations VALUES('20261201002900');
 CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,email_confirmed_at timestamptz,banned_until timestamptz);
 CREATE TABLE auth.sessions(id uuid PRIMARY KEY,user_id uuid,not_after timestamptz);
 CREATE TABLE identity.supabase_users(supabase_user_id uuid,user_id uuid);
 CREATE TABLE tenancy.memberships(user_id uuid,state text);
 CREATE TABLE tenancy.agencies(created_by_user_id uuid);
 CREATE TABLE platform.admin_identities(id uuid PRIMARY KEY,state text);
 CREATE TABLE app_private.billing_admin_subjects(subject uuid PRIMARY KEY,admin_id uuid);
 CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$SELECT COALESCE(NULLIF(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT (auth.jwt()->>'sub')::uuid$$;
 GRANT USAGE ON SCHEMA app_private,platform,auth TO contratpro_billing_writer;
 GRANT USAGE ON SCHEMA auth TO authenticated;
 GRANT SELECT ON app_private.billing_admin_subjects,platform.admin_identities TO contratpro_billing_writer;
 CREATE FUNCTION app_private.billing_admin() RETURNS uuid LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp SET row_security=on AS $old$${oldBody}$old$;
 ALTER FUNCTION app_private.billing_admin() OWNER TO contratpro_billing_writer;
 REVOKE ALL ON FUNCTION app_private.billing_admin() FROM PUBLIC;
 GRANT EXECUTE ON FUNCTION app_private.billing_admin() TO contratpro_billing_writer;
 GRANT contratpro_billing_writer TO postgres WITH ADMIN TRUE, INHERIT FALSE, SET FALSE GRANTED BY postgres;`;
beforeAll(async()=>{
 sql=await readFile(migration,"utf8");await parse(sql);
 db=new PGlite();await db.waitReady;await db.exec(foundation());
 const core=sql.split("-- BEGIN EMAIL POLICY CORE")[1]!.split("-- END EMAIL POLICY CORE")[0]!;
 await db.exec(`BEGIN;${core}COMMIT;`);
 await db.exec(`CREATE FUNCTION public.admin_probe() RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$SELECT app_private.billing_admin()$$;ALTER FUNCTION public.admin_probe() OWNER TO contratpro_billing_writer;GRANT EXECUTE ON FUNCTION public.admin_probe() TO authenticated;`);
},30000);
afterAll(async()=>{if(db)await db.close();});
beforeEach(async()=>{
 await db.exec(`RESET ROLE;DELETE FROM app_private.platform_email_sessions;DELETE FROM app_private.platform_email_admins;DELETE FROM app_private.billing_admin_subjects;DELETE FROM platform.admin_identities;DELETE FROM tenancy.memberships;DELETE FROM tenancy.agencies;DELETE FROM identity.supabase_users;DELETE FROM auth.sessions;DELETE FROM auth.users;
 INSERT INTO auth.users VALUES('${admin}','admin@example.invalid',now(),null),('${founder}','founder@example.invalid',now(),null);
 INSERT INTO auth.sessions VALUES('${session}','${admin}',null),('${next}','${admin}',null),('${other}','${founder}',null);
 INSERT INTO app_private.platform_email_admins(subject)VALUES('${admin}');
 INSERT INTO platform.admin_identities VALUES('40000000-0000-4000-8000-000000000001','active');
 INSERT INTO app_private.billing_admin_subjects VALUES('${admin}','40000000-0000-4000-8000-000000000001');`);
});
async function command(action:string,who=admin,sid=session,browser=hash,nextBrowser:string|null=null){
 const r=await db.query<{value:Record<string,unknown>}>("SELECT public.contratpro_platform_email_command($1,$2::uuid,$3::uuid,$4::uuid,$5,$6) AS value",[action,who,sid,id,browser,nextBrowser]);return r.rows[0]!.value;
}
async function jwt(who=admin,sid=next){await db.query("SELECT set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:who,session_id:sid,iss:"https://gllsiklbvqpxzucvkehw.supabase.co/auth/v1",aud:"authenticated",role:"authenticated",aal:"aal1",exp:Math.floor(Date.now()/1000)+3600})]);}
async function status(){return (await db.query<{v:{verified:boolean;platformReady:boolean}}>("SELECT public.contratpro_platform_email_status() AS v")).rows[0]!.v;}
async function complete(){await command("begin");await command("sent");await command("claim");return command("complete",admin,next);}
it("parses the complete managed artifact; core is actual PostgreSQL in-memory execution, not target acceptance",()=>{
 expect(sql).toContain("VALUES('20261201002900')");expect(sql).not.toMatch(/CREATE\s+(?:TEMP|TEMPORARY)|DROP\s+(?:TABLE|DATABASE)|TRUNCATE|ALTER\s+TABLE\s+auth\./i);
});
it("AAL1 alone and client metadata cannot authorize; a real issuer proof enables the same existing Admin mapping",async()=>{
 await jwt();expect((await status()).verified).toBe(false);expect((await complete()).ok).toBe(true);
 expect(await status()).toEqual(expect.objectContaining({verified:true,platformReady:true}));
 await db.exec("SET ROLE authenticated");expect((await db.query("SELECT public.admin_probe() AS id")).rows).toHaveLength(1);await db.exec("RESET ROLE");
});
it("preserves function ownership, ACLs and the exact temporary role restoration",async()=>{
 const r=await db.query<{owner:string;inherit_option:boolean;set_option:boolean;admin_option:boolean}>(`SELECT pg_get_userbyid(p.proowner) AS owner,m.inherit_option,m.set_option,m.admin_option FROM pg_proc p JOIN pg_auth_members m ON m.roleid=p.proowner AND m.member='postgres'::regrole AND m.grantor='postgres'::regrole WHERE p.oid='app_private.billing_admin()'::regprocedure`);
 expect(r.rows[0]).toEqual({owner:"contratpro_billing_writer",inherit_option:false,set_option:false,admin_option:true});
});
it("ordinary JWT callers cannot access the issuer RPC or raw policy tables",async()=>{
 await jwt();await db.exec("SET ROLE authenticated");
 try{await expect(command("begin")).rejects.toMatchObject({code:"42501"});await expect(db.query("SELECT * FROM app_private.platform_email_sessions")).rejects.toMatchObject({code:"42501"});expect((await status()).verified).toBe(false);}finally{await db.exec("RESET ROLE");}
});
it("reserves attempts durably and prevents repeated verification claims or completion",async()=>{
 await command("begin");await command("sent");expect((await command("claim")).ok).toBe(true);expect((await command("claim")).code).toBe("unknown");
 expect((await command("complete",admin,next)).ok).toBe(true);expect((await command("complete",admin,next)).code).toBe("unknown");
});
it("rejects unknown browser nonce, other subject/session and an expired challenge",async()=>{
 await command("begin");await command("sent");expect((await command("claim",admin,session,nextHash)).code).toBe("expired");expect((await command("claim",founder,other)).ok).toBe(false);expect((await command("claim",admin,next)).code).toBe("expired");
 await db.exec("UPDATE app_private.platform_email_sessions SET expires_at=now()-interval '1 second'");expect((await command("claim")).code).toBe("expired");
});
it("keeps sends in unknown/sending state blocked, enforces resend cooldown and rotates the browser binding",async()=>{
 await command("begin");expect((await command("claim")).code).toBe("unknown");await command("sent");expect((await command("resend",admin,session,hash,nextHash)).code).toBe("rate-limited");
 await db.exec("UPDATE app_private.platform_email_sessions SET resend_at=now()-interval '1 second'");expect((await command("resend",admin,session,hash,nextHash)).ok).toBe(true);
 expect((await command("claim",admin,session,hash)).code).toBe("expired");expect((await command("claim",admin,session,nextHash)).code).toBe("unknown");
});
it("limits invalid attempts across resends and never resets the durable budget per browser",async()=>{
 await command("begin");await command("sent");for(let i=0;i<5;i++){expect((await command("claim")).ok).toBe(true);await command("invalid");}
 expect((await command("claim")).ok).toBe(false);expect((await command("resend",admin,session,hash,nextHash)).ok).toBe(false);
});
it("limits password attempts and email sends in a persisted 15 minute window",async()=>{
 const email=createHash("sha256").update("admin@example.invalid").digest("hex");
 for(let i=0;i<5;i++)expect((await db.query<{v:{ok:boolean}}>("SELECT public.contratpro_platform_email_login($1) AS v",[email])).rows[0]!.v.ok).toBe(true);
 expect((await db.query<{v:{code:string}}>("SELECT public.contratpro_platform_email_login($1) AS v",[email])).rows[0]!.v.code).toBe("rate-limited");
 await command("begin");await command("sent");for(let i=0;i<2;i++){await db.exec("UPDATE app_private.platform_email_sessions SET resend_at=now()-interval '1 second'");const from=i===0?hash:nextHash,to=i===0?nextHash:hash;expect((await command("resend",admin,session,from,to)).ok).toBe(true);await command("sent",admin,session,to);}
 await db.exec("UPDATE app_private.platform_email_sessions SET resend_at=now()-interval '1 second'");expect((await command("resend",admin,session,hash,nextHash)).code).toBe("rate-limited");
});
it("revokes access immediately by session, allowlist disablement, provider session removal or membership drift",async()=>{
 await complete();await jwt();expect((await status()).verified).toBe(true);
 await db.exec("SET ROLE authenticated;SELECT public.contratpro_platform_email_revoke();RESET ROLE;");expect((await status()).verified).toBe(false);
 await db.exec("UPDATE app_private.platform_email_sessions SET state='verified'");await db.exec("UPDATE app_private.platform_email_admins SET enabled=false");expect((await status()).verified).toBe(false);
 await db.exec("UPDATE app_private.platform_email_admins SET enabled=true");await db.exec(`DELETE FROM auth.sessions WHERE id='${next}'`);expect((await status()).verified).toBe(false);
 await db.exec(`INSERT INTO auth.sessions VALUES('${next}','${admin}',null);INSERT INTO identity.supabase_users VALUES('${admin}','50000000-0000-4000-8000-000000000001');INSERT INTO tenancy.memberships VALUES('50000000-0000-4000-8000-000000000001','active')`);expect((await status()).verified).toBe(false);
});
it("rejects expired proof, another tenant identity/session and an inactive platform mapping",async()=>{
 await complete();await jwt(founder,other);expect((await status()).verified).toBe(false);await jwt(admin,session);expect((await status()).verified).toBe(false);
 await jwt();await db.exec("UPDATE platform.admin_identities SET state='inactive'");expect(await status()).toMatchObject({verified:true,platformReady:false});
 await db.exec("UPDATE app_private.platform_email_sessions SET proof_expires_at=now()-interval '1 second'");expect((await status()).verified).toBe(false);
});
it("revokes a proof after email changes, banning or founder identity drift without touching Auth factors",async()=>{
 await complete();await jwt();expect((await status()).verified).toBe(true);
 await db.query("UPDATE auth.users SET email='changed@example.invalid' WHERE id=$1::uuid",[admin]);expect((await status()).verified).toBe(false);
 await db.query("UPDATE auth.users SET email='admin@example.invalid',banned_until=now()+interval '1 hour' WHERE id=$1::uuid",[admin]);expect((await status()).verified).toBe(false);
 await db.query("UPDATE auth.users SET banned_until=null WHERE id=$1::uuid",[admin]);expect((await status()).verified).toBe(true);
 await db.exec(`INSERT INTO identity.supabase_users VALUES('${admin}','50000000-0000-4000-8000-000000000001');INSERT INTO tenancy.agencies VALUES('50000000-0000-4000-8000-000000000001')`);expect((await status()).verified).toBe(false);
});

async function ownerScript(name:string){return (await readFile(new URL(`../../../../supabase/verification/platform-email-${name}.sql`,import.meta.url),"utf8")).replace("target uuid:='00000000-0000-0000-0000-000000000000'",`target uuid:='${admin}'`);}
it("parses every owner SQL artifact without executing target preflight metadata queries",async()=>{
 for(const name of ["preflight","postcheck","bind-admin","bootstrap-admin","revoke-admin"])await parse(await ownerScript(name));
});
it("executes actual owner binding, proof-gated bootstrap and revocation scripts with synthetic identities only",async()=>{
 await db.exec("DELETE FROM app_private.billing_admin_subjects;DELETE FROM platform.admin_identities;DELETE FROM app_private.platform_email_admins;");
 const bind=await ownerScript("bind-admin"),bootstrap=await ownerScript("bootstrap-admin"),revoke=await ownerScript("revoke-admin");
 await db.exec(bind);
 await expect(db.exec(bind)).rejects.toMatchObject({code:"P0001"});await db.exec("ROLLBACK");
 await expect(db.exec(bootstrap)).rejects.toMatchObject({code:"P0001"});await db.exec("ROLLBACK");
 expect((await db.query("SELECT * FROM platform.admin_identities")).rows).toHaveLength(0);
 await complete();await jwt();expect(await status()).toMatchObject({verified:true,platformReady:false});
 await db.exec(bootstrap);expect(await status()).toMatchObject({verified:true,platformReady:true});
 await expect(db.exec(bootstrap)).rejects.toMatchObject({code:"P0001"});await db.exec("ROLLBACK");
 expect((await db.query("SELECT * FROM platform.admin_identities")).rows).toHaveLength(1);
 await db.exec(revoke);expect((await status()).verified).toBe(false);
 expect((await db.query("SELECT count(*)::int AS n FROM auth.users")).rows[0]).toEqual({n:2});
});
async function rejectDrift(body:string,message="billing_admin source drift: inspect before changing authorization",authoritySql=""){
 await db.exec(`BEGIN;
 DROP TABLE app_private.platform_email_sessions,app_private.platform_email_admins CASCADE;
 DROP FUNCTION app_private.platform_email_eligible(uuid),app_private.platform_email_authorized(),public.contratpro_platform_email_login(text),public.contratpro_platform_email_command(text,uuid,uuid,uuid,text,text),public.contratpro_platform_email_status(),public.contratpro_platform_email_revoke();
 CREATE OR REPLACE FUNCTION app_private.billing_admin() RETURNS uuid LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp SET row_security=on AS $variant$${body}$variant$;${authoritySql}`);
 const core=sql.split("-- BEGIN EMAIL POLICY CORE")[1]!.split("-- END EMAIL POLICY CORE")[0]!;
 await expect(db.exec(core)).rejects.toMatchObject({code:"P0001",message});await db.exec("ROLLBACK");
 expect((await command("begin")).ok).toBe(true);
 expect((await db.query("SELECT count(*)::int AS n FROM auth.users")).rows[0]).toEqual({n:2});
 expect((await db.query("SELECT inherit_option,set_option FROM pg_auth_members WHERE roleid='contratpro_billing_writer'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole")).rows[0]).toEqual({inherit_option:false,set_option:false});
}
it("rejects predecessor function drift and rolls back every earlier core operation without widening authority",async()=>{await rejectDrift("BEGIN RETURN NULL;END");});
it.each([
 oldBody.replace("'aal2'","'aal1'"),oldBody.replace("'active'","'ACTIVE'"),
 oldBody.replace("s.subject=auth.uid()","s.subject<>auth.uid()"),oldBody.replace("MFA required","MFA   required"),
 "-- unreviewed comment\n"+oldBody,oldBody.replace("RETURN actor;","RETURN actor;NULL;")
])("rejects changed literals, identity predicates, extra statements or comments rather than normalizing them away",async body=>{await rejectDrift(body);});
it("does not create ADMIN authority when none was already granted",async()=>{
 await rejectDrift(oldBody,"Existing reviewed ADMIN authority required; no new ADMIN grant","REVOKE contratpro_billing_writer FROM postgres GRANTED BY postgres RESTRICT;");
});
it("rejects changed function configuration even when its source tokens still match",async()=>{
 await rejectDrift(oldBody,"billing_admin function contract differs","ALTER FUNCTION app_private.billing_admin() SET row_security=off;");
});
it.each([false,true])("reproduces both original false negatives under a non-superuser operator, own edge present=%s",async ownEdge=>{
 const probe=new PGlite();await probe.waitReady;
 try{
  await probe.exec(foundation());
  const formatted=oldBody.replace("DECLARE actor uuid;BEGIN","declare actor uuid;\nBEGIN").replaceAll("\n ","\r\n     ")+";";
  await probe.exec(`CREATE OR REPLACE FUNCTION app_private.billing_admin() RETURNS uuid LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp SET row_security=on AS $formatted$${formatted}$formatted$;
   CREATE ROLE test_harness SUPERUSER;SET SESSION AUTHORIZATION test_harness;
   ALTER ROLE postgres RENAME TO supabase_admin;
   CREATE ROLE postgres NOLOGIN CREATEROLE BYPASSRLS;
   GRANT contratpro_billing_writer TO postgres WITH ADMIN TRUE,INHERIT FALSE,SET FALSE GRANTED BY supabase_admin;
   ALTER DATABASE postgres OWNER TO postgres;
   ALTER SCHEMA auth OWNER TO postgres;ALTER SCHEMA app_private OWNER TO postgres;ALTER SCHEMA identity OWNER TO postgres;ALTER SCHEMA tenancy OWNER TO postgres;ALTER SCHEMA platform OWNER TO postgres;ALTER SCHEMA supabase_migrations OWNER TO postgres;
   ALTER TABLE auth.users OWNER TO postgres;ALTER TABLE auth.sessions OWNER TO postgres;ALTER TABLE identity.supabase_users OWNER TO postgres;ALTER TABLE tenancy.memberships OWNER TO postgres;ALTER TABLE tenancy.agencies OWNER TO postgres;ALTER TABLE platform.admin_identities OWNER TO postgres;ALTER TABLE app_private.billing_admin_subjects OWNER TO postgres;ALTER TABLE supabase_migrations.schema_migrations OWNER TO postgres;
   SET SESSION AUTHORIZATION postgres;`);
  if(ownEdge)await probe.exec("GRANT contratpro_billing_writer TO postgres WITH ADMIN FALSE,INHERIT FALSE,SET FALSE GRANTED BY postgres;");
  const preflight=await readFile(new URL("../../../../supabase/verification/platform-email-preflight.sql",import.meta.url),"utf8");
  const result=(await probe.exec(preflight)).find(r=>r.fields.some(f=>f.name==="platform_email_preflight"))!;
  const report=(result.rows[0] as {platform_email_preflight:Record<string,unknown>}).platform_email_preflight;
  expect(report).toMatchObject({billing_admin_source_matches:false,restorable_admin_edge:false,billing_admin_reviewed_tokens_match:true,billing_admin_contract_matches:true,existing_reviewed_admin_authority:true,postgres_managed_role_matches:true});
  expect(report.billing_writer_memberships).toEqual(expect.arrayContaining([{grantor:"supabase_admin",admin:true,inherit:false,set:false}]));
  expect(report.billing_writer_memberships).toHaveLength(ownEdge?2:1);
  const before=(await probe.query("SELECT * FROM pg_auth_members ORDER BY roleid,member,grantor")).rows;
  const core=sql.split("-- BEGIN EMAIL POLICY CORE")[1]!.split("-- END EMAIL POLICY CORE")[0]!;
  await probe.exec(`BEGIN;${core}COMMIT;`);
  expect((await probe.query("SELECT * FROM pg_auth_members ORDER BY roleid,member,grantor")).rows).toEqual(before);
  expect((await probe.query("SELECT proowner::regrole::text AS owner FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure")).rows[0]).toEqual({owner:"contratpro_billing_writer"});
 }finally{await probe.close();}
},30000);
