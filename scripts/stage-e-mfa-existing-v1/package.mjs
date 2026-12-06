// Pin/check offline only. Never decodes the real QR or opens an Auth/SQL connection.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {sha,bytes,directories,sourceFiles,readSources,passwordHash} from './evidence.mjs';
const action=process.argv[2],root=resolve(import.meta.dirname,'../..');assert.ok(['create','check'].includes(action));
const parent='scripts/stage-e-admin-password-v2/manifest.json',p=await readFile(resolve(root,parent));assert.equal(sha(p),passwordHash);
const sourceFile=new URL('./source-bindings.json',import.meta.url);
if(action==='create'){
 const files=[];for(const f of sourceFiles){const b=await bytes(resolve(directories[f.area],f.file),1024*1024);files.push({...f,sha256:sha(b)});}
 const descriptor={version:1,projectRef:'gllsiklbvqpxzucvkehw',directories,ownerObservedState:{factor_count:1,binding_matches:true,other_factor_count:0,target_agency_count:1,verified_totp_count:0,unverified_totp_count:1,candidate_mapping_count:0,candidate_auth_user_count:1,candidate_is_test_founder:false,candidate_active_membership_count:0,current_jwt_aal2_verified:false,authorization_to_challenge_or_verify:false},files};
 await readSources(descriptor);await writeFile(sourceFile,JSON.stringify(descriptor,null,2)+'\n',{flag:'wx'});
}
await readSources(JSON.parse(await readFile(sourceFile)));
const names=['core.mjs','policy.mjs','evidence.mjs','input.mjs','runner.mjs','operator.ps1','package.mjs','mfa.test.mjs','source-bindings.json'];
const paths=[...new Set([...names.map(n=>'scripts/stage-e-mfa-existing-v1/'+n),parent,...JSON.parse(p).files.map(f=>f.path),'scripts/stage-e-mfa-recovery-preparation.mjs'])];
for(const n of names){const text=await readFile(new URL('./'+n,import.meta.url),'utf8');assert.ok(text.endsWith('\n')&&!/[ \t]+\r?$/m.test(text),n);}
const manifest=new URL('./manifest.json',import.meta.url);
if(action==='create'){const files=[];for(const path of paths){const b=await readFile(resolve(root,path));files.push({path,sha256:sha(b),bytes:b.length});}await writeFile(manifest,JSON.stringify({version:1,status:'OFFLINE_PREPARATION_NO_REMOTE_EXECUTION',projectRef:'gllsiklbvqpxzucvkehw',passwordParentHash:passwordHash,files},null,2)+'\n',{flag:'wx'});}
const raw=await readFile(manifest),m=JSON.parse(raw);assert.deepEqual(m.files.map(f=>f.path),paths);for(const f of m.files)assert.equal(sha(await readFile(resolve(root,f.path))),f.sha256,'Drift: '+f.path);
console.log(JSON.stringify({status:'EXISTING_MFA_PACKAGE_AND_SOURCES_VERIFIED_NO_CONNECTION',sha256:sha(raw),files:m.files.length,qrDecoded:false,remoteExecuted:false}));
