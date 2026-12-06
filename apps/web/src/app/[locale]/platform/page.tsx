import { notFound,redirect } from "next/navigation";
import Link from "next/link";
import { componentAuthClient } from "../../../auth/server";
import { requirePlatformEmail } from "../../../auth/platform-email";
import { AreaShell } from "../../../components/area-shell";
import { isLocale } from "../../../i18n/locales";
import { PlatformBilling } from "../../../billing/platform";
import { billingCopy } from "../../../billing/copy";
import { MaintenanceWorkspace } from "../../../maintenance/workspace";

export default async function PlatformPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  try{await requirePlatformEmail(await componentAuthClient());}catch{redirect(`/${locale}/auth/security`);}
  const c=billingCopy(locale);
  return <AreaShell locale={locale} area="platform"><section className="intro"><h1 id="page-title">{c.platform}</h1><Link href={`/${locale}/auth/security`} prefetch={false}>{locale==="ar"?"الأمان وتسجيل الخروج":"Sécurité et déconnexion"}</Link></section>{process.env.CONTRATPRO_A5_VERIFIED==="true"&&<MaintenanceWorkspace locale={locale}/ >}{process.env.CONTRATPRO_BILLING_VERIFIED==="true"?<PlatformBilling locale={locale}/>:<p role="status">{c.unavailable}</p>}</AreaShell>;
}
