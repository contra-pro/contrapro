import {PDFDocument} from 'pdf-lib';
import {readFileSync} from 'node:fs';
import {Documents,type DocumentRepository} from '../../../../../apps/web/src/documents/service';
import type {PrivateStorage} from '../../../../../apps/web/src/documents/storage';
import {sha256} from '../../../../../apps/web/src/documents/uploads';
import {financialFixture} from './e4-financial';
type Database=Parameters<typeof financialFixture>[0];

/** Actual document service/renderer and PostgreSQL; only object bytes are an
 * explicit in-memory Storage fake. No provider, worker or remote credentials. */
export async function composedFixture(db:Database,provided?:Awaited<ReturnType<typeof financialFixture>>,documentCommand?:(action:string,input:object)=>Promise<unknown>){
 const f=provided??await financialFixture(db),secret='6'.repeat(64),objects=new Map<string,Uint8Array>();
 // A dedicated synthetic plan enables the existing Storage quota admission.
 // Keep its real trigger active; never widen an end-user permission or edit
 // a previously qualified plan fixture.
 const plan=f.key();await db.query(`INSERT INTO app_private.billing_plans SELECT (jsonb_populate_record(NULL::app_private.billing_plans,to_jsonb(p)||jsonb_build_object('id',$1::text,'plan_key','e44_documents','features',p.features||'["storage"]'::jsonb))).* FROM app_private.billing_plans p WHERE plan_key='e4_local'`,[plan]);
 await db.query('UPDATE app_private.billing_subscriptions SET plan_id=$1 WHERE agency_id IN($2,$3)',[plan,f.agency,f.other]);
 await db.query('INSERT INTO app_private.document_renderer_key(secret) VALUES($1)',[secret]);
 const doc=<T=Record<string,unknown>>(action:string,input:object={},sub=f.subject,agency=f.agency)=>documentCommand&&sub===f.subject&&agency===f.agency&&['select','draft-configure'].includes(action)
  ?documentCommand(action,input) as Promise<T>:f.asUser<T>('SELECT public.contratpro_documents($1,$2,$3::jsonb) AS value',[agency,action,input],sub);
 let failUpload=false,losePreviewReply=false;
 const repo:DocumentRepository={async call<T>(agency:string,action:string,input:object){const result=await doc<T>(action,input,f.subject,agency);if(action==='preview-finish'&&losePreviewReply){losePreviewReply=false;throw Error('Synthetic preview response lost after commit');}return result;}};
 const store:PrivateStorage={
  async put(key,bytes){
   if(failUpload)throw Error('Synthetic storage unavailable');
   const prior=objects.get(key);if(prior&&sha256(prior)!==sha256(bytes))throw Error('Synthetic immutable storage conflict');
   objects.set(key,new Uint8Array(bytes));
   await db.query(`INSERT INTO storage.objects(bucket_id,name,metadata) SELECT 'contract-documents',$1,jsonb_build_object('size',$2::integer) WHERE NOT EXISTS(SELECT FROM storage.objects WHERE bucket_id='contract-documents' AND name=$1)`,[key,bytes.length]);
  },
  async get(key){const bytes=objects.get(key);if(!bytes)throw Error('Synthetic storage object missing');return new Uint8Array(bytes);},
  async remove(key){objects.delete(key);await db.query("DELETE FROM storage.objects WHERE bucket_id='contract-documents' AND name=$1",[key]);}
 };
 const service=new Documents(f.agency,repo,store,new Uint8Array(),undefined,secret);
 const pdf=await PDFDocument.create();pdf.addPage([595,842]);const bytes=await pdf.save();
 const config={locale:'fr' as const,custom:[],signatures:[],mappings:[
  {field:'agency.name',required:true,page:1,x:20,y:20,width:500,height:24,fontSize:10,rtl:false},
  {field:'primaryDriver.fullName',required:true,page:1,x:20,y:50,width:500,height:24,fontSize:10,rtl:false},
  {field:'secondaryDriver.fullName',required:false,page:1,x:20,y:80,width:500,height:24,fontSize:10,rtl:false},
  {field:'rental.totalMinor',required:true,page:1,x:20,y:110,width:500,height:24,fontSize:10,rtl:false}
 ]};
 async function template(agency=f.agency,sub=f.subject){
  const documents=agency===f.agency&&sub===f.subject?service:new Documents(agency,{call:<T>(aid:string,action:string,input:object)=>doc<T>(action,input,sub,aid)},store,new Uint8Array(),undefined,secret);
  return documents.save({templateId:f.key(),expectedRevision:0,name:'E4 synthetic composed PDF',config,bytes,filename:'synthetic-e4.pdf',mime:'application/pdf'});
 }
 async function configure(rentalId:string,versionId:string,expectedRevision=0){return doc('draft-configure',{rentalId,templateVersionId:versionId,issueDate:f.dates.today,custom:{},expectedRevision});}
 const fresh=async(secondary=false)=>{
  const start=new Date(Date.now()-60000).toISOString(),end=new Date(Date.parse(start)+36*3600000).toISOString();
  return f.rental(await f.client(),secondary?await f.client():null,{start,end});
 };
 const documentFingerprint=async(rentalId:string)=>JSON.stringify((await db.query(`SELECT jsonb_build_object('versions',(SELECT coalesce(jsonb_agg(to_jsonb(v) ORDER BY version),'[]') FROM app_private.rental_document_versions v WHERE v.agency_id=$1 AND v.contract_id=$2),'artifacts',(SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY id),'[]') FROM app_private.contract_artifacts a WHERE a.agency_id=$1 AND a.rental_id=$2),'sessions',(SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY id),'[]') FROM app_private.signing_sessions s WHERE s.agency_id=$1 AND s.rental_id=$2)) AS value`,[f.agency,rentalId])).rows);
 async function activateWorkflow(){
  const source=readFileSync(new URL('../../../../../supabase/migration-candidates/sql-editor-0036-rental-workflow/20261209003600_rental_workflow.sql',import.meta.url),'utf8');
  const engine=source.split('-- E4.4 IMPLEMENTATION BEGIN\n')[1]?.split('-- E4.4 IMPLEMENTATION END')[0];if(!engine)throw Error('E44_IMPLEMENTATION_MARKERS_MISSING');
  await db.exec(`BEGIN; ${engine} COMMIT;`);
 }
 const fingerprint=async()=>JSON.stringify([await f.fingerprint(),(await db.query(`SELECT jsonb_build_object('draftInputs',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,rental_id),'[]') FROM app_private.contract_draft_inputs x),'previews',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,request_id),'[]') FROM app_private.contract_previews x),'objects',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,key),'[]') FROM app_private.contract_objects x),'confirmedInputs',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,rental_id),'[]') FROM app_private.contract_confirmed_inputs x)) AS value`)).rows]);
 return {...f,doc,service,objects,store,template,configure,fresh,documentFingerprint,activateWorkflow,fingerprint,failUpload:()=>{failUpload=true;},restoreUpload:()=>{failUpload=false;},losePreviewReply:()=>{losePreviewReply=true;}};
}
