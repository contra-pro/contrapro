import css from "./agency-board.module.css";
import {AgencyViews,AgencyWeek} from "./agency-views";
import {PremiumIcon} from "./premium-icon";
import { MorningBoard } from "./morning-board";
import { formatRentalMad } from "../rentals/form";
import type { CollectionSummary } from "./collection-summary";
import { rentalWeek, type FleetSummary } from "./fleet-summary";
import { casablancaDisplay } from "../rentals/casablanca-zone";
import Link from "next/link";
import {DashboardActions} from "./dashboard-actions";
import {DailyPriorities,priorityCount} from "./daily-priorities";
import {OperationalVisualizations} from './operational-visualizations';
import {operationalRows,latestActivity} from './dashboard-projection';
import {RentalDashboard} from './rental-dashboard';
import type {RentalPage} from '../rentals/data';
import type { Locale } from "../i18n/locales";
import { rentalDateTime as dateTime } from "../i18n/presentation";
import { type Overview } from "./operational-model";

export function OperationalDashboard({ contacts={},carLabels={},locale, data, at, collections=null, fleet=null, rentals=null, unavailable=false }: { contacts?:Record<string,{name:string;phone:string}>;carLabels?:Record<string,string>; locale: Locale; data: Overview; at: number; collections?:CollectionSummary; fleet?:FleetSummary; rentals?:RentalPage|null; unavailable?:boolean }) {
  const ar = locale === "ar";
  const labels: Record<string, string> = ar ? {
    rentals: "عمليات الكراء", active: "كراء جارٍ", pickups: "استلام خلال 24 ساعة أو متأخر", returns: "إرجاع خلال 24 ساعة أو متأخر", drafts: "مسودات للمراجعة", activity: "آخر تحديثات العقود",
    signing: "التوقيعات التي تتطلب متابعة", delivery: "مشاكل التسليم", sheets: "مزامنة Google Sheets",
    awaiting_agency: "توقيع الوكالة مطلوب", agency_signed: "إرسال دعوة العميل مطلوب", awaiting_client: "بانتظار توقيع العميل", client_signed: "إنهاء المستند مطلوب", finalization_pending: "إنهاء المستند معلق", reconciliation_required: "مراجعة الإنهاء مطلوبة",
    failed: "فشل", bounced: "البريد مرفوض", uncertain: "نتيجة غير مؤكدة", pending: "قيد الانتظار", processing: "قيد المعالجة", paused: "متوقف مؤقتاً", "reconciliation-required": "مراجعة المزامنة مطلوبة",
    brouillon: "مسودة", confirme: "مؤكد", en_cours: "جارٍ", termine: "مكتمل", annule: "ملغى",
  } : {
    rentals: "Opérations de location", active: "Locations en cours", pickups: "Départs sous 24 h ou en retard", returns: "Retours sous 24 h ou en retard", drafts: "Brouillons à reprendre", activity: "Dernières modifications des contrats",
    signing: "Signatures à suivre", delivery: "Problèmes de livraison", sheets: "Synchronisation Google Sheets",
    awaiting_agency: "Signature de l’agence requise", agency_signed: "Invitation client à préparer", awaiting_client: "Signature client attendue", client_signed: "Document à finaliser", finalization_pending: "Finalisation en attente", reconciliation_required: "Finalisation à réconcilier",
    failed: "Échec", bounced: "E-mail rejeté", uncertain: "Résultat incertain", pending: "En attente", processing: "En traitement", paused: "En pause", "reconciliation-required": "Synchronisation à réconcilier",
    brouillon: "Brouillon", confirme: "Confirmé", en_cours: "En cours", termine: "Terminé", annule: "Annulé",
  };
  const groups=operationalRows(data),recent=latestActivity(data),alerts=priorityCount(data);
  const week = rentalWeek(unavailable ? null : rentals, at);
  const events=(date:string,pickup:boolean)=>{
    const rows=rentals?.items.filter(r=>(r.state==="confirme"||(!pickup&&r.state==="en_cours"))&&casablancaDisplay(Date.parse(pickup?r.starts_at:r.ends_at)).toISOString().slice(0,10)===date)??[];
    const time=(r:(typeof rows)[number])=>pickup?r.starts_at:r.ends_at;
    return rows.length?<div><strong>{pickup?(ar?"تسليم":"Départs"):(ar?"إرجاع":"Retours")}</strong>{rows.sort((a,b)=>Date.parse(time(a))-Date.parse(time(b))).map(r=><p key={r.id}>
      <Link prefetch={false} href={`/${locale}/app/rentals/${r.id}`}><bdi>{r.contract_number}</bdi> · {dateTime(locale,time(r))}</Link>
      <br/><Link prefetch={false} href={`/${locale}/app/vehicles/${r.vehicle_id}`}><bdi>{carLabels[r.vehicle_id]||(ar?"المركبة":"Véhicule")}</bdi></Link> · <Link prefetch={false} href={`/${locale}/app/clients/${r.client_id}`}><bdi>{contacts[r.client_id]?.name||(ar?"العميل":"Client")}</bdi></Link>
      {/^\+?[0-9]{8,15}$/.test(contacts[r.client_id]?.phone??"")&&<> · <a dir="ltr" href={"tel:"+contacts[r.client_id]!.phone}>{contacts[r.client_id]!.phone}</a></>}
    </p>)}</div>:null;
  };
  const noOverview = groups.every(group=>group===null);
  const civil=casablancaDisplay(at);

  const date=new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{dateStyle:"full",timeZone:"UTC"}).format(civil);
  const kpiLabels=noOverview?(ar?["المتاحة","قيد الكراء","تسليمات اليوم","استرجاعات اليوم","للتحصيل","للتوقيع"]:["Disponibles","En location","Départs du jour","Retours du jour","À encaisser","À signer"]):ar?['كراء جارٍ','متابعة التسليم','متابعة الإرجاع','توقيعات منتظرة','مسودات','للإنهاء']:['Locations en cours','Départs à suivre','Retours à suivre','Signatures attendues','Brouillons','À finaliser'];

  if (rentals?.total === 0 && rentals.items.length === 0 && !unavailable && fleet?.total === 0 &&
      data.rentals.status === "ready" && Object.values(data).every(module =>
        module.status !== "ready" || Object.values(module.groups).every(rows => !rows.length))) {
    return <section className="v41-dashboard" aria-labelledby="operations-title">
      <div className="sr-heading"><h1 id="operations-title">{ar ? "أول عقد كراء" : "Votre première location"}</h1></div>
      <section className="op-panel" id="suivi">
        <ol>
          <li>{ar ? "أضف سيارة إلى أسطولك." : "Ajoutez votre premier véhicule."}</li>
          <li>{ar ? "سجّل بيانات العميل ورخصة القيادة." : "Renseignez la fiche client et le permis du conducteur."}</li>
          <li>{ar ? "اختر المدة والمركبة وتحقق من المبلغ والضمان." : "Choisissez les dates, le véhicule et le tarif. Vérifiez le loyer et la caution."}</li>
        </ol>
        <p>{ar ? "قبل التوقيع، يجب تعيين موقّع الوكالة في قسم الفريق." : "Avant la signature, désignez le signataire de l’agence dans Équipe."}</p>
        <Link className="dashboard-primary-action" prefetch={false} href={`/${locale}/app/vehicles`}>{ar ? "فتح قائمة السيارات" : "Ouvrir le parc"}</Link>
      </section>
    </section>;
  }
  return <section aria-labelledby="day-title" className={"v41-dashboard "+css.shell} dir={ar?"rtl":"ltr"}>
    <div className={css.heading}><div><h1 id="day-title">{ar?"اليوم":"Aujourd’hui"}</h1><p>{date} · {ar?"الدار البيضاء":"Casablanca"}</p></div>{rentals && <div className="mp-actions">
      <Link className="dashboard-primary-action sr-new" href={`/${locale}/app/rentals/new`} prefetch={false}><PremiumIcon n="add"/>{ar?'كراء جديد':'Nouvelle location'}</Link>
    </div>}</div>
    <AgencyViews ar={ar} alerts={alerts.count} alertsMore={alerts.more} home={<>
      <MorningBoard contacts={contacts} carLabels={carLabels} locale={locale} at={at} rentals={unavailable?null:rentals} data={data} fleet={fleet} collections={collections}/>
      {week?<AgencyWeek ar={ar} days={week.map(row=>({...row,
        label:new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(row.date+"T00:00:00Z")),
        content:<>{events(row.date,true)}{events(row.date,false)}</>
      }))}/>:<p>{ar?"الجدول الكامل غير متاح":"Planning complet indisponible"}</p>}
    </>} operations={<>
    <div className={css.follow} data-tracking={!noOverview}>
    <DashboardActions locale={locale} groups={groups} titles={kpiLabels} counts={noOverview ? [fleet?.available,fleet?.rented,week?.[0]?.pickups,week?.[0]?.returns,collections ? collections.partial+collections.unpaid : undefined] : []}/>

    {!noOverview&&<p className={css.scope}>{ar?"الأعداد تخص نتائج المتابعة المعروضة فقط":"Les compteurs portent uniquement sur les résultats de suivi affichés."}</p>}
    </div>
    <DailyPriorities locale={locale} data={data} at={at}/>
    </>} activity={<>
    <div className="v41-recent-grid"><RentalDashboard locale={locale} data={rentals} now={at} unavailable={unavailable} compact/><section className="op-panel"><h2>{ar?'آخر النشاطات':'Activité récente'}</h2><p>{data.rentals.status!=='ready'&&rentals?(ar?'أحدث العقود حسب الإنشاء':'Derniers contrats par date de création'):(ar?'آخر تحديثات النتائج المعروضة':'Dernières modifications des résultats affichés')}</p>{data.rentals.status!=='ready'&&rentals?.items.length?<ul>{rentals.items.slice(0,5).map(r=><li key={r.id}><Link prefetch={false} href={`/${locale}/app/rentals/${r.id}`}><bdi>{r.contract_number??labels.brouillon}</bdi> · {labels[r.state]}</Link></li>)}</ul>:data.rentals.status!=='ready'?<p role="status">{ar?'البيانات غير متاحة':'Données indisponibles'}</p>:recent.length?<ul>{recent.map((r,i)=><li key={r.id+':'+i}><Link href={`/${locale}/app/rentals/${r.id}`} prefetch={false}><bdi>{r.reference??(ar?'مسودة':'Brouillon')}</bdi></Link><p>{labels[r.state]} · <bdi>{r.at?dateTime(locale,r.at):'—'}</bdi></p></li>)}</ul>:<p>{ar?'لا توجد تحديثات في النتائج المعروضة':'Aucune modification dans les résultats affichés'}</p>}</section></div>
    </>} finance={<>
    <div className={css.summaryGrid}>
      <section>
        <header><h2>{ar?"تحصيل الكراء":"Encaissements"}</h2><Link href={`/${locale}/app/archive`} prefetch={false}>{ar?"الأرشيف":"Archives"}</Link></header>
        {collections ? <>
          <p>{ar?"مجموع الوكالة · العقود المؤكدة والجارية والمنتهية دون الضمان":"Cumul de l’agence · contrats confirmés, en cours et terminés, hors cautions"}</p>
          <div className={css.balance}>
            <div>{ar?"المحصّل":"Encaissé"}<strong><bdi dir="ltr">{collections.receivedMinor===undefined?"—":formatRentalMad(BigInt(collections.receivedMinor))}</bdi></strong></div>
            <div>{ar?"المتبقي":"Reste à encaisser"}<strong><bdi dir="ltr">{collections.dueMinor===undefined?"—":formatRentalMad(BigInt(collections.dueMinor))}</bdi></strong></div>
          </div>
          <footer><span>{ar?"مسددة":"Soldés"} <b>{collections.paid}</b></span><span>{ar?"دفع جزئي":"Partiels"} <b>{collections.partial}</b></span><span>{ar?"غير مسددة":"Non réglés"} <b>{collections.unpaid}</b></span></footer>
        </>:<p>{ar?"بيانات التحصيل غير متاحة":"Encaissements indisponibles"}</p>}
      </section>
      <section>
        <header><h2>{ar?"إشغال الأسطول":"Occupation du parc"}</h2>{fleet&&<Link prefetch={false} href={`/${locale}/app/vehicles`}>{ar?"السيارات":"Véhicules"}</Link>}</header>
        {fleet ? <>
          <p>{ar?"قيد الكراء":"En location"} <bdi dir="ltr">{fleet.rented}/{fleet.total}</bdi> {fleet.total>0&&<bdi dir="ltr"> · {Math.round(100*fleet.rented/fleet.total)} %</bdi>}</p>
          <div className={css.meter} aria-hidden="true"><span style={{width:(fleet.total?100*fleet.rented/fleet.total:0)+"%"}}/></div>
          <footer><span>{ar?"متاحة":"Disponibles"} <b>{fleet.available}</b></span><span>{ar?"صيانة":"Maintenance"} <b>{fleet.maintenance}</b></span></footer>
          {fleet.reserved!==undefined&&<Link href={`/${locale}/app/rentals`} prefetch={false}>{ar?"سيارات محجوزة الآن أو لاحقاً":"Véhicules réservés maintenant ou à venir"} <b>{fleet.reserved}</b> · {ar?"تأخر الإرجاع":"Retours en retard"} <b>{fleet.overdue??"—"}</b></Link>}
        </>:<p>{ar?"بيانات الأسطول غير متاحة":"Occupation indisponible"}</p>}
      </section>
    </div>
    <OperationalVisualizations locale={locale} rows={!unavailable&&rentals?rentals.items:null} data={data} at={at}/>
    </>}/>
  </section>;
}
