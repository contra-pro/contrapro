import { PremiumIcon as I } from "./premium-icon";
import Link from "next/link";
import {ShellFrame} from "./shell-frame";
import {WorkspaceSearch} from "./workspace-search";
import {WorkspaceNotifications} from "./workspace-notifications";
import type { Locale } from "../i18n/locales";
import { getMessages, type Area } from "../i18n/messages";
import { LanguageSwitch } from "./language-switch";

const areaPaths = { agency: "app", platform: "platform", signing: "sign" } as const;

export function AreaShell({ locale, area, pageTitle, children, notice,navigation,agencyName,agencyScope,account }: {
  locale: Locale; area: Area; pageTitle?:string; children?: React.ReactNode;
  notice?: { title: string; description: string };
  navigation?:React.ReactNode;agencyName?:string;agencyScope?:string;account?:React.ReactNode;
}) {
  const copy = getMessages(locale);
  const content = copy.areas[area];

  const ar=locale==="ar";
  const root=`/${locale}/app`;
  const agency=area==="agency" && navigation!==undefined;
  const title = pageTitle ?? (ar?"نظرة عامة":"Vue d’ensemble");
  const office=<details className="mp-office"><summary aria-label={agencyName || (ar?"اختيار الوكالة":"Choisir une agence")}><I n="home"/><span>{agencyName || (ar?"اختيار الوكالة":"Choisir une agence")}<small>{ar?"الوكالة الحالية":"Agence actuelle"}</small></span><I n="down"/></summary>
    <Link href={root+"/select"} prefetch={false}>{ar?"اختيار وكالة":"Choisir une agence"}</Link></details>;
  const header=agency?<><nav className="mp-crumb" aria-label={ar?"مسار الصفحة":"Fil d’Ariane"}><Link href={root} prefetch={false}>{ar?"الوكالة":"Agence"}</Link><I n="right"/><strong>{title}</strong></nav>
    <WorkspaceSearch locale={locale}/><WorkspaceNotifications locale={locale}/><LanguageSwitch locale={locale} fallback={root} label={copy.language}/></>:<><Link className="brand" prefetch={false} href={root}><span className="brand-mark" aria-hidden="true">S</span><span><b dir="ltr">SmartRentSign</b><span className="brand-caption">{copy.product}</span></span></Link><div className="header-context">{agencyName && <Link className="agency-context" href={root+"/select"} prefetch={false}><span>{ar?"الوكالة الحالية":"Agence actuelle"}</span><strong>{agencyName}</strong></Link>}<LanguageSwitch locale={locale} fallback={`/${locale}/${areaPaths[area]}`} label={copy.language}/></div></>;
  return <div key={agencyScope??"no-agency"} className={agency?"sr-preview mp ex atlas-global ui4-live":"atlas-public"}><ShellFrame key={agencyScope??"no-agency"} locale={locale} area={area} header={header} navigation={agency?<>{office}{navigation}</>:navigation??<nav aria-label={copy.navigation}><Link href={`/${locale}/${areaPaths[area]}`} aria-current="page" prefetch={false}>{content.label}</Link></nav>} account={agency?<><Link className="atlas-security" aria-label={ar?"الأمان":"Sécurité"} href={`/${locale}/auth/security`} prefetch={false}><I n="key"/><span className="sidebar-copy">{ar?"الأمان":"Sécurité"}</span></Link>
      <details className="mp-help"><summary aria-label={ar?"المساعدة والاختصارات":"Aide et raccourcis"}><I n="help"/><span className="sidebar-copy">{ar?"المساعدة والاختصارات":"Aide et raccourcis"}</span></summary><p>Ctrl K · {ar?"بحث":"Recherche"}<br/>Esc · {ar?"إغلاق":"Fermer"}</p></details>
      <Link className="mp-user" aria-label={ar?"ملفي الشخصي":"Mon profil personnel"} href={root+"/account"} prefetch={false}><b><I n="key"/></b><span>{ar?"ملفي الشخصي":"Mon profil personnel"}</span></Link>{account}</>:account}>
    {notice&&<div className="development-notice"><strong>{notice.title}</strong><p>{notice.description}</p></div>}
    {children??<><section className="intro" aria-labelledby="page-title"><p className="area-label">{content.label}</p><h1 id="page-title">{content.title}</h1><p className="description">{content.description}</p></section><section className="status-panel" aria-labelledby="status-title"><div className="status-symbol" aria-hidden="true">—</div><div><h2 id="status-title">{copy.status}</h2><p>{copy.statusText}</p></div></section><section className="next-step" aria-labelledby="next-title"><h2 id="next-title">{copy.next}</h2><p>{copy.nextText}</p></section></>}
  </ShellFrame></div>;
}
