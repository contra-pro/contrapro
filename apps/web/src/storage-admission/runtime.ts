import 'server-only';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import {UploadAdmission,AdmissionFault,type UploadFacts,type Ticket,type Publication} from './core';
import {publicAuthConfig} from '../auth/config';
import {MaintenanceAdmission,type Deletion} from './maintenance';
import {stableUuid} from './publication';

export class AdmissionStorage {
  private client:SupabaseClient;
  private engine:UploadAdmission;
  constructor(private requestClient:SupabaseClient|null,env:Partial<NodeJS.ProcessEnv>=process.env){
    // Dedicated configuration; no implicit reuse of signing credentials or request-JWT client.
    const key=env.CONTRATPRO_UPLOAD_ADMISSION_SERVICE_KEY;
    if(env.CONTRATPRO_UPLOAD_ADMISSION_VERIFIED!=='true'||!key||!key.startsWith('sb_secret_'))throw new AdmissionFault('unavailable');
    const {url}=publicAuthConfig();
    this.client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,redirect:'error',cache:'no-store',signal:init?.signal?AbortSignal.any([init.signal,AbortSignal.timeout(30000)]):AbortSignal.timeout(30000)})}});
    const call=async<T>(action:string,input:object):Promise<T>=>{const {data,error}=await this.client.rpc('contratpro_upload_admission',{p_action:action,p_input:input});if(error)throw new AdmissionFault(error.code==='PBL01'?'quota':error.code==='PBL02'?'restricted':error.code==='42501'?'forbidden':error.code==='40001'?'conflict':'reconciliation-required');return data as T;};
    this.engine=new UploadAdmission({
      begin:async(facts:UploadFacts)=>{let subject:string|null=null;if(this.requestClient){const {data,error}=await this.requestClient.auth.getUser();if(error||!data.user)throw new AdmissionFault('forbidden');subject=data.user.id;}return call<Ticket>('begin',{...facts,subject});},
      claim:async(id,fence)=>{await call('claim',{id,fence});},
      finalize:(id,fence,facts)=>call('finalize',{id,fence,...facts})
    },{put:async(key,bytes,mime)=>{const {error}=await this.client.storage.from('contract-documents').upload(key,bytes,{contentType:mime,upsert:false});if(error)throw new AdmissionFault('reconciliation-required');},read:(key,max)=>this.read(key,max)});
  }
  async read(key:string,max=10*1024*1024):Promise<Uint8Array>{
    // Storage SDK Blob downloads buffer before checking size. Stream through a bounded reader instead.
    const {url}=publicAuthConfig();const base=new URL(url);const endpoint=new URL('/storage/v1/object/authenticated/contract-documents/'+key.split('/').map(encodeURIComponent).join('/'),base);
    if(endpoint.origin!==base.origin)throw new AdmissionFault('forbidden');
    const {data,error}=await this.client.storage.from('contract-documents').createSignedUrl(key,30);
    if(error||!data?.signedUrl)throw new AdmissionFault('reconciliation-required');
    const signed=new URL(data.signedUrl);if(signed.origin!==base.origin)throw new AdmissionFault('forbidden');
    const response=await fetch(signed,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)});
    if(response.status!==200||!response.body){await response.body?.cancel();throw new AdmissionFault('reconciliation-required');}
    const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
    try{for(;;){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>max){await reader.cancel();throw new AdmissionFault('reconciliation-required');}chunks.push(r.value);}}finally{reader.releaseLock();}
    const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}return bytes;
  }
  publish<T>(intent:{operationId:string;key:string;mime:string;publication:Publication},bytes:Uint8Array){return this.engine.publish<T>(intent,bytes);}
  reconcileUpload<T>(intent:{operationId:string;key:string;mime:string;publication:Publication},bytes:Uint8Array){return this.engine.reconcile<T>(intent,bytes);}
  async stage<T>(publication:Publication):Promise<T>{
    let subject:string|null=null;if(this.requestClient){const {data,error}=await this.requestClient.auth.getUser();if(error||!data.user)throw new AdmissionFault('forbidden');subject=data.user.id;}
    const {data,error}=await this.client.rpc('contratpro_upload_admission',{p_action:'stage',p_input:{publication,subject}});
    if(error)throw new AdmissionFault(error.code==='42501'?'forbidden':error.code==='40001'?'conflict':'unavailable');return data as T;
  }
  private async maintenanceCall<T>(action:string,agencyId:string,input:object,worker?:{payload:string;mac:string}):Promise<T>{
    let subject:string|null=null;
    if(worker){if(this.requestClient)throw new AdmissionFault('forbidden');}
    else {if(!this.requestClient)throw new AdmissionFault('forbidden');const {data:identity,error:identityError}=await this.requestClient.auth.getUser();if(identityError||!identity.user)throw new AdmissionFault('forbidden');subject=identity.user.id;}
    const {data,error}=await this.client.rpc('contratpro_upload_admission',{p_action:'maintenance-'+action,p_input:{...input,agencyId,subject,...worker?{worker}:{}}});
    if(error)throw new AdmissionFault(error.code==='42501'?'forbidden':error.code==='40001'?'reconciliation-required':'unavailable');return data as T;
  }
  private maintenance(worker?:{payload:string;mac:string},kind:'originals'|'drafts'='originals'){return new MaintenanceAdmission({
    list:agency=>this.maintenanceCall<string[]>('list',agency,{},worker),
    begin:(agency,key)=>this.maintenanceCall<Deletion>('begin',agency,{key,operationId:stableUuid('delete0040|'+agency+'|'+key)},worker),
    claim:async(agency,d)=>{await this.maintenanceCall('claim',agency,{id:d.id,fence:d.fence},worker);},
    finish:(agency,d)=>this.maintenanceCall('finish',agency,{id:d.id,fence:d.fence,deleteAcknowledged:true,absenceVerified:true},worker),
    status:(agency,d)=>this.maintenanceCall('status',agency,{id:d.id,fence:d.fence},worker)
  },{read:(key,max)=>this.read(key,max),remove:async key=>{
    const {data,error}=await this.client.storage.from('contract-documents').remove([key]);
    // A successful empty result is not acknowledgement of deleting the exact target.
    if(error||!Array.isArray(data)||!data.some(x=>x.name===key))throw new AdmissionFault('reconciliation-required');
  },absent:async key=>{
    const at=key.lastIndexOf('/'),folder=key.slice(0,at),name=key.slice(at+1);
    const {data,error}=await this.client.storage.from('contract-documents').list(folder,{search:name,limit:2});
    if(error||!Array.isArray(data))throw new AdmissionFault('reconciliation-required');
    return !data.some(x=>x.name===name);
  }},kind);}
  cleanup(agencyId:string){return this.maintenance().cleanup(agencyId);}
  reconcileDeletion(agencyId:string,deletion:Deletion){return this.maintenance().reconcile(agencyId,deletion);}
  async cleanupPreview(envelope:(action:string,input:object)=>{payload:string;mac:string}){
    if(this.requestClient)throw new AdmissionFault('forbidden');
    const {data,error}=await this.client.rpc('contratpro_upload_admission',{p_action:'worker-cleanup-claim',p_input:envelope('cleanup-claim',{})});
    if(error)throw new AdmissionFault('reconciliation-required');if(data===null)return false;
    if(typeof data!=='object'||typeof data.agencyId!=='string'||typeof data.key!=='string'||typeof data.lease!=='string')throw new AdmissionFault('reconciliation-required');
    await this.maintenance(envelope('cleanup-finish',data),'drafts').remove(data.agencyId,data.key);return true;
  }
}
