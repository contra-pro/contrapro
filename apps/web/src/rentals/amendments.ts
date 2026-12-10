import {isRecord,isUuid} from '../../../../packages/application/src/agency-management';
import {parseRentalTimestamp} from '../../../../packages/domain/src/rentals/timestamps';
const states=['proposed','partially_signed','consented','finalized','applied','declined','cancelled','expired','resolution_required'] as const;
export type Amendment={id:string;rentalId:string;reference:string;state:typeof states[number];pinned:boolean;baseVersion:number;
 oldEnd:string;newEnd:string;oldTotalMinor:string;newTotalMinor:string;differenceMinor:string;deadline:string;
 sessionId:string|null;artifactId:string|null;appliedVersion:number|null;rootSessionId:string;predecessorId:string|null;resolutionCode:string|null};
const minor=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v);
export function readAmendment(v:unknown):Amendment{
 if(!isRecord(v)||!isUuid(v.id)||!isUuid(v.rentalId)||!isUuid(v.rootSessionId)||typeof v.reference!=='string'||!v.reference||v.reference.length>200||/[\u0000-\u001f]/.test(v.reference)||
  !states.includes(v.state as Amendment['state'])||typeof v.pinned!=='boolean'||!Number.isSafeInteger(v.baseVersion)||Number(v.baseVersion)<1||
  !['sessionId','artifactId','predecessorId'].every(k=>v[k]===null||isUuid(v[k]))||
  !(v.appliedVersion===null||Number.isSafeInteger(v.appliedVersion)&&Number(v.appliedVersion)>Number(v.baseVersion))||
  !(v.resolutionCode===null||typeof v.resolutionCode==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(v.resolutionCode))||
  !minor(v.oldTotalMinor)||!minor(v.newTotalMinor)||!minor(v.differenceMinor)||
  BigInt(v.newTotalMinor)-BigInt(v.oldTotalMinor)!==BigInt(v.differenceMinor))throw Error('unavailable');
 if((v.state==='applied')!==(v.appliedVersion!==null)||v.pinned&&['expired','cancelled','declined'].includes(String(v.state))||
  ['consented','finalized','applied'].includes(String(v.state))&&!v.pinned)throw Error('unavailable');
 if(typeof v.oldEnd!=='string'||typeof v.newEnd!=='string'||typeof v.deadline!=='string'||parseRentalTimestamp(v.newEnd)<=parseRentalTimestamp(v.oldEnd))throw Error('unavailable');
 parseRentalTimestamp(v.deadline);return v as Amendment;
}
export type AmendmentInput={action:'propose';end:string;templateVersionId:string;issueDate:string;custom:Record<string,string>}|{action:'apply'|'cancel'|'expire';amendmentId:string};
export function amendmentInput(v:unknown):AmendmentInput{
 if(!isRecord(v))throw Error('invalid');
 const keys=v.action==='propose'?['action','end','templateVersionId','issueDate','custom']:['action','amendmentId'];
 if(Object.keys(v).length!==keys.length||Object.keys(v).some(k=>!keys.includes(k)))throw Error('invalid');
 if(v.action==='propose'){
  if(typeof v.end!=='string'||!isUuid(v.templateVersionId)||typeof v.issueDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.issueDate)||!isRecord(v.custom)||
   Object.entries(v.custom).some(([k,x])=>!/^[a-z][a-z0-9_]{0,39}$/.test(k)||typeof x!=='string'||x.length>2000||/[\u0000-\u001f]/.test(x)))throw Error('invalid');
  parseRentalTimestamp(v.end);const day=new Date(v.issueDate+'T00:00:00Z');if(!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==v.issueDate)throw Error('invalid');
 }else if(!['apply','cancel','expire'].includes(String(v.action))||!isUuid(v.amendmentId))throw Error('invalid');
 return v as AmendmentInput;
}
