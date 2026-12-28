"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import type {Locale} from "../i18n/locales";
import {licenceSummary,type DeadlinePage} from "./licence-window";
import css from "./licence-notices.module.css";

export function LicenceNotices({locale,scope}:{locale:Locale;scope:string}){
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
       const value=await r.json() as DeadlinePage;
       if(value.page!==page||!Array.isArray(value.alerts))throw Error();
       if(!abort.signal.aborted)setResult({scope,page,value});
     }catch{if(!abort.signal.aborted)setResult({scope,page,value:"failed"});}
   }
   void read();return ()=>abort.abort();
 },[scope,page]);
 const data=result?.scope===scope&&result.page===page?result.value:null;
 if(data==="denied"||!data)return null;
 if(data==="failed")return <p role="status">{ar?"تعذّر التحقق من رخص السياقة.":"Vérification des permis indisponible."}</p>;
 if(!data.total&&page===1)return null;
 const pages=Math.ceil(data.total/20);
 if(page===1&&pages<=1&&!data.alerts.length&&!data.failed&&!data.missing)return null;
 const day=new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{dateStyle:"medium",timeZone:"UTC"});
 return <section className={css.box} aria-label={ar?"رخص السياقة":"Permis de conduire"}>
   <details key={page} open={data.alerts.length>0||page>1}>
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
