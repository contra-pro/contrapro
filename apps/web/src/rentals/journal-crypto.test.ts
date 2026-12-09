import {randomBytes,randomUUID} from 'node:crypto';
import {expect,it} from 'vitest';
import {canonicalCommand,sealCommand,openCommand,attestCommand,envelopeDigest,type JournalBinding} from './journal-crypto';
import {seal,unseal} from '../delivery/secrets';
import {parseExactCommandJson} from '../../../../packages/domain/src/rentals/command-json';
it('accepts the actual exact-JSON parser null-prototype records without coercion',()=>{
 expect(canonicalCommand(parseExactCommandJson('{"arguments":{"amountMinor":"123"},"kind":"payment"}'))).toBe('{"arguments":{"amountMinor":"123"},"kind":"payment"}');
});
const key=()=>randomBytes(32).toString('hex');
const binding=():JournalBinding=>({id:randomUUID(),agencyId:randomUUID(),userId:randomUUID(),memberId:randomUUID(),requestId:randomUUID(),kind:'payment',family:'finance',targetId:randomUUID(),vehicleId:null,startsAt:null,endsAt:null,formatVersion:1,encryptionKeyId:'enc-1',attestationKeyId:'att-1',commandDigest:''});
it('roundtrips sensitive command bytes without imposing a clock expiry and retains old key versions',()=>{
 const k=key(),next=key(),b=binding(),command={requestId:b.requestId,payment:{amountMinor:'10000',reference:'Synthetic private reference'}};
 const sealed=sealCommand(command,b,k),restored=openCommand(sealed.envelope,sealed.binding,{'enc-1':k,'enc-2':next});
 expect(restored).toEqual(command);expect(sealed.envelope).not.toHaveProperty('expiresAt');expect(JSON.stringify(sealed.envelope)).not.toContain('Synthetic private');
 expect(openCommand(sealed.envelope,sealed.binding,{'enc-1':k})).toEqual(command);
});
it.each(['agencyId','userId','memberId','id','requestId','kind','targetId'] as const)('rejects substituted %s authenticated context',field=>{
 const k=key(),s=sealCommand({amountMinor:'123'},binding(),k);expect(()=>openCommand(s.envelope,{...s.binding,[field]:randomUUID()},{'enc-1':k})).toThrow();
});
it.each(['ciphertext','nonce','tag'] as const)('rejects tampered %s',field=>{
 const k=key(),s=sealCommand({amountMinor:'123'},binding(),k),e={...s.envelope,[field]:Buffer.from(randomBytes(field==='nonce'?12:16)).toString('base64')};
 expect(()=>openCommand(e,s.binding,{'enc-1':k})).toThrow();
});
it('rejects missing/malformed/wrong keys, changed plaintext digest and envelope version',()=>{
 const k=key(),s=sealCommand({amountMinor:'123'},binding(),k);
 for(const ring of [{},{'enc-1':'invalid'},{'enc-1':key()}])expect(()=>openCommand(s.envelope,s.binding,ring)).toThrow();
 expect(()=>openCommand(s.envelope,{...s.binding,commandDigest:'0'.repeat(64)},{'enc-1':k})).toThrow();
 expect(()=>openCommand({...s.envelope,version:2},s.binding,{'enc-1':k})).toThrow();
});
it('separates admission/execution purposes, key versions and locked-state revision in attestations',()=>{
 const k=key(),s=sealCommand({amountMinor:'123'},binding(),key()),base={binding:s.binding,envelopeDigest:envelopeDigest(s.envelope),keyId:'att-2',validUntil:2000000000,revision:1};
 const a=attestCommand('prepare',base,k);expect(a).toMatch(/^[a-f0-9]{64}$/);
 expect(attestCommand('execute',base,k)).not.toBe(a);expect(attestCommand('execute',{...base,revision:2},k)).not.toBe(attestCommand('execute',base,k));
 expect(attestCommand('execute',{...base,keyId:'att-3'},k)).not.toBe(attestCommand('execute',base,k));
});
it('uses distinct random nonces for repeated encryption and refuses nonexact numeric values',()=>{
 const k=key(),b=binding();expect(sealCommand({n:1},b,k).envelope.nonce).not.toBe(sealCommand({n:1},b,k).envelope.nonce);
 expect(canonicalCommand({z:1,a:'MAD'})).toBe('{"a":"MAD","z":1}');
 for(const n of [NaN,Infinity,1.1,Number.MAX_SAFE_INTEGER+1])expect(()=>canonicalCommand({n})).toThrow();
});
it('preserves the existing Delivery helper absolute-expiry guarantee',()=>{
 const k=key(),e=seal({synthetic:true},k,'existing','delivery-context','2026-12-10T00:00:00Z');
 expect(unseal(e,k,'existing','delivery-context',Date.parse('2026-12-09T00:00:00Z'))).toEqual({synthetic:true});
 expect(()=>unseal(e,k,'existing','delivery-context',Date.parse('2026-12-11T00:00:00Z'))).toThrow();
});
