import type {RentalSummary} from "./data";
import {visibleRentals} from "./list-presentation";

export type DisplayRow=RentalSummary & {info?:{customer?:string;car?:string;amount?:string;payment?:string}};
export function missed(row:RentalSummary,now:number){
  return row.state==="confirme"&&Date.parse(row.ends_at)<=now;
}
export function displayRows(rows:DisplayRow[],query:string,state:string,sort:string,now:number){
  const term=query.trim().toLowerCase();
  const subset=rows.filter(row=>(state!=="missed"||missed(row,now))&&
    (!term||[row.contract_number,row.info?.customer,row.info?.car].some(x=>x?.toLowerCase().includes(term))));
  return visibleRentals(subset,"",state==="missed"?"":state,sort) as DisplayRow[];
}
