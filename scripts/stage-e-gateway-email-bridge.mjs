// Current authorization adapter only: no CLI, credentials, OTP send, key generation or provisioning on import.
// Preserves the immutable V2/Hybrid packages. The private caller must supply its OWN SDK session.
import assert from 'node:assert/strict';
import {assertClaims} from './stage-e-provision-v2/policy.mjs';
import {readonly,targetSnapshot} from './stage-e-provision-v2/database.mjs';
import {founderRole,noTrial} from './stage-e-hybrid-v1/database.mjs';
const projectUrl='https://gllsiklbvqpxzucvkehw.supabase.co';
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
export const currentHistory=Object.freeze([
 '20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600',
 '20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300',
 '20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000',
 '20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700',
 '20261127002800','20261201002900','20261202003000',
]);

/** Fresh read-only prerequisites for the PRIVATE initial-key caller, not a history repair or key rotation. */
export async function currentGatewayBaseline(db,bindings){
 try{
  assert.equal(bindings.projectRef,'gllsiklbvqpxzucvkehw');assert.equal(bindings.projectUrl,projectUrl);
  assert.equal(bindings.agencyName,'ContratPro E2 TEST 01');
  return await readonly(db,async()=>{
   const history=await db.query('SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version LIMIT 32');
   assert.deepEqual(history.rows.map(x=>x.version),currentHistory);
   // Catch the demonstrated managed bridge failure before any password login or OTP request.
   const authority=await db.query("SELECT NOT has_schema_privilege('contratpro_billing_writer','auth','USAGE') AND has_function_privilege('contratpro_billing_writer','app_private.provisioning_subject()','EXECUTE') AND EXISTS(SELECT FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure AND proowner='contratpro_billing_writer'::regrole AND NOT prosecdef AND strpos(prosrc,'app_private.provisioning_subject()')>0 AND strpos(prosrc,'app_private.platform_email_authorized()')>0 AND strpos(prosrc,'auth.uid()')=0 AND strpos(prosrc,'auth.jwt()')=0) AS catalogue_authority_ready");
   assert.equal(authority.rows[0]?.catalogue_authority_ready,true);
   const target=await targetSnapshot(db,bindings.agencyName);
   await founderRole(db,target);await noTrial(db,target);
   for(const table of ['a1_gateway_key','document_renderer_key','signing_gateway_key','delivery_gateway_key','sheets_gateway_key','billing_gateway_key','maintenance_key']){
    // The identifier is a fixed source allowlist, never an operator/client parameter.
    const configured=await db.query(`SELECT count(*)::integer AS configured FROM app_private.${table}`);
    assert.equal(configured.rows[0]?.configured,0);
   }
   const encrypted=await db.query('SELECT NOT EXISTS(SELECT FROM app_private.delivery_payloads) AND NOT EXISTS(SELECT FROM app_private.sheets_connections WHERE envelope IS NOT NULL) AS no_old_ciphertext');
   assert.equal(encrypted.rows[0]?.no_old_ciphertext,true);return target;
  });
 }catch{throw Error('E_GATEWAY_CURRENT_BASELINE_REQUIRED');}
}

/** Read gate for a private gateway operation. Never accepts an AAL boolean or a decoded-but-unverified JWT. */
export async function authorizeGatewayAdmin(client,db,bindings,target,now=Date.now()){
 try{
  assert.equal(bindings.projectUrl,projectUrl);
  const userResult=await client.auth.getUser(),claimsResult=await client.auth.getClaims();
  assert.ok(!userResult.error&&!claimsResult.error);
  const user=userResult.data?.user,claims=claimsResult.data?.claims;
  assert.ok(user&&claims&&uuid(target?.subject));
  const subject=assertClaims(claims,user,bindings); // Official SDK getClaims validates the signature.
  assert.ok(Number.isSafeInteger(claims.exp)&&claims.exp*1000>now+120000);
  assert.ok(uuid(claims.session_id)&&['aal1','aal2'].includes(claims.aal));
  assert.ok(typeof user.email==='string'&&user.email_confirmed_at);
  assert.notEqual(subject,target.subject);
  const proof=await client.rpc('contratpro_platform_email_status');
  assert.ok(!proof.error&&proof.data?.verified===true&&proof.data?.platformReady===true);
  assert.ok(Number.isSafeInteger(proof.data.expiresAt)&&proof.data.expiresAt>now);
  // Recheck same JWT subject/session in the actual DB immediately before sensitive work.
  // Eligibility retains no active agency membership/founder, current email and account state.
  const current=await db.query(`SELECT EXISTS(
   SELECT FROM app_private.billing_admin_subjects m
   JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active'
   JOIN app_private.platform_email_sessions p ON p.subject=m.subject AND p.final_session=$2::uuid
   JOIN auth.sessions s ON s.id=p.final_session AND s.user_id=p.subject
   JOIN auth.users u ON u.id=p.subject
   WHERE m.subject=$1::uuid AND app_private.platform_email_eligible(m.subject)
   AND p.state='verified' AND p.proof_expires_at>clock_timestamp()
   AND (s.not_after IS NULL OR s.not_after>clock_timestamp())
   AND p.email_binding=encode(sha256(convert_to(lower(u.email),'UTF8')),'hex')
  ) AS proof_matches`,[subject,claims.session_id]);
  assert.equal(current.rows.length,1);assert.equal(current.rows[0].proof_matches,true);
  return {subject,session:claims.session_id,expiresAt:proof.data.expiresAt}; // Private binding, never a public log.
 }catch{throw Error('E_GATEWAY_EMAIL_AUTHORIZATION_REQUIRED');}
}

/** Optional read-gate SDK client transport. Explicitly cannot send/verify OTP or write user/provider data. */
export function gatewayReadFetch(bindings,fetchImpl){
 assert.equal(bindings.projectUrl,projectUrl);
 assert.ok(Number.isSafeInteger(bindings.maxSupabaseRequests)&&bindings.maxSupabaseRequests>0&&bindings.maxSupabaseRequests<=30);
 assert.ok(Number.isSafeInteger(bindings.requestTimeoutMs)&&bindings.requestTimeoutMs>0&&bindings.requestTimeoutMs<=7000);
 assert.equal(typeof fetchImpl,'function');let requests=0;
 return async(input,init)=>{
  let url;
  try{url=new URL(typeof input==='string'||input instanceof URL?input:input.url);}catch{throw Error('E_GATEWAY_AUTH_ENDPOINT_OR_BUDGET');}
  const method=String(init?.method??(typeof input==='object'&&input!==null&&'method' in input?input.method:'GET')).toUpperCase();
  const read=method==='GET'&&['/auth/v1/user','/auth/v1/.well-known/jwks.json'].includes(url.pathname);
  const status=method==='POST'&&url.pathname==='/rest/v1/rpc/contratpro_platform_email_status';
  if(url.origin!==projectUrl||url.username||url.password||url.search||url.hash||(!read&&!status)||++requests>bindings.maxSupabaseRequests)
   throw Error('E_GATEWAY_AUTH_ENDPOINT_OR_BUDGET');
  const original=init?.signal??(typeof input==='object'&&input!==null&&'signal' in input?input.signal:undefined);
  const timeout=AbortSignal.timeout(bindings.requestTimeoutMs);
  return fetchImpl(input,{...init,method,redirect:'error',signal:original?AbortSignal.any([original,timeout]):timeout});
 };
}
