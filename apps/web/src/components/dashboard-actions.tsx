"use client";
import {useState} from "react";
import Link from "next/link";
import {PremiumIcon} from "./premium-icon";
import {OpIcon} from "./operational-icon";
import {dashboardLabels} from "./operational-copy";
import {dateTime} from "../i18n/presentation";
import type {Locale} from "../i18n/locales";
import type {Task} from "./operational-model";

export function DashboardActions({locale,groups,titles,counts=[]}:{counts?:(number|undefined)[];locale:Locale;groups:(Task[]|null)[];titles:string[]}) {
  const [selected,select]=useState<number|null>(null);
  const ar=locale==="ar";
  const labels=dashboardLabels(locale);
  const rows=selected===null?null:groups[selected];
  return <>
    <div className="mp-stats mp-box">{groups.map((group,i)=>
      <button type="button" key={i} className={`op-kpi op-kpi-${i}`} disabled={!group&&counts[i]===undefined}
        /* eslint-disable-next-line @next/next/no-location-assign-relative-destination */
        aria-expanded={selected===i} aria-controls="agency-tasks" onClick={()=>{if(!group&&counts[i]!==undefined){window.location.assign("/"+locale+"/app/"+(i<2?"vehicles":i===4?"archive":"rentals"));return;}select(selected===i?null:i)}}>
        <span>{groups.every(x=>x===null)?<PremiumIcon n={(["car","key","out","back","wallet","pen"] as const)[i]!}/>:<OpIcon index={i}/>}{titles[i]}</span>
          <strong dir="ltr">{group?.length??counts[i]??'—'}</strong>
          <small className="op-kpi-help">{counts[i]!==undefined?(i<2?(ar?'عرض الأسطول':'Voir le parc'):i===4?(ar?'العقود غير المسددة بالكامل':'Contrats à solder'):(ar?'توقيت الدار البيضاء':'Heure de Casablanca')):!group?(ar?'غير متاح':'Indisponible'):(ar?'نتائج المتابعة المعروضة فقط':'Résultats de suivi affichés uniquement')}</small>
      </button>)}</div>
    <section id="agency-tasks" hidden={!rows} aria-live="polite">
      {rows && selected!==null && <div className="op-panel">
        <h2>{titles[selected]}</h2>
        {rows.length===0?<p>{ar?'لا توجد نتائج':'Aucun résultat'}</p>:<ul>{rows.map((r,index)=>
          <li key={r.id+':'+index}><Link prefetch={false} href={`/${locale}/app/rentals/${r.id}`}>
            <bdi>{r.reference??(ar?'مسودة':'Brouillon')}</bdi> · {labels[r.state]}{r.at&&<> · <bdi>{dateTime(locale,r.at)}</bdi></>}
          </Link></li>)}</ul>}
      </div>}
    </section>
  </>;
}
