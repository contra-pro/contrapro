"use client";
import {useState} from 'react';
import type {Locale} from '../i18n/locales';
import type {RentalSummary} from '../rentals/data';
import type {Overview} from './operational-model';
import {projectDashboard,defaultPeriod} from './dashboard-projection';
import {dashboardLabels} from './operational-copy';
import css from './agency-board.module.css';
import type {CSSProperties} from 'react';

const palette=['#245ada','#8d86a0','#1d734b','#b77e21','#96b7ed','#a2313f'];
function Distribution({title,note,entries,known,total,locale}:{title:string;note:string;entries:{key:string;label:string;value:number|null}[];known:boolean;total:number|null;locale:Locale}){
 const ar=locale==='ar';
 return <section className="op-panel"><header><div><h2>{title}</h2><p>{note}</p></div><span className="op-total">{total??'—'}</span></header>
 {!known?<p className={css.analyticsEmpty} role="status">{ar?'البيانات غير متاحة، وليست صفراً.':'Données indisponibles ; ce n’est pas un résultat nul.'}</p>:
 !total?<p className={css.analyticsEmpty}>{ar?'لا توجد نتائج في الملفات المعروضة.':'Aucun résultat dans les dossiers affichés.'}</p>:
 <ul className="op-bars">{entries.map((entry,i)=><li key={entry.key}><div><span>{entry.label}</span><b>{entry.value}</b></div><div className="op-track" aria-hidden="true"><span style={{width:(entry.value??0)/total*100+'%',background:palette[i%palette.length]}}/></div></li>)}</ul>}</section>;
}
export function OperationalVisualizations({locale,rows,data,at}:{locale:Locale;rows:readonly RentalSummary[]|null;data:Overview;at:number}){
 const ar=locale==='ar',t=(fr:string,a:string)=>ar?a:fr,labels=dashboardLabels(locale);
 const [period,setPeriod]=useState(()=>defaultPeriod(at));
 const v=projectDashboard(rows,data,period);
 const preset=(days:number)=>{const end=defaultPeriod(at).to;return {from:new Date(Date.parse(end+'T00:00:00Z')-(days-1)*86400000).toISOString().slice(0,10),to:end};};
 const pickups=v.departures.reduce((a,b)=>a+b,0),returns=v.returns.reduce((a,b)=>a+b,0);
 const max=Math.max(1,...v.departures,...v.returns),width=Math.max(660,v.days.length*38+30);
 const activityMax=Math.max(1,...v.activity.map(n=>n??0));
 return <section aria-label={t('Visualisations de la sélection autorisée','تصورات العينة المصرح بها')}>
 <div className="op-section-title"><div><h2>{t('Analyse des dossiers affichés','تحليل الملفات المعروضة')}</h2><p>{t('Ces résultats ne constituent pas les totaux de l’agence.','هذه النتائج ليست إجماليات الوكالة.')}</p></div>
 <div><div className={css.periodPresets}>{[7,30].map(days=>{const p=preset(days);return <button key={days} type="button" aria-pressed={period.from===p.from&&period.to===p.to} onClick={()=>setPeriod(p)}>{days} {t('derniers jours','أيام أخيرة')}</button>;})}</div>
 <div className="v41-period"><label>{t('Du · Casablanca','من · الدار البيضاء')}<input type="date" value={period.from} onChange={e=>setPeriod(p=>({...p,from:e.target.value}))}/></label><label>{t('Au · Casablanca','إلى · الدار البيضاء')}<input type="date" value={period.to} onChange={e=>setPeriod(p=>({...p,to:e.target.value}))}/></label></div></div></div>
 <p className={css.analyticsScope}>{t('La période filtre les mouvements prévus et l’activité. Les répartitions ci-dessous couvrent les dossiers affichés, toutes dates confondues.','تصفّي الفترة الحركات المبرمجة والنشاط. أما التوزيعات فتغطي الملفات المعروضة بجميع تواريخها.')}</p>
 <div className="op-visuals">
 <section className="op-panel op-movements"><header><div><h2>{t('Départs et retours prévus','التسليم والإرجاع المبرمجان')}</h2><p>{t('Dates prévues des contrats affichés hors brouillons et annulations · Casablanca','تواريخ العقود المعروضة دون المسودات والإلغاء · الدار البيضاء')}</p></div></header>
 {!v.days.length?<p role="status" className={css.analyticsEmpty}>{t('Choisissez une période valide de 32 jours maximum.','اختر فترة صالحة بحد 32 يوماً.')}</p>:!v.rentalKnown?<p className={css.analyticsEmpty} role="status">{t('Les contrats ne sont pas disponibles.','العقود غير متاحة.')}</p>:<>
 <div className={css.chartTotals} data-period-days={v.days.length}><span>{t('Départs','التسليم')} <b>{pickups}</b></span><span>{t('Retours','الإرجاع')} <b>{returns}</b></span></div>
 {pickups+returns===0?<p className={css.analyticsEmpty}>{t('Aucun mouvement prévu dans les dossiers affichés pour cette période.','لا توجد حركات مبرمجة في الملفات المعروضة خلال هذه الفترة.')}</p>:<>
 <div className="op-legend"><span><i style={{background:palette[0]}}/>{t('Départs','التسليم')}</span><span><i style={{background:'#96b7ed'}}/>{t('Retours','الإرجاع')}</span></div>
 <div className={css.chartScroll} tabIndex={0} aria-label={t('Graphique des mouvements','رسم الحركات')}><svg viewBox={`0 0 ${width} 230`} style={{minWidth:v.days.length>10?width:Math.min(width,Math.max(320,v.days.length*60))}} role="img" aria-label={t('Départs et retours par jour ; valeurs dans le tableau','التسليم والإرجاع حسب اليوم؛ القيم في الجدول')}>
 <line x1="22" y1="185" x2={width-10} y2="185" stroke="currentColor" opacity=".2"/>
 {v.days.map((d,i)=>{const step=(width-42)/v.days.length,x=26+i*step,w=Math.min(16,step/3),a=(v.departures[i]??0)/max*150,b=(v.returns[i]??0)/max*150;return <g key={d}><rect x={x} y={185-a} width={w} height={a} fill="#245ada" rx="3"/><rect x={x+w+3} y={185-b} width={w} height={b} fill="#96b7ed" rx="3"/><text x={x} y="210" fill="currentColor" fontSize="11">{d.slice(8)}/{d.slice(5,7)}</text></g>;})}</svg></div>
 </>}
 <details className="op-data"><summary>{t('Consulter les valeurs','عرض القيم')}</summary><div className="table-region"><table><caption>{t('Résultats affichés, par jour Casablanca','النتائج المعروضة حسب يوم الدار البيضاء')}</caption><thead><tr><th scope="col">{t('Date','التاريخ')}</th><th scope="col">{t('Départs','التسليم')}</th><th scope="col">{t('Retours','الإرجاع')}</th></tr></thead><tbody>{v.days.map((d,i)=><tr key={d}><th scope="row"><bdi>{d}</bdi></th><td>{v.departures[i]}</td><td>{v.returns[i]}</td></tr>)}</tbody></table></div></details>
 </>}</section>
 <Distribution title={t('Cycle des contrats','دورة العقود')} note={t('Contrats de cette page, annulations incluses.','عقود هذه الصفحة، بما فيها الإلغاء.')} locale={locale} total={v.rentalKnown?v.rentalCount:null} known={v.rentalKnown} entries={v.lifecycle.map(x=>({...x,label:labels[x.key]??x.key}))}/>
 <Distribution title={t('Signatures à suivre','التوقيعات للمتابعة')} note={t('Résultats de suivi affichés, pas tous les contrats signés.','نتائج المتابعة المعروضة، وليست كل العقود الموقعة.')} locale={locale} total={v.signingCount} known={v.signingKnown} entries={v.signatures.map(x=>({...x,label:labels[x.key]??x.key}))}/>
 <Distribution title={t('Situation des véhicules liés','وضع المركبات المرتبطة')} note={t('Véhicules distincts liés aux contrats affichés. Disponibilité non garantie.','مركبات مميزة مرتبطة بالعقود المعروضة. لا ضمان للتوفر.')} locale={locale} total={v.rentalKnown?v.vehicleCount:null} known={v.rentalKnown} entries={v.vehicles.map(x=>({...x,label:x.key==='other'?t('À confirmer','للتأكيد'):x.key==='termine'?t('Location terminée','كراء مكتمل'):labels[x.key]??x.key}))}/>
 <section className="op-panel op-activity"><header><div><h2>{t('Activité des dossiers','نشاط الملفات')}</h2><p>{t('Dernières mises à jour des dossiers affichés, pas un journal complet.','آخر تحديثات الملفات المعروضة، وليست سجلاً شاملاً.')}</p></div></header>
 {!v.days.length?<p className={css.analyticsEmpty}>{t('Période invalide.','الفترة غير صالحة.')}</p>:!v.activityKnown?<p className={css.analyticsEmpty} role="status">{t('Historique indisponible.','السجل غير متاح.')}</p>:!v.activity.some(n=>(n??0)>0)?<p className={css.analyticsEmpty}>{t('Aucune activité affichée pour cette période.','لا يوجد نشاط معروض خلال هذه الفترة.')}</p>:<div className={css.chartScroll+' '+css.activityScroll} tabIndex={0} aria-label={t('Activité par jour','النشاط حسب اليوم')}><ol className="op-timeline" style={{'--activity-days':v.days.length,minWidth:v.days.length<=7?v.days.length*32:v.days.length*42} as CSSProperties}>{v.days.map((d,i)=><li key={d}><div className="op-activity-track"><span style={{height:(v.activity[i]??0)/activityMax*80+'px'}}/></div><b>{v.activity[i]}</b><time dateTime={d}><bdi>{d.slice(8)}/{d.slice(5,7)}</bdi></time></li>)}</ol></div>}
 </section></div></section>;
}
