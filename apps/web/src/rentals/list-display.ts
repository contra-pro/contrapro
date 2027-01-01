import type {RentalSummary} from "./data";
import {visibleRentals} from "./list-presentation";

export type DisplayRow=RentalSummary & {info?:{customer?:string;car?:string;amount?:string;payment?:string}};
export function missed(row:RentalSummary,now:number){
  return row.state==="confirme"&&Date.parse(row.ends_at)<=now;
}
export function overdueReturn(row:RentalSummary,now:number){
  return row.state==="en_cours"&&Date.parse(row.ends_at)<now;
}
export function paymentState(row:DisplayRow){
  if(row.state==="annule"||row.state==="brouillon")return "not-applicable";
  const p=row.info?.payment;
  return p==="paid"||p==="partial"||p==="unpaid"?p:"unknown";
}
const normalize=(value:string)=>value.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase();
export function displayRows(rows:DisplayRow[],query:string,state:string,sort:string,now:number,payment=""){
  const terms=normalize(query).trim().split(/\s+/).filter(Boolean);
  const subset=rows.filter(row=>{
    if(state==="missed"&&!missed(row,now)||state==="overdue"&&!overdueReturn(row,now))return false;
    if(payment&&paymentState(row)!==payment)return false;
    const haystack=normalize([row.contract_number,row.info?.customer,row.info?.car].filter(Boolean).join(" "));
    return terms.every(term=>haystack.includes(term));
  });
  return visibleRentals(subset,"",state==="missed"||state==="overdue"?"":state,sort) as DisplayRow[];
}
