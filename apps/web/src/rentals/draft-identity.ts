export type Presence = "missing" | "present" | "unknown";
type Scope = {agency_id:string; id:string; client_id:string; secondaryClientId:string|null; version:number};
export type DraftIdentity = Scope & {primary:Presence; secondary:Presence; address?:Presence; ice:Presence};
export function presence(value:unknown):Presence {
  return typeof value!=="string" ? "unknown" : value.trim() ? "present" : "missing";
}
export function reviewIdentity(r:Scope, data:DraftIdentity|null, ar:boolean) {
  const same=data && data.agency_id===r.agency_id && data.id===r.id &&
    data.client_id===r.client_id && data.secondaryClientId===r.secondaryClientId && data.version===r.version ? data : null;
  const missing:string[]=[], unknown:string[]=[];
  function field(status:Presence|undefined,label:string){
    if(status==="missing") missing.push(label);
    else if(status!=="present") unknown.push(label);
  }
  field(same?.primary,ar?"بطاقة التعريف أو جواز سفر السائق الرئيسي":"CIN ou passeport du conducteur principal");
  if(r.secondaryClientId) field(same?.secondary,ar?"بطاقة التعريف أو جواز سفر السائق الثاني":"CIN ou passeport du second conducteur");
  if(same?.address)field(same.address,ar?"عنوان العميل":"Adresse du client");
  field(same?.ice,ar?"التعريف الموحد للوكالة (ICE)":"ICE de l’agence");
  return {missing,unknown};
}
