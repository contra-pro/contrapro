import {readFileSync,existsSync} from "node:fs";
import {createHash,createHmac} from "node:crypto";
import {operationalFixture} from "./e4-operational";
type Database=Parameters<typeof operationalFixture>[0];
export const financialMigration="supabase/migration-candidates/sql-editor-0035-rental-commands/20261209003500_rental_commands.sql";
export async function currentA1Source(db:Database){
  const row=(await db.query<{body:string;definition:string}>("SELECT replace(prosrc,E'\\r\\n',E'\\n') AS body,pg_get_functiondef(oid) AS definition FROM pg_proc WHERE oid='public.contratpro_a1(text,text)'::regprocedure")).rows[0]!;
  const sha=(text:string)=>createHash('sha256').update(text).digest('hex');
  if(sha(row.body)==="b06ae1c432ea85f5b52b71fa53e5967c063338a1b32724bf3e32138b4e26a39a")return;
  if(sha(row.body)!=="4509a0aecb73da2768ec83dd4df8131eb8dc6d818444e1d95d0ff38b8482e3be")throw Error("LOCAL_A1_PREDECESSOR_MISMATCH");
  const patch=readFileSync(new URL("../../../../../supabase/migration-candidates/sql-editor-0031-team-roles-v2/20261205003100_preserve_member_roles.sql",import.meta.url),"utf8");
  let body=row.body;
  for(const match of patch.matchAll(/\$old\$([\s\S]*?)\$old\$,\s*\$new\$([\s\S]*?)\$new\$/g)){
    const before=match[1]!,after=match[2]!;if(body.split(before).length!==2)throw Error("LOCAL_A1_PATCH_ANCHOR_MISMATCH");body=body.replace(before,()=>after);
  }
  if(sha(body)!=="b06ae1c432ea85f5b52b71fa53e5967c063338a1b32724bf3e32138b4e26a39a")throw Error("LOCAL_A1_PATCH_HASH_MISMATCH");
  await db.exec(row.definition.replace(row.body,()=>body));
}
export async function financialFixture(db:Database,activate=true){
  const f=await operationalFixture(db);await currentA1Source(db);
  const path=new URL(`../../../../../${financialMigration}`,import.meta.url);
  if(activate&&existsSync(path)){
    const sql=readFileSync(path,"utf8");await db.exec(`BEGIN; ${sql.split("-- E4.3 IMPLEMENTATION BEGIN\n")[1]!.split("-- E4.3 IMPLEMENTATION END")[0]} COMMIT;`);
  }
  const a1=async(action:string,input:object,sub=f.subject,aid=f.agency)=>{
    const payload=JSON.stringify({agencyId:aid,action,input});
    return f.asUser("SELECT public.contratpro_a1($1,$2) AS value",[payload,createHmac('sha256',Buffer.from('7'.repeat(64),'hex')).update(payload).digest('hex')],sub);
  };
  const read=(r:{id:string})=>a1('rental',{rentalId:r.id});
  const payment=(kind='payment',amountMinor='10000',patch:object={})=>({kind,amountMinor,method:'cash',date:f.dates.today,reference:'Synthetic',reason:'',reverses:null,...patch});
  const pay=async(r:{id:string},p:object,key=f.key())=>{const current=await read(r);return a1('payment',{rentalId:r.id,revision:current.revision,requestId:key,payment:p});};
  const fingerprint=async()=>JSON.stringify([await f.fingerprint(),activate?(await db.query("SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,actor_membership_id,request_id),'[]') AS value FROM app_private.rental_command_receipts x")).rows:[],(await db.query("SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,actor,request_id),'[]') AS value FROM app_private.a1_receipts x")).rows]);
  return {...f,a1,read,payment,pay,fingerprint};
}
