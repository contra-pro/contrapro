import type {SupabaseClient} from "@supabase/supabase-js";
import {isUuid} from "../../../../packages/application/src/agency-management";
import {rentalDetail} from "../rentals/data";
import {clientDetail} from "../clients/data";
import type {DeliveryJob} from "./model";

export type BoardRow=DeliveryJob & {contractNumber?:string;customerName?:string};
type Labels=Pick<BoardRow,"contractNumber"|"customerName">;
export async function boardLabels(db:SupabaseClient,agency:string,page:{items:DeliveryJob[];total:number}){
  if(!Array.isArray(page.items)||page.items.length>20)throw Error("Invalid dashboard");
  // Only IDs returned by the authenticated dashboard. No shared cache.
  const ids=[...new Set(page.items.map(j=>j.rentalId).filter(isUuid))];
  const labels=new Map<string,Labels>();
  const customers=new Map<string,Promise<string|undefined>>();
  for(let i=0;i<ids.length;i+=4){
    await Promise.all(ids.slice(i,i+4).map(async id=>{
      const rental=await rentalDetail(db,agency,id).catch(()=>null);
      if(!rental||rental.id!==id||rental.agency_id!==agency)return;
      const info:Labels={};
      if(rental.contract_number)info.contractNumber=rental.contract_number;
      const key=rental.client_id;
      if(isUuid(key)){
        let name=customers.get(key);
        if(!name){
          name=clientDetail(db,agency,key).then(person=>person?.id===key?
            [person.firstName,person.lastName].join(" ").trim():undefined).catch(()=>undefined);
          customers.set(key,name);
        }
        const customer=await name;
        if(customer)info.customerName=customer;
      }
      labels.set(id,info);
    }));
  }
  return {...page,items:page.items.map(j=>({...j,...labels.get(j.rentalId??"")}))};
}
