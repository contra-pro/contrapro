// Offline-only path-binding successor. No credentials, private evidence, connection or key generation.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');
const sha=x=>createHash('sha256').update(x).digest('hex');
const parent='debe21d0b7efb98b55e24b5949a05a20ce0fcf43314952a6523fe59bd22a1e7a';
const raw=await readFile(new URL('scripts/stage-e-provision-current-0030.manifest.json',root));assert.equal(sha(raw),parent);
for(const f of JSON.parse(raw).files)assert.equal(sha(await readFile(new URL(f.path,root))),f.sha256,f.path);
const names=s=>s.replaceAll('stage-e-provision-current-0030','stage-e-provision-bridge').replaceAll('stage-e-gateway-email-0030','stage-e-gateway-email-bridge');
let main=names(await read('scripts/stage-e-provision-current-0030.mjs'));
main=main.replace(/^const parents=.*;$/m,()=>"const parents=[['scripts/stage-e-provision-current-0030.manifest.json','"+parent+"']];");
const files=['scripts/stage-e-provision-bridge.mjs','scripts/stage-e-provision-bridge.ps1','scripts/stage-e-provision-bridge.test.mjs',
 'scripts/stage-e-gateway-email-bridge.mjs','scripts/stage-e-gateway-email-bridge.test.mjs',
 'scripts/stage-e-auth-bridge.test.mjs','scripts/stage-e-auth-bridge-derive.mjs','scripts/stage-e-provision-bridge-derive.mjs',
 'supabase/migration-candidates/sql-editor-0030-bridge-v2/20261202003000_billing_auth_bridge.sql',
 'supabase/migration-candidates/sql-editor-0030-bridge-v2/postcheck.readonly.sql'];
main=main.replace(/^const newFiles=.*;$/m,()=> 'const newFiles='+JSON.stringify(files)+';');
let guard=await read('scripts/stage-e-gateway-email-0030.mjs');
const oldQuery="SELECT has_schema_privilege('contratpro_billing_writer','auth','USAGE') AND NOT has_schema_privilege('contratpro_billing_writer','auth','CREATE') AND has_function_privilege('contratpro_billing_writer','auth.uid()','EXECUTE') AND has_function_privilege('contratpro_billing_writer','auth.jwt()','EXECUTE') AS catalogue_authority_ready";
const newQuery="SELECT NOT has_schema_privilege('contratpro_billing_writer','auth','USAGE') AND has_function_privilege('contratpro_billing_writer','app_private.provisioning_subject()','EXECUTE') AND EXISTS(SELECT FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure AND proowner='contratpro_billing_writer'::regrole AND NOT prosecdef AND strpos(prosrc,'app_private.provisioning_subject()')>0 AND strpos(prosrc,'app_private.platform_email_authorized()')>0 AND strpos(prosrc,'auth.uid()')=0 AND strpos(prosrc,'auth.jwt()')=0) AS catalogue_authority_ready";
assert.equal(guard.split(oldQuery).length,2);guard=guard.replace(oldQuery,()=>newQuery).replace('namespace failure','managed bridge failure');
let tests=names(await read('scripts/stage-e-provision-current-0030.test.mjs')).replaceAll('missing auth schema USAGE','missing subject bridge authority').replaceAll('0030 namespace drift','0030 bridge drift');
let guardTests=names(await read('scripts/stage-e-gateway-email-0030.test.mjs')).replaceAll('missing auth schema USAGE','missing subject bridge authority')
 .replaceAll('the current history equals the actual owner-validated SQL checkpoint, including all predecessors','the expected history equals the prepared bridge postcheck, including validated predecessors')
 .replaceAll('supabase/verification/stage-e-0030-postcheck.readonly.sql','supabase/migration-candidates/sql-editor-0030-bridge-v2/postcheck.readonly.sql');
for(const [p,bytes]of [
 ['scripts/stage-e-provision-bridge.mjs',main],['scripts/stage-e-provision-bridge.ps1',names(await read('scripts/stage-e-provision-current-0030.ps1'))],
 ['scripts/stage-e-gateway-email-bridge.mjs',guard],['scripts/stage-e-provision-bridge.test.mjs',tests],['scripts/stage-e-gateway-email-bridge.test.mjs',guardTests]])
 await writeFile(new URL(p,root),bytes,{flag:'wx'});
console.log('BRIDGE_CONTINUATION_DERIVED_OFFLINE_NO_CONNECTION');
