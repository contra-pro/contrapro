import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectInputs,execute,localTokens} from './core.mjs';
import {binding,projectRef,projectUrl,targetFetch} from '../stage-e-admin-password-v1/core.mjs';
import {review,parentHash,reserveClaim,ensureUnclaimed,claimName,completedReset} from './evidence.mjs';
import {decode,inputChannel} from './input.mjs';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {Readable,Writable} from 'node:stream';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createClient} from '@supabase/supabase-js';
import {createHash} from 'node:crypto';
const id='10000000-0000-4000-8000-000000000001',mail='synthetic@example.invalid',caseName='case-synthetic';
const good='SYNTHETIC-français-عربي-1234',key='sb_secret_SYNTHETIC_ONLY_VALID_FORMAT';
const source={caseName,digest:binding(caseName,id,mail),inspectReceipt:{status:'TARGET_INSPECTED_NO_CHANGE',finished:new Date().toISOString()}};
function inputs(patch={}){
 const values={targetUuid:[id],targetEmail:[mail],sqlPassword:['SYNTHETIC-SQL'],adminKey:[key],newPassword:[good],confirmPassword:[good],writeConfirmation:['UPDATE-PASSWORD-ONLY'],...patch};
 const calls=[],notices=[],records=[];
 return {calls,notices,records,ask:async n=>{calls.push(n);const xs=values[n];assert.ok(xs?.length,'Unexpected input '+n);return xs.shift();},notice:async n=>notices.push(n),record:async(n,m)=>records.push({stage:n,...m}),ensureWindow(){}};
}
test('12-character password can be corrected locally, before consumption or any remote transport',async()=>{
 const h=inputs({newPassword:['x'.repeat(12),good],confirmPassword:['x'.repeat(12),good]});const r=await collectInputs('Reset',h,source);
 assert.equal(r.newPassword,good);assert.equal(h.calls.filter(x=>x==='newPassword').length,2);assert.equal(h.notices[0],'PASSWORD_REQUIREMENTS');
 assert.ok(h.notices.includes('PASSWORD_POLICY_REENTER'));assert.ok(!JSON.stringify(h.records).includes(good));
});
test('password mismatch, format and operator-secret reuse get at most three total local attempts',async()=>{
 const h=inputs({newPassword:['short','short','short'],confirmPassword:['short','short','short']});await assert.rejects(collectInputs('Reset',h,source),/P_LOCAL_CORRECTIONS_EXHAUSTED/);assert.equal(h.calls.filter(x=>x==='newPassword').length,3);
 const m=inputs({newPassword:[good,good],confirmPassword:[good+'x',good]});assert.equal((await collectInputs('Reset',m,source)).newPassword,good);
 const reuse=inputs({newPassword:[key,good],confirmPassword:[key,good]});assert.equal((await collectInputs('Reset',reuse,source)).newPassword,good);
});
test('invalid UUID/binding or Admin key can be corrected before connecting',async()=>{
 const h=inputs({targetUuid:['bad',id],targetEmail:[mail],adminKey:['sb_publishable_SYNTHETIC',key]});const r=await collectInputs('Reset',h,source);assert.equal(r.targetUuid,id);assert.equal(r.adminKey,key);assert.ok(h.notices.includes('TARGET_REENTER'));assert.ok(h.notices.includes('ADMIN_KEY_REENTER'));
});
test('empty, Unicode, forbidden characters and expiry are handled locally without weakening policy',async()=>{
 const h=inputs({newPassword:['',good+'\n',good],confirmPassword:['',good+'\n',good]});assert.equal((await collectInputs('Reset',h,source)).newPassword,good);
 const expired=inputs();expired.ensureWindow=()=>{throw Error('P_WINDOW_EXPIRED');};await assert.rejects(collectInputs('Reset',expired,source),/P_WINDOW_EXPIRED/);assert.equal(expired.calls.length,0);
});
function harness(o={}){
 const h=inputs(o.inputs),queries=[],puts=[],events=h.records;let consumed=0,reserved=0,created=0,closed=false,phase='initial',outcome='NOT_ATTEMPTED';
 const user=()=>({id,email:mail,role:'authenticated',aud:'authenticated',app_metadata:{provider:'email'},user_metadata:{synthetic:true},email_confirmed_at:'2026-01-01T00:00:00Z',created_at:'2026-01-01T00:00:00Z',last_sign_in_at:null,is_anonymous:false,identities:[{user_id:id,id,provider:'email',identity_data:{email:mail}}]});
 const d={...h,phase:async n=>{phase=n;events.push({stage:n});},notice:async n=>h.notices.push(n),
  consume:async()=>{consumed++;events.push({stage:'consume'});},ensureUnclaimed:async()=>{if(o.claimed)throw Error('P_MUTATION_ALREADY_RESERVED');},
  reservePut:async()=>{reserved++;events.push({stage:'reserve'});if(o.reserveFailure)throw Error('P_MUTATION_ALREADY_RESERVED');},
  outcome:x=>outcome=x,
  makeDb:async()=>{created++;assert.equal(consumed,1);return {query:async text=>{queries.push(text);if(o.sqlFailure)throw Error('SYNTHETIC-SQL-ERROR');if(text.includes('AS agency_id,a.created_by_user_id'))return {rows:[{subject:o.founder?id:'10000000-0000-4000-8000-000000000002'}]};if(text.includes('AS memberships'))return {rows:[{memberships:0}]};if(text.includes('AS count'))return {rows:[{count:0}]};if(text.includes('SELECT current_setting'))return {rows:[{value:'0'}]};if(text.includes('AS ok'))return {rows:[{ok:true}]};return {rows:[]};},end:async()=>{closed=true;}};},
  makeAdmin:()=>({auth:{admin:{
   getUserById:async()=>{events.push({stage:'GET-USER'});if(o.authFailure)return {error:{name:'AuthApiError',status:401,code:'not_admin'}};return {data:{user:user()}};},
   mfa:{listFactors:async()=>{events.push({stage:'GET-FACTORS'});return {data:{factors:[]}};}},
   updateUserById:async(target,body)=>{puts.push({target,body});assert.equal(reserved,1);if(o.lostAck)throw Error('P_HTTP_TRANSPORT_ERROR');if(o.weakPassword)return {error:{name:'AuthApiError',status:422,code:'weak_password'}};return {data:{user:user()}};}
  }}})
 };
 return {...h,d,queries,puts,events,user,get consumed(){return consumed;},get reserved(){return reserved;},get created(){return created;},get closed(){return closed;},get phase(){return phase;},get outcome(){return outcome;}};
}
test('corrected local password uses existing Inspect, consumes once and makes one normal reset without duplicate remote cycles',async()=>{
 const h=harness({inputs:{newPassword:['x'.repeat(12),good],confirmPassword:['x'.repeat(12),good]}}),r=await execute('Reset',h.d,source);
 assert.equal(r.status,'PASSWORD_UPDATE_ACKNOWLEDGED_LOGIN_NOT_TESTED');assert.equal(h.consumed,1);assert.equal(h.created,1);assert.equal(h.reserved,1);assert.equal(h.puts.length,1);assert.deepEqual(h.puts[0],{target:id,body:{password:good}});assert.equal(h.events.filter(x=>x.stage==='GET-USER').length,2);assert.equal(h.events.filter(x=>x.stage==='GET-FACTORS').length,2);assert.ok(h.closed);
 assert.ok(h.events.findIndex(x=>x.stage==='local-inputs-validated')<h.events.findIndex(x=>x.stage==='consume'));assert.equal(h.outcome,'ACKNOWLEDGED');
 for(const secret of [good,key,id,mail])assert.ok(!JSON.stringify(h.records).includes(secret));
});
test('exhausted local corrections, binding refusal or existing intent never consume or connect',async()=>{
 for(const o of [{inputs:{newPassword:['short','short','short'],confirmPassword:['short','short','short']}},{claimed:true}]){const h=harness(o);await assert.rejects(execute('Reset',h.d,source));assert.equal(h.consumed,0);assert.equal(h.created,0);assert.equal(h.puts.length,0);}
});
test('SQL or remote Auth rejection is terminal, not a local correction or automatic retry',async()=>{
 for(const o of [{sqlFailure:true},{authFailure:true},{founder:true}]){const h=harness(o);await assert.rejects(execute('Reset',h.d,source));assert.equal(h.created,1);assert.equal(h.puts.length,0);assert.equal(h.calls.filter(x=>x==='newPassword').length,1);assert.ok(h.closed);}
});
test('PUT response rejection, lost acknowledgement or intent failure never triggers a second PUT or password prompt',async()=>{
 for(const o of [{lostAck:true},{weakPassword:true},{reserveFailure:true}]){const h=harness(o);await assert.rejects(execute('Reset',h.d,source));assert.equal(h.reserved,1);assert.equal(h.puts.length,o.reserveFailure?0:1);assert.equal(h.outcome,'UNKNOWN');assert.equal(h.calls.filter(x=>x==='newPassword').length,1);assert.ok(h.closed);}
});
function sourceFixture(){
 const digest=source.digest,close=code=>({exited:true,exitCode:code,stderrCharacters:0,automaticRetry:false});
 const data={'operator-binding.json':{packageHash:parentHash,projectRef,ownerAclVerified:true},'target-binding.json':{packageHash:parentHash,projectRef,caseName,digest},
  'prepare/receipt.json':{packageHash:parentHash,caseName,targetBindingDigest:digest,action:'Prepare',status:'PRIVATE_TARGET_BOUND_NO_CONNECTION',passwordUpdateOutcome:'NOT_ATTEMPTED'},'prepare/operator-exit.json':close(0),
  'inspect/receipt.json':{packageHash:parentHash,caseName,targetBindingDigest:digest,action:'Inspect',status:'TARGET_INSPECTED_NO_CHANGE',passwordUpdateOutcome:'NOT_ATTEMPTED',finished:'2026-01-01T00:00:00Z',targetMatches:true,confirmed:true,emailProvider:true,independent:true,factorCount:0,platformMappingCount:0},'inspect/operator-exit.json':close(0),
  'reset/failure.json':{status:'PASSWORD_OPERATION_STOP_NO_RETRY',phase:'new-password-private-input',reason:'P_PASSWORD_POLICY',passwordUpdateOutcome:'NOT_ATTEMPTED'},'reset/operator-exit.json':close(1),
  'reset/events.jsonl':[{stage:'private-target-input'},{stage:'http-request',route:'target-user-read',method:'GET'},{stage:'http-response',route:'target-user-read',httpStatus:200},{stage:'http-request',route:'target-factors-read',method:'GET'},{stage:'http-response',route:'target-factors-read',httpStatus:200},{stage:'new-password-private-input'},{stage:'sql-client-closed',ok:true}]
 };
 for(const part of ['inspect','reset']){data[part+'/authorization.json']={packageHash:parentHash,action:part==='inspect'?'Inspect':'Reset',token:part==='inspect'?'AUTH-PASSWORD-INSPECT-ONLY':'AUTH-ADMIN-UPDATE-PASSWORD-ONE-ACCOUNT',start:Date.parse('2026-01-01T00:00:01Z'),end:Date.parse('2026-01-01T00:15:01Z')};data[part+'/used.json']={packageHash:parentHash,action:part==='inspect'?'Inspect':'Reset',start:Date.parse('2026-01-01T00:00:02Z')};}
 return data;
}
test('recovery accepts only the exact clean prior Inspect and provable pre-PUT policy failure',()=>{
 assert.equal(review(sourceFixture(),caseName).digest,source.digest);
 for(const alter of [x=>x['reset/failure.json'].passwordUpdateOutcome='UNKNOWN',x=>x['reset/events.jsonl'].push({stage:'password-update-pending'}),x=>x['reset/events.jsonl'][1].method='PUT',x=>x['reset/operator-exit.json'].exited=false,x=>x['inspect/receipt.json'].targetBindingDigest='bad',x=>x['inspect/receipt.json'].factorCount=1,x=>x['reset/failure.json'].reason='P_ADMIN_KEY_REJECTED']){const data=sourceFixture();alter(data);assert.throws(()=>review(data,caseName),/P_RECOVERY_EVIDENCE_REJECTED/);}
});
test('real exclusive target intent prevents concurrent/later mutation across fresh attempts and preserves evidence',async()=>{
 const base=resolve(import.meta.dirname,'../../.tmp');await mkdir(base,{recursive:true});const root=await mkdtemp(resolve(base,'password-v2-synthetic-'));
 const results=await Promise.allSettled([reserveClaim(root,id,{synthetic:1}),reserveClaim(root,id,{synthetic:2})]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);await assert.rejects(ensureUnclaimed(root,id),/P_MUTATION_ALREADY_RESERVED/);const value=JSON.parse(await readFile(resolve(root,claimName(id))));assert.ok([1,2].includes(value.synthetic));
});
test('private framing permits empty local corrections but rejects malformed UTF-8, wrong fields and oversize',async()=>{
 const frame=(name,v)=>JSON.stringify({name,base64:Buffer.from(v).toString('base64')});assert.equal(decode(frame('newPassword',''),'newPassword'),'');assert.equal(decode(frame('newPassword',good),'newPassword'),good);
 for(const line of [frame('adminKey',good),JSON.stringify({name:'newPassword',base64:'/w=='}),'x'.repeat(16385)])assert.throws(()=>decode(line,'newPassword'));
 let out='';const channel=inputChannel(Readable.from([frame('newPassword','')+'\n',frame('newPassword',good)+'\n']),new Writable({write(x,_,cb){out+=x;cb();}}));assert.equal(await channel.ask('newPassword'),'');assert.equal(await channel.ask('newPassword'),good);channel.close();assert.ok(!out.includes(good));
});
test('real isolated Node subprocess handles empty and Unicode secret frames without disclosure',async()=>{
 const p=spawn(process.execPath,['--require',fileURLToPath(new URL('../ui-review/isolate.cjs',import.meta.url)),fileURLToPath(new URL('./secret-probe.mjs',import.meta.url))],{stdio:['pipe','pipe','pipe'],windowsHide:true,timeout:5000});let out='',err='';p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x);for(const s of ['', 'SYNTHETIC-français-عربي-🔐'])p.stdin.write(JSON.stringify({name:'newPassword',base64:Buffer.from(s).toString('base64')})+'\n');const code=await new Promise((resolve,reject)=>{p.on('error',reject);p.on('close',resolve);});assert.equal(code,0,err);assert.equal(err,'');const r=JSON.parse(out.trim().split('\n').at(-1));assert.equal(r.emptyPreserved,true);assert.equal(r.syntheticUnicodePreserved,true);assert.ok(!out.includes('SYNTHETIC'));
});
test('actual installed SDK and inherited endpoint guard perform GET GET PUT GET GET once, with no extra Inspect',async()=>{
 const h=harness(),requests=[];
 h.d.makeAdmin=()=>createClient(projectUrl,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:targetFetch('Reset',id,h.d.record,h.d.ensureWindow,async(url,init)=>{
  requests.push(init.method??'GET');if(init.method==='PUT')assert.deepEqual(JSON.parse(init.body),{password:good});return new Response(JSON.stringify(String(url).endsWith('/factors')?[]:{user:h.user()}),{status:200,headers:{'content-type':'application/json'}});
 })}});
 assert.equal((await execute('Reset',h.d,source)).status,'PASSWORD_UPDATE_ACKNOWLEDGED_LOGIN_NOT_TESTED');assert.deepEqual(requests,['GET','GET','PUT','GET','GET']);assert.equal(h.reserved,1);
});
test('PowerShell/runner retain guards, masked UTF-8, exclusive fresh attempts and explicit secret-free notices',async()=>{
 const ps=await readFile(new URL('./operator.ps1',import.meta.url),'utf8'),runner=await readFile(new URL('./runner.mjs',import.meta.url),'utf8');
 for(const token of Object.values(localTokens))assert.ok(ps.includes(token));for(const s of ['PowerShell 7 Core','StandardInputEncoding','ArgumentList','Assert-NoLinks','Assert-PrivateAcl','ReparsePoint','FileMode]::CreateNew','AsSecureString','ZeroFreeBSTR','operator-exit.json','16 a 128','Trois essais locaux par groupe'])assert.ok(ps.includes(s),s);
 assert.ok(!/SetEnvironmentVariable|Remove-Item|Start-Process|ExecutionPolicy.*Bypass|\$env:\w+\s*=/.test(ps));
 assert.ok(ps.indexOf('PowerShell 7 Core')<ps.indexOf('New-Item'));assert.match(runner,/consume:async/);assert.match(runner,/reserveClaim/);assert.match(runner,/used.json/);assert.ok(!runner.includes('writeFile(\'runtime.env'));
});
test('new VerifyLogin is separate, uses one public session, no Admin key or MFA, and never follows Reset automatically',async()=>{
 const h=harness({inputs:{loginPassword:[good]}});let attempts=0,disposed=0;
 h.d.makeAdmin=()=>{throw Error('Admin client forbidden');};
 h.d.makePublic=()=>({auth:{signInWithPassword:async()=>{attempts++;return {data:{user:h.user(),session:{access_token:'SYNTHETIC-NOT-A-TOKEN'}}};},getUser:async()=>({data:{user:h.user()}}),getClaims:async()=>({data:{claims:{sub:id,iss:projectUrl+'/auth/v1',aud:'authenticated',role:'authenticated',exp:Date.now()/1000+3600,aal:'aal1'}}}),signOut:async()=>{disposed++;return {};}}});
 const r=await execute('VerifyLogin',h.d,{...source,resetReceipt:{status:'PASSWORD_UPDATE_ACKNOWLEDGED_LOGIN_NOT_TESTED'}});assert.equal(r.status,'LOGIN_AND_JWT_VERIFIED_NO_MFA');assert.equal(attempts,1);assert.equal(disposed,1);assert.equal(h.puts.length,0);assert.ok(!h.calls.includes('adminKey'));assert.ok(!h.calls.includes('newPassword'));
});
test('successful Reset evidence is required for separate login; ambiguity, failed preservation or missing intent is rejected',()=>{
 const pkg='c'.repeat(64),recovery='d'.repeat(64),r={packageHash:pkg,sourceEvidenceSha256:recovery,sourceCaseName:caseName,targetBindingDigest:source.digest,action:'Reset',status:'PASSWORD_UPDATE_ACKNOWLEDGED_LOGIN_NOT_TESTED',passwordUpdateOutcome:'ACKNOWLEDGED',sameIdentity:true,identityAttributesPreserved:true,independent:true,factorCount:0,loginTested:false,mfaEnrolled:false};
 const data={receipt:r,exit:{exited:true,exitCode:0,stderrCharacters:0,automaticRetry:false},used:{action:'Reset',packageHash:pkg},intent:{claim:'e'.repeat(64)+'.json',permanent:true},events:[{stage:'http-request',method:'PUT',route:'target-password-update'},{stage:'permanent-put-intent-durable'},{stage:'password-update-acknowledged'},{stage:'target-preservation-postcheck'},{stage:'sql-client-closed',ok:true}]};
 assert.equal(completedReset(data,source,pkg,recovery),r);
 for(const change of [d=>d.receipt.passwordUpdateOutcome='UNKNOWN',d=>d.receipt.identityAttributesPreserved=false,d=>d.intent.permanent=false,d=>d.events=[],d=>d.exit.exitCode=1]){const altered=structuredClone(data);change(altered);assert.throws(()=>completedReset(altered,source,pkg,recovery),/P_RESET_RECEIPT_REQUIRED/);}
});
test('actual V2 runner Check validates source evidence locally with isolation active and refuses wrong package pins',async()=>{
 const raw=await readFile(new URL('./manifest.json',import.meta.url)),hash=createHash('sha256').update(raw).digest('hex');
 const run=async pin=>{const p=spawn(process.execPath,['--require',fileURLToPath(new URL('../ui-review/isolate.cjs',import.meta.url)),fileURLToPath(new URL('./runner.mjs',import.meta.url)),'Check',pin],{stdio:['ignore','pipe','pipe'],windowsHide:true,timeout:10000});let out='',err='';p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x);const code=await new Promise((resolve,reject)=>{p.on('error',reject);p.on('close',resolve);});return {code,out,err};};
 const good=await run(hash);assert.equal(good.code,0,good.err);assert.equal(JSON.parse(good.out).status,'PASSWORD_V2_AND_PRE_PUT_EVIDENCE_VERIFIED_NO_CONNECTION');assert.equal(good.err,'');
 const bad=await run('0'.repeat(64));assert.equal(bad.code,1);assert.equal(JSON.parse(bad.out).status,'PASSWORD_V2_STOP_NO_RETRY');assert.ok(!bad.out.includes('prompt'));assert.equal(bad.err,'');
});
