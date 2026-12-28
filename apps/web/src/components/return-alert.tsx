"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {nextDay,type ReturnInfo} from "./next-returns";
import {rentalDateTime} from "../i18n/presentation";
import type {Locale} from "../i18n/locales";
import css from "./return-alert.module.css";

export function ReturnAlert({scope,locale}:{scope:string;locale:Locale}){
 const ar=locale==="ar";
 const [state,setState]=useState<{scope:string;items:ReturnInfo[]|null}|null>(null);
 useEffect(()=>{
   if(!scope)return;
   const controller=new AbortController();
   let running=false,day=nextDay(Date.now());
   async function load(){
     if(running||controller.signal.aborted)return;
     running=true;
     try{
       const r=await fetch("/api/next-returns",{cache:"no-store",credentials:"same-origin",redirect:"error",headers:{"x-agency-scope":scope},signal:controller.signal});
       if(controller.signal.aborted)return;
       if(r.status===403){setState({scope,items:[]});return;}
       if(!r.ok)throw Error();
       const data=await r.json() as {items:ReturnInfo[];day:string};
       if(!Array.isArray(data.items)||typeof data.day!=="string")throw Error();
       if(!controller.signal.aborted){day=nextDay(Date.now());setState({scope,items:data.items});}
     }catch{if(!controller.signal.aborted)setState({scope,items:null});}
     finally{running=false;}
   }
   void load();
   const refresh=()=>{if(document.visibilityState==="visible")void load();};
   const timer=window.setInterval(()=>{if(day!==nextDay(Date.now()))refresh();},30000);
   document.addEventListener("visibilitychange",refresh);
   return ()=>{controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
 },[scope]);
 if(!state||state.scope!==scope)return null;
 if(!state.items)return <p role="status">{ar?"تعذّر التحقق من إرجاعات الغد.":"Retours de demain indisponibles."}</p>;
 if(!state.items.length)return null;
 return <section className={css.notice} dir={ar?"rtl":"ltr"}>
   <strong>{ar?"إرجاعات الغد":"Retours de demain"} · {state.items.length}</strong>
   <ul>{state.items.map(r=><li key={r.id}>
     <div><Link prefetch={false} href={`/${locale}/app/rentals/${r.id}`}><bdi>{r.reference}</bdi></Link>
     {r.customer&&<> · <bdi>{r.customer}</bdi></>}
     {r.car&&<div><bdi>{r.car}</bdi></div>}
     {r.phone&&/^\+?[0-9]{8,15}$/.test(r.phone)&&<a dir="ltr" href={"tel:"+r.phone}>{r.phone}</a>}</div>
     <bdi><time dateTime={r.end}>{rentalDateTime(locale,r.end)}</time></bdi>
   </li>)}</ul>
 </section>;
}
