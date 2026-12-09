import {randomBytes,randomUUID} from 'node:crypto';
import {expect,it,vi} from 'vitest';
import type {SupabaseClient} from '@supabase/supabase-js';
import {journalTransport,protectedRentalCommand} from './journal-transport';
import {envelopeDigest,type CommandEnvelope} from './journal-crypto';
vi.mock('server-only',()=>({}));
const id=()=>randomUUID(),key=()=>randomBytes(32).toString('hex');
it.each(['confirm','cancel','extend','update_draft','set_driver','inspect','create'])('covers protected rental %s',op=>{
 const req=id(),rid=id(),command=protectedRentalCommand('contratpro_rental_'+op,{p_id:rid,p_key:req,p_request_id:req,p_version:1,p_details:{vehicleId:id(),start:'2027-01-01T00:00:00Z',end:'2027-01-02T00:00:00Z'},p_stage:'return',p_inspection:{},p_vehicle_version:2,p_client_id:null});
 expect(command?.arguments.requestId).toBe(req);expect(command?.kind).toBe(op==='update_draft'?'update':op==='set_driver'?'driver':op==='inspect'?'return':op);
});
it.each(['rental-create','payment','locations','signer-select'])('covers rental-specific A1 %s without persisting its MAC',action=>{
 const command=protectedRentalCommand('contratpro_a1',{p_payload:JSON.stringify({agencyId:id(),action,input:{requestId:id(),rentalId:id()}}),p_mac:'private-mac'});
 expect(command?.kind).toBe(action==='rental-create'?'create':action);expect(JSON.stringify(command)).not.toContain('private-mac');
});
it('leaves unrelated commands and all reads on their original route',()=>{
 for(const name of ['contratpro_vehicle_create','contratpro_client_update','contratpro_rental_detail_v2'])expect(protectedRentalCommand(name,{})).toBeNull();
 expect(protectedRentalCommand('contratpro_a1',{p_payload:JSON.stringify({action:'branding-save',input:{}})})).toBeNull();
 expect(protectedRentalCommand('contratpro_documents',{p_action:'preview-state'})).toBeNull();
});
it('persists T1 ciphertext before T2 and never falls back to a legacy write',async()=>{
 let stored:Record<string,unknown>|undefined;const actor={agencyId:id(),userId:id(),memberId:id()},jid=id(),target=id();
 const rpc=vi.fn(async(name:string,args:Record<string,unknown>)=>{
  if(name!=='contratpro_command_journal')throw Error('legacy write attempted');
  const p=args.p_input as Record<string,unknown>;
  if(args.p_action==='prepare'){stored=p;expect(JSON.stringify(p)).not.toContain('private note');return {error:null,data:{id:jid,state:'prepared',revision:1}};}
  if(args.p_action==='material'){const b=stored?.binding as Record<string,unknown>;return {error:null,data:{...stored,binding:{...b,id:jid},state:'prepared',revision:1}};}
  return {error:null,data:null};
 });
 // Deliberately inconsistent persisted identity must close T2, not fall back.
 const client=journalTransport({rpc} as unknown as SupabaseClient,actor,{encryptionKeys:{enc:key()},encryptionKeyId:'enc',attestationKeyId:'att',attestationKey:key()});
 const r=await client.rpc('contratpro_rental_cancel',{p_agency_id:actor.agencyId,p_id:target,p_version:1,p_request_id:id()});expect(r.error).toBeTruthy();expect(rpc.mock.calls.every(c=>c[0]==='contratpro_command_journal')).toBe(true);
});
it('executes the persisted command through the real server adapter and returns its existing receipt',async()=>{
 const actor={agencyId:id(),userId:id(),memberId:id()},target=id(),req=id();let material:Record<string,unknown>={},writes=0;
 const rpc=vi.fn(async(name:string,p:Record<string,unknown>)=>{
  expect(name).toBe('contratpro_command_journal');const input=p.p_input as Record<string,unknown>;
  if(p.p_action==='prepare'){material={...input,envelopeDigest:envelopeDigest(input.envelope as CommandEnvelope),state:'prepared',revision:1};return {error:null,data:{id:(input.binding as {id:string}).id,state:'prepared',revision:1}};}
  if(p.p_action==='material')return {error:null,data:material};
  expect(p.p_action).toBe('execute');expect(JSON.parse(String(input.payload))).toEqual({kind:'cancel',arguments:{id:target,version:1,requestId:req,data:{}}});writes++;return {error:null,data:{id:input.id,state:'confirmed',revision:2,result:{id:target,version:2,state:'annule'}}};
 });
 const client=journalTransport({rpc} as unknown as SupabaseClient,actor,{encryptionKeys:{enc:key()},encryptionKeyId:'enc',attestationKeyId:'att',attestationKey:key()});
 expect(await client.rpc('contratpro_rental_cancel',{p_agency_id:actor.agencyId,p_id:target,p_version:1,p_request_id:req})).toEqual({error:null,data:{id:target,version:2,state:'annule'}});expect(writes).toBe(1);expect(rpc.mock.calls.map(x=>x[1].p_action)).toEqual(['prepare','material','execute']);
});
