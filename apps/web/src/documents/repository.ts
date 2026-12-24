import type {Publication} from '../storage-admission/core';
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DocumentRepository } from "./service";
import { DocumentFault, scope } from "./model";
export class SupabaseDocumentRepository implements DocumentRepository {
  constructor(private client: SupabaseClient) {}
  publication(agencyId:string|null,action:string,input:object):Publication {if(!agencyId)throw new DocumentFault('forbidden');return {kind:'documents',agencyId,action,input:input as Record<string,unknown>};}
  async call<T>(agencyId: string, action: string, input: object): Promise<T> {
    scope(agencyId);
    if(process.env.CONTRATPRO_UPLOAD_ADMISSION_VERIFIED==='true' && ['reserve','preview-reserve'].includes(action)){
      const {AdmissionStorage}=await import('../storage-admission/runtime');
      return new AdmissionStorage(this.client).stage<T>(this.publication(agencyId,action,input));
    }
    const { data, error } = await this.client.rpc("contratpro_documents", { p_agency_id: agencyId, p_action: action, p_input: input });
    if (error) throw new DocumentFault(error.code === "P3703" ? "command-pending" : error.code === "PBL01" ? "quota" : error.code === "PBL02" ? "restricted" : error.code === "42501" ? "forbidden" : error.code === "P0002" ? "not-found" : ["40001","23P01","23505"].includes(error.code) ? "conflict" : error.code === "22023" ? "invalid" : "unavailable");
    return data as T;
  }
}
