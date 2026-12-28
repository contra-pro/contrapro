import Link from "next/link";
import { casablancaDisplay } from "../rentals/casablanca-zone";
import type { RentalPage } from "../rentals/data";
import { formatRentalMad } from "../rentals/form";
import type { Locale } from "../i18n/locales";
import type { CollectionSummary } from "./collection-summary";
import type { FleetSummary } from "./fleet-summary";
import type { Overview } from "./operational-model";
import { PremiumIcon } from "./premium-icon";
import css from "./morning-board.module.css";

type Props={ locale:Locale; at:number; data:Overview; rentals:RentalPage|null; fleet:FleetSummary; collections:CollectionSummary };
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

export function MorningBoard({locale,at,data,rentals,fleet,collections}:Props){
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
    {label:t("Départs du jour","تسليمات اليوم"),value:today?.filter(x=>x.pickup&&!missed.has(x.id)).length,icon:"out",href:"#day-agenda"},
    {label:t("Retours du jour","إرجاعات اليوم"),value:today?.filter(x=>!x.pickup).length,icon:"back",href:"#day-agenda"},
    {label:t("Disponibles","سيارات متاحة"),value:fleet?.available,icon:"car",href:base+"/vehicles"},
    {label:t("À encaisser","المتبقي للتحصيل"),value:amount===undefined?undefined:formatRentalMad(BigInt(amount)),icon:"wallet",href:base+"/archive"}
  ] as const;
  return <div className={css.board}>
    <div className={css.stats}>{stats.map(s=>s.value===undefined?
      <div key={s.icon}><span>{s.label}</span><small>{t("Indisponible","غير متاح")}</small></div>:
      <Link key={s.icon} href={s.href} prefetch={false}><span><PremiumIcon n={s.icon}/>{s.label}</span><strong><bdi dir="ltr">{s.value}</bdi></strong></Link>)}</div>
    <div className={css.columns}>
      <section id="day-agenda" className={css.card}>
        <div className={css.top}><h2>{t("À faire aujourd’hui","مهام اليوم")}</h2>
        {rentals&&<Link prefetch={false} href={base+"/rentals"}>{t("Toutes les locations","كل عمليات الكراء")}</Link>}</div>
        {!schedule?<p role="status">{t("Liste du jour incomplète. Consultez les locations accessibles.","قائمة اليوم غير مكتملة. راجع عمليات الكراء المتاحة.")}</p>:
        !agenda.length?<p>{t("Aucun départ ni retour à traiter.","لا توجد عمليات تسليم أو إرجاع مطلوبة.")}</p>:
        <div className={css.rows}>{agenda.map(row=>
          <Link className={css.line} key={row.id+String(row.pickup)} href={base+"/rentals/"+row.id} prefetch={false}>
            <bdi dir="ltr">{new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{timeZone:"UTC",hourCycle:"h23",hour:"2-digit",minute:"2-digit",...(civilDay(row.time)!==schedule.today?{day:"numeric",month:"short"} as const:{})}).format(casablancaDisplay(row.time))}</bdi>
            <span><strong>{row.pickup?t("Départ","تسليم"):t("Retour","إرجاع")}</strong> · <bdi>{row.ref}</bdi></span>
            {row.late?<span className={css.late}>{t("En retard","متأخر")}</span>:<span aria-hidden="true">{ar?"←":"→"}</span>}
          </Link>)}</div>}
        {!!old.length&&<details><summary>{t("Départs manqués","تسليمات فائتة")} · {old.length}</summary>
        {old.map(row=><Link key={row.id} className={css.row} prefetch={false} href={base+"/rentals/"+row.id}><bdi>{row.ref}</bdi><bdi>{new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{timeZone:"UTC",dateStyle:"medium"}).format(casablancaDisplay(row.time))}</bdi></Link>)}</details>}
      </section>
      <section className={css.card}><div className={css.top}><h2>{t("À suivre","للمتابعة")}</h2></div>
        {fleet&&<Link className={css.row} href={base+"/vehicles"} prefetch={false}><span>{t("En location","قيد الكراء")} <strong>{fleet.rented}</strong></span><span>{t("Maintenance","صيانة")} <strong>{fleet.maintenance}</strong></span></Link>}
        {([ [t("Signatures à suivre","متابعة التوقيعات"),signing],[t("Brouillons","المسودات"),drafts] ] as const).map(([label,items])=>
          items?.length?<details key={label}><summary>{label} · {items.length}{items.length===20?"+":""}</summary>
            {items.map((item,i)=><Link key={item.id+i} className={css.row} prefetch={false} href={base+"/rentals/"+item.id}><bdi>{item.reference??t("Brouillon","مسودة")}</bdi><span>{t("Ouvrir","فتح")}</span></Link>)}
          </details>:items?null:<div key={label} className={css.row}><span>{label}</span><span>{items?"0":t("Indisponible","غير متاح")}</span></div>)}
      </section>
    </div>
  </div>;
}
