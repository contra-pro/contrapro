"use client";
import {LicenceNotices} from "./licence-notices";
import {ReturnAlert} from "./return-alert";
import {useHiddenAlerts} from "./account-preferences";
import {useState,useEffect,useRef} from 'react';import Link from 'next/link';import type {Locale} from '../i18n/locales';import {overviewModules,overviewResult,type Overview} from './operational-model';import {dashboardLabels} from './operational-copy';
function parse(value:unknown):Overview{if(!value||typeof value!=='object')throw Error();const result={} as Overview;for(const area of overviewModules){const item=(value as Record<string,unknown>)[area];if(!item||typeof item!=='object')throw Error();const r=item as {status?:unknown;groups?:Record<string,unknown>};if(r.status==='ready')result[area]=overviewResult(area,area==='rentals'?r.groups:r.groups?.[area]);else if(r.status==='unavailable'||r.status==='restricted'||r.status==='error')result[area]={status:r.status};else throw Error();}return result;}
export function WorkspaceNotifications({locale,scope=""}:{locale:Locale;scope?:string}){const hidden=useHiddenAlerts();const [open,setOpen]=useState(false),[data,setData]=useState<Overview|null>(null),[loading,setLoading]=useState(false),[failed,setFailed]=useState(false);const ar=locale==='ar',labels=dashboardLabels(locale);
 const flight=useRef(0);
 const panel=useRef<HTMLDivElement>(null);
 useEffect(()=>{
   if(!open)return;
   function outside(e:Event){
     if(e.target instanceof Node&&!panel.current?.contains(e.target))setOpen(false);
   }
   document.addEventListener("pointerdown",outside);
   document.addEventListener("focusin",outside);
   return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",outside);};
 },[open]);
 async function toggle(){if(open){setOpen(false);return;}const seq=++flight.current;setOpen(true);setLoading(true);setFailed(false);setData(null);try{const response=await fetch('/api/notifications',{cache:'no-store'});const body=await response.json();if(!response.ok||body.ok!==true)throw Error();if(seq===flight.current)setData(parse(body.data));}catch{if(seq===flight.current)setFailed(true);}finally{if(seq===flight.current)setLoading(false);}}
 return <div ref={panel} className="workspace-notifications" onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);e.currentTarget.querySelector('button')?.focus();}}}><button type="button" onClick={toggle} aria-expanded={open} aria-controls="workspace-alerts" aria-label={ar?'عناصر للمتابعة':'Notifications et suivi'}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/></svg><span className="notification-label">{ar?'المتابعة':'Notifications'}</span></button>{open&&<section id="workspace-alerts" className="workspace-alert-panel" aria-label={ar?'عناصر للمتابعة':'Éléments à suivre'}><div data-alert-title=""><strong>{ar?"الإشعارات والمتابعة":"Notifications et suivi"}</strong>
 <button type="button" aria-label={ar?"إغلاق":"Fermer"} onClick={()=>{setOpen(false);panel.current?.querySelector("button")?.focus();}}>×</button></div>
 <div data-notices="">{scope&&!hidden.includes("rentals")&&<ReturnAlert locale={locale} scope={scope}/>}{scope&&!hidden.includes("licence")&&<LicenceNotices locale={locale} scope={scope}/>}{loading?<p role="status">{ar?'جارٍ التحميل…':'Chargement…'}</p>:failed?<p role="status">{ar?'تعذر تحميل المتابعة. أعد المحاولة.':'Suivi indisponible. Réessayez.'}</p>:data&&hidden.includes("licence")&&overviewModules.every(k=>hidden.includes(k))?<p>{ar?"كل الفئات مخفية. يمكنك تعديلها من ملفك الشخصي.":"Toutes les catégories sont masquées. Modifiez vos préférences dans Mon profil."}</p>:data&&overviewModules.filter(k=>!hidden.includes(k)).map(area=>{const result=data[area],groups=result.status==='ready'?Object.entries(result.groups).filter(([key])=>key!=='activity'&&key!=='active'):[],count=groups.reduce((n,[,rows])=>n+rows.length,0);if(result.status==="restricted"||result.status==="unavailable"||(result.status==="ready"&&!count))return null;return <div key={area}><h3>{labels[area]}{result.status==="ready"&&<b data-count="">{count}</b>}</h3>{result.status!=='ready'?<p>{ar?"تعذر تحميل التنبيهات. حاول مجددًا.":"Chargement impossible. Réessayez."}</p>:<><ul>{groups.flatMap(([key,rows])=>rows.map((r,i)=><li key={key+r.id+i}><Link href={`/${locale}/app/rentals/${r.id}`} prefetch={false}><bdi>{r.reference??(ar?'مسودة':'Brouillon')}</bdi>{r.reference&&<> · {labels[r.state]}</>}</Link></li>))}</ul></>}</div>;})}</div>
 {data&&<p data-quiet="" role="status">{ar?"لا توجد إشعارات لعرضها":"Aucune notification à afficher"}</p>}
 <a data-priorities="" href={`/${locale}/app#suivi`} onClick={()=>setOpen(false)}>{ar?'عرض كل الأولويات':'Voir toutes les priorités'}</a></section>}</div>;
}
