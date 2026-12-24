import { createHash } from 'node:crypto';

export class AdmissionFault extends Error {
  constructor(public readonly code: 'invalid'|'forbidden'|'conflict'|'quota'|'restricted'|'unavailable'|'reconciliation-required') { super(code); }
}
export const byteHash=(bytes:Uint8Array)=>createHash('sha256').update(bytes).digest('hex');
export type Publication={kind:'documents'|'signing-agency'|'signing-public'|'a1'|'generation-worker';agencyId:string;action:string;input:Record<string,unknown>;payload?:string;mac?:string};
export type UploadIntent={operationId:string;key:string;mime:string;publication:Publication};
export type UploadFacts=UploadIntent&{bytes:number;sha256:string};
export type Ticket={id:string;fence:string;state:'reserved'|'uploading'|'existing'|'published';receipt?:unknown};
export interface AdmissionLedger {
  begin(facts:UploadFacts):Promise<Ticket>;
  claim(id:string,fence:string):Promise<void>;
  finalize(id:string,fence:string,facts:{bytes:number;sha256:string}):Promise<unknown>;
}
export interface ByteBackend {
  put(key:string,bytes:Uint8Array,mime:string):Promise<void>;
  read(key:string,maxBytes:number):Promise<Uint8Array>;
}
/** No automatic PUT retry, reservation release, provider delete or lease takeover. */
export class UploadAdmission {
  constructor(private ledger:AdmissionLedger,private backend:ByteBackend,private maxBytes=10*1024*1024){}
  async publish<T>(intent:UploadIntent,input:Uint8Array):Promise<T>{
    // Copy before first await: callers cannot mutate bytes after measurement.
    const bytes=Uint8Array.from(input),sha256=byteHash(bytes);
    if(!Number.isSafeInteger(this.maxBytes)||this.maxBytes<1||bytes.length<1||bytes.length>this.maxBytes||
       !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(intent.operationId)||
       !intent.key.startsWith(intent.publication.agencyId+'/')||!intent.key.includes('/'+sha256+'.'))throw new AdmissionFault('invalid');
    const facts:UploadFacts={...intent,publication:structuredClone(intent.publication),bytes:bytes.length,sha256};
    const ticket=await this.ledger.begin(facts);
    if(ticket.state==='published')return ticket.receipt as T;
    if(ticket.state!=='reserved'&&ticket.state!=='existing')throw new AdmissionFault('reconciliation-required');
    // Durable claim is deliberately never rolled back on a network/verification failure.
    if(ticket.state==='reserved'){
      await this.ledger.claim(ticket.id,ticket.fence);
      try{await this.backend.put(facts.key,bytes,facts.mime);}catch{throw new AdmissionFault('reconciliation-required');}
    }
    let stored:Uint8Array;
    try{stored=await this.backend.read(facts.key,bytes.length);}catch{throw new AdmissionFault('reconciliation-required');}
    if(stored.length!==bytes.length||byteHash(stored)!==sha256)throw new AdmissionFault('reconciliation-required');
    try{return await this.ledger.finalize(ticket.id,ticket.fence,{bytes:stored.length,sha256:byteHash(stored)}) as T;}
    catch(error){if(error instanceof AdmissionFault)throw error;throw new AdmissionFault('reconciliation-required');}
  }
  /** Explicit reconciliation may verify an already completed PUT, never repeat it. */
  async reconcile<T>(intent:UploadIntent,input:Uint8Array):Promise<T>{
    const bytes=Uint8Array.from(input),sha256=byteHash(bytes);
    if(bytes.length<1||bytes.length>this.maxBytes||!intent.key.startsWith(intent.publication.agencyId+'/')||!intent.key.includes('/'+sha256+'.'))throw new AdmissionFault('invalid');
    const facts:UploadFacts={...intent,publication:structuredClone(intent.publication),bytes:bytes.length,sha256};
    const ticket=await this.ledger.begin(facts);
    if(ticket.state==='published')return ticket.receipt as T;
    if(ticket.state!=='uploading'&&ticket.state!=='existing')throw new AdmissionFault('reconciliation-required');
    const stored=await this.backend.read(facts.key,bytes.length);
    if(stored.length!==bytes.length||byteHash(stored)!==sha256)throw new AdmissionFault('reconciliation-required');
    return await this.ledger.finalize(ticket.id,ticket.fence,{bytes:stored.length,sha256:byteHash(stored)}) as T;
  }
}
