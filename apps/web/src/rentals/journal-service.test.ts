import {randomBytes,randomUUID} from 'node:crypto';
import {expect,it,vi} from 'vitest';
import {PrivateCommandJournal,type JournalKeys} from './journal-service';
import {sealCommand,envelopeDigest,type JournalBinding} from './journal-crypto';
vi.mock('server-only',()=>({}));
const secret=()=>randomBytes(32).toString('hex');
function fixture(){
 const enc=secret(),att=secret(),actor={agencyId:randomUUID(),userId:randomUUID(),memberId:randomUUID()},requestId=randomUUID(),id=randomUUID(),target=randomUUID();
 const command={kind:'cancel',arguments:{id:target,version:1,requestId,data:{}}};
 const binding:JournalBinding={...actor,id,requestId,kind:'cancel',family:'lifecycle',targetId:target,vehicleId:null,startsAt:null,endsAt:null,formatVersion:1,encryptionKeyId:'enc-old',attestationKeyId:'att-old',commandDigest:''};
 const sealed=sealCommand(command,binding,enc);
 const material={...sealed,envelopeDigest:envelopeDigest(sealed.envelope),state:'prepared',revision:1,result:null};
 const rpc=vi.fn(async(action:string,_input:Record<string,unknown>)=>{void _input;return action==='material'?material:{id,state:'confirmed',revision:2,result:{id:target,version:2}};});
 const config:JournalKeys={encryptionKeys:{'enc-old':enc,'enc-current':secret()},encryptionKeyId:'enc-current',attestationKeyId:'att-current',attestationKey:att};
 const service=new PrivateCommandJournal(actor,config,rpc);
 return {service,rpc,material,id,command,actor,config};
}
it('executes only decrypted persisted arguments after complete client-memory loss',async()=>{
 const f=fixture();await f.service.execute(f.id);
 const sent=f.rpc.mock.calls.find(x=>x[0]==='execute');expect(sent).toBeDefined();
 const input=sent?.[1] as Record<string,unknown>;expect(JSON.parse(input.payload as string)).toEqual(f.command);expect(input).not.toHaveProperty('envelope');expect(input.keyId).toBe('att-current');
});
it('does not execute when persisted ciphertext, hash or context is altered',async()=>{
 for(const mode of ['ciphertext','digest','agency']){
  const f=fixture();if(mode==='ciphertext')f.material.envelope.ciphertext='AAAA';if(mode==='digest')f.material.envelopeDigest='0'.repeat(64);if(mode==='agency')f.material.binding.agencyId=randomUUID();
  await expect(f.service.execute(f.id)).rejects.toThrow();expect(f.rpc.mock.calls.some(x=>x[0]==='execute')).toBe(false);
 }
});
it('returns terminal tombstone results without requiring the old encryption key',async()=>{
 const f=fixture();f.material.state='confirmed';f.material.envelope=null as never;f.config.encryptionKeys={'enc-current':secret()};
 expect(await new PrivateCommandJournal(f.actor,f.config,f.rpc).execute(f.id)).toMatchObject({state:'confirmed'});expect(f.rpc.mock.calls.some(x=>x[0]==='execute')).toBe(false);
});
it('preserves an unresolved intent when its old key is missing and recovers it only when that key returns',async()=>{
 const f=fixture(),old=f.config.encryptionKeys['enc-old']!;f.config.encryptionKeys={'enc-current':secret()};
 await expect(new PrivateCommandJournal(f.actor,f.config,f.rpc).execute(f.id)).rejects.toThrow();expect(f.rpc.mock.calls.some(x=>x[0]==='execute')).toBe(false);
 f.config.encryptionKeys={...f.config.encryptionKeys,'enc-old':old};await new PrivateCommandJournal(f.actor,f.config,f.rpc).execute(f.id);expect(f.rpc.mock.calls.filter(x=>x[0]==='execute')).toHaveLength(1);
});
it('fails closed without configured distinct encryption and attestation keys',()=>{
 const f=fixture();expect(()=>new PrivateCommandJournal(f.actor,{...f.config,attestationKey:f.config.encryptionKeys['enc-current']??''},f.rpc)).toThrow();
});
