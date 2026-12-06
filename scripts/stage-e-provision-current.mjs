// One private development setup entry: catalogue + initial gateways only, never trial/signers/workers.
import assert from 'node:assert/strict';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {open} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseEnv} from 'node:util';
import {assertClaims,runtimeConflict,assertPublicConfig} from './stage-e-provision-v2/policy.mjs';
import {connect,readonly,sessionGuards,targetSnapshot,adminAuthority,requireIndependent} from './stage-e-provision-v2/database.mjs';
import {founderRole,noTrial,planState,matchKeys} from './stage-e-hybrid-v1/database.mjs';
import {exclusive,ancestors,bounded,attempt} from './stage-e-hybrid-v1/evidence.mjs';
import {privateInput} from './stage-e-provision-v2/transport.mjs';
import {validateCampaign,syntheticOrFutureBundle,sealPrivateBundle,gatewaySteps,provisionWithBoundClient} from './stage-e-operational-v1/operations.mjs';
import {authorizeGatewayAdmin,currentGatewayBaseline,currentHistory} from './stage-e-gateway-email.mjs';

const root=resolve(import.meta.dirname,'..'),projectRef='gllsiklbvqpxzucvkehw';
const privateRoot='C:/Users/lenovo/AppData/Local/ContratPro-E-current';
const digest=x=>createHash('sha256').update(x).digest('hex');
const token='E-CATALOG-INITIAL-SEVEN-GATEWAYS-ONE-EMAIL-OTP-NO-TRIAL';
const manifestFile=resolve(root,'scripts/stage-e-provision-current.manifest.json');
const parents=[['scripts/stage-e-hybrid-v1/manifest.json','05ac41fb65be511c5b15838a8bd2c2ff1858d855a23db2e630979deeb419c64f'],['scripts/stage-e-operational-v1/manifest.json','2c095c8652aeccfeed2edd3750eb2ab64ef9caa57c862a1120f8d41900322f1d']];
const newFiles=['scripts/stage-e-provision-current.mjs','scripts/stage-e-provision-current.ps1','scripts/stage-e-provision-current.test.mjs','scripts/stage-e-gateway-email.mjs','scripts/stage-e-gateway-email.test.mjs','supabase/migrations/20261201002900_platform_email_stepup.sql','supabase/verification/stage-e-founder-postcheck.readonly.sql','package.json','package-lock.json','apps/web/package.json','node_modules/@supabase/supabase-js/package.json','node_modules/@supabase/auth-js/package.json','node_modules/@supabase/postgrest-js/package.json','node_modules/pg/package.json'];
const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(s);
const allowedAuthCodes=new Set(['invalid_credentials','email_not_confirmed','user_banned','otp_expired','otp_disabled','over_email_send_rate_limit','over_request_rate_limit','unexpected_failure','bad_jwt']);

/** Public console output is an allowlist; identity/session/preservation bindings remain private. */
export function publicProvisionResult(result){
 const fields=['status','trialStarted','signerDesignated','flagsChanged','serverRestarted','keysMatched','historyRows','preservationVerified','catalogueOutcome','gatewaysOutcome','emailSendOutcome','emailVerifyOutcome'];
 return Object.fromEntries(fields.filter(key=>Object.hasOwn(result,key)).map(key=>[key,result[key]]));
}

