import {AdmissionFault,byteHash} from './core';
export type Deletion={id:string;fence:string;state:'planned'|'claimed'|'deleted';key:string;bytes:number;sha256:string;receipt?:unknown};
export interface MaintenanceLedger{
 list(agencyId:string):Promise<string[]>;
 begin(agencyId:string,key:string):Promise<Deletion>;
 claim(agencyId:string,deletion:Deletion):Promise<void>;
 finish(agencyId:string,deletion:Deletion):Promise<unknown>;
 status(agencyId:string,deletion:Deletion):Promise<unknown>;
}
export interface MaintenanceBackend{read(key:string,max:number):Promise<Uint8Array>;remove(key:string):Promise<void>;absent(key:string):Promise<boolean>}
/** One provider delete at most. A lost result never releases capacity or repeats DELETE. */
export class MaintenanceAdmission{
 constructor(private ledger:MaintenanceLedger,private backend:MaintenanceBackend,private kind:'originals'|'drafts'='originals'){}
 async cleanup(agencyId:string):Promise<number>{
  const keys=await this.ledger.list(agencyId);if(keys.length>100)throw new AdmissionFault('invalid');let count=0;
  for(const key of keys){await this.remove(agencyId,key);count++;}return count;
 }
 async remove(agencyId:string,key:string):Promise<unknown>{
  if(!new RegExp(`^${agencyId}/${this.kind}/[a-f0-9-]{36}/[a-f0-9]{64}\\.(pdf|docx)$`).test(key))throw new AdmissionFault('forbidden');
  const d=await this.ledger.begin(agencyId,key);
  if(d.state==='deleted')return d.receipt;
  if(d.state!=='planned'||d.key!==key||!Number.isSafeInteger(d.bytes)||d.bytes<1||d.bytes>10485760)throw new AdmissionFault('reconciliation-required');
  // Eligibility/quarantine is durable before GET/DELETE. No admission can re-create this key.
  const bytes=await this.backend.read(key,d.bytes);
  if(bytes.length!==d.bytes||byteHash(bytes)!==d.sha256)throw new AdmissionFault('reconciliation-required');
  await this.ledger.claim(agencyId,d);
  try{await this.backend.remove(key);}catch{throw new AdmissionFault('reconciliation-required');}
  if(!await this.backend.absent(key))throw new AdmissionFault('reconciliation-required');
  return this.ledger.finish(agencyId,d);
 }
 reconcile(agencyId:string,deletion:Deletion){return this.ledger.status(agencyId,deletion);}
}
