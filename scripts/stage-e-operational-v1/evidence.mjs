// Owner-provided metadata only. No environment, network, credentials or runtime mutation.
import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
export function reviewReadiness(value){
 assert.ok(Array.isArray(value)&&value.length===1&&value[0]?.readiness,'one readiness result required');const r=value[0].readiness;
 assert.equal(r.package,'grouped-readiness-v2');assert.equal(r.status,'READONLY_METADATA_CAPTURED_REVIEW_REQUIRED');
 assert.equal(r.binding?.database_matches,true);assert.equal(r.binding?.principal_matches,true);assert.equal(r.binding?.read_only,'on');assert.equal(r.binding?.isolation,'repeatable read');
 const technical=name=>typeof name==='string'&&/^[a-z_][a-z0-9_.]*$/.test(name);
 const gates=r.gateways.map(g=>{assert.ok(technical(g.gateway)&&typeof g.configured==='boolean');return {gateway:g.gateway,configured:g.configured};});
 assert.equal(gates.length,7);assert.equal(new Set(gates.map(g=>g.gateway)).size,7);
 const rpc=r.rpc_metadata.map(p=>{assert.ok(technical(p.routine));return {routine:p.routine,exists:p.exists,owner:p.owner,authenticated_execute:p.authenticated_execute,anon_execute:p.anon_execute,security_definer:p.security_definer,row_security_on:p.explicit_row_security_on,search_path_set:p.search_path_set};});
 const relations=r.rls_metadata.map(p=>{assert.ok(technical(p.name));return {name:p.name,exists:p.exists,rls:p.rls,force_rls:p.force_rls,owner:p.owner,authenticated_select:p.authenticated_select};});
 return {source:'OWNER_PROVIDED_JSON_NOT_AGENT_REMOTE_COLLECTION',postgres:r.binding.postgres_version_num,
  agency:r.agency_subscription,permissions:r.permissions,gateways:gates,
  quotaRows:r.quotas.length,storedQuotaRows:r.quotas.filter(q=>q.current_usage_row_present===true).length,
  routines:rpc.length,missingRoutines:rpc.filter(p=>p.exists!==true).map(p=>p.routine),
  privateDefinerMetadataConcerns:rpc.filter(p=>p.security_definer===true&&(!p.search_path_set||!p.row_security_on)).map(p=>p.routine),
  runtimeExecute:rpc.map(p=>({routine:p.routine,authenticated:p.authenticated_execute,anon:p.anon_execute})),
  relations:relations.length,missingRelations:relations.filter(p=>p.exists!==true).map(p=>p.name),
  rlsDisabled:relations.filter(p=>p.rls!==true).map(p=>p.name),forceRlsDisabled:relations.filter(p=>p.force_rls!==true).map(p=>p.name),
  executionRoles:r.execution_roles,documentsSignatures:r.documents_signatures,
  jwtRlsAcceptance:'NOT_TESTED',bucketEvidence:'OWNER_V1_COUNT_1_PRIVATE_TRUE_NOT_RECOLLECTED',remoteConnection:false};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{const bytes=await readFile(process.argv[2]);console.log(JSON.stringify({attachmentSha256:createHash('sha256').update(bytes).digest('hex'),...reviewReadiness(JSON.parse(bytes))}));}
 catch{console.error('E_OPERATIONAL_EVIDENCE_INVALID_NO_RAW_CONTENT');process.exitCode=1;}
}