export function makeCurrentSdk(createClient,cfg,fetcher){
 assert.equal(typeof fetcher,'function');
 return createClient(cfg.url,cfg.key,{db:{retry:false},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:fetcher}});
}
export function setupFetch(b,fetchImpl,observe){
 assert.equal(b.projectUrl,`https://${projectRef}.supabase.co`);assert.equal(typeof fetchImpl,'function');
 assert.ok(Number.isSafeInteger(b.maxSupabaseRequests)&&b.maxSupabaseRequests>0&&b.maxSupabaseRequests<=30);
 assert.ok(Number.isSafeInteger(b.requestTimeoutMs)&&b.requestTimeoutMs>0&&b.requestTimeoutMs<=7000);let requests=0;
 return async(input,init)=>{
  const u=new URL(typeof input==='string'||input instanceof URL?input:input.url),method=String(init?.method??'GET').toUpperCase();
  let allowed=method==='GET'&&!u.search&&['/auth/v1/user','/auth/v1/.well-known/jwks.json'].includes(u.pathname);
  if(method==='POST'){
   allowed=u.pathname==='/auth/v1/token'&&u.search==='?grant_type=password'||u.pathname==='/auth/v1/logout'&&u.search==='?scope=local';
   if(!u.search&&['/auth/v1/otp','/auth/v1/verify','/rest/v1/rpc/contratpro_billing_platform','/rest/v1/rpc/contratpro_platform_email_status','/rest/v1/rpc/contratpro_platform_email_revoke'].includes(u.pathname)){
    let body;try{body=JSON.parse(init?.body??'{}');}catch{throw Error('E_CURRENT_ENDPOINT_OR_REQUEST_BUDGET');}
    allowed=u.pathname==='/auth/v1/otp'?body.create_user===false:
     u.pathname==='/auth/v1/verify'?body.type==='email'&&typeof body.token==='string'&&/^[0-9]{8}$/.test(body.token):
     u.pathname.endsWith('/contratpro_billing_platform')?body.p_action==='catalog':true;
   }
  }
  if(u.origin!==b.projectUrl||u.username||u.password||u.hash||!allowed||++requests>b.maxSupabaseRequests)throw Error('E_CURRENT_ENDPOINT_OR_REQUEST_BUDGET');
  const timeout=AbortSignal.timeout(b.requestTimeoutMs);
  let response;
  try{response=await fetchImpl(input,{...init,redirect:'error',signal:init?.signal?AbortSignal.any([init.signal,timeout]):timeout});}
  catch{if(observe)await observe({method,path:u.pathname,httpStatus:null});throw Error('E_CURRENT_NETWORK_UNKNOWN_NO_RETRY');}
  if(observe)await observe({method,path:u.pathname,httpStatus:Number.isInteger(response.status)&&response.status>=100&&response.status<=599?response.status:null});
  return response;
 };
}

async function identity(client,b,email){
 const u=await client.auth.getUser(),c=await client.auth.getClaims();
 if(u.error||c.error||!u.data?.user||!c.data?.claims){const error=u.error??c.error;throw Object.assign(Error('E_AUTH_IDENTITY_STOP'),{authDiagnostic:{operation:u.error?'user':'claims',httpStatus:Number.isInteger(error?.status)?error.status:null,authCode:allowedAuthCodes.has(error?.code)?error.code:'other'}});}
 const subject=assertClaims(c.data.claims,u.data.user,b);
 assert.ok(uuid(c.data.claims.session_id)&&['aal1','aal2'].includes(c.data.claims.aal));
 assert.ok(u.data.user.email_confirmed_at&&u.data.user.email?.trim().toLowerCase()===email);
 return {subject,session:c.data.claims.session_id};
}
async function preservation(c,target){
 const r=await c.query(`SELECT jsonb_build_object(
 'authCount',(SELECT count(*) FROM auth.users),
 'authIds',(SELECT encode(sha256(convert_to(COALESCE(string_agg(id::text,',' ORDER BY id),''),'UTF8')),'hex') FROM auth.users),
 'otherRoles',(SELECT encode(sha256(convert_to(COALESCE(string_agg(to_jsonb(m)::text,',' ORDER BY agency_id,membership_id,role_id),''),'UTF8')),'hex') FROM tenancy.membership_roles m WHERE agency_id<>$1::uuid)) AS preservation`,[target.agency_id]);
 assert.ok(r.rows[0]?.preservation);return r.rows[0].preservation;
}
async function currentScope(c,b,target){
 const h=await c.query('SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version LIMIT 31');assert.deepEqual(h.rows.map(x=>x.version),currentHistory);
 const current=await targetSnapshot(c,b.agencyName);
 for(const name of ['agency_id','user_id','membership_id','subject'])assert.equal(current[name],target[name]);
 await founderRole(c,target);await noTrial(c,target);
}
async function lockProof(c,who){
 const r=await c.query(`SELECT p.id FROM app_private.platform_email_sessions p
 JOIN app_private.billing_admin_subjects m ON m.subject=p.subject
 JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active'
 JOIN auth.sessions s ON s.id=p.final_session AND s.user_id=p.subject JOIN auth.users u ON u.id=p.subject
 WHERE p.subject=$1::uuid AND p.final_session=$2::uuid AND p.state='verified'
 AND p.proof_expires_at>clock_timestamp()+interval '60 seconds' AND app_private.platform_email_eligible(p.subject)
 AND (s.not_after IS NULL OR s.not_after>clock_timestamp())
 AND p.email_binding=encode(sha256(convert_to(lower(u.email),'UTF8')),'hex') FOR SHARE OF p`,[who.subject,who.session]);
 assert.equal(r.rows.length,1,'E_CURRENT_PROOF_REVOKED_OR_TOO_SHORT');
}

