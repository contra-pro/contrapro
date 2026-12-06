import { notFound } from "next/navigation";
import { publicAuthConfig,appOrigin } from "../../../../auth/config";
import { platformIssuerKey,platformEmailIssuer,readPlatformEmailState,platformEmailCookie,PlatformEmailFault,type PlatformEmailView,type PlatformEmailCode } from "../../../../auth/platform-email";
import { componentAuthClient } from "../../../../auth/server";
import { cookies } from "next/headers";
import { platformEmailCopy } from "../../../../auth/platform-email-copy";
import { PlatformEmailWorkspace } from "../../../../auth/platform-email-workspace";
import { AuthShell } from "../../../../components/auth-shell";
import { isLocale } from "../../../../i18n/locales";
import { emailDiagnostic,parseEmailDiagnostic,type EmailDiagnostic } from "../../../../auth/platform-email-diagnostic";

export default async function AccountSecurity({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  let configured=false,diagnostic:EmailDiagnostic|null=null;
  try { publicAuthConfig();appOrigin(process.env.CONTRATPRO_APP_ORIGIN);platformIssuerKey();configured=true; } catch(e) { diagnostic=parseEmailDiagnostic(e instanceof PlatformEmailFault?e.diagnostic:null)??emailDiagnostic("configuration",{code:"unclassified"}); }
  let initial:PlatformEmailView={status:"login"},error:PlatformEmailCode|null=null;
  if(configured)try{const state=await readPlatformEmailState(await componentAuthClient(),platformEmailIssuer,(await cookies()).get(platformEmailCookie)?.value??"");initial={status:state.status,...("expiresAt" in state&&typeof state.expiresAt==="number"?{expiresAt:state.expiresAt}:{}),...("resendAt" in state?{resendAt:state.resendAt}:{}),...("platformReady" in state?{platformReady:state.platformReady}:{})};}catch(e){error=e instanceof PlatformEmailFault?e.code:"unavailable";diagnostic=parseEmailDiagnostic(e instanceof PlatformEmailFault?e.diagnostic:null)??emailDiagnostic("state-read",{code:"unclassified"});console.warn("[contratpro-platform-email] "+JSON.stringify({method:"SSR",stage:"state",result:error,...diagnostic}));}
  const c=platformEmailCopy(locale);
  return <AuthShell locale={locale} title={c.title} subtitle={c.subtitle} path="auth/security"><PlatformEmailWorkspace locale={locale} configured={configured} initial={initial} initialError={error} initialDiagnostic={diagnostic}/></AuthShell>;
}
