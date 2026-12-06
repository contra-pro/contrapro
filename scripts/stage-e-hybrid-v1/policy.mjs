import assert from 'node:assert/strict';
import {validateCampaign} from '../stage-e-operational-v1/operations.mjs';
export {runtimeConflict,assertPublicConfig,assertClaims,boundedFetch,safeCode} from '../stage-e-provision-v2/policy.mjs';
export const actions=['Check','Prepare','Catalog','Gateways','Trial','Signer'];
export const tokens={Catalog:'E-HYBRID-CATALOG-NO-TRIAL',Gateways:'E-HYBRID-INITIAL-SEVEN-GATEWAYS',Trial:'E-HYBRID-START-ONE-14-DAY-TRIAL',Signer:'E-HYBRID-DESIGNATE-FOUNDER-SIGNER'};
export const resourceChecks=['docxConfinement','fontsFrArLicenses','privateStorageAuthority','httpsCallbacks','emailConfiguration','manualWhatsAppDestination','googleSheetsConfiguration','workerBudgetsAndStop','crossTenantFixtureAuthorization','finalActivationProfile'];
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x);
export function assertCatalogContract(packet){
 try{
  assert.equal(packet.rpc,'contratpro_billing_platform');assert.equal(packet.args.p_action,'catalog');
  const input=packet.args.p_input;assert.deepEqual(Object.keys(input).sort(),['plan','reason','requestId']);
  assert.ok(uuid(input.requestId)&&uuid(input.plan.id));assert.ok(typeof input.reason==='string'&&input.reason.trim().length>=3&&input.reason.length<=500);
  assert.equal(input.plan.plan_key,'contratpro_dev_acceptance_v1');assert.equal(input.plan.version,1);
 }catch{throw Error('E_CATALOG_CONTRACT');}
 return packet;
}
export function catalogPacket(c,{planId,requestId,reason,verifiedAdminAal2}){
 validateCampaign(c);assert.equal(verifiedAdminAal2,true);
 return assertCatalogContract({rpc:'contratpro_billing_platform',args:{p_action:'catalog',p_input:{requestId,reason,plan:{...c.technicalPlan,id:planId}}}});
}
export function assertReadiness(r,profileSha256){
 assert.equal(r.projectRef,'gllsiklbvqpxzucvkehw');assert.equal(r.agencyName,'ContratPro E2 TEST 01');assert.equal(r.resourcesReady,true,'E_RESOURCES_NOT_READY_NO_TRIAL');
 assert.equal(r.profileSha256,profileSha256);assert.match(r.evidenceSha256??'',/^[a-f0-9]{64}$/);
 assert.deepEqual(Object.keys(r.checks).sort(),[...resourceChecks].sort());for(const k of resourceChecks)assert.equal(r.checks[k],true,k);
 return true;
}
