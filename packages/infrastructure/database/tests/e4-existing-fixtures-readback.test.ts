import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
const source=readFileSync(new URL('../../../../supabase/verification/stage-e-e4-existing-fixtures.readonly.sql',import.meta.url),'utf8');
it('qualifies the preservation readback against synthetic SQL rows, all states and duplicate scopes',async()=>{
 const db=new PGlite();try{
 await db.exec(`CREATE SCHEMA tenancy; CREATE TABLE tenancy.agencies(id integer,name text,state text); CREATE TABLE tenancy.clients(id integer,agency_id integer,state text);
 CREATE TABLE tenancy.vehicles(id integer,agency_id integer,registration_key text,state text,version integer,mileage integer,make text,model text,model_year integer,category text,fuel_type text,transmission text,rental_status text);
 INSERT INTO tenancy.agencies VALUES(1,'ContratPro E2 TEST 01','active'),(2,'fhjklm','active');
 INSERT INTO tenancy.clients VALUES(1,1,'active'),(2,1,'archived'),(3,2,'active');
 INSERT INTO tenancy.vehicles VALUES(1,1,'E3-VEH-A04','active',2,31010,'renault','clio',2021,'economy','diesel','manual','available');`);
 const read=async()=>{const result=await db.exec(source);return result.find(r=>r.rows[0]?.e4_existing_fixtures)?.rows[0]?.e4_existing_fixtures as {scope_verified:boolean;a04_final_e3_matches:boolean;agencies:{alias:string;clients_all_states:number;clients_sha256:string}[]};};
 const first=await read();expect(first.scope_verified).toBe(true);expect(first.a04_final_e3_matches).toBe(true);expect(first.agencies[0]?.clients_all_states).toBe(2);
 expect(await read()).toEqual(first);
 await db.exec("UPDATE tenancy.clients SET state='active' WHERE id=2");expect((await read()).agencies[0]?.clients_sha256).not.toBe(first.agencies[0]?.clients_sha256);
 await db.exec("UPDATE tenancy.vehicles SET state='archived' WHERE id=1");expect((await read()).a04_final_e3_matches).toBe(false);
 await db.exec("INSERT INTO tenancy.agencies VALUES(3,'ContratPro E2 TEST 01','archived')");expect((await read()).scope_verified).toBe(false);
 }finally{await db.close();}
},30000);
