import type {Locale} from "../i18n/locales";
import type {Team} from "../operations/model";
import {myRole} from "./my-role";

// Display only. Never grant permissions or infer a role from the account name.
export async function verifiedRoleLabel(scope:string,locale:Locale):Promise<string|null>{
 if(!scope||process.env.CONTRATPRO_A1_VERIFIED!=="true")return null;
 try{
   const {getAgencyContext}=await import("../server/agency-access");
   const {access:a,canonical}=await getAgencyContext();
   if(a.status!=="authorized"||!canonical||a.userId!==canonical.userId||scope!==a.agencyId+":"+a.userId)return null;
   const {componentAuthClient}=await import("../auth/server");
   const {SupabaseOperationsRepository}=await import("../operations/repository");
   const repo=new SupabaseOperationsRepository(await componentAuthClient(),process.env.CONTRATPRO_AGENCY_OPERATIONS_SECRET??"");
   const team=await repo.call<Team>(a.agencyId,"team",{});
   return myRole(team,a.userId,a.membershipId,locale)?.roles.join(" · ")||null;
 }catch{return null;}
}
