import Link from "next/link";
import { casablancaDisplay } from "../rentals/casablanca-zone";
import type { RentalPage } from "../rentals/data";
import { formatRentalMad } from "../rentals/form";
import type { Locale } from "../i18n/locales";
import type { CollectionSummary } from "./collection-summary";
import type { FleetSummary } from "./fleet-summary";
import type { Overview } from "./operational-model";
import { PremiumIcon } from "./premium-icon";
import css from "./agency-board.module.css";

type Props={ contacts?:Record<string,{name:string;phone:string}>; carLabels?:Record<string,string>; locale:Locale; at:number; data:Overview; rentals:RentalPage|null; fleet:FleetSummary; collections:CollectionSummary };
const civilDay=(at:number)=>casablancaDisplay(at).toISOString().slice(0,10);

export function daySchedule(page:RentalPage|null,at:number){
  if(!page || page.total!==page.items.length || new Set(page.items.map(r=>r.id)).size!==page.total) return null;
  const today=civilDay(at);
  const rows:{id:string;ref:string;time:number;pickup:boolean;late:boolean}[]=[];
  for(const row of page.items){
    if(row.state!=="confirme"&&row.state!=="en_cours") continue;
    const start=Date.parse(row.starts_at), end=Date.parse(row.ends_at);
    if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!row.contract_number) return null;
    const pickup=row.state==="confirme";
    if(pickup&&civilDay(start)<=today) rows.push({id:row.id,ref:row.contract_number,time:start,pickup:true,late:start<at});
    if((!pickup||end>at)&&civilDay(end)<=today) rows.push({id:row.id,ref:row.contract_number,time:end,pickup:false,late:!pickup&&end<at});
  }
  return {today,rows:rows.sort((a,b)=>a.time-b.time)};
}

