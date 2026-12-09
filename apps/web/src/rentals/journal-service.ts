import 'server-only';
import {randomUUID,createHmac} from 'node:crypto';
import {isRecord,isUuid} from '../../../../packages/application/src/agency-management';
import {sealCommand,openCommand,canonicalCommand,envelopeDigest,attestCommand,JournalCryptoFault,type JournalBinding,type CommandEnvelope} from './journal-crypto';

export type JournalActor={agencyId:string;userId:string;memberId:string};
export type JournalKeys={encryptionKeys:Readonly<Record<string,string>>;encryptionKeyId:string;attestationKeyId:string;attestationKey:string;a1Key?:string};
type Rpc=(action:string,input:Record<string,unknown>)=>Promise<unknown>;
export type JournalCommand={kind:string;arguments:Record<string,unknown>&{requestId:string}};
const terminal=(state:unknown)=>['confirmed','refused','abandoned'].includes(String(state));
const family=(kind:string)=>kind==='create'?'creation':['update','driver','locations','signer-select','select','draft-configure'].includes(kind)?'draft':kind==='payment'?'finance':kind==='return'?'return':kind==='archive-mark'?'archive':['confirm','cancel','departure','extend'].includes(kind)?'lifecycle':null;
function result(value:unknown){
 if(!isRecord(value)||!isUuid(value.id)||!['prepared','verification_required','confirmed','refused','abandoned'].includes(String(value.state))||!Number.isSafeInteger(value.revision)||Number(value.revision)<1)throw new JournalCryptoFault();
 return {id:value.id,state:String(value.state),revision:Number(value.revision),result:value.result??null,code:typeof value.code==='string'?value.code:null};
}
/** Server-only boundary. T2 accepts no new command arguments from a caller. */
export class PrivateCommandJournal{
 constructor(private actor:JournalActor,private keys:JournalKeys,private rpc:Rpc,private now:()=>number=Date.now){
  if(!Object.values(actor).every(isUuid)||!/^[A-Za-z0-9_-]{1,40}$/.test(keys.encryptionKeyId)||!/^[A-Za-z0-9_-]{1,40}$/.test(keys.attestationKeyId)||!/^[a-f0-9]{64}$/.test(keys.attestationKey)||!keys.encryptionKeys[keys.encryptionKeyId]||Object.values(keys.encryptionKeys).some(k=>!/^[a-f0-9]{64}$/.test(k)||k===keys.attestationKey))throw new JournalCryptoFault();
 }
 async prepare(command:JournalCommand){
  const f=family(command.kind),args=command.arguments;
  if(!f||!isRecord(args)||!isUuid(args.requestId))throw new JournalCryptoFault();
  const target=command.kind==='create'?null:args.id??args.rentalId;
  const details=isRecord(args.details)?args.details:{};
  if(command.kind!=='create'&&!isUuid(target)||command.kind==='create'&&(!isUuid(details.vehicleId)||typeof details.start!=='string'||typeof details.end!=='string'))throw new JournalCryptoFault();
  const binding:JournalBinding={...this.actor,id:randomUUID(),requestId:args.requestId,kind:command.kind,family:f,targetId:target as string|null,vehicleId:command.kind==='create'?details.vehicleId as string:null,startsAt:command.kind==='create'?details.start as string:null,endsAt:command.kind==='create'?details.end as string:null,formatVersion:1,encryptionKeyId:this.keys.encryptionKeyId,attestationKeyId:this.keys.attestationKeyId,commandDigest:''};
  const sealed=sealCommand(command,binding,this.keys.encryptionKeys[this.keys.encryptionKeyId]??''),validUntil=Math.floor(this.now()/1000)+120;
  return result(await this.rpc('prepare',{...sealed,keyId:this.keys.attestationKeyId,validUntil,mac:attestCommand('prepare',{binding:sealed.binding,envelopeDigest:envelopeDigest(sealed.envelope),keyId:this.keys.attestationKeyId,validUntil,revision:0},this.keys.attestationKey)}));
 }
 async execute(id:string){return this.finish(id,'execute');}
 async resolve(id:string){return this.finish(id,'resolve');}
 async list(page=1,unresolvedOnly=true,includeOthers=false){return this.rpc('list',{page,unresolvedOnly,includeOthers});}
 private async finish(id:string,purpose:'execute'|'resolve'){
  if(!isUuid(id))throw new JournalCryptoFault();
  const raw=await this.rpc('material',{id});if(!isRecord(raw)||!isRecord(raw.binding))throw new JournalCryptoFault();
  const b=raw.binding as JournalBinding;
  if(b.id!==id||b.agencyId!==this.actor.agencyId||purpose==='execute'&&(b.userId!==this.actor.userId||b.memberId!==this.actor.memberId))throw new JournalCryptoFault();
  if(terminal(raw.state))return result({...raw,id});
  if(raw.state!=='prepared'||!Number.isSafeInteger(raw.revision)||Number(raw.revision)<1||!isRecord(raw.envelope))throw new JournalCryptoFault();
  const e=raw.envelope as CommandEnvelope;if(envelopeDigest(e)!==raw.envelopeDigest)throw new JournalCryptoFault();
  const command=openCommand(e,b,this.keys.encryptionKeys);
  if(!isRecord(command)||command.kind!==b.kind||!isRecord(command.arguments)||command.arguments.requestId!==b.requestId)throw new JournalCryptoFault();
  const validUntil=Math.floor(this.now()/1000)+120,input:Record<string,unknown>={id,revision:raw.revision,payload:canonicalCommand(command),keyId:this.keys.attestationKeyId,validUntil,mac:attestCommand(purpose,{binding:b,envelopeDigest:raw.envelopeDigest as string,keyId:this.keys.attestationKeyId,validUntil,revision:Number(raw.revision)},this.keys.attestationKey)};
  if(purpose==='execute'&&['create','payment','locations','signer-select'].includes(b.kind)&&!(b.kind==='create'&&!('locations'in command.arguments))){
   if(!this.keys.a1Key||!/^[a-f0-9]{64}$/.test(this.keys.a1Key))throw new JournalCryptoFault();
   const text=JSON.stringify({agencyId:this.actor.agencyId,action:b.kind==='create'?'rental-create':b.kind,input:command.arguments});
   input.a1Payload=text;input.a1Mac=createHmac('sha256',Buffer.from(this.keys.a1Key,'hex')).update(text).digest('hex');
  }
  const response=await this.rpc(purpose,input);
  if(isRecord(response)&&response.state==='pending-verification')return {id,state:'pending-verification',revision:Number(raw.revision),result:null,code:null};
  return result(response);
 }
}
