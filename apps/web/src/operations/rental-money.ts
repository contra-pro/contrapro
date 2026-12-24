import type {RentalOperations} from "./model";
export function toCentimes(raw:string){
  const parts=/^(\d{1,16})(?:[.,](\d{1,2}))?$/.exec(raw.trim());
  if(!parts)return null;
  const n=BigInt(parts[1]!)*100n+BigInt((parts[2]??"").padEnd(2,"0"));
  return n>0n?n.toString():null;
}
export function toDirhams(minor:string){
  const n=BigInt(minor);
  return String(n/100n)+"."+String(n%100n).padStart(2,"0");
}
export function paymentLimit(d:Pick<RentalOperations,"remainingMinor"|"depositHeldMinor"|"depositPlannedMinor">,kind:string){
  if(kind==="deposit-out")return d.depositHeldMinor;
  if(kind==="deposit-in")return d.depositPlannedMinor===undefined?null:String(BigInt(d.depositPlannedMinor)-BigInt(d.depositHeldMinor));
  return d.remainingMinor;
}
