"use client";
import {useState, type ReactNode} from "react";
import {PremiumIcon} from "./premium-icon";
import s from "./agency-board.module.css";

export function AgencyViews({ar,home,operations,activity,finance,alerts}:{ar:boolean;home:ReactNode;operations:ReactNode;activity:ReactNode;finance:ReactNode;alerts:number}){
 const [index,select]=useState(0);
 const labels=ar?["نظرة عامة","المتابعة والتنبيهات","العقود والنشاط","التحصيل والإحصائيات"]:["Vue d’ensemble","Suivi et alertes","Contrats et activité","Loyers et statistiques"];
 return <>
  <nav className={s.nav} aria-label={ar?"أقسام لوحة التحكم":"Sections du tableau de bord"}>
   {(["home","bell","pen","wallet"] as const).map((icon,i)=><button type="button" key={icon} aria-pressed={i===index} onClick={()=>select(i)}>
    <PremiumIcon n={icon}/>{labels[i]}{i===1&&alerts>0&&<b title={ar?"مشاكل التسليم":"Livraisons à examiner"}>{alerts}{alerts===20?"+":""}</b>}
   </button>)}
  </nav>
  {[home,operations,activity,finance].map((panel,i)=><div className={s.panel} data-view={i} key={i} hidden={i!==index}>{panel}</div>)}
 </>;
}

type Day={date:string;label:string;pickups:number;returns:number;content:ReactNode};
export function AgencyWeek({ar,days}:{ar:boolean;days:Day[]}){
 const [chosen,choose]=useState("");
 const active=days.find(d=>d.date===chosen);
 return <section className={s.week}>
  <header><h2>{ar?"جدول الأيام السبعة المقبلة":"Planning sur 7 jours"}</h2>
    <span><i/>{ar?"تسليم":"Départs"}<i/>{ar?"إرجاع":"Retours"}</span></header>
  <div className={s.days}>{days.map((day,i)=><button type="button" key={day.date}
   aria-expanded={day===active} aria-current={i===0?"date":undefined}
   onClick={()=>choose(day===active?"":day.date)}>
   <span>{day.label}</span>
   <span><b data-live={day.pickups>0} aria-label={(ar?"تسليم ":"Départs ")+day.pickups}><PremiumIcon n="out"/>{day.pickups}</b>
   <b data-live={day.returns>0} aria-label={(ar?"إرجاع ":"Retours ")+day.returns}><PremiumIcon n="back"/>{day.returns}</b></span>
  </button>)}</div>
  {active&&<div className={s.events}><strong>{active.label}</strong>
    {active.pickups+active.returns===0?<p>{ar?"لا توجد عمليات مبرمجة":"Aucun mouvement prévu"}</p>:active.content}</div>}
 </section>;
}
