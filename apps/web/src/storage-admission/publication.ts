import {createHash} from 'node:crypto';
import {AdmissionFault,type Publication,type UploadIntent} from './core';
export interface PublicationSource {publication(agencyId:string|null,action:string,input:object):Publication}
export interface PublicationStorage {publish<T>(intent:UploadIntent,bytes:Uint8Array):Promise<T>}
export function stableUuid(value:string){const h=createHash('sha256').update(value).digest('hex');return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-8${h.slice(17,20)}-${h.slice(20,32)}`;}
export function canonical(x:unknown):string{if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';if(x!==null&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical((x as Record<string,unknown>)[k])).join(',')+'}';return JSON.stringify(x);}
export async function publishBytes<T>(repo:unknown,store:unknown,agencyId:string|null,action:string,input:object,key:string,bytes:Uint8Array,mime:string):Promise<T>{
 const r=repo as Partial<PublicationSource>,s=store as Partial<PublicationStorage>;
 if(typeof r.publication!=='function'||typeof s.publish!=='function')throw new AdmissionFault('unavailable');
 const publication=r.publication(agencyId,action,input);
 const value=await s.publish<unknown>({operationId:stableUuid('upload0040|'+canonical(publication)),key,mime,publication},bytes);
 if(publication.kind.startsWith('signing-')){if(!value||typeof value!=='object'||(value as {ok?:unknown}).ok!==true)throw new AdmissionFault('reconciliation-required');return (value as {value:T}).value;}
 return value as T;
}
