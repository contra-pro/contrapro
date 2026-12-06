import { NextResponse } from "next/server";
import { getAgencyContext } from "../../../server/agency-access";
import { componentAuthClient } from "../../../auth/server";
import { navigationCapabilities } from "../../../components/navigation-model";
import { clientPermissions } from "../../../clients/data";
import { vehiclePermissions } from "../../../vehicles/data";
export async function GET(){
 const reply=(body:object,status:number)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
 try{const context=await getAgencyContext();if(context.access.status!=="authorized"||!context.canonical||context.canonical.userId!==context.access.userId)return reply({ok:false},403);
  const agencyId=context.access.agencyId,client=await componentAuthClient();
  const {data,error}=await client.rpc("contratpro_navigation",{p_agency_id:agencyId});
  if(error)return reply({ok:false},503);
  const capabilities=navigationCapabilities(data,process.env);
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
  return reply({ok:true,capabilities,features:{archive:capabilities.rentals&&process.env.CONTRATPRO_A4_VERIFIED==="true"}},200);
 }catch{return reply({ok:false},503);}
}
