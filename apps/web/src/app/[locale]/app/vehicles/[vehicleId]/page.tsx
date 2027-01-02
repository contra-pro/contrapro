import Link from "next/link";
import styles from "../../../../../components/vehicle-workspace.module.css";
import { NavigationIcon } from "../../../../../components/navigation-icon";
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
  const ar = locale === "ar";
  return <AgencyWorkspace locale={locale} agencyName={scope.agencyName} agencyScope={scope.agencyScope} title={copy.details}>{vehicle ?
    <>{feedback && <MutationFeedbackNotice message={copy[feedback]} />}
      <section className={styles.detail}>
        <Link className={styles.back} prefetch={false} href={`/${locale}/app/vehicles`}>{ar ? "› العودة إلى السيارات" : "‹ Retour aux véhicules"}</Link>
        <header className={styles.detailHeader}>
          <div className={styles.identity}><span className={styles.detailIcon}><NavigationIcon index={3}/></span><div>
            <h2><bdi>{vehicle.make} {vehicle.model}</bdi></h2><span className={styles.plate}><bdi>{vehicle.registration}</bdi></span>
          </div></div>
          <span className={styles.badge} data-fleet-state={vehicle.rentalStatus}>{copy.options[vehicle.rentalStatus]}</span>
        </header>
        <div className={styles.metrics}>
          <div><span>{copy.fields.year}</span><strong><bdi>{vehicle.year}</bdi></strong></div>
          <div><span>{ar ? "العداد المسجل" : "Kilométrage enregistré"}</span><strong><bdi>{new Intl.NumberFormat(locale).format(Number(vehicle.mileage))} {ar ? "كم" : "km"}</bdi></strong></div>
          <div><span>{copy.attributes.category}</span><strong>{copy.options[vehicle.category]}</strong></div>
        </div>
        <small className={styles.hint}>{copy.statusHint}</small>
        <nav className={styles.detailNav} aria-label={ar ? "أقسام بطاقة السيارة" : "Sections de la fiche véhicule"}>
          <a href="#vehicle-information">{ar ? "معلومات السيارة" : "Informations du véhicule"}</a>
          {history && <a href="#vehicle-history">{ar ? "سجل الكراء" : "Historique des locations"}</a>}
        </nav>
      </section>
      <div className={styles.detailForm} id="vehicle-information">
        <VehicleDraftForm key={`${scope.agencyId}:${vehicle.id}:${vehicle.version}`} locale={locale} persistence={{ permissions: scope.permissions, initial: vehicle, requestId: randomUUID() }} />
      </div>
      {history && <div className={styles.history} id="vehicle-history">{history}</div>}</> :
    <p role="alert">{copy.unavailable}</p>}</AgencyWorkspace>;
}
