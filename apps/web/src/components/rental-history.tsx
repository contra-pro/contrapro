import "server-only";
import {RentalRecordDetails} from "../rentals/record-details";
import Link from "next/link";
import type {SupabaseClient} from "@supabase/supabase-js";
import type {Locale} from "../i18n/locales";
import {rentalDateTime as dateTime} from "../i18n/presentation";
import {rentalMessages} from "../rentals/messages";
import {rentalCapabilities,rentalList,RentalFault,validPage} from "../rentals/data";

type Scope={agencyId:string;client:SupabaseClient;permissions:{read:boolean}};
// Called only after the parent page resolves the canonical agency and reads the record.
export async function rentalHistory(scope:Scope,locale:Locale,by:"client_id"|"vehicle_id",id:string,requested?:string|string[]){
  if(!scope.permissions.read||process.env.CONTRATPRO_RENTALS_VERIFIED!=="true")return null;
  const ar=locale==="ar",states=rentalMessages(locale).states;
  try{
    const page=requested===undefined?1:typeof requested==="string"&&/^[1-9]\d{0,4}$/.test(requested)?Number(requested):0;
    if(!validPage(page))throw Error("invalid");
    const path=`/${locale}/app/${by==="client_id"?"clients":"vehicles"}/${id}`;
    await rentalCapabilities(scope.client,scope.agencyId);
    const {items,total}=await rentalList(scope.client,scope.agencyId,page);
    const rows=items.filter(row=>row[by]===id);
    const last=Math.max(1,Math.ceil(total/20));
    const partial=page!==1||items.length<total;
    return <section id="history" className="srs-history">
      <h2>{ar?"سجل الكراء":"Historique des locations"}</h2>
      {by==="client_id"&&<p>{ar?"بصفته السائق الرئيسي":"En tant que conducteur principal"}</p>}
      {partial&&<p>{ar?"ضمن صفحة عقود الوكالة":"Page des contrats de l’agence"} · <bdi>{items.length} / {total}</bdi></p>}
      {rows.length?<ul>{rows.map(r=><li key={r.id}>
        <Link prefetch={false} href={`/${locale}/app/rentals/${r.id}`}><bdi>{r.contract_number??states.brouillon}</bdi></Link>
        <bdi>{ar?"الفترة التعاقدية":"Période contractuelle"} · {dateTime(locale,r.starts_at)} → {dateTime(locale,r.ends_at)}</bdi>
        <div>{states[r.state]}{r.state==="termine"&&<RentalRecordDetails locale={locale} id={r.id}/>}</div>
      </li>)}</ul>:<p>{partial?(ar?"لا نتائج في هذه الصفحة":"Aucun résultat sur cette page"):(ar?"لا عقود مرتبطة":"Aucun contrat associé")}</p>}
      {partial&&<nav className="client-pagination" aria-label={ar?"صفحات العقود":"Pages des contrats"}>
        {page>1&&<Link prefetch={false} href={path+"?historyPage="+Math.min(page-1,last)+"#history"}>{ar?"السابقة":"Précédente"}</Link>}
        <bdi>{page} / {last}</bdi>
        {page<last&&validPage(page+1)&&<Link prefetch={false} href={path+"?historyPage="+(page+1)+"#history"}>{ar?"التالية":"Suivante"}</Link>}
      </nav>}
      <Link href={`/${locale}/app/rentals`} prefetch={false}>{ar?"جميع العقود":"Tous les contrats"}</Link>
    </section>;
  }catch(error){
    if(error instanceof RentalFault&&error.code==="forbidden")return null;
    return <p role="status">{ar?"تعذر تحميل سجل الكراء":"Historique des locations indisponible"}</p>;
  }
}
