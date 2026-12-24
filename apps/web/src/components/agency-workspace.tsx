import type { Locale } from "../i18n/locales";
import { AreaShell } from "./area-shell";
import { AgencyNavigation } from "./agency-navigation";
import { SessionBoundary } from "../auth/session-boundary";
import { SignOutForm } from "./sign-out-form";
export function AgencyWorkspace({ locale, title, description, children, agencyName, agencyScope }: {
  locale: Locale; title: string; description?: string; children: React.ReactNode; agencyName?:string;agencyScope?:string;
}) {
  return <SessionBoundary locale={locale}><AreaShell locale={locale} area="agency" pageTitle={title} {...(agencyScope?{agencyScope}:{})} {...(agencyName?{agencyName}:{})} navigation={<AgencyNavigation locale={locale}/>} account={<SignOutForm locale={locale}/> }>

    <article className="atlas-page" aria-labelledby="page-title"><h1 id="page-title">{title}</h1>{description && <p className="description">{description}</p>}
    {children}
    </article>
  </AreaShell></SessionBoundary>;
}
