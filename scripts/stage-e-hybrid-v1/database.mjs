import assert from 'node:assert/strict';
import {readonly,targetSnapshot} from '../stage-e-provision-v2/database.mjs';
export {connect,readonly,sessionGuards,targetSnapshot,adminAuthority,requireIndependent} from '../stage-e-provision-v2/database.mjs';
export const planQuery='SELECT id,plan_key,version,name,description_fr,description_ar,interval,amount_minor::text,currency,trial_days,features,limits,archived FROM app_private.billing_plans WHERE plan_key=$1 AND version=$2';
export async function planState(c,campaign){
 const r=await c.query(planQuery,[campaign.technicalPlan.plan_key,1]);assert.ok(r.rows.length<=1);
 if(!r.rows.length)return null;
 const {id,archived,...p}=r.rows[0];assert.equal(archived,false);assert.deepEqual(p,campaign.technicalPlan,'E_CATALOG_DRIFT');return {id};
}
export async function baseline(c,b){
 const h=await c.query('SELECT version FROM supabase_migrations.schema_migrations ORDER BY version LIMIT 30');
 assert.deepEqual(h.rows.map(x=>x.version),Array.from({length:29},(_,i)=>String(i).padStart(4,'0')),'E_HISTORY_DRIFT');
 return targetSnapshot(c,b.agencyName);
}
export async function founderRole(c,t){
 const r=await c.query(`SELECT
 (SELECT count(*) FROM tenancy.memberships WHERE agency_id=$1::uuid)=1
 AND EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id
 JOIN tenancy.role_permissions p ON p.agency_id=r.agency_id AND p.role_id=r.id AND p.permission_key='agency.manage'
 WHERE mr.agency_id=$1::uuid AND mr.membership_id=$2::uuid AND r.key='owner')
 AND (SELECT array_agg(p.permission_key::text ORDER BY p.permission_key) FROM tenancy.roles r JOIN tenancy.role_permissions p ON p.agency_id=r.agency_id AND p.role_id=r.id
 WHERE r.agency_id=$1::uuid AND r.key='dev_acceptance_operator_v1' AND r.id='e1000000-0000-4000-8000-000000000001'::uuid)=ARRAY['billing.manage','billing.view','contracts.deliver','sheets.manage','sheets.view']
 AND EXISTS(SELECT FROM tenancy.membership_roles WHERE agency_id=$1::uuid AND membership_id=$2::uuid AND role_id='e1000000-0000-4000-8000-000000000001'::uuid)
 AND (SELECT count(*) FROM tenancy.membership_roles WHERE agency_id=$1::uuid AND role_id='e1000000-0000-4000-8000-000000000001'::uuid)=1 AS role_ready`,[t.agency_id,t.membership_id]);
 assert.equal(r.rows[0]?.role_ready,true,'E_FOUNDER_ROLE_POSTCHECK_REQUIRED');
}
export async function noTrial(c,t){
 const r=await c.query('SELECT NOT EXISTS(SELECT FROM app_private.billing_subscriptions WHERE agency_id=$1::uuid) AND NOT EXISTS(SELECT FROM app_private.billing_trial_history WHERE agency_id=$1::uuid) AS no_trial',[t.agency_id]);
 assert.equal(r.rows[0]?.no_trial,true,'E_EXISTING_TRIAL_STOP_NO_REPLAY');
}
export async function activeTrial(c,t,planId){
 const r=await c.query(`SELECT (SELECT count(*) FROM app_private.billing_subscriptions WHERE agency_id=$1::uuid)=1
 AND EXISTS(SELECT FROM app_private.billing_subscriptions s JOIN app_private.billing_trial_history h ON h.agency_id=s.agency_id AND h.plan_id=s.plan_id
 WHERE s.agency_id=$1::uuid AND s.plan_id=$2::uuid AND s.state='trialing' AND NOT s.suspended AND s.trial_end>clock_timestamp()
 AND s.trial_end=s.period_end AND s.period_end-s.period_start=interval '14 days') AS trial_ready`,[t.agency_id,planId]);
 assert.equal(r.rows[0]?.trial_ready,true,'E_TRIAL_POSTCHECK_OR_VALIDITY_FAILED');
}
export async function signerState(c,t){
 const r=await c.query(`SELECT
 (SELECT count(*) FROM app_private.agency_signers WHERE agency_id=$1::uuid AND enabled) AS enabled_signers,
 EXISTS(SELECT FROM app_private.agency_signers WHERE agency_id=$1::uuid AND membership_id=$2::uuid AND enabled) AS founder_signer,
 EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.role_permissions p ON p.agency_id=mr.agency_id AND p.role_id=mr.role_id WHERE mr.agency_id=$1::uuid AND mr.membership_id=$2::uuid AND p.permission_key='contracts.sign') AS explicit_sign
 `,[t.agency_id,t.membership_id]);return r.rows[0];
}
export async function matchKeys(c,gateways,keys,steps){
 for(const step of steps(gateways,keys)){const r=await c.query(step.compareText,step.values);assert.equal(r.rows[0]?.matches,true,'E_GATEWAY_CONCORDANCE_FAILED');}
}
export async function postScope(c,b,t){
 return readonly(c,async()=>{const now=await baseline(c,b);for(const key of ['agency_id','membership_id','subject','user_id'])assert.equal(now[key],t[key],'E_TARGET_DRIFT');await founderRole(c,t);return now;});
}
