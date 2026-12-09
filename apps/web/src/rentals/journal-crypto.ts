// Server cryptographic boundary. No keys or command contents may be logged.
import {createCipheriv,createDecipheriv,createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
export type JournalBinding={id:string;agencyId:string;userId:string;memberId:string;requestId:string;kind:string;family:string;targetId:string|null;vehicleId:string|null;startsAt:string|null;endsAt:string|null;formatVersion:1;encryptionKeyId:string;attestationKeyId:string;commandDigest:string};
export type CommandEnvelope={version:1;keyId:string;nonce:string;tag:string;ciphertext:string};
export type AttestationInput={binding:JournalBinding;envelopeDigest:string;keyId:string;validUntil:number;revision:number};
export class JournalCryptoFault extends Error{constructor(){super('journal-crypto-unavailable');}}
const hex=(s:string)=>{if(!/^[a-f0-9]{64}$/.test(s))throw new JournalCryptoFault();return Buffer.from(s,'hex');};
const sha=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
const part=(s:string|null)=>{if(s===null)return '-';if(typeof s!=='string'||s.length>200||s.includes('|')||/[\u0000-\u001f]/.test(s))throw new JournalCryptoFault();return s;};
export function canonicalCommand(value:unknown):string{
 const walk=(x:unknown):unknown=>{
  if(x===null||typeof x==='boolean'||typeof x==='string')return x;
  if(typeof x==='number'){if(!Number.isSafeInteger(x))throw new JournalCryptoFault();return x;}
  if(Array.isArray(x))return x.map(walk);
  if(x&&typeof x==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(x)))return Object.fromEntries(Object.keys(x).sort().map(k=>[k,walk((x as Record<string,unknown>)[k])]));
  throw new JournalCryptoFault();
 };
 const text=JSON.stringify(walk(value));if(Buffer.byteLength(text)>131072)throw new JournalCryptoFault();return text;
}
export function bindingText(b:JournalBinding):string{
 if(b.formatVersion!==1||!/^[A-Za-z0-9_-]{1,40}$/.test(b.encryptionKeyId)||!/^[A-Za-z0-9_-]{1,40}$/.test(b.attestationKeyId)||!/^[a-f0-9]{64}$/.test(b.commandDigest))throw new JournalCryptoFault();
 return [b.id,b.agencyId,b.userId,b.memberId,b.requestId,b.kind,b.family,b.targetId,b.vehicleId,b.startsAt,b.endsAt,'1',b.encryptionKeyId,b.attestationKeyId,b.commandDigest].map(part).join('|');
}
export function envelopeDigest(e:CommandEnvelope):string{
 if(e.version!==1||!/^[A-Za-z0-9_-]{1,40}$/.test(e.keyId))throw new JournalCryptoFault();
 return sha([e.version,e.keyId,e.nonce,e.tag,e.ciphertext].join('|'));
}
export function sealCommand(value:unknown,binding:JournalBinding,key:string):{binding:JournalBinding;envelope:CommandEnvelope}{
 const text=canonicalCommand(value),b={...binding,commandDigest:sha(text)},nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',hex(key),nonce);
 cipher.setAAD(Buffer.from('CPJ1|payload|'+bindingText(b),'utf8'));
 const bytes=Buffer.concat([cipher.update(text,'utf8'),cipher.final()]);
 return {binding:b,envelope:{version:1,keyId:b.encryptionKeyId,nonce:nonce.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:bytes.toString('base64')}};
}
export function openCommand(e:CommandEnvelope|{version:number;keyId:string;nonce:string;tag:string;ciphertext:string},b:JournalBinding,keys:Readonly<Record<string,string>>):unknown{
 try{
  if(e.version!==1||e.keyId!==b.encryptionKeyId||e.ciphertext.length>180000||![e.nonce,e.tag,e.ciphertext].every(s=>typeof s==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(s)))throw new JournalCryptoFault();
  const nonce=Buffer.from(e.nonce,'base64'),tag=Buffer.from(e.tag,'base64');if(nonce.length!==12||tag.length!==16)throw new JournalCryptoFault();
  const cipher=createDecipheriv('aes-256-gcm',hex(keys[e.keyId]??''),nonce);cipher.setAAD(Buffer.from('CPJ1|payload|'+bindingText(b),'utf8'));cipher.setAuthTag(tag);
  const text=Buffer.concat([cipher.update(Buffer.from(e.ciphertext,'base64')),cipher.final()]).toString('utf8');
  if(!timingSafeEqual(Buffer.from(sha(text),'hex'),Buffer.from(b.commandDigest,'hex')))throw new JournalCryptoFault();
  const value:unknown=JSON.parse(text);if(canonicalCommand(value)!==text)throw new JournalCryptoFault();return value;
 }catch{throw new JournalCryptoFault();}
}
export function attestationText(purpose:'prepare'|'execute'|'resolve',input:AttestationInput):string{
 if(!/^[A-Za-z0-9_-]{1,40}$/.test(input.keyId)||!/^[a-f0-9]{64}$/.test(input.envelopeDigest)||!Number.isSafeInteger(input.revision)||input.revision<0||!Number.isSafeInteger(input.validUntil))throw new JournalCryptoFault();
 return ['CPJ1',purpose,bindingText(input.binding),input.envelopeDigest,input.keyId,input.revision,input.validUntil].join('|');
}
export const attestCommand=(purpose:'prepare'|'execute'|'resolve',input:AttestationInput,key:string)=>createHmac('sha256',hex(key)).update(attestationText(purpose,input),'utf8').digest('hex');
