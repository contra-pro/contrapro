import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
export async function connect(bindings,password,Client){
 const ca=await readFile(bindings.caFile);assert.equal(createHash('sha256').update(ca).digest('hex'),bindings.caSha256);
 const client=new Client({host:bindings.host,port:bindings.port,database:bindings.database,user:bindings.user,password,ssl:{ca:ca.toString('utf8'),rejectUnauthorized:true,servername:bindings.host},connectionTimeoutMillis:bindings.connectionTimeoutMs,query_timeout:bindings.queryTimeoutMs,application_name:'contratpro-e-provision-v2'});
 client.on('error',()=>{});try{await client.connect();return client;}catch{await client.end().catch(()=>{});throw Error('E_SQL_CONNECT_STOP_NO_RETRY');}
}
export async function sessionGuards(c){
 for(const text of ["SET LOCAL statement_timeout='5s'","SET LOCAL lock_timeout='1s'","SET LOCAL idle_in_transaction_session_timeout='30s'"])await c.query(text);
 for(const setting of ['log_parameter_max_length','log_parameter_max_length_on_error']){const x=await c.query(`SELECT current_setting('${setting}') AS value`);if(x.rows[0]?.value!=='0')await c.query(`SET LOCAL ${setting}=0`);}
 const r=await c.query("SELECT current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('server_version_num')='170011' AND current_setting('log_parameter_max_length')='0' AND current_setting('log_parameter_max_length_on_error')='0' AS ok");assert.equal(r.rows[0]?.ok,true);
}
export async function targetSnapshot(c,agencyName){
 const rows=await c.query(`SELECT a.id AS agency_id,a.created_by_user_id AS user_id,m.id AS membership_id,l.supabase_user_id AS subject,
  COALESCE((SELECT revision FROM app_private.a1_member_versions WHERE agency_id=a.id AND membership_id=m.id),0) AS revision
 FROM tenancy.agencies a JOIN tenancy.memberships m ON m.agency_id=a.id AND m.user_id=a.created_by_user_id AND m.state='active'
 JOIN identity.supabase_users l ON l.user_id=m.user_id JOIN identity.users u ON u.id=m.user_id AND u.state='active'
 WHERE a.name=$1 AND a.state='active' LIMIT 2`,[agencyName]);assert.equal(rows.rows.length,1,'exact synthetic owner target required');return rows.rows[0];
}
export async function adminAuthority(c,subject){
 const r=await c.query("SELECT EXISTS(SELECT FROM app_private.billing_admin_subjects s JOIN platform.admin_identities a ON a.id=s.admin_id AND a.state='active' WHERE s.subject=$1::uuid) AS mapped",[subject]);return r.rows[0]?.mapped===true;
}
export async function requireIndependent(c,subject,target){
 assert.notEqual(subject,target.subject,'platform identity must differ from agency founder');
 const r=await c.query("SELECT count(*)::integer AS memberships FROM identity.supabase_users l JOIN tenancy.memberships m ON m.user_id=l.user_id AND m.state='active' WHERE l.supabase_user_id=$1::uuid",[subject]);assert.equal(r.rows[0]?.memberships,0,'independent account must not hold active agency memberships');
}
export async function readonly(c,fn){await c.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');try{await sessionGuards(c);return await fn();}finally{await c.query('ROLLBACK');}}
