import {getClientScope} from "../../../clients/server";
import {clientDetail} from "../../../clients/data";
import {readWorkflow} from "../../../rentals/workflow";
import {rentalRpc,type RentalSummary} from "../../../rentals/data";
import {NextResponse} from "next/server";
import {getAgencyContext} from "../../../server/agency-access";
import {componentAuthClient} from "../../../auth/server";
import {rentalCapabilities,rentalList} from "../../../rentals/data";
import {nextReturns} from "../../../components/next-returns";

export async function GET(request:Request){
 const reply=(value:unknown,status:number)=>NextResponse.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
 try{
   const {access,canonical}=await getAgencyContext();
   if(process.env.CONTRATPRO_RENTALS_VERIFIED!=="true"||access.status!=="authorized"||
      canonical?.userId!==access.userId||request.headers.get("x-agency-scope")!==access.agencyId+":"+access.userId)return reply(null,403);
   const db=await componentAuthClient();
   await rentalCapabilities(db,access.agencyId);
   const active=new Map<string,RentalSummary>();
   const data=await nextReturns(async page=>{
     if(request.signal.aborted)throw Error("aborted");
     const result=await rentalList(db,access.agencyId,page);
     for(const row of result.items)if(row.state==="en_cours")active.set(row.id,row);
     return result;
   },Date.now());
   if(data.items.length){
     const scope=await getClientScope().catch(()=>null);
     const agency=access.agencyId;
     for(let i=0;i<data.items.length;i+=4){
       if(request.signal.aborted)return reply(null,503);
       await Promise.all(data.items.slice(i,i+4).map(async item=>{
         const row=active.get(item.id);
         if(!row)return;
         try{
           const w=readWorkflow(await rentalRpc(db,"contratpro_rental_workflow",{p_agency_id:agency,p_id:item.id}));
           if(w.rentalVersion!==row.version)return;
           item.car=w.vehicleLabel;
           item.customer=w.primaryLabel;
           if(scope?.status==="ready"&&scope.permissions.read&&scope.agencyId===agency&&scope.agencyScope===request.headers.get("x-agency-scope")){
             const person=await clientDetail(scope.client,agency,row.client_id);
             if(person&&person.id===row.client_id)item.phone=person.phone;
           }
         }catch{ /* Keep the reminder even if optional fields are unavailable. */ }
       }));
     }
   }
   return reply(data,200);
 }catch{return reply(null,503);}
}
