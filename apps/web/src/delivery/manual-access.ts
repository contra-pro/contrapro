import type {DeliveryJob} from "./model";

type Job=Pick<DeliveryJob,"id"|"sessionId"|"purpose"|"channel"|"state"|"obsolete"|"expiresAt"|"notBefore">;
type Context={state:string;hasFinal:boolean;invitationExpiresAt?:string|null};

// Read-only UI guard. The server still authorizes material access and each observation.
export function manualAvailable(job:Job,sessionId:string,context:Context|null,now:number){
  if(!context||job.sessionId!==sessionId||job.obsolete||job.state==="cancelled"||
    !(Date.parse(job.expiresAt)>now))return false;
  if(job.channel!=="manual-whatsapp"&&job.channel!=="manual-out-of-band")return false;
  if(job.purpose==="reminder"&&!(Date.parse(job.notBefore)<=now))return false;
  if(job.purpose==="final-document")return context.state==="completed"&&context.hasFinal;
  if(context.invitationExpiresAt!==undefined&&!(Date.parse(context.invitationExpiresAt??"")>now))return false;
  return context.state==="awaiting_client"&&["invitation","reminder","verification-code"].includes(job.purpose);
}
export function matchingManual(job:Job,listed:Job|undefined,sessionId:string,context:Context|null,now:number){
  return !!listed&&listed.id===job.id&&listed.channel===job.channel&&listed.purpose===job.purpose&&
    manualAvailable(listed,sessionId,context,now)&&manualAvailable(job,sessionId,context,now);
}
