"use client";
import {useEffect,useState, type ReactNode} from "react";
import {PremiumIcon} from "./premium-icon";
import s from "./agency-board.module.css";

const views=["vue-ensemble","suivi","activite","statistiques"] as const;

export function AgencyViews({ar,home,operations,activity,finance,alerts,alertsMore=false}:{ar:boolean;home:ReactNode;operations:ReactNode;activity:ReactNode;finance:ReactNode;alerts:number;alertsMore?:boolean}){
 const [index,select]=useState(0);
 useEffect(()=>{
   const read=()=>{
     const i=views.findIndex(v=>"#"+v===window.location.hash);
     if(i>=0)select(i);else if(!window.location.hash)select(0);
   };
   read();
   window.addEventListener("hashchange",read);
   return ()=>window.removeEventListener("hashchange",read);
 },[]);
 const change=(i:number)=>{
   select(i);
   // Preserve the router's existing history state and the query string.
   if(window.location.hash!=="#"+views[i])window.history.replaceState(window.history.state,"","#"+views[i]);
 };
 const labels=ar?["نظرة عامة","المتابعة والتنبيهات","العقود والنشاط","التحصيل والإحصائيات"]:["Vue d’ensemble","Suivi et alertes","Contrats et activité","Loyers et statistiques"];
 return <>
  <nav className={s.nav} role="tablist" aria-label={ar?"أقسام لوحة التحكم":"Sections du tableau de bord"} onKeyDown={e=>{
    const step=ar?-1:1;
    const next=e.key==="ArrowRight"?(index+step+views.length)%views.length:e.key==="ArrowLeft"?(index-step+views.length)%views.length:e.key==="Home"?0:e.key==="End"?views.length-1:null;
    if(next===null)return;
    e.preventDefault();change(next);e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }}>
   {(["home","bell","pen","wallet"] as const).map((icon,i)=><button type="button" role="tab" id={views[i]} aria-controls={"dashboard-"+views[i]} key={icon} aria-selected={i===index} tabIndex={i===index?0:-1} onClick={()=>change(i)}>
    <PremiumIcon n={icon}/>{labels[i]}{i===1&&alerts>0&&<b title={ar?"نتائج المتابعة المعروضة":"Résultats de suivi affichés"}>{alerts}{alertsMore?"+":""}</b>}
   </button>)}
  </nav>
  {[home,operations,activity,finance].map((panel,i)=><div className={s.panel} role="tabpanel" aria-labelledby={views[i]} id={"dashboard-"+views[i]} tabIndex={0} data-view={i} key={i} hidden={i!==index}>{panel}</div>)}
 </>;
}

type Day={date:string;label:string;pickups:number;returns:number;content:ReactNode};
export function AgencyWeek({ar,days}:{ar:boolean;days:Day[]}){
 const [chosen,choose]=useState("");
 const active=days.find(d=>d.date===chosen);
 return <section className={s.week} id="week-planning">
  <header><h2>{ar?"جدول الأيام السبعة المقبلة":"Planning sur 7 jours"}</h2>
    <span><i/>{ar?"تسليم":"Départs"} <b>{days.reduce((n,d)=>n+d.pickups,0)}</b><i/>{ar?"إرجاع":"Retours"} <b>{days.reduce((n,d)=>n+d.returns,0)}</b></span></header>
  <div className={s.days}>{days.map((day,i)=><button type="button" key={day.date}
   aria-expanded={day===active} aria-controls="planning-day-details" data-movements={day.pickups+day.returns>0} aria-current={i===0?"date":undefined}
   onClick={()=>choose(day===active?"":day.date)}>
   <span>{day.label}</span>
   <span><b data-live={day.pickups>0} aria-label={(ar?"تسليم ":"Départs ")+day.pickups}><PremiumIcon n="out"/>{day.pickups}</b>
   <b data-live={day.returns>0} aria-label={(ar?"إرجاع ":"Retours ")+day.returns}><PremiumIcon n="back"/>{day.returns}</b></span>
  </button>)}</div>
  <div className={s.events} id="planning-day-details" hidden={!active}>{active&&<><strong>{active.label}</strong>
    {active.pickups+active.returns===0?<p>{ar?"لا توجد عمليات مبرمجة":"Aucun mouvement prévu"}</p>:active.content}</>}</div>
 </section>;
}