export function MorningBoard({contacts={},carLabels={},locale,at,data,rentals,fleet,collections}:Props){
  const ar=locale==="ar",t=(fr:string,arabic:string)=>ar?arabic:fr;
  const base="/"+locale+"/app", schedule=daySchedule(rentals,at);
  const today=schedule?.rows.filter(x=>civilDay(x.time)===schedule.today);
  const missed=new Set(rentals?.items.filter(x=>x.state==="confirme"&&Date.parse(x.ends_at)<=at).map(x=>x.id));
  const old=schedule?.rows.filter(x=>x.pickup&&missed.has(x.id))??[];
  const agenda=schedule?.rows.filter(x=>!x.pickup||!missed.has(x.id))??[];
  const signing=data.signing.status==="ready"?data.signing.groups.signing:undefined;
  const drafts=data.rentals.status==="ready"?data.rentals.groups.drafts:undefined;
  const amount=collections?.dueMinor;
  const stats=[
    {label:t("Départs à faire aujourd’hui","تسليمات اليوم المتبقية"),value:today?.filter(x=>x.pickup&&!missed.has(x.id)).length,icon:"out",href:"#day-agenda"},
    {label:t("Retours à faire aujourd’hui","إرجاعات اليوم المتبقية"),value:today?.filter(x=>!x.pickup).length,icon:"back",href:"#day-agenda"},
    {label:t("Disponibles","سيارات متاحة"),value:fleet?.available,icon:"car",href:base+"/vehicles"},
    {label:t("À encaisser","المتبقي للتحصيل"),value:amount===undefined?undefined:formatRentalMad(BigInt(amount)),icon:"wallet",href:base+"/archive"}
  ] as const;
  const unknown=t("Indisponible","غير متاح");
  const received=collections?.receivedMinor;
  const detail=(row:(typeof agenda)[number])=>{
    const r=rentals?.items.find(v=>v.id===row.id);
    const person=r&&contacts[r.client_id],car=r&&carLabels[r.vehicle_id];
    const href=base+"/rentals/"+row.id;
    return <article key={row.id+String(row.pickup)} className={css.event} data-late={row.late}>
      <div className={css.when}>
        <span><PremiumIcon n={row.pickup?"out":"back"}/>{row.pickup?t("Départ","تسليم"):t("Retour","إرجاع")}</span>
        <bdi dir="ltr">{new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{timeZone:"UTC",hourCycle:"h23",hour:"2-digit",minute:"2-digit",...(civilDay(row.time)!==schedule?.today?{day:"numeric",month:"short"} as const:{})}).format(casablancaDisplay(row.time))}</bdi>
        {row.late&&<strong>{t("En retard","متأخر")}</strong>}
      </div>
      <div className={css.who}>
       {person?.name&&<strong><bdi>{person.name}</bdi></strong>}
       {car&&<span><PremiumIcon n="car"/> <bdi>{car}</bdi></span>}
       <Link href={href} prefetch={false}><bdi>{row.ref}</bdi><PremiumIcon n={ar?"left":"right"}/></Link>
      </div>
      <div className={css.buttons}>
       <Link className={css.primary} href={href+"#actions"} prefetch={false}>{row.pickup?t("Préparer le départ","تحضير التسليم"):t("Préparer le retour","تحضير الإرجاع")}<PremiumIcon n={ar?"left":"right"}/></Link>
       {person&&/^\+?[0-9]{8,15}$/.test(person.phone)&&<a href={"tel:"+person.phone}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M7 3H4a2 2 0 0 0-2 2c1 9 8 16 17 17a2 2 0 0 0 2-2v-3l-5-2-2 2a16 16 0 0 1-7-7l2-2z"/></svg>{t("Appeler","اتصال")}</a>}
      </div>
    </article>;
  };
  return <div className={css.board}>
    <div className={css.stats}>{stats.map(s=>{
      const content=<><span><PremiumIcon n={s.icon}/>{s.label}</span>
        {s.value===undefined?<small>{unknown}</small>:<strong><bdi dir="ltr">{s.value}</bdi></strong>}</>;
      return s.value===undefined?<div key={s.icon}>{content}</div>:<Link key={s.icon} href={s.href} prefetch={false}>{content}</Link>;
    })}</div>
    <div className={css.columns}>
      <section id="day-agenda" className={css.agenda}>
        <header><h2>{t("À faire aujourd’hui","مهام اليوم")}</h2>
          {rentals&&<Link prefetch={false} href={base+"/rentals"}>{t("Toutes les locations","كل عمليات الكراء")}<PremiumIcon n={ar?"left":"right"}/></Link>}</header>
        {!schedule?<p role="status">{t("Liste du jour incomplète. Consultez les locations accessibles.","قائمة اليوم غير مكتملة. راجع عمليات الكراء المتاحة.")}</p>:
         !agenda.length?<div className={css.agendaEmpty}>
           <span className={css.emptySymbol} aria-hidden="true"><PremiumIcon n="date"/></span>
           <div><strong>{old.length?t("Départs manqués à examiner","تسليمات فائتة للمراجعة"):t("Aucun départ ni retour à traiter.","لا توجد عمليات تسليم أو إرجاع مطلوبة.")}</strong>
           <p>{old.length?t("Consultez les départs manqués ci-dessous.","راجع التسليمات الفائتة أدناه."):t("Consultez les prochains mouvements dans le planning.","راجع العمليات المقبلة في الجدول.")}</p></div>
           <a href="#week-planning">{t("Voir le planning","عرض الجدول")}<PremiumIcon n={ar?"left":"right"}/></a>
         </div>:
         <>{agenda.slice(0,3).map(detail)}{agenda.length>3&&<details><summary>{t("Voir les autres opérations","باقي العمليات")} · {agenda.length-3}</summary>{agenda.slice(3).map(detail)}</details>}</>}
        {!!old.length&&<details open={!agenda.length}><summary>{t("Départs manqués","تسليمات فائتة")} · {old.length}</summary>
        {old.map(row=><Link key={row.id} className={css.row} prefetch={false} href={base+"/rentals/"+row.id}><bdi>{row.ref}</bdi><bdi>{new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{timeZone:"UTC",dateStyle:"medium"}).format(casablancaDisplay(row.time))}</bdi></Link>)}</details>}
        <div className={css.links}>
        {([ [t("Signatures à suivre","متابعة التوقيعات"),signing,"#documents"],[t("Brouillons","المسودات"),drafts,""] ] as const).map(([label,items,hash])=>
          items?.length?<details key={label}><summary>{label} · {items.length}{items.length===20?"+":""}</summary>
            {items.map((item,i)=><Link key={item.id+i} className={css.row} prefetch={false} href={base+"/rentals/"+item.id+hash}><bdi>{item.reference??t("Brouillon","مسودة")}</bdi><span>{t("Ouvrir","فتح")}</span></Link>)}
          </details>:<div key={label}><span>{label}</span><b>{items?"0":unknown}</b></div>)}
        </div>
      </section>
      <aside className={css.side}>
        <section className={css.money}>
         <header><h2>{t("Loyers encaissés","مداخيل الكراء")}</h2>{collections&&<Link prefetch={false} href={base+"/archive"}>{t("Archives","الأرشيف")}<PremiumIcon n={ar?"left":"right"}/></Link>}</header>
         <strong>{received===undefined?unknown:<bdi dir="ltr">{formatRentalMad(BigInt(received))}</bdi>}</strong>
         <small>{t("Cumul des contrats confirmés, en cours et terminés","مجموع العقود المؤكدة والجارية والمنتهية")}</small>
         {collections&&<div><span>{t("Payés","مؤداة")} <b>{collections.paid}</b></span><span>{t("Partiels","جزئية")} <b>{collections.partial}</b></span><span>{t("Non payés","غير مؤداة")} <b>{collections.unpaid}</b></span></div>}
        </section>
        {fleet&&<Link className={css.fleet} href={base+"/vehicles"} prefetch={false}><span><PremiumIcon n="car"/>{t("En location","قيد الكراء")} <b>{fleet.rented}</b></span>{fleet.reserved!==undefined&&<span>{t("Réservés maintenant ou à venir","محجوزة الآن أو لاحقاً")} <b>{fleet.reserved}</b></span>}<span>{t("Maintenance","صيانة")} <b>{fleet.maintenance}</b></span><PremiumIcon n={ar?"left":"right"}/></Link>}
      </aside>
    </div>
  </div>;
}
