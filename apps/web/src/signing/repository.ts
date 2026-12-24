import type {Publication} from '../storage-admission/core';
import type { SupabaseClient } from "@supabase/supabase-js";
import { isRecord } from "../../../../packages/application/src/agency-management";
import { SigningFault, type SigningRepository } from "./model";
import { mac } from "./crypto";
export class SupabaseSigningRepository implements SigningRepository {
  constructor(private client: SupabaseClient,private secret: string) {}
  publication(agencyId:string|null,action:string,input:object):Publication {const payload=JSON.stringify({agencyId,action,input});const key=(input as {key?:string}).key;if(!key)throw new SigningFault('invalid');return {kind:agencyId?'signing-agency':'signing-public',agencyId:agencyId??key.split('/')[0]!,action,input:input as Record<string,unknown>,payload,mac:mac(this.secret,payload)};}
  async call<T>(agencyId: string|null,action: string,input: object):Promise<T> {
    if(process.env.CONTRATPRO_UPLOAD_ADMISSION_VERIFIED==='true' && ['stage-agency','stage-final','external-stage'].includes(action)){
      const {AdmissionStorage}=await import('../storage-admission/runtime');
      const data=await new AdmissionStorage(agencyId?this.client:null).stage<unknown>(this.publication(agencyId,action,input));
      if(!isRecord(data)||data.ok!==true)throw new SigningFault('unavailable');
      return data.value as T;
    }
    const payload=JSON.stringify({agencyId,action,input});
    const {data,error}=await this.client.rpc(agencyId ? "contratpro_signing_agency" : "contratpro_signing_public",{p_payload:payload,p_mac:mac(this.secret,payload)});
    if(error) throw new SigningFault(error.code==="PBL01" ? "quota" : error.code==="PBL02" ? "restricted" : error.code==="42501" ? "forbidden" : error.code==="P0002" ? "not-found" : ["40001","23P01","23505"].includes(error.code) ? "conflict" : error.code==="22023" ? "invalid" : "unavailable");
    if(!isRecord(data) || data.ok!==true) {
      const code=isRecord(data) ? data.code : "unavailable";
      throw new SigningFault(["expired","consumed","rate-limited","verification-failed"].includes(String(code)) ? code as "expired"|"consumed"|"rate-limited"|"verification-failed" : "unavailable");
    } return data.value as T;
  }
}
