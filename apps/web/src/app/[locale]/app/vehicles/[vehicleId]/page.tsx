import { rentalHistory } from "../../../../../components/rental-history";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { isLocale } from "../../../../../i18n/locales";
import { vehicleMessages } from "../../../../../i18n/vehicles";
import { getVehicleScope } from "../../../../../vehicles/server";
import { vehicleDetail } from "../../../../../vehicles/data";
import { VehicleGate } from "../../../../../components/vehicle-gate";
import { AgencyWorkspace } from "../../../../../components/agency-workspace";
import { VehicleDraftForm } from "../../../../../components/vehicle-draft";
import { MutationFeedbackNotice } from "../../../../../components/mutation-feedback";
import { readMutationFeedback, mutationFeedbackCookie } from "../../../../../agency/mutation-feedback";
import { isUuid } from "../../../../../../../../packages/application/src/agency-management";
import type { VehicleRecord } from "../../../../../../../../packages/application/src/vehicles";
export default async function VehicleDetails({ params,searchParams }: { searchParams?:Promise<{historyPage?:string|string[]}>; params: Promise<{ locale: string; vehicleId: string }> }) {
  const { locale, vehicleId } = await params; if (!isLocale(locale)) notFound();
  const scope = await getVehicleScope(); if (scope.status !== "ready") return <VehicleGate locale={locale} scope={scope} />;
  if (!isUuid(vehicleId)) notFound();
  let vehicle: VehicleRecord | null = null; let failed = false;
  try { vehicle = await vehicleDetail(scope.client, scope.agencyId, vehicleId); } catch { failed = true; }
  if (!vehicle && !failed) notFound();
  const copy = vehicleMessages(locale);
  const history=vehicle?await rentalHistory(scope,locale,"vehicle_id",vehicle.id,(await searchParams)?.historyPage):null;
  const feedback = vehicle ? readMutationFeedback((await cookies()).get(mutationFeedbackCookie("vehicles", vehicle.id))?.value, locale, scope.agencyScope, vehicle) : null;
  return <AgencyWorkspace locale={locale} agencyName={scope.agencyName} agencyScope={scope.agencyScope} title={copy.details}>{vehicle ?
    <>{feedback && <MutationFeedbackNotice message={copy[feedback]} />}
      <VehicleDraftForm key={`${scope.agencyId}:${vehicle.id}:${vehicle.version}`} locale={locale} persistence={{ permissions: scope.permissions, initial: vehicle, requestId: randomUUID() }} />{history}</> :
    <p role="alert">{copy.unavailable}</p>}</AgencyWorkspace>;
}
