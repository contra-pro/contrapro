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
  return <AgencyWorkspace locale={locale} agencyName={scope.agencyName} agencyScope={scope.agencyScope} title={copy.details}>
    {record ? <>{feedback && <MutationFeedbackNotice message={copy[feedback]} />}
      <ClientForm locale={locale} permissions={scope.permissions} initial={record} requestId={randomUUID()} />{history}</> : <p role="alert">{copy.unavailable}</p>}
  </AgencyWorkspace>;
}
