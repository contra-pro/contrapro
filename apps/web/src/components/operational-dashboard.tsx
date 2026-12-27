import css from "./morning-board.module.css";
import { MorningBoard } from "./morning-board";
import { formatRentalMad } from "../rentals/form";
import type { CollectionSummary } from "./collection-summary";
import { rentalWeek, type FleetSummary } from "./fleet-summary";
import { casablancaDisplay } from "../rentals/casablanca-zone";
import Link from "next/link";
import {DashboardActions} from "./dashboard-actions";
import {DailyPriorities} from "./daily-priorities";
import {OperationalVisualizations} from './operational-visualizations';
import {operationalRows,latestActivity} from './dashboard-projection';
import {RentalDashboard} from './rental-dashboard';
import type {RentalPage} from '../rentals/data';
import type { Locale } from "../i18n/locales";
import { rentalDateTime as dateTime } from "../i18n/presentation";
import { type Overview } from "./operational-model";

export function OperationalDashboard({ locale, data, at, collections=null, fleet=null, rentals=null, unavailable=false }: { locale: Locale; data: Overview; at: number; collections?:CollectionSummary; fleet?:FleetSummary; rentals?:RentalPage|null; unavailable?:boolean }) {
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
  const groups=operationalRows(data),recent=latestActivity(data);
  const week = rentalWeek(unavailable ? null : rentals, at);
  const noOverview = groups.every(group=>group===null);
  const civil=casablancaDisplay(at);

  const date=new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{dateStyle:"full",timeZone:"UTC"}).format(civil);
  const kpiLabels=noOverview?(ar?["المتاحة","قيد الكراء","تسليمات اليوم","استرجاعات اليوم","للتحصيل","للتوقيع"]:["Disponibles","En location","Départs du jour","Retours du jour","À encaisser","À signer"]):ar?['كراء جارٍ','متابعة التسليم','متابعة الإرجاع','توقيعات منتظرة','مسودات','للإنهاء']:['Locations en cours','Départs à suivre','Retours à suivre','Signatures attendues','Brouillons','À finaliser'];

  if (rentals?.total === 0 && rentals.items.length === 0 && !unavailable && fleet?.total === 0 &&
      data.rentals.status === "ready" && Object.values(data).every(module =>
        module.status !== "ready" || Object.values(module.groups).every(rows => !rows.length))) {
    return <section className="v41-dashboard" aria-labelledby="operations-title">
      <div className="sr-heading"><h1 id="operations-title">{ar ? "أول عقد كراء" : "Votre première location"}</h1></div>
      <section className="op-panel">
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
  return <section aria-labelledby="day-title" className="v41-dashboard">
    <div className="sr-heading"><div><h1 id="day-title">{ar?"اليوم":"Aujourd’hui"}</h1><p>{date} · {ar?"الدار البيضاء":"Casablanca"}</p></div>{rentals && <div className="mp-actions">
      <Link className="dashboard-primary-action sr-new" href={`/${locale}/app/rentals/new`} prefetch={false}>{ar?'كراء جديد':'+ Nouvelle location'}</Link>
    </div>}</div>
    <MorningBoard locale={locale} at={at} rentals={unavailable?null:rentals} data={data} fleet={fleet} collections={collections}/>
    <details className={css.fold}><summary>{ar?"جدول الأيام السبعة المقبلة":"Planning sur 7 jours"}</summary>
    <section className="mp-box ui4-planning"><h2>{ar?"جدول المركبات":"Planning des véhicules"}</h2>
      {week ? <div className="table-region"><table><thead><tr><th>{ar?"التاريخ":"Date"}</th><th>{ar?"التسليم":"Départs"}</th><th>{ar?"الاسترجاع":"Retours"}</th></tr></thead><tbody>{week.map(row=><tr key={new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(row.date+"T00:00:00Z"))}><th scope="row"><bdi>{new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(row.date+"T00:00:00Z"))}</bdi></th><td>{row.pickups}</td><td>{row.returns}</td></tr>)}</tbody></table></div> : <p>{ar?"الجدول الكامل غير متاح":"Planning complet indisponible"}</p>}</section>
    </details>
    <details className={css.fold}><summary>{ar?"متابعة العمليات والتنبيهات":"Suivi des opérations et alertes"}</summary>
    <DashboardActions locale={locale} groups={groups} titles={kpiLabels} counts={noOverview ? [fleet?.available,fleet?.rented,week?.[0]?.pickups,week?.[0]?.returns,collections ? collections.partial+collections.unpaid : undefined] : []}/>

    <DailyPriorities locale={locale} data={data} at={at}/>
    </details>
    <details className={css.fold}><summary>{ar?"آخر العقود والنشاطات":"Contrats récents et activité"}</summary>
    <div className="v41-recent-grid"><RentalDashboard locale={locale} data={rentals} now={at} unavailable={unavailable} compact/><section className="op-panel"><h2>{ar?'آخر النشاطات':'Activité récente'}</h2><p>{data.rentals.status!=='ready'&&rentals?(ar?'أحدث العقود حسب الإنشاء':'Derniers contrats par date de création'):(ar?'آخر تحديثات النتائج المعروضة':'Dernières modifications des résultats affichés')}</p>{data.rentals.status!=='ready'&&rentals?.items.length?<ul>{rentals.items.slice(0,5).map(r=><li key={r.id}><Link prefetch={false} href={`/${locale}/app/rentals/${r.id}`}><bdi>{r.contract_number??labels.brouillon}</bdi> · {labels[r.state]}</Link></li>)}</ul>:data.rentals.status!=='ready'?<p role="status">{ar?'البيانات غير متاحة':'Données indisponibles'}</p>:recent.length?<ul>{recent.map((r,i)=><li key={r.id+':'+i}><Link href={`/${locale}/app/rentals/${r.id}`} prefetch={false}><bdi>{r.reference??(ar?'مسودة':'Brouillon')}</bdi></Link><p>{labels[r.state]} · <bdi>{r.at?dateTime(locale,r.at):'—'}</bdi></p></li>)}</ul>:<p>{ar?'لا توجد تحديثات في النتائج المعروضة':'Aucune modification dans les résultats affichés'}</p>}</section></div>
    </details>
    <details className={css.fold}><summary>{ar?"التحصيل والأسطول والإحصائيات":"Encaissements, parc et statistiques"}</summary>
    <div className="mp-panels">
      <section className="mp-box mp-chart"><div className="mp-title"><h2>{ar?"المداخيل المحصلة":"Encaissements"}</h2></div>
        {collections ? <div className="mp-plot ui4-empty"><Link prefetch={false} href={"/"+locale+"/app/archive"}>{ar?"العقود المؤكدة والجارية والمنتهية":"Contrats confirmés, en cours et terminés"}</Link><span>{ar?"مسددة":"Soldés"} {collections.paid} · {ar?"دفع جزئي":"Partiels"} {collections.partial} · {ar?"غير مسددة":"Non réglés"} {collections.unpaid}</span>{collections.receivedMinor !== undefined && collections.dueMinor !== undefined && <span dir={ar ? "rtl" : "ltr"}>
          <bdi dir={ar ? "rtl" : "ltr"}>{ar?"المحصّل":"Encaissé"} <bdi dir="ltr">{formatRentalMad(BigInt(collections.receivedMinor))}</bdi></bdi>
          {" · "}
          <bdi dir={ar ? "rtl" : "ltr"}>{ar?"المتبقي":"Reste à encaisser"} <bdi dir="ltr">{formatRentalMad(BigInt(collections.dueMinor))}</bdi></bdi>
        </span>}</div> : <><strong>—</strong><div className="mp-plot ui4-empty">{ar?"بيانات التحصيل غير متاحة":"Encaissements indisponibles"}</div></>}</section>
      <section className="mp-box mp-fleet"><div className="mp-title"><h2>{ar?"إشغال الأسطول":"Occupation du parc"}</h2></div>
        {fleet ? <div className="ui4-empty"><span className="ui4-ring">{fleet.rented}/{fleet.total}</span><Link href={`/${locale}/app/vehicles`} prefetch={false}>{ar?"قيد الكراء":"En location"} · {ar?"صيانة":"Maintenance"} {fleet.maintenance}</Link>{fleet.reserved!==undefined&&<Link href={`/${locale}/app/rentals`} prefetch={false}>{ar?"سيارات محجوزة الآن أو لاحقاً":"Véhicules réservés maintenant ou à venir"} {fleet.reserved} · {ar?"تأخر الإرجاع":"Retours en retard"} {fleet.overdue}</Link>}</div> : <div className="ui4-empty"><span className="ui4-ring" aria-hidden="true">—</span>{ar?"بيانات الأسطول غير متاحة":"Occupation indisponible"}</div>}</section>
    </div>
    <OperationalVisualizations locale={locale} rows={rentals?.items??null} data={data} at={at}/>
    </details>
  </section>;
}
