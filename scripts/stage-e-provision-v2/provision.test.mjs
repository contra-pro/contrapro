import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {Readable,Writable} from 'node:stream';import {spawn} from 'node:child_process';import {parse} from 'pgsql-parser';
import {runtimeConflict,assertPublicConfig,assertClaims,boundedFetch,tokens} from './policy.mjs';import {decodeFrame,privateInput} from './transport.mjs';import {execute} from './workflow.mjs';import {connect} from './database.mjs';
const b=JSON.parse(await readFile(new URL('./bindings.json',import.meta.url))),campaign=JSON.parse(await readFile(new URL('../stage-e-operational-v1/campaign.json',import.meta.url))),gateways=JSON.parse(await readFile(new URL('../stage-e-operational-v1/gateways.json',import.meta.url)));
const founder='10000000-0000-4000-8000-000000000001',admin='10000000-0000-4000-8000-000000000002',aid='10000000-0000-4000-8000-000000000003';
const claims=(id,aal='aal1')=>({sub:id,iss:b.projectUrl+'/auth/v1',aud:'authenticated',role:'authenticated',exp:Date.now()/1000+3600,aal});
const frame=(name,value)=>JSON.stringify({name,base64:Buffer.from(value).toString('base64')});
test('runtime permits only absent/blank/exact DNS, preserves caller environment',()=>{
 for(const NODE_OPTIONS of [undefined,'','  ','--dns-result-order=ipv4first']){const env=NODE_OPTIONS===undefined?{}:{NODE_OPTIONS};const copy={...env};assert.equal(runtimeConflict(env),null);assert.deepEqual(env,copy);}
 for(const NODE_OPTIONS of [' --dns-result-order=ipv4first','--dns-result-order=ipv4first ','--dns-result-order=ipv4first --require x','--import x','--inspect','--loader x','--require isolate.cjs','--trace-warnings','--dns-result-order=verbatim','\ufeff','\u0085'])assert.equal(runtimeConflict({NODE_OPTIONS}),'NODE_OPTIONS');
 assert.equal(runtimeConflict({node_options:'--inspect'}),'NODE_OPTIONS');
 for(const name of ['PGPASSWORD','SUPABASE_SERVICE_ROLE_KEY','NEXT_PUBLIC_SUPABASE_URL','NODE_TLS_REJECT_UNAUTHORIZED','SSLKEYLOGFILE','NODE_EXTRA_CA_CERTS','B2_PASSWORD','HTTPS_PROXY','http_proxy','NODE_USE_ENV_PROXY','SSL_CERT_FILE'])assert.equal(runtimeConflict({[name]:'synthetic'}),name);
});
test('private secret framing preserves UTF-8 and rejects wrong/truncated/oversized/invalid input',()=>{
 const v='SYNTHETIC-français-عربي-🔐-only';assert.equal(decodeFrame(frame('vaultPassphrase',v),'vaultPassphrase'),v);
 for(const line of ['{}','{',frame('adminPassword',v),frame('vaultPassphrase',''),frame('vaultPassphrase','x\ny'),frame('vaultPassphrase','x'.repeat(4097)),JSON.stringify({name:'vaultPassphrase',base64:'/w=='}),'x'.repeat(16385)])assert.throws(()=>decodeFrame(line,'vaultPassphrase'),/^Error: E_PRIVATE_INPUT_FRAME$/);
});
test('actual asynchronous stdin parser accepts split Unicode frames without echo',async()=>{
 const value='SYNTHETIC-français-عربي-🔐-only',line=frame('vaultPassphrase',value)+'\n';let output='';
 const io=privateInput(Readable.from([Buffer.from(line.slice(0,13)),Buffer.from(line.slice(13))]),new Writable({write(chunk,_,cb){output+=chunk;cb();}}));assert.equal(await io.ask('vaultPassphrase'),value);io.close();assert.ok(!output.includes(value));assert.equal(JSON.parse(output).kind,'prompt');
 const bad=privateInput(Readable.from(['x'.repeat(16385)]),new Writable({write(c,e,cb){cb();}}));await assert.rejects(bad.ask('vaultPassphrase'),/E_PRIVATE_INPUT_FRAME/);bad.close();
});
test('real Node child stdin protocol is Unicode-safe and stdout contains no secret',async()=>{
 const child=spawn(process.execPath,['--require',new URL('../ui-review/isolate.cjs',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1'),new URL('./secret-transport-probe.mjs',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1')],{stdio:['pipe','pipe','pipe'],windowsHide:true});let output='',errors='';child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>errors+=x);child.stdin.write(frame('vaultPassphrase','SYNTHETIC-français-عربي-🔐-only')+'\n');
 const exit=await new Promise((res,rej)=>{child.on('error',rej);child.on('close',res);});assert.equal(exit,0,errors);const lines=output.trim().split('\n').map(x=>JSON.parse(x));assert.equal(lines.at(-1).unicodePreserved,true);assert.ok(!output.includes('SYNTHETIC'));assert.equal(errors,'');
});
test('public config rejects backend credentials and project drift',()=>{
 assert.ok(assertPublicConfig({NEXT_PUBLIC_SUPABASE_URL:b.projectUrl,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_SYNTHETIC'},b));
 for(const key of ['sb_secret_SYNTHETIC','x.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.x'])assert.throws(()=>assertPublicConfig({NEXT_PUBLIC_SUPABASE_URL:b.projectUrl,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key},b));
 assert.throws(()=>assertPublicConfig({NEXT_PUBLIC_SUPABASE_URL:'https://other.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_x'},b));
});
test('JWT identity/issuer/audience/expiry/AAL2 assertions all remain mandatory',()=>{
 assert.equal(assertClaims(claims(admin,'aal2'),{id:admin},b,true),admin);
 for(const patch of [{sub:founder},{iss:'https://other/auth/v1'},{aud:'anon'},{role:'service_role'},{exp:'9999999999'},{exp:0},{aal:'aal1'}])assert.throws(()=>assertClaims({...claims(admin,'aal2'),...patch},{id:admin},b,true));
});
test('network allowlist blocks recovery/signup/providers/redirects and caps requests',async()=>{
 let n=0;const f=boundedFetch({...b,maxSupabaseRequests:2},async(u,init)=>{assert.equal(init.redirect,'error');assert.ok(init.signal);n++;return new Response('{}');});
 for(const p of ['/auth/v1/recover','/auth/v1/signup','/auth/v1/otp','/rest/v1/tenancy.agencies'])await assert.rejects(f(b.projectUrl+p),/E_ENDPOINT/);
 await assert.rejects(f('https://example.com/auth/v1/user'),/E_ENDPOINT/);await f(b.projectUrl+'/auth/v1/user');await f(b.projectUrl+'/rest/v1/rpc/contratpro_a1');await assert.rejects(f(b.projectUrl+'/auth/v1/user'),/E_ENDPOINT/);assert.equal(n,2);
});
function harness(options={}){
 const events=[],queries=[],files=new Map(),rpcs=[],sessions=[];let entropyCalls=0,connectionCount=0,bootstrapInserted=false;
 const values={binding_matches:true,owner_preserved:true,manage_preserved:true,expected_explicit_permissions_present:true,technical_plan_matches:true,trial_active:true,trial_duration_matches:true,finite_limits_match:true,features_match:true,explicit_sign_permission:true,active_agency_count:1,active_creator_membership_count:1,subscription_count:1,enabled_founder_signer_count:1,gateways:gateways.map(g=>({name:g.id,present:true}))};
 const query=async(text,params)=>{
  queries.push({text,params});if(options.failSql?.(text))throw Object.assign(Error('private synthetic diagnostic'),{code:'42501'});
  if(text.includes(' AS post_setup;'))return {rows:[{post_setup:values}]};
  if(text.includes('AS agency_id,a.created_by_user_id'))return {rows:[{agency_id:aid,user_id:founder,membership_id:founder,subject:founder,revision:0}]};
  if(text.includes('AS mapped'))return {rows:[{mapped:bootstrapInserted||options.mapped!==false}]};
  if(text.includes('AS memberships'))return {rows:[{memberships:options.member?1:0}]};
  if(text.startsWith('WITH n AS (INSERT INTO platform.admin_identities')){bootstrapInserted=true;return {rowCount:1,rows:[]};}
  if(text.includes('AS count'))return {rows:[{count:text.includes('JOIN platform.admin_identities')?(options.activeAdmins??1):text.includes('tenancy.membership_roles')?1:0}]};
  if(text.includes('SELECT version FROM'))return {rows:Array.from({length:options.historyDrift?28:29},(_,i)=>({version:String(i).padStart(4,'0')}))};
  if(text.startsWith('SELECT current_setting('))return {rows:[{value:options.loggingNeedsSet?'1':'0'}]};
  if(text.includes('AS no_old_ciphertext'))return {rows:[{no_old_ciphertext:!options.oldCiphertext}]};
  if(text.includes('AS ok'))return {rows:[{ok:!options.bindingDrift}]};
  if(text.includes('AS configured'))return {rows:[{configured:0}]};
  if(text.includes('AS matches'))return {rows:[{matches:true}]};
  if(text.startsWith('INSERT INTO app_private.')&&text.includes('(singleton,secret)'))return {rows:[{singleton:true}],rowCount:1};
  return {rows:[]};
 };
 const authClient=()=>{
  const id=sessions.length===0?(options.adminIsFounder?founder:admin):founder;let aal='aal1';const s={id,disposed:false};sessions.push(s);
  return {auth:{
   async signInWithPassword(){if(options.loginFail)return {error:{}};return {data:{user:{id}}};},async getUser(){return {data:{user:{id}}};},async getClaims(){return {data:{claims:claims(id,aal)}};},async signOut({scope}){assert.equal(scope,'local');s.disposed=true;return {};},
   mfa:{async listFactors(){return {data:{all:options.noFactor?[]:[{id:admin}],totp:options.noFactor?[]:[{id:admin,status:'verified'}]}};},async enroll(){events.push('ENROLL');return {data:{id:admin,totp:{qr_code:'<svg>synthetic only</svg>'}}};},async challengeAndVerify(){if(options.mfaFail)return {error:{}};aal='aal2';return {data:{}};}}
  },async rpc(name,args){rpcs.push({name,args,id,aal});if(options.rpcFail===name)return {error:{code:'42501',message:'private diagnostic'}};return {data:{ok:true}};}};
 };
 const d={bindings:b,campaign,gateways,ask:async name=>name==='adminOtp'?'123456':name.startsWith('vault')?'SYNTHETIC-only-عربي-passphrase-1234':'SYNTHETIC-PRIVATE-INPUT',makeDb:async()=>{connectionCount++;return {query,end:async()=>{events.push('SQL-END');}};},makeAuth:authClient,
  record:async(name)=>{await Promise.resolve();events.push(name);if(options.recordFail===name)throw Error('E_DURABLE_CHECKPOINT_FAILED');},writePrivate:async(name,value)=>{assert.ok(!files.has(name));files.set(name,value);events.push('WRITE:'+name);},readSource:path=>readFile(new URL(path,import.meta.url),'utf8'),entropy:size=>{entropyCalls++;return Buffer.alloc(size,entropyCalls);},notice:()=>{}};
 return {d,events,queries,rpcs,files,sessions,get entropyCalls(){return entropyCalls;},get connectionCount(){return connectionCount;}};
}
test('Assess is read-only, no Auth password attempt, no keys or mutations',async()=>{const h=harness({activeAdmins:0});const r=await execute('Assess',h.d);assert.equal(r.requiresBootstrap,true);assert.equal(h.sessions.length,0);assert.equal(h.entropyCalls,0);assert.ok(h.queries.some(q=>q.text==='ROLLBACK'));assert.ok(!h.queries.some(q=>/^(?:INSERT|WITH n AS|BEGIN;)/.test(q.text)));});
test('missing platform mapping rejects before founder login, entropy or database mutation',async()=>{const h=harness({mapped:false});await assert.rejects(execute('Run',h.d),/E_PLATFORM_MAPPING_REQUIRED/);assert.equal(h.sessions.length,1);assert.equal(h.entropyCalls,0);assert.ok(h.sessions.every(s=>s.disposed));assert.ok(!h.queries.some(q=>q.text.startsWith('INSERT')));});
test('founder/tenant member, bad login and failed MFA cannot acquire platform authority',async()=>{for(const o of [{adminIsFounder:true},{member:true},{loginFail:true},{mfaFail:true}]){const h=harness(o);await assert.rejects(execute('Run',h.d));assert.equal(h.entropyCalls,0);assert.ok(h.sessions.every(s=>s.disposed));}});
test('MFA enrollment is explicit, independent, no mapping or implicit fallback',async()=>{const h=harness({noFactor:true});await assert.rejects(execute('Run',h.d),/E_MFA_ENROLLMENT_REQUIRED/);assert.ok(!h.events.includes('ENROLL'));const e=harness({noFactor:true});assert.equal((await execute('EnrollAdminTotp',e.d)).status,'INDEPENDENT_TOTP_VERIFIED_NO_PLATFORM_MAPPING_CREATED');assert.ok(e.files.has('mfa-enrollment.html'));assert.equal(e.entropyCalls,0);assert.equal(e.rpcs.length,0);});
test('platform bootstrap requires zero existing admins and real independent AAL2; no grants/claims spoofing',async()=>{const h=harness({mapped:false,activeAdmins:0});assert.match((await execute('BootstrapAdmin',h.d)).status,/POSTCHECK_PASSED/);assert.equal(h.entropyCalls,0);assert.ok(h.events.indexOf('platform-bootstrap-commit-pending')<h.events.indexOf('platform-bootstrap-committed'));assert.equal(h.queries.filter(q=>q.text.startsWith('WITH n AS')).length,1);assert.ok(!h.queries.some(q=>/SET ROLE|request.jwt|^GRANT/.test(q.text)));const drift=harness({mapped:false});await assert.rejects(execute('BootstrapAdmin',drift.d),/E_EXISTING_ADMIN/);});
test('platform bootstrap unknown COMMIT stays unknown and disposes the private sessions',async()=>{const h=harness({mapped:false,activeAdmins:0,failSql:t=>t==='COMMIT'});await assert.rejects(execute('BootstrapAdmin',h.d),e=>e.commitOutcome==='UNKNOWN');assert.ok(!h.events.includes('platform-bootstrap-committed'));assert.ok(h.sessions.every(s=>s.disposed));assert.equal(h.queries.filter(q=>q.text.startsWith('WITH n AS')).length,1);});
test('history, preservation, logging or durable-checkpoint failure stops before secrets',async()=>{for(const o of [{historyDrift:true},{oldCiphertext:true},{bindingDrift:true},{loggingNeedsSet:true,failSql:t=>t.startsWith('SET LOCAL log_parameter')},{recordFail:'complete-preflight-passed'}]){const h=harness(o);await assert.rejects(execute('Run',h.d));assert.equal(h.entropyCalls,0);assert.equal(h.files.size,0);}});
test('complete workflow uses immutable tenant bootstrap, seven parameterized keys and three guarded real-JWT RPC paths',async()=>{
 const h=harness(),r=await execute('Run',h.d);assert.equal(r.status,'TEST_AGENCY_PROVISIONING_POSTCHECK_PASSED');assert.equal(h.entropyCalls,11);assert.equal(h.files.size,2);assert.ok(h.files.has('gateway-vault.enc'));assert.equal(h.files.get('runtime.env').trim().split('\n').length,10);
 assert.deepEqual(h.rpcs.map(r=>r.name),['contratpro_billing_platform','contratpro_billing_agency','contratpro_a1']);assert.equal(h.rpcs[0].id,admin);assert.equal(h.rpcs[0].aal,'aal2');assert.equal(h.rpcs[1].id,founder);assert.equal(h.rpcs[1].args.p_agency_id,aid);
 assert.equal(h.queries.filter(q=>q.text.startsWith('INSERT INTO app_private.')&&q.text.includes('(singleton,secret)')).length,7);assert.ok(h.sessions.every(s=>s.disposed));assert.equal(r.activeFlagsChanged,false);
 assert.ok(h.events.indexOf('encrypted-vault-durable')<h.events.indexOf('founder-role-started'));assert.ok(h.events.indexOf('independent-postcheck-passed')<h.events.indexOf('WRITE:runtime.env'));
 for(const {text}of h.queries)await parse(text);
});
test('post-commit RPC failure retains encrypted vault and earlier checkpoints, never replays or stages runtime',async()=>{const h=harness({rpcFail:'contratpro_billing_agency'});await assert.rejects(execute('Run',h.d),/E_GUARDED_RPC_STOP_NO_RETRY/);assert.ok(h.events.includes('gateways-committed-and-matched'));assert.ok(h.files.has('gateway-vault.enc'));assert.ok(!h.files.has('runtime.env'));assert.equal(h.rpcs.filter(r=>r.name==='contratpro_billing_agency').length,1);assert.ok(h.sessions.every(s=>s.disposed));});
test('TLS route/CA/client settings are immutable and connection failure is sanitized',async()=>{
 let config,ended=false;class Client{constructor(c){config=c;}on(){}async connect(){throw Error('private');}async end(){ended=true;}}
 await assert.rejects(connect(b,'SYNTHETIC-PASSWORD',Client),/^Error: E_SQL_CONNECT_STOP_NO_RETRY$/);assert.equal(ended,true);assert.equal(config.ssl.rejectUnauthorized,true);assert.equal(config.ssl.servername,b.host);assert.equal(config.host,b.host);assert.equal(config.port,5432);assert.equal(config.connectionTimeoutMillis,10000);
});
test('PowerShell/Node safety contracts preserve unique attempts, ACLs, confirmations, no environment mutation or detached process',async()=>{
 const ps=await readFile(new URL('./operator.ps1',import.meta.url),'utf8'),runner=await readFile(new URL('./runner.mjs',import.meta.url),'utf8');
 for(const token of Object.values(tokens))assert.ok(ps.includes(token));for(const text of ['Assert-NoLinks','Assert-PrivateAcl','FileMode]::CreateNew','NewGuid','Read-Host','AsSecureString','ZeroFreeBSTR','UseShellExecute=$false','operator-exit.json'])assert.ok(ps.includes(text));
 assert.ok(!/SetEnvironmentVariable|Remove-Item|Start-Process|ExecutionPolicy Bypass|\$env:\w+\s*=/.test(ps));assert.match(runner,/open\(file,'wx'/);assert.match(runner,/E_PRIVATE_RUNTIME_CONFLICT_NEVER_CLEAR_OR_OVERRIDE/);assert.match(runner,/used.json/);
});
