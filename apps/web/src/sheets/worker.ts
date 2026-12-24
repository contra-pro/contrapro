import { createHash } from "node:crypto";
import { SheetsFault,row,destination,type Claim,type Repository,type Destination } from "./model";
import type { GoogleSheets } from "./google";
import type { GoogleOAuth } from "./oauth";
export const fingerprint=(v:string[])=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
export class SheetsWorker {
  constructor(private repo:Repository,private oauth:Pick<GoogleOAuth,"access">,private google:Pick<GoogleSheets,"write"|"inspect">){}
  async tick(){
    const next=await this.repo.call<{agencyId:string|null}>(null,"next",{});if(!next.agencyId)return false;
    const claim=await this.repo.call<Claim|null>(next.agencyId,"claim",{});if(!claim)return false;
    const {agencyId,contractId,lease,snapshot}=claim;
    if(agencyId!==next.agencyId || snapshot.agencyId!==agencyId ||
       snapshot.contractId!==contractId || snapshot.sequence!==claim.sequence || claim.reconcile!==false)
      throw new SheetsFault("conflict");
    const target=destination(claim.destination),values=row(snapshot,target,claim.syncAt);
    const armed=await this.repo.call<boolean>(agencyId,"arm",{contractId,lease,fingerprint:fingerprint(values)});if(!armed)return false;
    let state="failed",code:string|undefined,metadataId:number|undefined;
    try{const token=await this.oauth.access(agencyId);metadataId=await this.google.write(token,agencyId,target,values,claim.known);state="synchronized";}
    catch(e){code=e instanceof SheetsFault?e.code:"uncertain";if(code==="uncertain")state="reconciliation-required";
      if(code==="revoked"){const credential=await this.repo.call<{revision:number}>(agencyId,"credentials",{});await this.repo.call(agencyId,"revoked",{revision:credential.revision});}}
    // A failed result write leaves an armed lease: expiry quarantines it.
    await this.repo.call(agencyId,"result",{contractId,lease,state,code,metadataId});return true;
  }
  async reconcile(agencyId:string,contractId:string){
    const context=await this.repo.call<{destination:Destination;sequence:number;fingerprint:string;lease:string}>(agencyId,"reconcile-context",{contractId});
    const target=destination(context.destination),key=`${agencyId}:${contractId}`;
    if(!Number.isSafeInteger(context.sequence)||context.sequence<1||!context.lease||!/^[a-f0-9]{64}$/.test(context.fingerprint))throw new SheetsFault("conflict");
    const token=await this.oauth.access(agencyId),existing=await this.google.inspect(token,agencyId,target,key);
    // Absence is not proof an old timed-out request cannot still arrive. Never insert.
    if(!existing||existing.values[0]!==key||existing.values[1]!==String(context.sequence)||
       existing.values[2]!==String(target.revision)||existing.values.length!==target.columns.length+3||
       fingerprint(existing.values)!==context.fingerprint)throw new SheetsFault("conflict");
    await this.repo.call(agencyId,"reconciled",{contractId,lease:context.lease,state:"synchronized",metadataId:existing.metadataId});
  }
}
