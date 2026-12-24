import {describe,it,expect,vi} from 'vitest';
import {UploadAdmission,byteHash,type AdmissionLedger,type Ticket,type UploadFacts,type ByteBackend} from './core';
const bytes=new Uint8Array([37,80,68,70,45]),aid='40000000-0000-4000-8000-000000000001';
const intent={operationId:'40000000-0000-4000-8000-000000000002',key:aid+'/originals/40000000-0000-4000-8000-000000000003/'+byteHash(bytes)+'.pdf',mime:'application/pdf',publication:{kind:'documents' as const,agencyId:aid,action:'save',input:{}}};
function fixture(state:Ticket['state']='reserved'){
 const events:string[]=[],stored={value:bytes};
 const ledger:AdmissionLedger={begin:vi.fn(async(_facts:UploadFacts)=>{void _facts;events.push('begin');return {id:intent.operationId,fence:aid,state,receipt:{revision:1}}}),claim:vi.fn(async()=>{events.push('claim')}),finalize:vi.fn(async()=>{events.push('finalize');return {revision:1}})};
 const backend:ByteBackend={put:vi.fn(async()=>{events.push('put')}),read:vi.fn(async()=>{events.push('read');return stored.value})};
 return {engine:new UploadAdmission(ledger,backend),ledger,backend,events,stored};
}
describe('0040 fail-closed admission',()=>{
 it('reserves and claims before PUT, reads bytes before atomic publication',async()=>{const f=fixture();expect(await f.engine.publish(intent,bytes)).toEqual({revision:1});expect(f.events).toEqual(['begin','claim','put','read','finalize']);expect(f.ledger.finalize).toHaveBeenCalledWith(intent.operationId,aid,{bytes:5,sha256:byteHash(bytes)})});
 it('completed duplicate returns receipt without another PUT or read',async()=>{const f=fixture('published');await f.engine.publish(intent,bytes);expect(f.events).toEqual(['begin'])});
 it('ambiguous previous upload refuses without retry or release',async()=>{const f=fixture('uploading');await expect(f.engine.publish(intent,bytes)).rejects.toThrow('reconciliation-required');expect(f.events).toEqual(['begin'])});
 it('existing admitted bytes are reverified without PUT before new publication',async()=>{const f=fixture('existing');await f.engine.publish(intent,bytes);expect(f.events).toEqual(['begin','read','finalize'])});
 it.each(['put','read','finalize'] as const)('retains durable claim after %s failure; never deletes',async stage=>{const f=fixture();if(stage==='finalize')vi.mocked(f.ledger.finalize).mockRejectedValue(Error('secret'));else vi.mocked(f.backend[stage]).mockRejectedValue(Error('secret'));await expect(f.engine.publish(intent,bytes)).rejects.toThrow('reconciliation-required');expect(f.backend.put).toHaveBeenCalledTimes(1);expect(f.events).toContain('claim')});
 it.each([new Uint8Array([37,80,68,70,46]),new Uint8Array([1]),new Uint8Array(6)])('refuses mismatching stored bytes before finalize',async wrong=>{const f=fixture();f.stored.value=wrong;await expect(f.engine.publish(intent,bytes)).rejects.toThrow('reconciliation-required');expect(f.ledger.finalize).not.toHaveBeenCalled()});
 it('copies input before await so it cannot be changed after measurement',async()=>{const f=fixture(),mutable=Uint8Array.from(bytes);vi.mocked(f.ledger.begin).mockImplementation(async()=>{mutable.fill(0);return {id:intent.operationId,fence:aid,state:'reserved'}});await f.engine.publish(intent,mutable);expect(f.backend.put).toHaveBeenCalledWith(intent.key,bytes,intent.mime)});
 it.each([new Uint8Array(0),new Uint8Array(10*1024*1024+1)])('rejects invalid size before any ledger call',async bad=>{const f=fixture();await expect(f.engine.publish(intent,bad)).rejects.toThrow('invalid');expect(f.ledger.begin).not.toHaveBeenCalled()});
 it('rejects cross-agency key before reservation',async()=>{const f=fixture();await expect(f.engine.publish({...intent,publication:{...intent.publication,agencyId:'40000000-0000-4000-8000-000000000009'}},bytes)).rejects.toThrow('invalid');expect(f.ledger.begin).not.toHaveBeenCalled()});
});
