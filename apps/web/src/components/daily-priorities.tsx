import Link from 'next/link';
import type {Locale} from '../i18n/locales';
import {rentalDateTime as dateTime} from '../i18n/presentation';
import {dashboardLabels} from './operational-copy';
import type {TaskResult,Task,Overview,OverviewModule} from './operational-model';
import {PremiumIcon} from './premium-icon';
import css from './agency-board.module.css';

const actionGroups = {rentals:['pickups','returns','drafts'],signing:['signing'],delivery:['delivery'],sheets:['sheets']} as const;
// A result is a follow-up entry, not a distinct contract or a whole-agency count.
export function priorityCount(data:Overview){
 let count=0,more=false;
 for(const module of Object.keys(actionGroups) as OverviewModule[]){
   const result=data[module];
   if(result.status!=='ready')continue;
   for(const key of actionGroups[module]){
     const n=result.groups[key]?.length??0;
     count+=n;more ||= n===20;
   }
 }
 return {count,more};
}
export function DailyPriorities({locale,data,at}:{locale:Locale;data:Overview;at:number}){
 const ar=locale==='ar',labels=dashboardLabels(locale),t=(fr:string,a:string)=>ar?a:fr;
 const modules = [
  {key:'rentals',title:t('Départs et retours','التسليم والإرجاع'),icon:'date',keys:['active','pickups','returns','drafts']},
  {key:'signing',title:t('Signatures et finalisation','التوقيعات والإنهاء'),icon:'pen',keys:['signing']},
  {key:'delivery',title:t('Livraisons à examiner','تسليم للمراجعة'),icon:'bell',keys:['delivery'],href:'deliveries',cta:t('Examiner les livraisons','مراجعة التسليم')},
  {key:'sheets',title:'Google Sheets',icon:'settings',keys:['sheets'],href:'sheets',cta:t('Consulter la synchronisation','عرض المزامنة')},
 ] as const;
 const status=(result:TaskResult)=>result.status==='ready'?null:<p role="status">{result.status==='restricted'?t('Accès non autorisé pour votre rôle.','الوصول غير مسموح لدورك.'):result.status==='error'?t('Chargement impossible. Rechargez la page pour réessayer.','تعذر تحميل البيانات. أعد تحميل الصفحة للمحاولة مجدداً.'):t('Module indisponible actuellement.','الوحدة غير متاحة حاليًا.')}</p>;
 const list=(rows:Task[],type:string)=><ul>{rows.map((r,i)=><li key={r.id+':'+i}><Link href={`/${locale}/app/rentals/${r.id}`} prefetch={false}><span className={`cpv41-task-dot task-${type}`} aria-hidden="true"/><span><strong>{labels[r.state]}</strong><small><bdi>{r.reference??t('Brouillon','مسودة')}</bdi>{r.at&&<> · <bdi>{dateTime(locale,r.at)}</bdi></>}</small></span><PremiumIcon n={ar?'left':'right'}/></Link></li>)}</ul>;
 const visible=modules.filter(m=>['ready','error'].includes(data[m.key].status));
 const unavailable=modules.filter(m=>!visible.includes(m));
 const count=priorityCount(data);
 return <section className="cpv41-priorities" aria-labelledby="operations-title">
  <header className={css.priorityHeading}><div><h2 id="operations-title">{t('Priorités du jour','أولويات اليوم')}</h2><p><bdi>{dateTime(locale,new Date(at).toISOString())}</bdi> · {t('Jusqu’à 20 résultats par catégorie, pas un total agence. Fenêtre de 24 h avec retards, borne finale exclue.','حتى 20 نتيجة لكل فئة، ليست إجمالي الوكالة. نافذة 24 ساعة مع المتأخرات، الحد النهائي مستثنى.')}</p></div>
  {visible.some(m=>data[m.key].status==='ready')&&<span className={css.priorityTotal}>{count.count}{count.more?'+':''} {t('résultats à suivre','نتائج للمتابعة')}</span>}</header>
  <div className="cpv41-priority-grid">
   {visible.map(m=>{
     const result=data[m.key];
     const empty=result.status==='ready'&&m.keys.every(key=>!result.groups[key]?.length);
     return <div key={m.key} data-priority={result.status}>
       <h3 className={css.priorityTitle}><PremiumIcon n={m.icon}/>{m.title}</h3>
       {result.status==='ready'?<>
         {empty&&<p className={css.priorityEmpty}>{t('Aucun résultat à afficher','لا توجد نتائج لعرضها')}</p>}
         {m.keys.map(key=>{const rows=result.groups[key]??[];return <details key={key} open={rows.length>0}><summary>{labels[key]} <b>({rows.length}{rows.length===20?'+':''})</b></summary>{rows.length?list(rows,key):<p>{t('Aucun résultat','لا توجد نتائج')}</p>}</details>;})}
       </>:status(result)}
       {result.status==='ready'&&'href' in m&&<Link className={css.priorityLink} href={`/${locale}/app/${m.href}`} prefetch={false}>{m.cta}<PremiumIcon n={ar?'left':'right'}/></Link>}
     </div>;
   })}
  </div>
  {!visible.length&&<p className={css.priorityEmpty} role="status">{t('Aucune rubrique de suivi disponible.','لا توجد أقسام متابعة متاحة.')}</p>}
  {!!unavailable.length&&<details className={css.inactiveModules}><summary>{t('Modules indisponibles ou non autorisés','الوحدات غير المتاحة أو غير المسموحة')} ({unavailable.length})</summary>{unavailable.map(m=><div key={m.key}><strong>{m.title}</strong>{status(data[m.key])}</div>)}</details>}
 </section>;
}
