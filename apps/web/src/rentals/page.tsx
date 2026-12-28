import "server-only";
import { notFound } from "next/navigation";
import { getAgencyContext } from "../server/agency-access";
import { AgencyAccessView } from "../components/agency-access-view";
import { AgencyWorkspace } from "../components/agency-workspace";
import { componentAuthClient } from "../auth/server";
import { isLocale } from "../i18n/locales";
import { readAgencyProfile } from "../agency/profile";
import { clientDetail, clientPermissions } from "../clients/data";
import { presence, type DraftIdentity, type Presence } from "./draft-identity";
import { rentalCapabilities, rentalDetail } from "./data";
import { rentalMessages } from "./messages";
import { RentalDetailScreen, RentalEditor, RentalListScreen } from "./workspace";
import { isUuid } from "../../../../packages/application/src/agency-management";
import {vehiclePermissions,listVehicles} from "../vehicles/data";
import {vehicleMessages} from "../i18n/vehicles";
import {JournalRecovery} from './journal-recovery';
// Only presence flags leave the server. Keep the ordinary tenant and read checks.
async function draftChecks(agencyId:string,id:string):Promise<DraftIdentity|null>{
  try {
    const db=await componentAuthClient();
    const r=await rentalDetail(db,agencyId,id);
    if(!r || r.state!=="brouillon" || r.agency_id!==agencyId || r.id!==id) return null;
    const canRead=process.env.CONTRATPRO_CLIENTS_VERIFIED==="true" &&
      await clientPermissions(db,agencyId).then(p=>p.read).catch(()=>false);
    let address:Presence="unknown";
    async function driver(key:string|null):Promise<Presence>{
      if(!canRead || !key) return "unknown";
      try {const item=await clientDetail(db,agencyId,key);if(key===r?.client_id)address=presence(item?.address);return presence(item?.identityNumber);}
      catch {return "unknown";}
    }
    const profile=process.env.CONTRATPRO_AGENCY_WRITES_VERIFIED==="true"
      ? readAgencyProfile(db,agencyId).catch(()=>null) : null;
    const [primary,secondary,agency]=await Promise.all([driver(r.client_id),driver(r.secondaryClientId),profile]);
    return {agency_id:agencyId,id,version:r.version,client_id:r.client_id,secondaryClientId:r.secondaryClientId,
      primary,secondary,address,ice:presence(agency?.profile.ice)};
  } catch {return null;}
}

export async function RentalPage({ locale, mode, id }: { locale: string; mode: "list" | "create" | "detail"; id?: string }) {
  if (!isLocale(locale) || (mode === "detail" && !isUuid(id))) notFound();
  const context = await getAgencyContext();
  if (context.access.status !== "authorized") return <AgencyAccessView locale={locale} access={context.access} />;
  const copy = rentalMessages(locale); let ready = false;
  const inspectionsEnabled = process.env.CONTRATPRO_RENTAL_INSPECTIONS_VERIFIED === "true";
  const commandsEnabled = process.env.CONTRATPRO_RENTAL_COMMANDS_VERIFIED === "true";
  const amendmentsEnabled=process.env.CONTRATPRO_RENTAL_AMENDMENTS_VERIFIED==='true'&&process.env.CONTRATPRO_PRIVATE_COMMAND_JOURNAL_VERIFIED==='true'&&process.env.CONTRATPRO_DOCUMENTS_VERIFIED==='true'&&process.env.CONTRATPRO_SIGNING_VERIFIED==='true';
  if (process.env.CONTRATPRO_RENTALS_VERIFIED === "true" && context.canonical?.userId === context.access.userId) {
    try { await rentalCapabilities(await componentAuthClient(), context.access.agencyId); ready = true; } catch { /* Gate stays closed. */ }
  }
  const vehicleStates:Record<string,string>={};
  if(ready&&mode==="create"&&process.env.CONTRATPRO_VEHICLES_VERIFIED==="true"){
    try{
      const db=await componentAuthClient(),agency=context.access.agencyId;
      if((await vehiclePermissions(db,agency)).read){
        const page=await listVehicles(db,agency,1);
        for(const v of page.items)vehicleStates[v.id]=vehicleMessages(locale).options[v.rentalStatus];
      }
    }catch{/* Choices still work with rental permission alone. */}
  }
  const inline=ready&&mode==="create"&&process.env.CONTRATPRO_CLIENTS_VERIFIED==="true"
    ?await componentAuthClient().then(db=>clientPermissions(db,context.access.status==="authorized"?context.access.agencyId:"")).catch(()=>null):null;
  const identity=ready && mode==="detail" && id ? await draftChecks(context.access.agencyId,id) : null;
  return <AgencyWorkspace locale={locale} agencyName={context.access.agencyName} agencyScope={context.access.agencyId+":"+context.access.userId} title={mode==="create"?(locale==="ar"?"كراء جديد":"Nouvelle location"):copy.title}><div key={`${context.access.userId}:${context.access.agencyId}`}>
    {!ready ? <p role="status">{copy.unavailable}</p> : mode === "list" ? <RentalListScreen locale={locale} /> : mode === "create" ?
      <RentalEditor vehicleStates={vehicleStates} inline={inline?.create&&inline.read?inline:null} locale={locale} a2Enabled={process.env.CONTRATPRO_A2_VERIFIED==="true"} a1Enabled={process.env.CONTRATPRO_A1_VERIFIED==="true"} documentsEnabled={process.env.CONTRATPRO_DOCUMENTS_VERIFIED === "true"} /> : <RentalDetailScreen identity={identity} key={id} locale={locale} id={id!} amendmentsEnabled={amendmentsEnabled} commandsEnabled={commandsEnabled} workflowEnabled={process.env.CONTRATPRO_RENTAL_WORKFLOW_VERIFIED==='true'} inspectionsEnabled={inspectionsEnabled} a1Enabled={process.env.CONTRATPRO_A1_VERIFIED==="true"} a2Enabled={process.env.CONTRATPRO_A2_VERIFIED==="true"} documentsEnabled={process.env.CONTRATPRO_DOCUMENTS_VERIFIED === "true"} signingEnabled={process.env.CONTRATPRO_SIGNING_VERIFIED==="true"} deliveryEnabled={process.env.CONTRATPRO_DELIVERY_VERIFIED==="true"} sheetsEnabled={process.env.CONTRATPRO_SHEETS_VERIFIED==="true"} />}
    {ready&&process.env.CONTRATPRO_PRIVATE_COMMAND_JOURNAL_VERIFIED==='true'&&<JournalRecovery locale={locale}/>}
  </div></AgencyWorkspace>;
}
