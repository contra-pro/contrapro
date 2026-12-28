import type { SupabaseClient } from "@supabase/supabase-js";
import { rentalDetail, rentalRpc, type RentalPage } from "./data";
import { archiveQuery, readArchivePage, type ArchiveItem } from "./archive-model";
import { readWorkflow } from "./workflow";

export async function listContext(db:SupabaseClient, agency:string, page:number, source:RentalPage, workflow:boolean) {
  if (!source.items.length) return source;
  const index=new Map<string,ArchiveItem>();
  try {
    const result=readArchivePage(await rentalRpc(db,"contratpro_archive",{
      p_agency_id:agency,p_action:"search",p_input:archiveQuery({page,query:""})
    }));
    for(const row of result.items) index.set(row.id,row);
  } catch { return source; }
  const items=[];
  // Only project display fields from reads in this authenticated request.
  for(let offset=0;offset<source.items.length;offset+=4){
    const batch=await Promise.all(source.items.slice(offset,offset+4).map(async row=>{
      const found=index.get(row.id);
      const match=found&&found.version===row.version&&found.reference===row.contract_number&&found.state===row.state
        &&Date.parse(found.start)===Date.parse(row.starts_at)&&Date.parse(found.end)===Date.parse(row.ends_at);
      const info:{customer?:string;car?:string;payment?:string;amount?:string}={};
      if(match&&found){
        info.customer=found.client;info.car=found.vehicle;info.payment=found.payment;
      }else if(!found&&workflow){
        try{
          const w=readWorkflow(await rentalRpc(db,"contratpro_rental_workflow",{p_agency_id:agency,p_id:row.id}));
          if(w.rentalVersion===row.version){info.customer=w.primaryLabel;info.car=w.vehicleLabel;}
        }catch { /* Optional labels. */ }
      }
      const d=await rentalDetail(db,agency,row.id).catch(()=>null);
      if(d&&d.version===row.version&&d.state===row.state&&d.client_id===row.client_id&&d.vehicle_id===row.vehicle_id)
        info.amount=d.total_minor;
      return {...row,info};
    }));
    items.push(...batch);
  }
  return {...source,items};
}
