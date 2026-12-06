import assert from 'node:assert/strict';import {randomUUID,createHmac} from 'node:crypto';
import {login,verifyTotp,rpc} from './auth.mjs';
import {readonly,sessionGuards,targetSnapshot,adminAuthority,requireIndependent} from './database.mjs';
import {assertClaims} from './policy.mjs';
import {catalogPacket,trialPacket,signerPacket,syntheticOrFutureBundle,sealPrivateBundle,gatewaySteps,provisionWithBoundClient} from '../stage-e-operational-v1/operations.mjs';
const same=(a,b)=>{if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>same(v,b[i]));if(a&&typeof a==='object')return b&&typeof b==='object'&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>same(a[k],b[k]));return a===b;};
export async function execute(action,d){
 const {bindings:b,campaign,ask,makeDb,makeAuth,record,writePrivate,readSource,entropy}=d;let c;const sessions=[];let target,admin,founder;
 const closeDb=async()=>{if(c){const x=c;c=null;await x.end();}};
 const auth=async kind=>{const entry={client:makeAuth()};sessions.push(entry);const s=await login(entry.client,ask,kind,b);Object.assign(entry,s);return entry;};
 try{
  await record('input-and-sql-connect');const password=await ask('dbPassword');c=await makeDb(password);
  const assessment=await readonly(c,async()=>{
   target=await targetSnapshot(c,b.agencyName);
   const count=await c.query("SELECT count(*)::integer AS count FROM app_private.billing_admin_subjects s JOIN platform.admin_identities a ON a.id=s.admin_id AND a.state='active'");
   return {activeAdminMappings:count.rows[0].count,ownerTargetResolved:true};
  });await record('authority-count',assessment);
  if(action==='Assess'){return {status:'AUTHORITY_ASSESSED_NO_MUTATION',...assessment,adminAal2Verified:false,requiresBootstrap:assessment.activeAdminMappings===0};}
  await record('admin-login');admin=await auth('admin');
  await readonly(c,()=>requireIndependent(c,admin.subject,target));
  if(action==='EnrollAdminTotp'){
   const factors=await admin.client.auth.mfa.listFactors();if(factors.error||factors.data?.all?.length)throw Error('E_MFA_FACTOR_ALREADY_PRESENT_STOP');
   await record('mfa-enroll-started');const result=await admin.client.auth.mfa.enroll({factorType:'totp',friendlyName:'ContratPro independent platform acceptance'});if(result.error||!result.data?.totp?.qr_code)throw Error('E_MFA_ENROLL_STOP');
   const image=Buffer.from(result.data.totp.qr_code,'utf8').toString('base64');
   await writePrivate('mfa-enrollment.html',Buffer.from(`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:"><title>Private ContratPro TOTP</title><p>Private owner only. Do not share, screenshot or upload.</p><img alt="Private TOTP enrollment" src="data:image/svg+xml;base64,${image}">`));
   d.notice('Open mfa-enrollment.html privately; scan it locally. Never send the QR to chat.');
   const code=await ask('adminOtp');assert.match(code,/^\d{6}$/);
   const verified=await admin.client.auth.mfa.challengeAndVerify({factorId:result.data.id,code});if(verified.error)throw Error('E_MFA_ENROLL_VERIFY_STOP_NO_RETRY');
   const claims=await admin.client.auth.getClaims();if(claims.error)throw Error('E_MFA_AAL2_NOT_ESTABLISHED');assertClaims(claims.data.claims,{id:admin.subject},b,true);
   await record('mfa-enrollment-verified',{factorId:result.data.id});return {status:'INDEPENDENT_TOTP_VERIFIED_NO_PLATFORM_MAPPING_CREATED'};
  }
  await verifyTotp(admin,ask,b);await record('admin-aal2-verified');
  const mapped=await readonly(c,()=>adminAuthority(c,admin.subject));
  if(action==='BootstrapAdmin'){
   if(mapped)return {status:'EXISTING_PLATFORM_MAPPING_VERIFIED_NO_CHANGE'};
   if(assessment.activeAdminMappings!==0)throw Error('E_EXISTING_ADMIN_REQUIRES_OWNER_SELECTION');
   let commitAttempted=false;await record('platform-bootstrap-started');await c.query('BEGIN');try{await sessionGuards(c);
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended('contratpro-e-platform-bootstrap',0))");
    const current=await c.query("SELECT count(*)::integer AS count FROM app_private.billing_admin_subjects s JOIN platform.admin_identities a ON a.id=s.admin_id AND a.state='active'");assert.equal(current.rows[0].count,0);
    await requireIndependent(c,admin.subject,target);
    const conflict=await c.query('SELECT count(*)::integer AS count FROM app_private.billing_admin_subjects WHERE subject=$1::uuid',[admin.subject]);assert.equal(conflict.rows[0].count,0);
    const id=randomUUID();await c.query("WITH n AS (INSERT INTO platform.admin_identities(id,state) VALUES($1::uuid,'active') RETURNING id) INSERT INTO app_private.billing_admin_subjects(subject,admin_id) SELECT $2::uuid,id FROM n",[id,admin.subject]);
    assert.equal(await adminAuthority(c,admin.subject),true);await record('platform-bootstrap-commit-pending');commitAttempted=true;await c.query('COMMIT');await record('platform-bootstrap-committed');
   }catch(e){await c.query('ROLLBACK').catch(()=>{});e.commitOutcome=commitAttempted?'UNKNOWN':'NOT_ATTEMPTED';throw e;}
   assert.equal(await readonly(c,()=>adminAuthority(c,admin.subject)),true);return {status:'INDEPENDENT_AAL2_PLATFORM_MAPPING_POSTCHECK_PASSED'};
  }
  assert.equal(action,'Run');if(!mapped)throw Error('E_PLATFORM_MAPPING_REQUIRED_BEFORE_KEYS_OR_WRITES');
  await record('founder-login');founder=await auth('founder');assert.equal(founder.subject,target.subject);assert.notEqual(founder.subject,admin.subject);
  const plan=await readonly(c,async()=>{
   await record('preflight-history');
   const history=await c.query('SELECT version FROM supabase_migrations.schema_migrations ORDER BY version LIMIT 30');
   assert.deepEqual(history.rows.map(r=>r.version),Array.from({length:29},(_,i)=>String(i).padStart(4,'0')));
   await record('preflight-ciphertext');
   const preserved=await c.query('SELECT NOT EXISTS(SELECT FROM app_private.delivery_payloads) AND NOT EXISTS(SELECT FROM app_private.sheets_connections WHERE envelope IS NOT NULL) AS no_old_ciphertext');assert.equal(preserved.rows[0].no_old_ciphertext,true);
   await record('preflight-subscription-and-owner');const sub=await c.query('SELECT count(*)::integer AS count FROM app_private.billing_subscriptions WHERE agency_id=$1::uuid',[target.agency_id]);assert.equal(sub.rows[0].count,0);
   const membership=await c.query('SELECT count(*)::integer AS count FROM tenancy.membership_roles WHERE agency_id=$1::uuid AND membership_id=$2::uuid',[target.agency_id,target.membership_id]);assert.equal(membership.rows[0].count,1);
   const guard=await c.query(`SELECT
    (SELECT count(*) FROM tenancy.memberships WHERE agency_id=$1::uuid)=1
    AND EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id
     JOIN tenancy.role_permissions p ON p.agency_id=r.agency_id AND p.role_id=r.id AND p.permission_key='agency.manage'
     WHERE mr.agency_id=$1::uuid AND mr.membership_id=$2::uuid AND r.key='owner')
    AND NOT EXISTS(SELECT FROM tenancy.roles WHERE id='e1000000-0000-4000-8000-000000000001'::uuid OR (agency_id=$1::uuid AND key='dev_acceptance_operator_v1'))
    AND (SELECT count(*) FROM tenancy.permissions WHERE key=ANY(ARRAY['billing.view','billing.manage','contracts.deliver','sheets.view','sheets.manage']))=5
    AS ok`,[target.agency_id,target.membership_id]);assert.equal(guard.rows[0].ok,true);
   for(const g of d.gateways){await record('preflight-empty-gateway',{gateway:g.id});const r=await c.query(`SELECT count(*)::integer AS count FROM ${g.table}`);assert.equal(r.rows[0].count,0);}
   await record('preflight-catalogue');
   const r=await c.query('SELECT id,plan_key,version,name,description_fr,description_ar,interval,amount_minor::text,currency,trial_days,features,limits,archived FROM app_private.billing_plans WHERE plan_key=$1 AND version=$2',[campaign.technicalPlan.plan_key,1]);
   if(r.rows.length){assert.equal(r.rows.length,1);const {id,archived,...p}=r.rows[0];assert.equal(archived,false);assert.ok(same(campaign.technicalPlan,p));return {id,existing:true};}
   return {id:randomUUID(),existing:false};
  });await record('complete-preflight-passed');
  const pass=await ask('vaultPassphrase'),confirm=await ask('vaultConfirm');assert.equal(pass,confirm);assert.ok(pass.length>=24);
  for(const session of [admin,founder]){const x=await session.client.auth.getClaims();if(x.error)throw Error('E_AUTH_REVALIDATION');assertClaims(x.data.claims,{id:session.subject},b,session===admin);}
  const keys=syntheticOrFutureBundle(entropy),sealed=sealPrivateBundle(keys,pass,b.evidenceSha256);
  await writePrivate('gateway-vault.enc',sealed);await record('encrypted-vault-durable',{planId:plan.id});
  await c.query("SELECT set_config('contratpro_operator.confirmation',$1,false)",['E-APPROVED-ADDITIVE-TEST-AGENCY-ROLE-ONLY']);
  await record('founder-role-started');await c.query(await readSource('../stage-e-operational-v1/founder-role-bootstrap.proposal.sql'));await record('founder-role-batch-returned');
  await closeDb();await record('gateways-started');const gc=await makeDb(password);await provisionWithBoundClient(gc,gatewaySteps(d.gateways,keys),{authorized:true,projectRef:b.projectRef,exactRouteAndCaVerified:true,privateCaptureVerified:true});await record('gateways-committed-and-matched');
  c=await makeDb(password);target=await readonly(c,()=>targetSnapshot(c,b.agencyName));
  if(!plan.existing){const requestId=randomUUID();await record('catalog-started',{requestId,planId:plan.id});const packet=catalogPacket(campaign,{planId:plan.id,requestId,verifiedAdminAal2:true});await rpc(admin.client,packet.rpc,packet.args);await record('catalog-rpc-returned');}
  const trialRequest=randomUUID();await record('trial-started',{requestId:trialRequest,planId:plan.id});const trial=trialPacket(campaign,{agencyId:target.agency_id,verifiedAgencyId:target.agency_id,planId:plan.id,requestId:trialRequest,billingManage:true});await rpc(founder.client,trial.rpc,trial.args);await record('trial-rpc-returned');
  const signing=signerPacket({agencyId:target.agency_id,verifiedAgencyId:target.agency_id,membershipId:target.membership_id,requestId:randomUUID(),revision:target.revision});const payload=JSON.stringify(signing.payload),mac=createHmac('sha256',Buffer.from(keys.a1,'hex')).update(payload).digest('hex');
  await record('signer-started',{requestId:signing.payload.input.requestId});await rpc(founder.client,'contratpro_a1',{p_payload:payload,p_mac:mac});await record('signer-rpc-returned');
  const checks=await c.query(await readSource('../stage-e-operational-v1/post-setup.readonly.sql'));
  const values=(Array.isArray(checks)?checks:[checks]).flatMap(x=>x.rows??[]).find(x=>x.post_setup)?.post_setup;assert.ok(values);
  for(const key of ['binding_matches','owner_preserved','manage_preserved','expected_explicit_permissions_present','technical_plan_matches','trial_active','trial_duration_matches','finite_limits_match','features_match','explicit_sign_permission'])assert.equal(values[key],true,key);
  for(const key of ['active_agency_count','active_creator_membership_count','subscription_count','enabled_founder_signer_count'])assert.equal(values[key],1,key);
  assert.ok(values.gateways.length===7&&values.gateways.every(g=>g.present===true));await record('independent-postcheck-passed');
  const variables={};for(const g of d.gateways)if(g.variable)variables[g.variable]=keys[g.id];
  for(const [suffix,key] of [['DELIVERY_ENCRYPTION_KEY','deliveryEncryption'],['DELIVERY_DERIVATION_KEY','deliveryDerivation'],['SHEETS_ENCRYPTION_KEY','sheetsEncryption'],['MAINTENANCE_ACCESS_SECRET','maintenanceBearer']])variables['CONTRATPRO_'+suffix]=keys[key];
  await writePrivate('runtime.env',Object.entries(variables).map(([k,v])=>k+'='+v).join('\n')+'\n');await record('private-runtime-staged-not-loaded',{variables:10});
  return {status:'TEST_AGENCY_PROVISIONING_POSTCHECK_PASSED',keysMatched:7,ownerPreserved:true,trialDays:14,signerDesignated:true,activeFlagsChanged:false,serverRestarted:false};
 }finally{
  let closeFailed=false;try{await closeDb();}catch{closeFailed=true;await record('sql-connection-close-unconfirmed');}
  for(const session of sessions){try{const x=await session.client.auth.signOut({scope:'local'});await record('private-session-disposed',{ok:!x.error});}catch{await record('private-session-disposal-unconfirmed');}}
  if(closeFailed)throw Error('E_SQL_CONNECTION_CLOSE_UNCONFIRMED_NO_RETRY');
 }
}
