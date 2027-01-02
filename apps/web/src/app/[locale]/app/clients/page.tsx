import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { isLocale } from "../../../../i18n/locales";
import { clientMessages } from "../../../../i18n/clients";
import { getClientScope } from "../../../../clients/server";
import { clientDetail, listClients } from "../../../../clients/data";
import { defaultClientQuery, type ClientPage } from "../../../../../../../packages/application/src/clients";
import { ClientGate } from "../../../../components/client-gate";
import { AgencyWorkspace } from "../../../../components/agency-workspace";
import { ClientList } from "../../../../components/client-list";
import { MutationFeedbackNotice } from "../../../../components/mutation-feedback";
import { mutationFeedbackCookie, readListMutationFeedback } from "../../../../agency/mutation-feedback";
export default async function ClientsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const scope = await getClientScope();
  if (scope.status !== "ready") return <ClientGate locale={locale} scope={scope} />;
  let page: ClientPage | null = null;
  try { page = await listClients(scope.client, scope.agencyId, defaultClientQuery); } catch { /* Fixed unavailable copy, no raw data/error. */ }
  const copy = clientMessages(locale);
  const feedback = page ? await readListMutationFeedback((await cookies()).get(mutationFeedbackCookie("clients"))?.value,
    locale, scope.agencyScope, id => clientDetail(scope.client, scope.agencyId, id)) : null;
  const recent = feedback?.kind === "created" ? feedback.record : null;
  return <AgencyWorkspace locale={locale} agencyName={scope.agencyName} agencyScope={scope.agencyScope} title={copy.title}>
    {feedback && <MutationFeedbackNotice message={copy[feedback.kind]} />}
    {page ? <ClientList key={scope.agencyScope} locale={locale} initial={page} canCreate={scope.permissions.create} agencyScope={scope.agencyScope} recent={recent && {
      id: recent.id, firstName: recent.firstName, lastName: recent.lastName, phone: recent.phone, email: recent.email, city: recent.city,
      identityType: recent.identityType,
    }} /> : <p role="alert">{copy.unavailable}</p>}
  </AgencyWorkspace>;
}
