import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import {composedFixture} from './e4-composed';
import {SigningEngine} from '../../../../../apps/web/src/signing/service';
export {SigningEngine};
import {SigningFault,type Session,type SigningRepository,consent} from '../../../../../apps/web/src/signing/model';
import {type Artifact} from '../../../../../apps/web/src/documents/model';

type Database=Parameters<typeof composedFixture>[0];
/** Actual SQL, renderer, consent and signature engine. Auth facade and object
 * Storage remain explicit local synthetic boundaries; no remote acceptance. */
export async function amendmentFixture(db:Database,options:{base?:Parameters<typeof composedFixture>[1];workflowActive?:boolean;bridge?:boolean;documentCommand?:Parameters<typeof composedFixture>[2]}={}){
 const f=await composedFixture(db,options.base,options.documentCommand),secret='b'.repeat(64);
 if(!options.workflowActive)await f.activateWorkflow();
 const a3=readFileSync(new URL('../../../../../supabase/migration-drafts/20261125002300_signing_reminders_recovery.sql',import.meta.url),'utf8');
 await db.exec(a3.replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,'').replace(/ROLLBACK;\s*$/,'COMMIT;'));
 const b1=readFileSync(new URL('../../../../../supabase/migration-drafts/20261127002800_internal_signature_representation.sql',import.meta.url),'utf8');
 await db.exec(b1.replace(/DO \$guard\$[\s\S]*?END \$guard\$;/,'').replace(/ROLLBACK;\s*$/,'COMMIT;'));
 await db.query('INSERT INTO app_private.signing_gateway_key(secret) VALUES($1)',[secret]);
 await f.a1('signer-grant',{requestId:f.key(),membershipId:f.id(11),revision:0,enabled:true,name:'Synthetic agency signer'});
 const signingRpc=async<T>(aid:string|null,action:string,input:object):Promise<T>=>{
  const payload=JSON.stringify({...aid?{agencyId:aid}:{},action,input}),mac=createHmac('sha256',Buffer.from(secret,'hex')).update(payload).digest('hex');
  const value=await f.asUser<{ok:boolean;value:T;code:ConstructorParameters<typeof SigningFault>[0]}>(`SELECT public.contratpro_signing_${aid?'agency':'public'}($1,$2) AS value`,[payload,mac]);
  if(!value.ok)throw new SigningFault(value.code);return value.value;
 };
 const repo:SigningRepository={call:signingRpc},signing=new SigningEngine(repo,f.store,secret);
 const capture=(s:Session,client=false)=>({typedName:client?s.clientName:'Synthetic agency signer',reviewed:true,identityConfirmed:true,consent:true,consentVersion:consent[s.locale].version,reviewedChecksum:client?s.intermediate!.checksum:s.original.checksum,executionRecordVersion:'b1-v1'});
 async function signAgency(s:Session){return signing.agencySign(f.agency,{sessionId:s.id,version:s.version,requestId:f.key(),capture:capture(s)});}
 async function clientAccess(s:Session){
  const invite=await signing.invite(f.agency,{sessionId:s.id,version:s.version,requestId:f.key(),renew:false},'http://localhost','fr');
  const token=invite.url.split('token=')[1]!,verified=await signing.verify(token,invite.code,f.key());
  return {token,verified};
 }
 async function clientConsent(s:Session){
  const {token,verified}=await clientAccess(s);
  return signing.clientSign(token,{version:verified.session.version,requestId:f.key(),challengeId:verified.challengeId,capture:capture(verified.session,true)});
 }
 async function documentRoot(){
  const r=await f.fresh(true),originalTemplate=await f.template();
  const t=await f.service.save({templateId:f.key(),expectedRevision:0,name:'Synthetic signable amendment basis',sourceVersionId:originalTemplate.id,
   config:{...originalTemplate.config,signatures:[{party:'agency',page:1,x:20,y:700,width:230,height:30},{party:'client',page:1,x:300,y:700,width:230,height:30}]}});
  await f.configure(r.id,t.id);await f.service.preview(r.id,f.key());
  const confirmed=await f.confirm(r),artifact:Artifact=await f.service.generate({rentalId:r.id,rentalVersion:Number(confirmed.version),templateVersionId:t.id,issueDate:f.dates.today,custom:{},status:'issued',requestId:f.key()});
  return {...r,version:Number(confirmed.version),artifact,template:t};
 }
 async function root(){
  const r=await documentRoot(),artifact=r.artifact;
  let s=await signing.create(f.agency,{artifactId:artifact.id,requestId:f.key(),locale:'fr',assurance:'simple',providerId:null});
  s=await signAgency(s);s=await clientConsent(s);s=await signing.finalize(f.agency,s.id);
  return {...r,session:s};
 }
 async function activateAmendments(){
  const sql=readFileSync(new URL('../../../../../supabase/migration-candidates/sql-editor-0038-documentary-amendments/20261209003800_documentary_amendments.sql',import.meta.url),'utf8');
  for(const name of ['ELIGIBILITY','RESERVATIONS','KERNEL','DOCUMENTS','SIGNING','COMMANDS']){
   const body=sql.split(`-- AMENDMENT ${name} BEGIN\n`)[1]?.split(`-- AMENDMENT ${name} END`)[0];
   if(!body)throw Error(`AMENDMENT_${name}_MISSING`);await db.exec(`BEGIN;${body}COMMIT;`);
  }
  // Test-only private-kernel bridge. It is NOT part of the candidate or an
  // authority/journal qualification; the native integrated gate is separate.
  if(options.bridge!==false)await db.exec(`CREATE FUNCTION public.synthetic_amendment_kernel(uuid,uuid,integer,uuid,jsonb) RETURNS jsonb
   LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ SELECT app_private.a38_effect($1,$2,$3,$4,$5) $$;
   ALTER FUNCTION public.synthetic_amendment_kernel(uuid,uuid,integer,uuid,jsonb) OWNER TO contratpro_rental_writer;
   REVOKE ALL ON FUNCTION public.synthetic_amendment_kernel(uuid,uuid,integer,uuid,jsonb) FROM PUBLIC;
   GRANT EXECUTE ON FUNCTION public.synthetic_amendment_kernel(uuid,uuid,integer,uuid,jsonb) TO authenticated;`);
 }
 const kernel=(r:{id:string;version:number},input:object,req=f.key(),sub=f.subject,agency=f.agency)=>f.asUser('SELECT public.synthetic_amendment_kernel($1,$2,$3,$4,$5::jsonb) AS value',[agency,r.id,r.version,req,input],sub);
 async function signedAmendment(r:Awaited<ReturnType<typeof root>>){
  const a=await kernel(r,{action:'propose',end:new Date(Date.parse(r.end)+86400000).toISOString(),templateVersionId:r.template.id,issueDate:f.dates.today,custom:{}});
  await f.service.preview(r.id,f.key(),String(a.id));
  const artifact=await f.service.generate({rentalId:r.id,rentalVersion:r.version,templateVersionId:r.template.id,issueDate:f.dates.today,custom:{},status:'issued',requestId:f.key(),amendmentId:String(a.id)});
  let session=await signing.create(f.agency,{artifactId:artifact.id,requestId:f.key(),locale:'fr',assurance:'simple',providerId:null});
  session=await signAgency(session);session=await clientConsent(session);session=await signing.finalize(f.agency,session.id);
  return {a,artifact,session};
 }
 return {...f,signing,signingRpc,capture,signAgency,clientConsent,clientAccess,documentRoot,root,activateAmendments,kernel,signedAmendment};
}
