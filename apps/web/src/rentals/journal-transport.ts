import 'server-only';
import type {SupabaseClient} from '@supabase/supabase-js';
import {isRecord,isUuid} from '../../../../packages/application/src/agency-management';
import {PrivateCommandJournal,type JournalActor,type JournalKeys,type JournalCommand} from './journal-service';
import {JournalCryptoFault} from './journal-crypto';
class JournalSqlFault extends Error{constructor(readonly code:string){super('journal-request-rejected');}}

/** Map already validated server RPC arguments; do not create a second business
 * validator or round amounts here. Existing SQL remains the final authority. */
export function protectedRentalCommand(name:string,p:Record<string,unknown>):JournalCommand|null{
 let kind:string,args:Record<string,unknown>;
 const operations:Record<string,string>={update_draft:'update',set_driver:'driver',confirm:'confirm',cancel:'cancel',extend:'extend'};
 if(name==='contratpro_rental_create'){kind='create';args={requestId:p.p_key,details:p.p_details};}
 else if(name==='contratpro_rental_command'){kind=String(p.p_operation);args={id:p.p_id,version:p.p_version,requestId:p.p_request_id,data:p.p_data};}
 else if(name.startsWith('contratpro_rental_')&&operations[name.slice(18)]){
  kind=operations[name.slice(18)]!;args={id:p.p_id,version:p.p_version,requestId:p.p_request_id,data:kind==='update'?p.p_details:kind==='driver'?{clientId:p.p_client_id}:kind==='extend'?p.p_details:{}};
 }else if(name==='contratpro_rental_inspect'){kind=String(p.p_stage);args={id:p.p_id,version:p.p_version,vehicleVersion:p.p_vehicle_version,requestId:p.p_request_id,inspection:p.p_inspection};}
 else if(name==='contratpro_a1'){
  if(typeof p.p_payload!=='string')throw new JournalCryptoFault();const body:unknown=JSON.parse(p.p_payload);
  if(!isRecord(body)||!['rental-create','payment','locations','signer-select'].includes(String(body.action)))return null;
  if(!isRecord(body.input))throw new JournalCryptoFault();kind=body.action==='rental-create'?'create':String(body.action);args=body.input;
 }else if(name==='contratpro_documents'&&['select','draft-configure'].includes(String(p.p_action))){
  if(!isRecord(p.p_input))throw new JournalCryptoFault();kind=String(p.p_action);args=p.p_input;
 }else if(name==='contratpro_archive'&&p.p_action==='mark'){
  if(!isRecord(p.p_input))throw new JournalCryptoFault();kind='archive-mark';args=p.p_input;
 }else return null;
 if(!isUuid(args.requestId))throw new JournalCryptoFault();return {kind,arguments:args as JournalCommand['arguments']};
}
export function journalService(client:SupabaseClient,actor:JournalActor,keys:JournalKeys){
 return new PrivateCommandJournal(actor,keys,async(action,input)=>{
  const r=await client.rpc('contratpro_command_journal',{p_agency_id:actor.agencyId,p_action:action,p_input:input});
  if(r.error)throw new JournalSqlFault(r.error.code);return r.data as unknown;
 });
}
/** No write fallback. Each RPC uses the same verified request JWT; T1 and T2
 * are distinct database transactions. Credentials and MACs never enter T1. */
export function journalTransport(client:SupabaseClient,actor:JournalActor,keys:JournalKeys):SupabaseClient{
 const service=journalService(client,actor,keys);
 return new Proxy(client,{get(target,property,receiver){
  if(property!=='rpc'){const value=Reflect.get(target,property,receiver);return typeof value==='function'?value.bind(target):value;}
  return async(name:string,p:Record<string,unknown>={})=>{
   try{
    const command=protectedRentalCommand(name,p);if(!command)return target.rpc(name,p);
    const agency=name==='contratpro_a1'?(JSON.parse(String(p.p_payload)) as {agencyId:unknown}).agencyId:p.p_agency_id;
    if(agency!==actor.agencyId)throw new JournalCryptoFault();
    const prepared=await service.prepare(command),outcome=await service.execute(prepared.id);
    if(outcome.state==='confirmed')return {data:outcome.result,error:null};
    return {data:null,error:{code:outcome.state==='refused'?outcome.code??'J37_UNCERTAIN':'J37_UNCERTAIN',message:'journal-request-not-confirmed'}};
   }catch(error){return {data:null,error:{code:error instanceof JournalSqlFault?error.code:'J37_UNCERTAIN',message:'journal-request-not-confirmed'}};}
  };
 }});
}
