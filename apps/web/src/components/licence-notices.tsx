"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {isRecord,isUuid} from "../../../../packages/application/src/agency-management";
import type {Locale} from "../i18n/locales";
import {licenceSummary,type DeadlinePage} from "./licence-window";
import css from "./licence-notices.module.css";

function completeDeadlinePage(value:unknown,page:number):value is DeadlinePage{
 if(!isRecord(value)||value.page!==page||!Array.isArray(value.alerts)||!Array.isArray(value.undated))return false;
 const {total,checked,missing,failed,alerts,undated}=value;
 if(typeof total!=="number"||!Number.isSafeInteger(total)||total<0||typeof checked!=="number"||typeof missing!=="number"||typeof failed!=="number"||
  ![checked,missing,failed].every(n=>Number.isSafeInteger(n)&&n>=0)||checked+missing+failed!==Math.min(20,Math.max(0,total-(page-1)*20))||
  alerts.length>checked||undated.length!==missing)return false;
 const ids=new Set<string>();
 for(const person of [...alerts,...undated]){
  if(!isRecord(person)||!isUuid(person.id)||ids.has(person.id)||typeof person.name!=="string"||!person.name.trim()||person.name.length>201)return false;
  ids.add(person.id);
 }
 for(const alert of alerts){
  if(!isRecord(alert)||typeof alert.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(alert.date)||!Number.isFinite(Date.parse(alert.date+"T00:00:00Z"))||
   new Date(alert.date+"T00:00:00Z").toISOString().slice(0,10)!==alert.date||typeof alert.days!=="number"||!Number.isSafeInteger(alert.days)||alert.days>30||
   alert.level!==(alert.days<0?"expired":alert.days===0?"today":alert.days<=7?"week":alert.days<=15?"soon":"month"))return false;
 }
 return true;
}

export function LicenceNotices({locale,scope,showStatus=false}:{locale:Locale;scope:string;showStatus?:boolean}){
 const ar=locale==="ar";
 const [page,setPage]=useState(1);
 const [result,setResult]=useState<{scope:string;page:number;value:DeadlinePage|"failed"|"denied"}|null>(null);
 useEffect(()=>{
   const abort=new AbortController();
   async function read(){
     try{
       const r=await fetch("/api/licence-deadlines?page="+page,{credentials:"same-origin",cache:"no-store",redirect:"error",signal:abort.signal,headers:{"x-agency-scope":scope}});
       if(r.status===403){if(!abort.signal.aborted)setResult({scope,page,value:"denied"});return;}
       if(!r.ok)throw Error();
       const value:unknown=await r.json();
       if(!completeDeadlinePage(value,page))throw Error();
       if(!abort.signal.aborted)setResult({scope,page,value});
     }catch{if(!abort.signal.aborted)setResult({scope,page,value:"failed"});}
   }
   void read();return ()=>abort.abort();
 },[scope,page]);
 const data=result?.scope===scope&&result.page===page?result.value:null;
 if(!data)return showStatus?<p role="status">{ar?"جارٍ التحقق من الرخص…":"Vérification des permis…"}</p>:null;
 if(data==="denied")return showStatus?<p role="status">{ar?"لا يمكن الاطلاع على هذه المراجعة.":"Vérification non autorisée."}</p>:null;
 if(data==="failed")return <p role="status">{ar?"تعذّر التحقق من رخص السياقة.":"Vérification des permis indisponible."}</p>;
 if(!data.total&&page===1)return showStatus?<p role="status">{ar?"لا توجد ملفات للتحقق منها.":"Aucun dossier à vérifier."}</p>:null;
 const pages=Math.ceil(data.total/20);
 if(page===1&&pages<=1&&!data.alerts.length&&!data.failed&&!data.missing)return showStatus?<p role="status">{ar?"لا توجد تنبيهات ضمن الصفحة المفحوصة.":"Aucune alerte sur la page vérifiée."} · <bdi>{data.checked} / {data.total}</bdi></p>:null;
 const day=new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{dateStyle:"medium",timeZone:"UTC"});
 return <section className={css.box} aria-label={ar?"رخص السياقة":"Permis de conduire"}>
   <details key={page} open={showStatus||data.alerts.length>0||page>1}>
    <summary>{ar?"رخص السياقة":"Permis de conduire"} · {licenceSummary(data,ar)}{pages>1&&<> · {ar?"الصفحة":"Page"} {page}/{pages}</>}</summary>
    {!!data.alerts.length&&<ul>{data.alerts.map(a=><li key={a.id}>
      <Link prefetch={false} href={`/${locale}/app/clients/${a.id}#client-permis`}><bdi>{a.name}</bdi></Link>
      <span data-level={a.level}>{a.days<0?(ar?"منتهية":"Expiré"):a.days===0?(ar?"تنتهي اليوم":"Expire aujourd’hui"):ar?"الأيام المتبقية: "+a.days:"J−"+a.days} · <bdi>{day.format(new Date(a.date+"T00:00:00Z"))}</bdi></span>
    </li>)}</ul>}
    {!!data.undated?.length&&<ul>{data.undated.map(person=><li key={person.id}>
      <bdi>{person.name}</bdi>
      <Link prefetch={false} aria-label={(ar?"عرض رخصة السياقة للعميل ":"Voir le permis de ")+person.name} href={`/${locale}/app/clients/${person.id}#client-permis`}>{ar?"عرض رخصة السياقة":"Voir le permis"} <span aria-hidden="true">{ar?"←":"→"}</span></Link>
    </li>)}</ul>}
    {data.failed>0&&<small>{ar?"تعذّر التحقق من بعض الملفات. أعد تحميل الصفحة.":"Certaines fiches sont indisponibles. Rechargez la page."}</small>}
    {(pages>1||page>1)&&<div><p>{ar?"النتائج تخص هذه الصفحة فقط.":"Alertes de cette page uniquement."}</p>
     <button type="button" disabled={page<=1} onClick={()=>setPage(page-1)}>{ar?"السابق":"Précédent"}</button>
     <button type="button" disabled={page>=pages||page>=10000} onClick={()=>setPage(page+1)}>{ar?"التالي":"Suivant"}</button></div>}
   </details>
 </section>;
}
