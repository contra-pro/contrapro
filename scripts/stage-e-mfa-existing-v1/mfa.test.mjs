import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workflow,correctedQr,selectFactor} from './core.mjs';
import {factorFetch} from './policy.mjs';
import {binding} from '../stage-e-admin-password-v1/core.mjs';
import {createClient} from '@supabase/supabase-js';
import {generateKeyPairSync,sign} from 'node:crypto';
import {parse} from 'pgsql-parser';
import {decode,inputChannel} from './input.mjs';
import {Readable,Writable} from 'node:stream';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {resolve} from 'node:path';
import {exclusive} from './evidence.mjs';
import {readSources} from './evidence.mjs';
import {readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const id='10000000-0000-4000-8000-000000000001',fid='10000000-0000-4000-8000-000000000002';
test('existing QR is decoded only at its envelope, normalized once and never enrolled again',()=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg"><text>SYNTHETIC عربي</text></svg>';
 const html='<img src="data:image/svg+xml;base64,'+Buffer.from('data:image/svg+xml;utf-8,'+svg).toString('base64')+'">';
 const out=correctedQr(Buffer.from(html));assert.equal(Buffer.from(out.match(/base64,([A-Za-z0-9+/=]+)"/)[1],'base64').toString('utf8'),svg);assert.ok(!out.includes(svg));
 for(const x of ['<img src="https://example.invalid/qr">','<img src="data:image/svg+xml;base64,%%%">'])assert.throws(()=>correctedQr(Buffer.from(x)));
});
const email='synthetic@example.invalid',password='SYNTHETIC-PRIVATE-PASSWORD',founder='10000000-0000-4000-8000-000000000009',cid='10000000-0000-4000-8000-000000000003';
const url='https://gllsiklbvqpxzucvkehw.supabase.co';
const pair=generateKeyPairSync('rsa',{modulusLength:2048}),jwk={...pair.publicKey.export({format:'jwk'}),kid:'synthetic-key',alg:'RS256',use:'sig'};
const svg='<svg xmlns="http://www.w3.org/2000/svg"><text>SYNTHETIC ONLY</text></svg>';
const qr=()=>Buffer.from('<img src="data:image/svg+xml;base64,'+Buffer.from('data:image/svg+xml;utf-8,'+svg).toString('base64')+'">');
function harness(o={}){
 let state=o.alreadyVerified?'verified':'unverified',aal='aal1',consumed=0,closed=0;const scope={},records=[],requests=[],files=new Map(),queries=[];
 const factor=()=>({id:fid,factor_type:'totp',status:state,friendly_name:'ContratPro independent platform acceptance'});
 const user=()=>({id,email,aud:'authenticated',role:'authenticated',factors:[factor()]});
 const jwt=()=>{
  const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');const head=enc({alg:'RS256',typ:'JWT',kid:jwk.kid});const body=enc({iss:url+'/auth/v1',sub:id,aud:'authenticated',role:'authenticated',aal,exp:Math.floor(Date.now()/1000)+3600,iat:Math.floor(Date.now()/1000)});const signature=sign('RSA-SHA256',Buffer.from(head+'.'+body),pair.privateKey).toString('base64url');return head+'.'+body+'.'+(o.badSignature?'INVALID_SIGNATURE':signature);
 };
 const session=()=>({access_token:jwt(),refresh_token:'SYNTHETIC_REFRESH',expires_in:3600,token_type:'bearer',user:user()});
 const response=(body,status=200)=>new Response(body===null?null:JSON.stringify(body),{status,headers:{'content-type':'application/json','X-Supabase-Api-Version':'2024-01-01'}});
 const fetcher=factorFetch(scope,async(n,m)=>records.push({stage:n,...m}),()=>{},async(input,init)=>{
  const path=new URL(String(input)).pathname;requests.push({path,method:init.method});
  if(path==='/auth/v1/token')return response(session());
  if(path==='/auth/v1/user')return response({user:user()});
  if(path==='/auth/v1/.well-known/jwks.json')return response({keys:[jwk]});
  if(path.endsWith('/challenge')){if(o.challengeTimeout)throw Error('SYNTHETIC TIMEOUT');if(o.challengeFailure)return response({code:'mfa_factor_not_found',msg:'SYNTHETIC private detail'},404);assert.equal(consumed,1);return response({id:cid,type:'totp',expires_at:Math.floor(Date.now()/1000)+60});}
  if(path.endsWith('/verify')){if(o.verifyTimeout){state='verified';throw Error('SYNTHETIC LOST ACK');}if(o.verifyFailure)return response({code:'mfa_verification_failed',msg:'SYNTHETIC private detail'},422);state='verified';aal=o.noAal2?'aal1':'aal2';return response(session());}
  if(path==='/auth/v1/logout')return o.logoutFailure?response({code:'unexpected_failure'},500):response(null,204);
  throw Error('UNEXPECTED_ENDPOINT');
 });
 const client=createClient(url,'sb_publishable_SYNTHETIC',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:fetcher}});
 const codes=[...(o.codes??['001234'])];
 const d={scope,bindings:{projectUrl:url,agencyName:'ContratPro E2 TEST 01'},source:{caseName:'case-synthetic',digest:binding('case-synthetic',id,email)},qrSourceSha256:'a'.repeat(64),ensureWindow(){},
  ask:async n=>n==='dbPassword'?password:n==='adminEmail'?email:n==='adminPassword'?password:codes.shift(),
  makeAuth:()=>client,makeDb:async()=>({query:async(text)=>{queries.push(text);if(text.includes('AS agency_id,a.created_by_user_id'))return {rows:[{subject:o.isFounder?id:founder}]};if(text.includes('AS memberships'))return {rows:[{memberships:o.member?1:0}]};if(text.includes('AS count'))return {rows:[{count:o.mapping?1:0}]};if(text.includes('FROM auth.mfa_factors'))return {rows:o.noFactor?[]:o.manyFactors?[factor(),factor()]:[{...factor(),...(o.sqlPostDrift&&state==='verified'?{status:'unverified'}:{})}]};if(text.startsWith('SELECT current_setting'))return {rows:[{value:'0'}]};if(text.includes('AS ok'))return {rows:[{ok:true}]};return {rows:[]};},end:async()=>{closed++;if(o.closeFailure)throw Error('SYNTHETIC CLOSE FAILURE');}}),
  readQr:async()=>qr(),writeQr:async html=>{assert.ok(!files.has('qr'));files.set('qr',html);},notice:async n=>records.push({stage:'notice',name:n}),record:async(n,m)=>{records.push({stage:n,...m});if(o.checkpointFailure===n)throw Error('MFA_DURABLE_CHECKPOINT_FAILED');},
  bindFactor:async()=>{},bindChallenge:async()=>{},consume:async()=>{if(o.claimed)throw Error('MFA_PREVIOUS_ATTEMPT_REVIEW_REQUIRED');consumed++;},outcomes:()=>{}};
 return {d,requests,records,files,queries,get consumed(){return consumed;},get closed(){return closed;}};
}
test('real SDK and signed synthetic JWT prove aal1 to aal2, same existing factor verified and clean shutdown',async()=>{
 const h=harness(),r=await workflow(h.d);assert.equal(r.status,'EXISTING_TOTP_VERIFIED_AAL2_NO_PLATFORM_MAPPING');assert.equal(r.aal2Verified,true);assert.equal(r.factorVerified,true);assert.equal(r.mfaEnrolled,false);assert.equal(h.consumed,1);assert.equal(h.closed,1);
 assert.equal(h.requests.filter(x=>x.path.endsWith('/challenge')).length,1);assert.equal(h.requests.filter(x=>x.path.endsWith('/verify')).length,1);assert.ok(h.requests.some(x=>x.path.endsWith('/jwks.json')));assert.ok(!h.requests.some(x=>x.path==='/auth/v1/factors'));assert.equal(h.files.size,1);
 for(const q of h.queries){await parse(q);assert.ok(!/^(?:INSERT|UPDATE|DELETE|GRANT|ALTER)/i.test(q));}
 for(const secret of [password,email,'001234','SYNTHETIC_REFRESH'])assert.ok(!JSON.stringify(h.records).includes(secret));
});
test('local code corrections precede consumption; three invalid formats cause no challenge or verify',async()=>{
 const h=harness({codes:['bad','','001234']});assert.equal((await workflow(h.d)).factorVerified,true);assert.equal(h.records.filter(x=>x.stage==='local-totp-format-rejected').length,2);assert.equal(h.consumed,1);
 const f=harness({codes:['bad','','12345']});await assert.rejects(workflow(f.d),e=>e.message==='MFA_LOCAL_TOTP_LIMIT'&&e.challengeOutcome==='NOT_ATTEMPTED'&&e.verifyOutcome==='NOT_ATTEMPTED');assert.equal(f.consumed,0);assert.ok(!f.requests.some(x=>/challenge|verify/.test(x.path)));assert.equal(f.closed,1);
});
test('wrong identity/agency/mapping, missing/multiple/already-verified factor, bad JWT or previous intent stop before challenge',async()=>{
 for(const o of [{isFounder:true},{member:true},{mapping:true},{noFactor:true},{manyFactors:true},{alreadyVerified:true},{badSignature:true},{claimed:true}]){const h=harness(o);await assert.rejects(workflow(h.d));assert.ok(!h.requests.some(x=>/challenge|verify/.test(x.path)),JSON.stringify(o));assert.equal(h.closed,1);}
});
test('challenge and verify rejections retain sanitized HTTP/Auth diagnostics and correct failing phase, without retry',async()=>{
 for(const o of [{challengeFailure:true},{verifyFailure:true}]){const h=harness(o);await assert.rejects(workflow(h.d),e=>e.phase===(o.challengeFailure?'challenge-pending':'verify-pending'));
  const errs=h.records.filter(x=>x.stage==='http-auth-error');assert.equal(errs.length,1);assert.equal(errs[0].operation,o.challengeFailure?'challenge':'verify');assert.equal(errs[0].httpStatus,o.challengeFailure?404:422);assert.equal(errs[0].authCode,o.challengeFailure?'mfa_factor_not_found':'mfa_verification_failed');
  assert.equal(h.requests.filter(x=>x.path.endsWith('/challenge')).length,1);assert.equal(h.requests.filter(x=>x.path.endsWith('/verify')).length,o.challengeFailure?0:1);assert.ok(!JSON.stringify(h.records).includes('SYNTHETIC private detail'));
 }
});
test('lost challenge/verify acknowledgement remains UNKNOWN and never triggers a second remote attempt',async()=>{
 for(const o of [{challengeTimeout:true},{verifyTimeout:true}]){const h=harness(o);await assert.rejects(workflow(h.d),e=>o.challengeTimeout?e.challengeOutcome==='UNKNOWN'&&e.verifyOutcome==='NOT_ATTEMPTED':e.verifyOutcome==='UNKNOWN');assert.equal(h.requests.filter(x=>x.path.endsWith('/challenge')).length,1);assert.equal(h.requests.filter(x=>x.path.endsWith('/verify')).length,o.challengeTimeout?0:1);assert.equal(h.closed,1);}
});
test('HTTP verify success does not bypass AAL2, final SQL factor state or clean cleanup requirements',async()=>{
 for(const o of [{noAal2:true},{sqlPostDrift:true},{closeFailure:true},{logoutFailure:true}]){const h=harness(o);await assert.rejects(workflow(h.d),e=>e.verifyOutcome==='ACKNOWLEDGED');assert.equal(h.requests.filter(x=>x.path.endsWith('/verify')).length,1);}
});
test('durable checkpoint failure before challenge stops safely; exclusive real files prevent parallel/repeated intent',async()=>{
 const h=harness({checkpointFailure:'local-totp-format-validated'});await assert.rejects(workflow(h.d));assert.equal(h.consumed,0);assert.ok(!h.requests.some(x=>/challenge|verify/.test(x.path)));
 const base=resolve(import.meta.dirname,'../../.tmp');await mkdir(base,{recursive:true});const dir=await mkdtemp(resolve(base,'mfa-existing-synthetic-')),file=resolve(dir,'intent.json');const r=await Promise.allSettled([exclusive(file,'SYNTHETIC1'),exclusive(file,'SYNTHETIC2')]);assert.equal(r.filter(x=>x.status==='fulfilled').length,1);await assert.rejects(exclusive(file,'SYNTHETIC3'),e=>e.code==='EEXIST');
});
test('framing permits empty TOTP correction, preserves leading zeros and Unicode, rejects empty credentials/invalid UTF-8',async()=>{
 const frame=(name,value)=>JSON.stringify({name,base64:Buffer.from(value).toString('base64')});assert.equal(decode(frame('adminOtp',''),'adminOtp'),'');assert.equal(decode(frame('adminOtp','001234'),'adminOtp'),'001234');assert.equal(decode(frame('adminPassword','SYNTHETIC عربي 🔐'),'adminPassword'),'SYNTHETIC عربي 🔐');
 for(const line of [frame('adminPassword',''),JSON.stringify({name:'adminOtp',base64:'/w=='}),frame('dbPassword','test'),'x'.repeat(16385)])assert.throws(()=>decode(line,'adminOtp'));
 let output='';const ch=inputChannel(Readable.from([frame('adminOtp','001234')+'\n']),new Writable({write(x,_,cb){output+=x;cb();}}));assert.equal(await ch.ask('adminOtp'),'001234');ch.close();assert.ok(!output.includes('001234'));
});
test('selection requires exactly the same sole TOTP and exact expected state, never first-of-many',()=>{
 const f={id:fid,factor_type:'totp',status:'unverified',friendly_name:'ContratPro independent platform acceptance'};
 assert.equal(selectFactor([f],'unverified').id,fid);
 for(const xs of [[],[f,f],[{...f,status:'verified'}],[{...f,factor_type:'phone'}],[{...f,friendly_name:'other'}]])assert.throws(()=>selectFactor(xs,'unverified'));
});
test('HTTP guard prohibits enrollment, deletion, Admin endpoints, SQL RPCs, foreign targets and duplicate mutation calls',async()=>{
 const context={factorId:fid,challengeId:id},calls=[],events=[];
 const f=factorFetch(context,async(n,m)=>events.push({n,...m}),()=>{},async(u,i)=>{calls.push(i.method);return new Response('{}',{headers:{'content-type':'application/json'}});});
 const url='https://gllsiklbvqpxzucvkehw.supabase.co';
 for(const [p,method]of [['/auth/v1/factors','POST'],['/auth/v1/factors/'+fid,'DELETE'],['/auth/v1/admin/users/'+id,'GET'],['/rest/v1/rpc/contratpro_billing_platform','POST']])await assert.rejects(f(url+p,{method}));
 await assert.rejects(f('https://other.supabase.co/auth/v1/user'));
 await f(url+'/auth/v1/factors/'+fid+'/challenge',{method:'POST',body:JSON.stringify({factorId:fid})});
 await assert.rejects(f(url+'/auth/v1/factors/'+fid+'/challenge',{method:'POST',body:'{}'}));
 await f(url+'/auth/v1/factors/'+fid+'/verify',{method:'POST',body:JSON.stringify({challenge_id:id,code:'001234'})});
 await assert.rejects(f(url+'/auth/v1/factors/'+fid+'/verify',{method:'POST',body:JSON.stringify({challenge_id:id,code:'001234'})}));assert.equal(calls.length,2);assert.ok(!JSON.stringify(events).includes('001234'));
});
test('unknown Auth responses remain sanitized, bounded and non-redirecting; wrong challenge binding is refused',async()=>{
 const scope={factorId:fid,challengeId:cid},events=[];
 const f=factorFetch(scope,async(n,m)=>events.push({stage:n,...m}),()=>{},async(u,init)=>{assert.equal(init.redirect,'error');assert.ok(init.signal);return new Response(JSON.stringify({code:'SYNTHETIC_PRIVATE_UNKNOWN_CODE',msg:password}),{status:403,headers:{'X-Supabase-Api-Version':'2024-01-01'}});});
 await f(url+'/auth/v1/factors/'+fid+'/verify',{method:'POST',body:JSON.stringify({challenge_id:cid,code:'001234'})});assert.equal(events.find(x=>x.stage==='http-auth-error').authCode,'UNKNOWN_OR_UNAVAILABLE');assert.ok(!JSON.stringify(events).includes(password));
 const bad=factorFetch(scope,async()=>{},()=>{},async()=>{throw Error('SHOULD_NOT_SEND');});await assert.rejects(bad(url+'/auth/v1/factors/'+fid+'/verify',{method:'POST',body:JSON.stringify({challenge_id:id,code:'001234'})}));
 const huge=factorFetch({},async()=>{},()=>{},async()=>new Response('x'.repeat(262145)));await assert.rejects(huge(url+'/auth/v1/user'),/MFA_HTTP_RESPONSE_BOUND/);
});
test('owner PowerShell and runner preserve ACLs, unique evidence, bounded input, exact runtime guards and no secret exposure',async()=>{
 const ps=await readFile(new URL('./operator.ps1',import.meta.url),'utf8'),r=await readFile(new URL('./runner.mjs',import.meta.url),'utf8'),core=await readFile(new URL('./core.mjs',import.meta.url),'utf8');
 for(const s of ['PowerShell 7 Core','StandardInputEncoding','ArgumentList','Assert-NoLinks','Assert-PrivateAcl','Get-Acl','ReparsePoint','FileMode]::CreateNew','NewGuid','AsSecureString','ZeroFreeBSTR','operator-exit.json','AuthorizeExistingTotpVerification','MfaSessionRevocationAcknowledged','--dns-result-order=ipv4first'])assert.ok(ps.includes(s),s);
 assert.ok(ps.indexOf('PowerShell 7 Core')<ps.indexOf('New-Item'));assert.ok(!/Remove-Item|SetEnvironmentVariable|Start-Process|ExecutionPolicy.*Bypass|\$env:\w+\s*=/.test(ps));
 assert.ok(r.includes('used.json')&&r.includes('claims')&&r.includes('MFA_PREVIOUS_ATTEMPT_REVIEW_REQUIRED'));
 assert.ok(!/\.mfa\.(?:enroll|unenroll|challengeAndVerify)\(/.test(core));assert.ok(core.includes("'aal2-and-factor-postcheck'"));
});
test('source hashes and graph prevent changed QR, source replacement or stale owner baseline',async()=>{
 const d=JSON.parse(await readFile(new URL('./source-bindings.json',import.meta.url)));assert.ok((await readSources(d)).qrSha256);
 const wrong=structuredClone(d);wrong.files[0].sha256='0'.repeat(64);await assert.rejects(readSources(wrong));
 const path=structuredClone(d);path.files[0].file='../../outside';await assert.rejects(readSources(path));
 const state=structuredClone(d);state.ownerObservedState.unverified_totp_count=0;await assert.rejects(readSources(state));
});
test('real Node Check accepts pinned sources under isolation and rejects wrong manifest, without producing QR or connecting',async()=>{
 const data=await readFile(new URL('./manifest.json',import.meta.url)),pin=createHash('sha256').update(data).digest('hex');
 const run=async hash=>{const p=spawn(process.execPath,['--require',fileURLToPath(new URL('../ui-review/isolate.cjs',import.meta.url)),fileURLToPath(new URL('./runner.mjs',import.meta.url)),'Check',hash],{stdio:['ignore','pipe','pipe'],windowsHide:true,timeout:10000});let out='',err='';p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x);const code=await new Promise((res,rej)=>{p.on('error',rej);p.on('close',res);});return {code,out,err};};
 const ok=await run(pin);assert.equal(ok.code,0,ok.err);assert.equal(JSON.parse(ok.out).status,'EXISTING_TOTP_PACKAGE_CHECKED_NO_CONNECTION');assert.equal(JSON.parse(ok.out).qrDecoded,false);assert.equal(ok.err,'');
 const bad=await run('0'.repeat(64));assert.equal(bad.code,1);assert.equal(JSON.parse(bad.out).status,'EXISTING_TOTP_STOP_NO_RETRY');assert.ok(!bad.out.includes('prompt'));assert.equal(bad.err,'');
});
