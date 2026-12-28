import {AccountOptions} from "../../../../components/account-options";
import {myRole} from "../../../../components/my-role";
import type {Team} from "../../../../operations/model";
import {SupabaseOperationsRepository} from "../../../../operations/repository";
import {componentAuthClient} from "../../../../auth/server";
import {AgencyWorkspace} from "../../../../components/agency-workspace";
import css from "../../../../components/agency-pages.module.css";
import Link from 'next/link';import {notFound} from 'next/navigation';import {isLocale} from '../../../../i18n/locales';import {getAgencyContext} from '../../../../server/agency-access';import {AgencyAccessView} from '../../../../components/agency-access-view';import {AuthShell} from '../../../../components/auth-shell';import {PersonalProfileForm} from '../../../../registration/workspace';import {registrationCopy} from '../../../../registration/copy';
export default async function Account({params}:{params:Promise<{locale:string}>}){const {locale}=await params;if(!isLocale(locale))notFound();const context=await getAgencyContext();if(!context.canonical)return <AgencyAccessView locale={locale} access={context.access} presentation="auth"/>;const c=registrationCopy(locale);if(context.access.status==="authorized"){
 const a=context.access;
 let role:ReturnType<typeof myRole>=null;
 if(process.env.CONTRATPRO_A1_VERIFIED==="true"&&a.userId===context.canonical.userId){
   try{
     const repo=new SupabaseOperationsRepository(await componentAuthClient(),process.env.CONTRATPRO_AGENCY_OPERATIONS_SECRET??"");
     role=myRole(await repo.call<Team>(a.agencyId,"team",{}),a.userId,a.membershipId,locale);
   }catch{ /* Account editing remains available when the team cannot be read. */ }
 }
 return <AgencyWorkspace locale={locale} agencyName={a.agencyName} agencyScope={a.agencyId+":"+a.userId} title={c.profile}>
  <div className={css.profile}>
   <PersonalProfileForm embedded agency={a.agencyName} roles={role?.roles??[]} key={context.canonical.userId} locale={locale} enabled={process.env.CONTRATPRO_AUTH_ACCESS_VERIFIED==='true'&&process.env.CONTRATPRO_CANONICAL_PROVISIONING_VERIFIED==='true'}/>
   <AccountOptions locale={locale} role={role}/>
  </div>
 </AgencyWorkspace>;
}
return <AuthShell locale={locale} path="app/account" title={c.profile} subtitle={c.profileNote}><PersonalProfileForm key={context.canonical.userId} locale={locale} enabled={process.env.CONTRATPRO_AUTH_ACCESS_VERIFIED==='true'&&process.env.CONTRATPRO_CANONICAL_PROVISIONING_VERIFIED==='true'}/><p><Link href={`/${locale}/app`} prefetch={false}>{locale==='ar'?'الرجوع إلى لوحة القيادة':'Retour au tableau de bord'}</Link></p></AuthShell>;}