export async function executeProvision(d){
 const b=d.bindings;assert.equal(b.projectRef,projectRef);validateCampaign(d.campaign);
 assert.deepEqual(d.authorization,{catalogue:true,initialGateways:true,oneEmailOtp:true});assert.match(d.manifestHash,/^[a-f0-9]{64}$/);
 let c=null,phase='private-input',primary=null,answer,keys=null,scope=null,proofTouched=false,authDiagnostic=null;
 let catalogueOutcome='NOT_ATTEMPTED',gatewaysOutcome='NOT_ATTEMPTED',emailSendOutcome='NOT_ATTEMPTED',emailVerifyOutcome='NOT_ATTEMPTED',privateBindings={};
 const sessions=[],connections=[],mark=async(stage,meta={})=>{phase=stage;await d.record(stage,meta);};
 const openDb=async password=>{
  const raw=await d.makeDb(password),state={closed:false};connections.push(state);
  return {query:(text,params)=>raw.query(text,params),async end(){await raw.end();state.closed=true;}};
 };
 const closeDb=async()=>{if(c){const current=c;c=null;await current.end();}};
 const authError=async(operation,error)=>{
  authDiagnostic={operation,httpStatus:Number.isInteger(error?.status)&&error.status>=100&&error.status<=599?error.status:null,authCode:allowedAuthCodes.has(error?.code)?error.code:'other'};
  await d.record('auth-response',authDiagnostic);
  throw Error('E_CURRENT_AUTH_STOP_NO_RETRY');
 };
 const command=async(action,params={})=>{
  assert.ok(['login','begin','sent','failed','claim','invalid','complete'].includes(action));
  await mark('issuer-'+action);let begun=false;
  try{
   await c.query('BEGIN');begun=true;await sessionGuards(c);
   const r=action==='login'?await c.query('SELECT public.contratpro_platform_email_login($1) AS result',[params.emailHash]):
    await c.query('SELECT public.contratpro_platform_email_command($1,$2,$3,$4,$5,$6) AS result',[action,params.subject,params.session,params.challenge,params.browserHash,null]);
   assert.ok(r.rows[0]?.result&&typeof r.rows[0].result==='object');
   await c.query('COMMIT');begun=false;
   const value=r.rows[0].result;
   if(value.ok!==true){await d.record('issuer-rejected',{action,code:['expired','attempts','rate-limited','credentials','forbidden','unknown'].includes(value.code)?value.code:'other'});throw Error('E_CURRENT_ISSUER_STOP_NO_RETRY');}
   return value;
  }finally{if(begun)await c.query('ROLLBACK');}
 };
 try{
  // Collect vault input before Email OTP freshness begins. Local corrections never issue a remote retry.
  const dbPassword=await d.ask('dbPassword'),email=(await d.ask('adminEmail')).trim().toLowerCase(),password=await d.ask('adminPassword');
  assert.ok(email.length<=320&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&password.length>0&&password.length<=128);
  let vaultPass;
  for(let n=0;n<3;n++){const p=await d.ask('vaultPassphrase'),confirm=await d.ask('vaultConfirm');if(p.length>=24&&p.length<=4096&&p===confirm){vaultPass=p;break;}await d.record('local-vault-input-rejected',{remaining:2-n});}
  if(!vaultPass)throw Error('E_CURRENT_LOCAL_INPUT_STOP');
  await mark('sql-preconditions');c=await openDb(dbPassword);
  const target=await currentGatewayBaseline(c,b);
  const plan=await readonly(c,()=>planState(c,d.campaign));
  const before=await readonly(c,()=>preservation(c,target));
  const selected=await command('login',{emailHash:digest(email)});assert.ok(uuid(selected.subject));
  const passwordClient=d.makeAuth();sessions.push(passwordClient);
  await mark('password-login');const login=await passwordClient.auth.signInWithPassword({email,password});
  if(login.error)await authError('password',login.error);
  const initial=await identity(passwordClient,b,email);assert.equal(initial.subject,selected.subject);assert.equal(login.data?.user?.id,selected.subject);
  await readonly(c,async()=>{await requireIndependent(c,initial.subject,target);assert.equal(await adminAuthority(c,initial.subject),true);});
  privateBindings={targetBinding:digest([b.projectRef,target.agency_id,target.membership_id,target.subject,target.user_id].join('|')),adminBinding:digest(b.projectRef+'|'+initial.subject)};
  await mark('private-target-bound',privateBindings);
  scope={...initial,challenge:d.id(),browserHash:digest(d.entropy(32))};assert.ok(uuid(scope.challenge));
  proofTouched=true;await command('begin',scope);
  await mark('email-send-pending');emailSendOutcome='UNKNOWN';
  const send=await passwordClient.auth.signInWithOtp({email,options:{shouldCreateUser:false}});
  if(send.error){if(send.error.status&&send.error.status<500){emailSendOutcome='REJECTED';await command('failed',scope);}await authError('send',send.error);}
  emailSendOutcome='ACKNOWLEDGED';await command('sent',scope);await mark('email-sent');
  let code;
  for(let n=0;n<3;n++){const value=await d.ask('adminOtp');if(/^[0-9]{8}$/.test(value)){code=value;break;}await d.record('local-email-code-format-rejected',{remaining:2-n});}
  if(!code)throw Error('E_CURRENT_LOCAL_CODE_FORMAT_STOP');
  await command('claim',scope);
  const admin=d.makeAuth();sessions.push(admin);await mark('email-verify-pending');emailVerifyOutcome='UNKNOWN';
  const verified=await admin.auth.verifyOtp({email,token:code,type:'email'});code=null;
  if(verified.error){if(verified.error.status&&verified.error.status<500){emailVerifyOutcome='REJECTED';await command('invalid',scope);}await authError('verify',verified.error);}
  const final=await identity(admin,b,email);assert.equal(final.subject,initial.subject);assert.equal(verified.data?.user?.id,initial.subject);
  await command('complete',{...scope,session:final.session});emailVerifyOutcome='ACKNOWLEDGED';
  const revalidate=async()=>{const who=await readonly(c,()=>authorizeGatewayAdmin(admin,c,b,target));assert.equal(who.subject,final.subject);assert.equal(who.session,final.session);assert.ok(who.expiresAt>Date.now()+60000);return who;};
  await revalidate();privateBindings.sessionBinding=digest([b.projectRef,final.subject,final.session].join('|'));await mark('admin-email-proof-verified',privateBindings);
  if(plan){catalogueOutcome='EXACT_EXISTING';}
  else{
   const packet={p_action:'catalog',p_input:{requestId:d.id(),reason:'Catalogue technique de développement, sans paiement ni attribution',plan:{...d.campaign.technicalPlan,id:d.id()}}};
   assert.ok(uuid(packet.p_input.requestId)&&uuid(packet.p_input.plan.id));
   await mark('catalogue-pending',{requestId:packet.p_input.requestId});catalogueOutcome='UNKNOWN';
   const created=await admin.rpc('contratpro_billing_platform',packet);if(created.error)throw Object.assign(Error('E_CURRENT_CATALOGUE_STOP_NO_RETRY'),{code:created.error.code});
   const after=await readonly(c,()=>planState(c,d.campaign));assert.equal(after?.id,packet.p_input.plan.id);
   catalogueOutcome='ACKNOWLEDGED';await mark('catalogue-verified-no-trial');
  }
  await currentGatewayBaseline(c,b);await revalidate();await mark('key-generation-authorized');
  keys=syntheticOrFutureBundle(d.entropy);const sealed=sealPrivateBundle(keys,vaultPass,d.manifestHash);vaultPass=null;
  try{await d.writePrivate('gateway-vault.enc',sealed);}finally{sealed.fill(0);}
  await mark('encrypted-vault-durable');await revalidate();await closeDb();
  await mark('gateway-transaction-pending');
  const keyDb=await openDb(dbPassword);
  let guardRollbackAcknowledged=false,keyCommitSent=false;
  const guarded={async query(text,params){
   if(text==='BEGIN'){
    await keyDb.query('BEGIN');try{await sessionGuards(keyDb);await currentScope(keyDb,b,target);await lockProof(keyDb,final);}catch{await keyDb.query('ROLLBACK');guardRollbackAcknowledged=true;throw Error('E_CURRENT_TRANSACTION_GUARD_STOP');}
    return {rows:[]};
   }
   if(text.startsWith('INSERT INTO ')||text==='COMMIT')await lockProof(keyDb,final);
   if(text==='COMMIT')keyCommitSent=true;
   return keyDb.query(text,params);
  },end:()=>keyDb.end()};
  gatewaysOutcome='UNKNOWN';
  try{await provisionWithBoundClient(guarded,gatewaySteps(d.gateways,keys),{authorized:true,projectRef,exactRouteAndCaVerified:true,privateCaptureVerified:true});}
  catch(e){gatewaysOutcome=e.commitOutcome==='COMMITTED'?'COMMITTED_CLOSURE_UNCONFIRMED':!keyCommitSent&&(guardRollbackAcknowledged||e.rollbackAcknowledged===true)?'NOT_COMMITTED':'UNKNOWN';throw Error('E_CURRENT_GATEWAY_STOP_NO_RETRY');}
  gatewaysOutcome='ACKNOWLEDGED';await mark('gateway-transaction-acknowledged');
  c=await openDb(dbPassword);
  let afterPreservation;
  await readonly(c,async()=>{await currentScope(c,b,target);await matchKeys(c,d.gateways,keys,gatewaySteps);afterPreservation=await preservation(c,target);assert.deepEqual(afterPreservation,before);assert.ok(await planState(c,d.campaign));});
  const variables={};for(const g of d.gateways)if(g.variable)variables[g.variable]=keys[g.id];
  for(const [suffix,k]of [['DELIVERY_ENCRYPTION_KEY','deliveryEncryption'],['DELIVERY_DERIVATION_KEY','deliveryDerivation'],['SHEETS_ENCRYPTION_KEY','sheetsEncryption'],['MAINTENANCE_ACCESS_SECRET','maintenanceBearer']])variables['CONTRATPRO_'+suffix]=keys[k];
  await d.writePrivate('runtime.env',Object.entries(variables).map(([k,v])=>k+'='+v).join('\n')+'\n');
  await mark('setup-postchecks-passed');answer={status:'CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL',trialStarted:false,signerDesignated:false,flagsChanged:false,serverRestarted:false,keysMatched:7,historyRows:30,preservationVerified:true,...privateBindings,preservation:{before,after:afterPreservation}};
 }catch(e){primary=Error(/^E_[A-Z0-9_]+$/.test(e.message??'')?e.message:'E_CURRENT_GUARD_STOP_NO_RETRY');primary.phase=phase;primary.databaseCode=/^(?:[0-9A-Z]{5}|PGRST[0-9]{3})$/.test(e.code??'')?e.code:null;authDiagnostic=e.authDiagnostic??authDiagnostic;}
 finally{
  try{await closeDb();}catch{primary??=Object.assign(Error('E_CURRENT_SQL_CLOSE_UNCONFIRMED'),{phase});}
  try{const ok=connections.every(x=>x.closed);await d.record('sql-connection-disposed',{ok,ownedConnections:connections.length});if(!ok)primary??=Object.assign(Error('E_CURRENT_SQL_CLOSE_UNCONFIRMED'),{phase});}
  catch{primary??=Object.assign(Error('E_CURRENT_JOURNAL_UNCONFIRMED'),{phase});}
  for(const client of sessions){
   let revoked=!proofTouched,loggedOut=false;
   try{if(proofTouched){const result=await client.rpc('contratpro_platform_email_revoke');revoked=!result.error&&result.data?.ok===true;}}catch{/* Still attempt logout; never retry revocation. */}
   try{const result=await client.auth.signOut({scope:'local'});loggedOut=!result.error;}catch{/* Record unconfirmed closure, without a retry. */}
   try{await d.record('private-session-disposed',{ok:revoked&&loggedOut,revoked,loggedOut});}
   catch{primary??=Object.assign(Error('E_CURRENT_JOURNAL_UNCONFIRMED'),{phase});}
   if(!revoked||!loggedOut)primary??=Object.assign(Error('E_CURRENT_AUTH_CLOSE_UNCONFIRMED'),{phase});
  }
  if(keys)for(const k of Object.keys(keys))keys[k]=null;
 }
 const outcomes={catalogueOutcome,gatewaysOutcome,emailSendOutcome,emailVerifyOutcome};
 if(primary){Object.assign(primary,outcomes,{authDiagnostic,privateBindings});throw primary;}return {...answer,...outcomes};
}

