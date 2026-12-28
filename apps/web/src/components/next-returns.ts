import {casablancaDisplay} from "../rentals/casablanca-zone";
import type {RentalPage} from "../rentals/data";

export function nextDay(at:number){
 const civil=casablancaDisplay(at);
 civil.setUTCDate(civil.getUTCDate()+1);
 return civil.toISOString().slice(0,10);
}
export type ReturnInfo={id:string;reference:string;end:string;customer?:string;car?:string;phone?:string};
export async function nextReturns(read:(page:number)=>Promise<RentalPage>,at:number){
 const day=nextDay(at),seen=new Set<string>(),items:ReturnInfo[]=[];
 let total=0;
 for(let page=1;page<=10000;page++){
   const result=await read(page);
   if(page===1)total=result.total;
   if(result.total!==total||result.items.length!==Math.min(20,total-seen.size))throw Error("incomplete");
   for(const row of result.items){
     if(seen.has(row.id))throw Error("duplicate");
     seen.add(row.id);
     if(row.state!=="en_cours")continue;
     const end=Date.parse(row.ends_at);
     if(!Number.isFinite(end)||!row.contract_number)throw Error("invalid");
     if(casablancaDisplay(end).toISOString().slice(0,10)===day)
       items.push({id:row.id,reference:row.contract_number,end:row.ends_at});
   }
   if(seen.size===total)return {day,items:items.sort((a,b)=>Date.parse(a.end)-Date.parse(b.end))};
 }
 throw Error("incomplete");
}
