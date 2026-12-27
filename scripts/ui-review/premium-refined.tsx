import {useState,type RefObject} from "react";
import {dayKey,shift,type Agency,type Trip,type Fleet} from "./premium-data";

type Translate=(fr:string,ar:string)=>string;
type Entry=readonly [string,string];
export const initials=(s:string)=>s.split(" ").slice(0,2).map(x=>x[0]).join("");

export function Commands({dialog,groups,t}:{dialog:RefObject<HTMLDialogElement|null>;groups:[string,Entry[]][];t:Translate}){
 const [term,set]=useState("");
 const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 return <dialog className="ex-command" ref={dialog} aria-label={t("Recherche globale","بحث شامل")} onKeyDown={e=>{
  const nodes=Array.from(e.currentTarget.querySelectorAll<HTMLElement>("input,a"));
  const i=nodes.indexOf(document.activeElement as HTMLElement);
  if(e.key==="Enter"&&i===0){e.preventDefault();nodes[1]?.click();return}
  if(i<0)return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();nodes[(i+nodes.length+(e.key==="ArrowUp"?-1:1))%nodes.length]?.focus()}
 }}>
 <form method="dialog"><input type="search" aria-label={t("Rechercher","بحث")} placeholder={t("Nom, immatriculation, contrat…","الاسم أو رقم التسجيل أو العقد…")} value={term} onChange={e=>{set(e.target.value);e.currentTarget.closest("dialog")!.scrollTop=0}}/><button aria-label={t("Fermer","إغلاق")}>Esc</button></form>
 {groups.map(([title,entries])=>{
 const matches=entries.filter(([s])=>norm(s).includes(norm(term.trim())));
 return matches.length?<section key={title}><h2>{title}</h2>{matches.map(([s,url])=><a href={url} key={url} onClick={()=>dialog.current?.close()}>{s}</a>)}</section>:null
 })}
 <p>{t("Aucun résultat","لا نتائج")}</p>
 </dialog>
}

export function Occupancy({items,root,t}:{items:[string,string,Fleet[]][];root:string;t:Translate}){
 const [over,set]=useState<number|null>(null),[filter,choose]=useState<number|null>(null);
 const total=items.reduce((s,a)=>s+a[2].length,0);
 const index=over??filter??0;
 const [title,,group]=items[index]!;
 function toggle(i:number){choose(filter===i?null:i)}
 return <><div className="mp-wheel" onPointerLeave={()=>set(null)}>
 <svg aria-hidden="true" viewBox="0 0 100 100">{items.map(([name,color,list],i)=>{
 const pct=list.length*100/total,start=items.slice(0,i).reduce((sum,item)=>sum+item[2].length,0)*100/total;
 return list.length?<circle key={name} cx="50" cy="50" r="42" style={{stroke:"var(--"+color+")",opacity:index===i||over===null&&filter===null?1:.36}} strokeDasharray={Math.max(.1,pct-1)+" 100"} strokeDashoffset={-start} pathLength="100" onPointerEnter={()=>set(i)} onClick={()=>toggle(i)}/>:null
 })}</svg><strong>{total?Math.round(group.length*100/total)+"%":"—"}</strong><small>{title}</small></div>
 <div>{items.map(([name,color,list],i)=>!list.length?null:<button key={name} className="mp-legend" aria-pressed={filter===i} onFocus={()=>set(i)} onBlur={()=>set(null)} onPointerEnter={()=>set(i)} onPointerLeave={()=>set(null)} onClick={()=>toggle(i)}><i style={{background:"var(--"+color+")"}}/>{name}<b>{list.length}</b></button>)}</div>
 {filter!==null&&<div className="ex-list"><button onClick={()=>choose(null)}>{t("Fermer","إغلاق")} ×</button>{items[filter]![2].map(v=><a key={v.id} href={root+"/vehicles/"+v.id}>{v.make} {v.model} · <bdi>{v.registration}</bdi></a>)}</div>}</>
}

// Position within the Casablanca civil day, including clock changes.
function position(iso:string,days:string[]){
 const time=new Date(iso),date=dayKey(time),i=days.indexOf(date);
 if(i<0)return date<days[0]!?0:7;
 const [h,m,s]=time.toLocaleTimeString("en-GB",{timeZone:"Africa/Casablanca"}).split(":").map(Number);
 return i+(h!*3600+m!*60+s!)/86400
}
export function Agenda({days,data,t,root,person,link,late,ar,today}:{days:string[];data:Agency;t:Translate;root:string;person:(r:Trip)=>string;link:(r:Trip)=>string;late:Trip[];ar:boolean;today:string}){
 const stamp=(iso:string)=>new Date(iso).toLocaleString(ar?"ar-MA":"fr-FR",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Africa/Casablanca"});
 return <>{data.vehicles.map(v=>{
 const trips=data.rentals.filter(r=>r.vehicle_id===v.id&&["en_cours","confirme","termine"].includes(r.state)).map(r=>{
 const overdue=late.includes(r);
 const start=position(r.starts_at,days),end=position(overdue?new Date().toISOString():r.ends_at,days);
 return {r,overdue,start,end}
 }).filter(x=>x.end>x.start).sort((a,b)=>a.start-b.start);
 const repair=v.rentalStatus==="maintenance";
 return <div key={v.id} className="mp-schedule ex-car">
 <a href={root+"/vehicles/"+v.id}><bdi>{v.make} {v.model}</bdi><small dir="ltr">{v.registration}</small></a>
 {days.map((d,i)=><div key={d} style={{gridColumn:i+2}} data-today={d===today}/>)}
 <section className="ex-track">
 {repair&&<span className="ex-job repair">{t("Maintenance","الصيانة")}</span>}
 {!repair&&!trips.length&&<small>{t("Aucune location planifiée","لا كراء مبرمج")}</small>}
 {trips.map(({r,overdue,start,end})=>{
 const status=overdue?t("En retard","متأخر"):r.state==="confirme"?t("Réservé","محجوز"):r.state==="termine"?t("Terminé","مكتمل"):t("En location","قيد الكراء");
 const range=stamp(r.starts_at)+" – "+stamp(r.ends_at);
 const description=[status,person(r),v.make+" "+v.model,v.registration,r.contract_number,range].join(" · ");
 return <a key={r.id} className={"ex-job "+(overdue?"late":r.state)} style={{insetInlineStart:start*100/7+"%",width:(end-start)*100/7+"%"}} href={link(r)} aria-label={description}>
 <bdi>{person(r)}</bdi><small>{status} · {range}</small><span role="tooltip" style={{insetInlineStart:start>3?"auto":0,insetInlineEnd:start>3?0:"auto"}}>{description}</span></a>
 })}
 </section></div>
 })}<small className="ex-range">{days[0]} — {shift(days[0]!,6)} · {t("Heure de Casablanca","توقيت الدار البيضاء")}</small></>
}