export async function verifyManifest(expected){
 assert.match(expected??'',/^[a-f0-9]{64}$/);const bytes=await bounded(manifestFile,1024*1024);assert.equal(digest(bytes),expected);
 const m=JSON.parse(bytes);assert.equal(m.projectRef,projectRef);assert.equal(m.version,1);
 const required=new Set(newFiles);
 for(const [path,hash]of parents){const bytes=await bounded(resolve(root,path),1024*1024);assert.equal(digest(bytes),hash);required.add(path);for(const f of JSON.parse(bytes).files)required.add(f.path);}
 assert.deepEqual(m.files.map(x=>x.path),[...required].sort());
 for(const f of m.files){
  const p=resolve(root,f.path),rel=relative(root,p);assert.ok(rel&&!rel.startsWith('..')&&!isAbsolute(rel));await ancestors(dirname(p));
  assert.equal(digest(await bounded(p,32*1024*1024)),f.sha256);
 }
 return m;
}
async function pin(){
 const required=new Set(newFiles);
 for(const [path,hash]of parents){const bytes=await bounded(resolve(root,path),1024*1024);assert.equal(digest(bytes),hash);required.add(path);for(const f of JSON.parse(bytes).files)required.add(f.path);}
 const files=[];for(const path of [...required].sort()){const bytes=await bounded(resolve(root,path),32*1024*1024);files.push({path,sha256:digest(bytes),bytes:bytes.length});}
 const bytes=Buffer.from(JSON.stringify({version:1,projectRef,status:'OFFLINE_PREPARED_OWNER_EXECUTION_REQUIRES_SEPARATE_AUTHORIZATION',parents,trialPathPresent:false,files},null,2)+'\n');
 await exclusive(manifestFile,bytes);return digest(bytes);
}
function assertPrivateRuntime(){
 if(runtimeConflict(process.env)||Object.keys(process.env).some(k=>/^CONTRATPRO_/i.test(k))||globalThis[Symbol.for('contratpro.isolated-verification')]===true)
  throw Error('E_CURRENT_PRIVATE_RUNTIME_CONFLICT_NEVER_CLEAR_OR_OVERRIDE');
}
async function cli(){
 const [action,hash,capture]=process.argv.slice(2);const emit=x=>process.stdout.write(JSON.stringify({kind:'result',...x})+'\n');
 let full,journal,input,timer,phase='offline-bindings';
 try{
  if(action==='Pin'){emit({status:'CURRENT_MANIFEST_CREATED_OFFLINE_NO_CONNECTION',sha256:await pin()});return;}
  assert.ok(['Check','Prepare','Provision'].includes(action));await verifyManifest(hash);assertPrivateRuntime();
  const b=JSON.parse(await bounded(resolve(root,'scripts/stage-e-provision-v2/bindings.json')));
  for(const [file,sha]of [[b.nodeFile,b.nodeSha256],[b.caFile,b.caSha256]])assert.equal(digest(await bounded(file,128*1024*1024)),sha);
  if(action==='Check'){emit({status:'CURRENT_PROVISION_ENTRY_VERIFIED_NO_CONNECTION',projectRef,trialPathPresent:false});return;}
  full=await attempt(privateRoot,capture,hash);
  if(action==='Prepare'){emit({status:'CURRENT_PRIVATE_ATTEMPT_PREPARED_NO_CONNECTION',capture:full});return;}
  const a=JSON.parse(await bounded(resolve(full,'authorization.json')));
  assert.equal(a.action,'Provision');assert.equal(a.packageHash,hash);assert.equal(a.token,token);
  assert.ok(a.start<=Date.now()&&a.end>Date.now()&&a.end-a.start<=15*60000);
  assert.deepEqual(a.scope,{catalogue:true,initialGateways:true,oneEmailOtp:true});
  await exclusive(resolve(full,'used.json'),JSON.stringify({action,packageHash:hash,start:Date.now()}));
  journal=await open(resolve(full,'events.jsonl'),'wx',0o600);
  const record=async(stage,meta={})=>{phase=stage;await journal.writeFile(JSON.stringify({at:new Date().toISOString(),stage,...meta})+'\n');await journal.sync();
   if(stage==='local-vault-input-rejected'||stage==='local-email-code-format-rejected')process.stdout.write(JSON.stringify({kind:'notice',code:stage==='local-vault-input-rejected'?'VAULT_REQUIREMENTS':'EMAIL_CODE_8_DIGITS',remaining:meta.remaining})+'\n');
  };
  const artifacts=[];const writePrivate=async(name,bytes)=>{assert.ok(['gateway-vault.enc','runtime.env'].includes(name));await exclusive(resolve(full,name),bytes);artifacts.push({name,sha256:digest(bytes),bytes:Buffer.byteLength(bytes)});};
  timer=setTimeout(async()=>{try{await exclusive(resolve(full,'deadline.json'),JSON.stringify({status:'CURRENT_DEADLINE_STOP_NO_RETRY',stage:phase,remoteSessionClosure:'UNCONFIRMED_REVIEW_CHECKPOINTS'}));}finally{process.exit(1);}},Math.max(1,a.end-Date.now()));
  // Proven private loader: parse without dotenv/framework loading; extract URL/public key only.
  const envFile=resolve(root,b.publicConfigFile);await ancestors(dirname(envFile));const cfg=assertPublicConfig(parseEnv((await bounded(envFile)).toString('utf8')),b);
  const {Client}=await import('pg'),{createClient}=await import('@supabase/supabase-js');input=privateInput();
  const fetcher=setupFetch({...b,requestTimeoutMs:Math.min(b.requestTimeoutMs,7000)},fetch,meta=>record('network-response',meta));
  const result=await executeProvision({bindings:b,manifestHash:hash,authorization:a.scope,
   campaign:JSON.parse(await bounded(resolve(root,'scripts/stage-e-operational-v1/campaign.json'))),gateways:JSON.parse(await bounded(resolve(root,'scripts/stage-e-operational-v1/gateways.json'))),
   ask:name=>input.ask(name),record,writePrivate,entropy:randomBytes,id:randomUUID,makeDb:password=>connect(b,password,Client),makeAuth:()=>makeCurrentSdk(createClient,cfg,fetcher)});
  await exclusive(resolve(full,'receipt.json'),JSON.stringify({manifestHash:hash,action,finished:new Date().toISOString(),...result,artifacts},null,2));emit(publicProvisionResult(result));
 }catch(e){
  const result={status:'CURRENT_PROVISION_STOP_NO_RETRY',stage:e.phase??phase,reason:/^E_[A-Z0-9_]+$/.test(e.message??'')?e.message:'E_CURRENT_BINDING_OR_GUARD',
   catalogueOutcome:e.catalogueOutcome??'NOT_ESTABLISHED',gatewaysOutcome:e.gatewaysOutcome??'NOT_ESTABLISHED',emailSendOutcome:e.emailSendOutcome??'NOT_ESTABLISHED',emailVerifyOutcome:e.emailVerifyOutcome??'NOT_ESTABLISHED',databaseCode:e.databaseCode??null,authDiagnostic:e.authDiagnostic??null};
  if(full){try{await exclusive(resolve(full,'failure.json'),JSON.stringify({...result,privateBindings:e.privateBindings??null},null,2));}catch{/* Never overwrite an earlier receipt. */}}
  emit(result);process.exitCode=1;
 }finally{clearTimeout(timer);input?.close();if(journal)await journal.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await cli();
