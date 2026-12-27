import css from "../../../components/morning-board.module.css";
import { fleetSummary, type FleetSummary } from "../../../components/fleet-summary";
import { collectionSummary, type CollectionSummary } from "../../../components/collection-summary";
import { vehiclePermissions, listVehicles } from "../../../vehicles/data";
import { notFound } from "next/navigation";
import { AgencyAccessView } from "../../../components/agency-access-view";
import { isLocale } from "../../../i18n/locales";
import { getAgencyAccess, getAgencyContext } from "../../../server/agency-access";
import { getClientScope } from "../../../clients/server";
import { clientMessages } from "../../../i18n/clients";
import Link from "next/link";
import { rentalCapabilities,rentalList,type RentalPage } from "../../../rentals/data";
import { componentAuthClient } from "../../../auth/server";
import { dashboardTime } from "../../../server/dashboard-time";
import { operationalDashboard } from "../../../server/operational-dashboard";
import { OperationalDashboard } from "../../../components/operational-dashboard";

export default async function AgencyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const access = await getAgencyAccess();
  if (access.status !== "authorized") return <AgencyAccessView locale={locale} access={access} />;
  const scope = await getClientScope();
  if (scope.status === "access") return <AgencyAccessView locale={locale} access={scope.access} />;
  const ready = scope.status === "ready" && scope.agencyId === access.agencyId && scope.permissions.read === true;
  const copy = clientMessages(locale);
  let rentals:RentalPage|null=null,rentalUnavailable=false;
  let collections:CollectionSummary=null;
  if(process.env.CONTRATPRO_RENTALS_VERIFIED==="true"){
    try {
      const current=await getAgencyContext();
      if(current.access.status!=="authorized" || current.access.agencyId!==access.agencyId ||
         current.access.userId!==access.userId || current.canonical?.userId!==access.userId) {
        rentalUnavailable=true;
      } else {
        const client=await componentAuthClient();
        await rentalCapabilities(client,access.agencyId);
        rentals=await rentalList(client,access.agencyId,1);
        if(process.env.CONTRATPRO_A4_VERIFIED==="true" && process.env.CONTRATPRO_A1_VERIFIED==="true"){
          try {
            const archive=await client.rpc("contratpro_archive",{
              p_agency_id:access.agencyId,p_action:"search",p_input:{page:1,query:"",collections:true}
            });
            if(!archive.error) collections=collectionSummary(archive.data);
          } catch { /* Payment data is optional. Keep the authorized rental view. */ }
        }
      }
    } catch { rentalUnavailable=true; }
  }
  let fleet: FleetSummary = null;
  if (process.env.CONTRATPRO_VEHICLES_VERIFIED === "true") {
    try {
      const current = await getAgencyContext();
      if (current.access.status === "authorized" && current.access.agencyId === access.agencyId &&
          current.access.userId === access.userId && current.canonical?.userId === access.userId) {
        const client = await componentAuthClient();
        if ((await vehiclePermissions(client, access.agencyId)).read) {
          fleet = fleetSummary(await listVehicles(client, access.agencyId, 1), rentals);
        }
      }
    } catch { fleet = null; }
  }
  const observedAt = await dashboardTime();
  const overview = await operationalDashboard(access.agencyId, observedAt);
  return <AgencyAccessView locale={locale} access={access}>
    <OperationalDashboard collections={collections} fleet={fleet} locale={locale} data={overview} at={observedAt} rentals={rentals} unavailable={rentalUnavailable}/>
    <details className={css.fold}><summary>{locale==="ar"?"اختصارات العملاء":"Raccourcis clients"}</summary>
      <h2 id="dashboard-clients"><Link href={`/${locale}/app/clients`} prefetch={false}>{copy.title}</Link></h2>
      {ready && scope.permissions.create === true ?
        <p><Link href={`/${locale}/app/clients/new`} prefetch={false}>{copy.create}</Link></p> :
        <p role="status">{scope.status === "forbidden" || ready ? copy.forbidden : copy.unavailable}</p>}
    </details>
  </AgencyAccessView>;
}
