import {createCipheriv,createDecipheriv,randomBytes,pbkdf2Sync,createHash} from 'node:crypto';
import {Transform} from 'node:stream';
export const digest=b=>createHash('sha256').update(b).digest('hex');
// Envelope v1: magic(8), salt(16), nonce(12), ciphertext, GCM tag(16).
// Header is authenticated; a new random salt/nonce is required for EACH file.
const magic=Buffer.from('CPBACK01'),iterations=600000;
export function encryptor(passphrase){
 if(typeof passphrase!=='string'||passphrase.length<24)throw Error('Independent escrowed passphrase: minimum 24 characters');
 const header=Buffer.concat([magic,randomBytes(16),randomBytes(12)]);
 const key=pbkdf2Sync(passphrase,header.subarray(8,24),iterations,32,'sha256');
 const cipher=createCipheriv('aes-256-gcm',key,header.subarray(24,36));key.fill(0);cipher.setAAD(header);
 return {header,cipher,tag:()=>cipher.getAuthTag()};
}
// Only for bounded metadata/tests. Large archives are authenticated to a private
// quarantine file by authenticateArchive; never stream unverified bytes to restore.
export function encryptBuffer(bytes,passphrase){const e=encryptor(passphrase);return Buffer.concat([e.header,e.cipher.update(bytes),e.cipher.final(),e.tag()]);}
export function decryptor(header,tag,passphrase){
 if(header.length!==36||!header.subarray(0,8).equals(magic)||tag.length!==16)throw Error('Envelope format');
 const key=pbkdf2Sync(passphrase,header.subarray(8,24),iterations,32,'sha256');
 const decipher=createDecipheriv('aes-256-gcm',key,header.subarray(24,36));key.fill(0);decipher.setAAD(header);decipher.setAuthTag(tag);return decipher;
}
export function byteLimit(max){let bytes=0;return new Transform({transform(chunk,_encoding,done){bytes+=chunk.length;done(bytes>max?Error('OUTPUT_BOUND'):null,chunk);}});}
