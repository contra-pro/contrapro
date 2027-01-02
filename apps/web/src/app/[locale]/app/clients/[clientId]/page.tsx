import Link from "next/link";
import styles from "../../../../../components/client-workspace.module.css";
import { rentalHistory } from "../../../../../components/rental-history";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { isLocale } from "../../../../../i18n/locales";
import { clientMessages } from "../../../../../i18n/clients";
import { getClientScope } from "../../../../../clients/server";
import { clientDetail } from "../../../../../clients/data";
import { isUuid } from "../../../../../../../../packages/application/src/agency-management";
import type { ClientRecord } from "../../../../../../../../packages/application/src/clients";
import { ClientGate } from "../../../../../components/client-gate";
import { AgencyWorkspace } from "../../../../../components/agency-workspace";
import { ClientForm } from "../../../../../components/client-form";
import { MutationFeedbackNotice } from "../../../../../components/mutation-feedback";
import { mutationFeedbackCookie, readMutationFeedback } from "../../../../../agency/mutation-feedback";
export default async function ClientDetails({ params,searchParams }: { searchParams?:Promise<{historyPage?:string|string[]}>; params: Promise<{ locale: string; clientId: string }> }) {
  const { locale, clientId } = await params; if (!isLocale(locale)) notFound();
  const scope = await getClientScope();
  if (scope.status !== "ready") return <ClientGate locale={locale} scope={scope} />;
  if (!isUuid(clientId)) notFound();
  let record: ClientRecord | null = null; let failed = false;
  try { record = await clientDetail(scope.client, scope.agencyId, clientId); } catch { failed = true; }
  if (!record && !failed) notFound();
  const copy = clientMessages(locale);
  const history=record?await rentalHistory(scope,locale,"client_id",record.id,(await searchParams)?.historyPage):null;
  const feedback = record ? readMutationFeedback((await cookies()).get(mutationFeedbackCookie("clients", record.id))?.value, locale, scope.agencyScope, record) : null;
  const ar = locale === "ar";
  return <AgencyWorkspace locale={locale} agencyName={scope.agencyName} agencyScope={scope.agencyScope} title={copy.details}>
    {record ? <>{feedback && <MutationFeedbackNotice message={copy[feedback]} />}
      <section className={styles.detail}>
        <Link className={styles.back} href={`/${locale}/app/clients`} prefetch={false}>{ar?"› العودة إلى العملاء":"‹ Retour aux clients"}</Link>
        <header className={styles.detailHeader}>
          <div className={styles.identity}>
            <span className={styles.profileAvatar} aria-hidden="true">{Array.from(record.firstName)[0]}{Array.from(record.lastName)[0]}</span>
            <div><h2><bdi>{record.firstName} {record.lastName}</bdi></h2>
              {record.city&&<small><bdi>{record.city}</bdi></small>}
            </div>
          </div>
          <span className={styles.badge} data-document={record.identityType}>{copy[record.identityType]}</span>
        </header>
        <div className={styles.metrics}>
          <div><span>{copy.fields.phone}</span><strong><bdi dir="ltr">{record.phone}</bdi></strong></div>
          <div><span>{copy.fields.email}</span><strong><bdi dir="ltr">{record.email||"—"}</bdi></strong></div>
          <div><span>{copy.fields.nationality}</span><strong><bdi>{record.nationality||"—"}</bdi></strong></div>
        </div>
        <nav className={styles.detailNav} aria-label={ar?"أقسام ملف العميل":"Sections du dossier client"}>
          <a href="#client-information">{copy.contact}</a><a href="#client-permis">{copy.licence}</a>
          {history&&<a href="#client-history">{ar?"سجل الكراء":"Historique des locations"}</a>}
        </nav>
      </section>
      <div className={styles.detailForm} id="client-information">
        <ClientForm key={`${scope.agencyScope}:${record.id}:${record.version}`} locale={locale} permissions={scope.permissions} initial={record} requestId={randomUUID()} />
      </div>
      {history&&<div className={styles.history} id="client-history">{history}</div>}</> : <p role="alert">{copy.unavailable}</p>}
  </AgencyWorkspace>;
}
