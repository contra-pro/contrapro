import assert from 'node:assert/strict';
import {randomUUID,createHash,createHmac} from 'node:crypto';
import {login,verifyTotp,rpc} from '../stage-e-provision-v2/auth.mjs';
import {trialPacket,signerPacket,syntheticOrFutureBundle,sealPrivateBundle,openPrivateBundle,gatewaySteps,provisionWithBoundClient} from '../stage-e-operational-v1/operations.mjs';
import {catalogPacket,assertClaims,assertReadiness} from './policy.mjs';
import {readonly,baseline,founderRole,planState,noTrial,activeTrial,signerState,matchKeys,postScope,adminAuthority,requireIndependent} from './database.mjs';
const digest=x=>createHash('sha256').update(x).digest('hex');
export const targetBinding=(b,t)=>digest([b.projectRef,t.agency_id,t.membership_id,t.subject,t.user_id].join('|'));
export const adminBinding=(b,s)=>digest(b.projectRef+'|'+s);
export async function execute(action,d){
 assert.ok(['Catalog','Gateways','Trial','Signer'].includes(action));
 const {bindings:b,campaign,ask,record,gateways}=d;
 let c=null,phase='offline-prerequisites',outcome='NOT_ATTEMPTED',primary,answer,keys=null;const sessions=[];
 const checkpoint=async(name,meta={})=>{phase=name;await record(name,meta);};
 const closeDb=async()=>{if(c){const x=c;c=null;await x.end();}};
 const revalidate=async s=>{const u=await s.client.auth.getUser(),x=await s.client.auth.getClaims();if(u.error||x.error)throw Error('E_AUTH_REVALIDATION');assert.equal(assertClaims(x.data.claims,u.data.user,b,s===sessions[0]),s.subject);};
 const authenticate=async kind=>{const s={client:d.makeAuth()};sessions.push(s);Object.assign(s,await login(s.client,ask,kind,b));return s;};
 const mutate=async(client,name,args)=>{await checkpoint('rpc-mutation-pending',{rpc:name,requestId:args.p_input?.requestId??JSON.parse(args.p_payload).input.requestId});outcome='UNKNOWN';await rpc(client,name,args);outcome='ACKNOWLEDGED';await checkpoint('rpc-mutation-acknowledged',{rpc:name});};
 try{
  if(action==='Trial')assertReadiness(d.readiness,d.profileSha256);
  await checkpoint('sql-preconditions');const password=await ask('dbPassword');c=await d.makeDb(password);
  const target=await readonly(c,()=>baseline(c,b));
  await checkpoint('admin-login');const admin=await authenticate('admin');
  await readonly(c,()=>requireIndependent(c,admin.subject,target));await verifyTotp(admin,ask,b);
  await checkpoint('admin-aal2-verified');assert.equal(await readonly(c,()=>adminAuthority(c,admin.subject)),true,'E_PLATFORM_MAPPING_REQUIRED');
  const binding=targetBinding(b,target),authority=adminBinding(b,admin.subject);
  await checkpoint('private-target-bound',{targetBinding:binding,adminBinding:authority});
  if(action==='Catalog'){
   await readonly(c,()=>noTrial(c,target));const plan=await readonly(c,()=>planState(c,campaign));
   if(!plan){
    const packet=catalogPacket(campaign,{planId:randomUUID(),requestId:randomUUID(),reason:'Campagne technique ContratPro, sans paiement ni attribution',verifiedAdminAal2:true});
    await revalidate(admin);await mutate(admin.client,packet.rpc,packet.args);
    const after=await readonly(c,()=>planState(c,campaign));assert.equal(after?.id,packet.args.p_input.plan.id);
   }
   await readonly(c,()=>noTrial(c,target));answer={status:plan?'CATALOG_EXACT_EXISTING_NO_TRIAL':'CATALOG_CREATED_NO_TRIAL',trialStarted:false};
  }else{
   await readonly(c,()=>founderRole(c,target));
   if(action==='Gateways'){
    await readonly(c,async()=>{
     await noTrial(c,target);
     const old=await c.query('SELECT NOT EXISTS(SELECT FROM app_private.delivery_payloads) AND NOT EXISTS(SELECT FROM app_private.sheets_connections WHERE envelope IS NOT NULL) AS no_old_ciphertext');assert.equal(old.rows[0]?.no_old_ciphertext,true);
     for(const g of gateways){const r=await c.query(`SELECT count(*)::integer AS count FROM ${g.table}`);assert.equal(r.rows[0]?.count,0,'E_GATEWAYS_INITIAL_ONLY_NO_ROTATION');}
    });
    const pass=await ask('vaultPassphrase'),confirmation=await ask('vaultConfirm');assert.equal(pass,confirmation);assert.ok(pass.length>=24);
    await revalidate(admin);await checkpoint('key-generation-authorized');keys=syntheticOrFutureBundle(d.entropy);
    const sealed=sealPrivateBundle(keys,pass,b.evidenceSha256);await d.writePrivate('gateway-vault.enc',sealed);sealed.fill(0);
    await checkpoint('encrypted-vault-durable');await closeDb();
    await checkpoint('gateway-transaction-pending');outcome='UNKNOWN';
    await provisionWithBoundClient(await d.makeDb(password),gatewaySteps(gateways,keys),{authorized:true,projectRef:b.projectRef,exactRouteAndCaVerified:true,privateCaptureVerified:true});
    outcome='ACKNOWLEDGED';await checkpoint('gateway-transaction-acknowledged');
    c=await d.makeDb(password);await postScope(c,b,target);await readonly(c,async()=>{await matchKeys(c,gateways,keys,gatewaySteps);await noTrial(c,target);});
    const variables={};for(const g of gateways)if(g.variable)variables[g.variable]=keys[g.id];
    for(const [suffix,key] of [['DELIVERY_ENCRYPTION_KEY','deliveryEncryption'],['DELIVERY_DERIVATION_KEY','deliveryDerivation'],['SHEETS_ENCRYPTION_KEY','sheetsEncryption'],['MAINTENANCE_ACCESS_SECRET','maintenanceBearer']])variables['CONTRATPRO_'+suffix]=keys[key];
    await d.writePrivate('runtime.env',Object.entries(variables).map(([k,v])=>k+'='+v).join('\n')+'\n');
    answer={status:'GATEWAYS_MATCHED_RUNTIME_STAGED_NOT_LOADED',keysMatched:7,trialStarted:false};
   }else{
    await checkpoint('gateway-source-validated');const source=await d.loadGatewaySource();assert.equal(source.targetBinding,binding);assert.equal(source.adminBinding,authority);
    keys=openPrivateBundle(source.vault,await ask('vaultPassphrase'),b.evidenceSha256);
    await readonly(c,()=>matchKeys(c,gateways,keys,gatewaySteps));
    await checkpoint('founder-login');const founder=await authenticate('founder');assert.equal(founder.subject,target.subject);assert.notEqual(founder.subject,admin.subject);
    const plan=await readonly(c,()=>planState(c,campaign));assert.ok(plan,'E_CATALOG_REQUIRED');
    await revalidate(admin);await revalidate(founder);
    if(action==='Trial'){
     await readonly(c,()=>noTrial(c,target));
     const p=trialPacket(campaign,{agencyId:target.agency_id,verifiedAgencyId:target.agency_id,planId:plan.id,requestId:randomUUID(),billingManage:true});
     await mutate(founder.client,p.rpc,p.args);await readonly(c,()=>activeTrial(c,target,plan.id));
     answer={status:'ONE_TECHNICAL_TRIAL_POSTCHECK_PASSED',trialDays:14,signerDesignated:false};
    }else{
     await readonly(c,()=>activeTrial(c,target,plan.id));const before=await readonly(c,()=>signerState(c,target));
     assert.equal(Number(before.enabled_signers),0,'E_EXISTING_SIGNER_STOP_NO_REPLAY');assert.equal(before.founder_signer,false);assert.equal(before.explicit_sign,false);
     const latest=await postScope(c,b,target);
     const p=signerPacket({agencyId:latest.agency_id,verifiedAgencyId:target.agency_id,membershipId:latest.membership_id,revision:latest.revision,requestId:randomUUID()});
     const payload=JSON.stringify(p.payload),mac=createHmac('sha256',Buffer.from(keys.a1,'hex')).update(payload).digest('hex');
     await mutate(founder.client,'contratpro_a1',{p_payload:payload,p_mac:mac});
     const after=await readonly(c,()=>signerState(c,target));assert.equal(Number(after.enabled_signers),1);assert.equal(after.founder_signer,true);assert.equal(after.explicit_sign,true);
     answer={status:'FOUNDER_SIGNER_POSTCHECK_PASSED',signerDesignated:true};
    }
    await postScope(c,b,target);
   }
  }
  answer={...answer,targetBinding:binding,adminBinding:authority,activeFlagsChanged:false,serverRestarted:false};
  await checkpoint('stage-postcheck-passed');
 }catch(e){primary=e;primary.phase=phase;primary.commitOutcome=outcome;}
 finally{
  try{await closeDb();await record('sql-connection-disposed',{ok:true});}catch{primary??=Object.assign(Error('E_SQL_CLOSE_UNCONFIRMED'),{phase,commitOutcome:outcome});}
  for(const s of sessions){try{const r=await s.client.auth.signOut({scope:'local'});await record('private-session-disposed',{ok:!r.error});if(r.error)throw Error('E_AUTH_CLOSE_UNCONFIRMED');}catch{primary??=Object.assign(Error('E_AUTH_CLOSE_UNCONFIRMED'),{phase,commitOutcome:outcome});}}
  if(keys)for(const k of Object.keys(keys))keys[k]=null;
 }
 if(primary)throw primary;return answer;
}
