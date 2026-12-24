import { NextResponse } from "next/server";
import { getAgencyContext } from "../../../server/agency-access";
import { componentAuthClient } from "../../../auth/server";
import { modules, navigationCapabilities } from "../../../components/navigation-model";
import { clientPermissions } from "../../../clients/data";
import { vehiclePermissions } from "../../../vehicles/data";
import { rentalCapabilities } from "../../../rentals/data";
export async function GET(){
 const reply=(body:object,status:number)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
 try{const context=await getAgencyContext();if(context.access.status!=="authorized"||!context.canonical||context.canonical.userId!==context.access.userId)return reply({ok:false},403);
  const agencyId=context.access.agencyId,client=await componentAuthClient();
  const {data,error}=await client.rpc("contratpro_navigation",{p_agency_id:agencyId});
  // Without the navigation RPC, require each module's own authorization.
  const missing = error?.code === "PGRST202" && data === null;
  if(error && !missing)return reply({ok:false},503);
  const capabilities=navigationCapabilities(missing ? Object.fromEntries(modules.map(k=>[k,false])) : data,process.env);
  // Reuse business permission decisions under this request's JWT, never a role hint.
  // These two RPCs include scoped owner access that the navigation projection omits.
  await Promise.all([
    {module:"clients" as const,enabled:process.env.CONTRATPRO_CLIENTS_VERIFIED==="true",read:clientPermissions},
    {module:"vehicles" as const,enabled:process.env.CONTRATPRO_VEHICLES_VERIFIED==="true",read:vehiclePermissions},
  ].map(async check=>{
    if(!check.enabled)return;
    capabilities[check.module]=false;
    try{capabilities[check.module]=(await check.read(client,agencyId)).read;}
    catch{/* An unavailable or denied permission query never falls back to a role/raw bit. */}
  }));
  if(missing && process.env.CONTRATPRO_RENTALS_VERIFIED==="true"){
    try{await rentalCapabilities(client,agencyId);capabilities.rentals=true;}
    catch{capabilities.rentals=false;}
  }
  if(missing && process.env.CONTRATPRO_A4_VERIFIED==="true" && process.env.CONTRATPRO_BILLING_VERIFIED==="true"){
    // The history RPC requires billing.view and never refreshes subscription state.
    try {
      const history=await client.rpc("contratpro_billing_agency",{p_agency_id:agencyId,p_action:"history",p_input:{page:1}});
      const page=history.data;
      capabilities.billing=!history.error && Number.isSafeInteger(page?.total) && page.total>=0 &&
        Array.isArray(page.items) && page.items.length===Math.min(20,page.total);
    } catch {capabilities.billing=false;}
  }
  return reply({ok:true,capabilities,features:{archive:capabilities.rentals&&process.env.CONTRATPRO_A4_VERIFIED==="true"}},200);
 }catch{return reply({ok:false},503);}
}
