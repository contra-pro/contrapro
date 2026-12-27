import {useEffect,useState} from "react";
import {ShellFrame} from "../../apps/web/src/components/shell-frame";
import {AgencyNavigation} from "../../apps/web/src/components/agency-navigation";
import {WorkspaceSearch} from "../../apps/web/src/components/workspace-search";
import {rentalMessages} from "../../apps/web/src/rentals/messages";
import {formatRentalMad} from "../../apps/web/src/rentals/form";
import {balances,type Payment} from "../../apps/web/src/operations/model";
import geist from "../../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2";
import "./agency-preview.css";

type Rental={id:string;client_id:string;vehicle_id:string;state:keyof ReturnType<typeof rentalMessages>["states"];contract_number:string|null;starts_at:string;ends_at:string;total_minor:string;payments:Payment[];createdAt:string};
type LocalAgency={rentals:Rental[];profile:{name:string};vehicles:{id:string;make:string;model:string;rentalStatus:string}[];clients:{id:string;firstName:string;lastName:string}[];sessions:{id:string;rentalId:string;state:string}[]};
const icons={
 car:"M3 11l2-6h14l2 6v7H3zM3 11h18M6 15h2m8 0h2M5 18v2m14-2v2",
 key:"M14 14a6 6 0 1 0-4-4l-8 8v4h4v-3h3v-3h3zM16 7h.1",
 out:"M4 12h15m-6-6 6 6-6 6M4 5v14",back:"M20 12H5m6-6-6 6 6 6M20 5v14",
 plus:"M5 12h14M12 5v14",bell:"M5 10a7 7 0 0 1 14 0l2 7H3zM10 20q2 2 4 0",
 pen:"M3 21l4-1L21 6l-3-3L4 17zM15 6l3 3M13 21h8",
 person:"M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21v-2q0-5 8-5t8 5v2M20 7v6m-3-3h6",
 calendar:"M3 5h18v16H3zM3 10h18M7 3v4m10-4v4",
 down:"M6 9l6 6 6-6",arrow:"M5 12h14m-6-6 6 6-6 6",
};
function Icon({id}:{id:keyof typeof icons}){return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[id]}/></svg>}
const zone="Africa/Casablanca";
const day=(date:string)=>new Date(date).toLocaleDateString("sv-SE",{timeZone:zone});
export function collection(rows:Rental[]){
 let total=0n,paid=0n;
 for(const r of rows){
  if(!["confirme","en_cours","termine"].includes(r.state))continue;
  if(!Array.isArray(r.payments))return null;
  try{paid+=BigInt(balances(r.total_minor,r.payments).paidMinor);total+=BigInt(r.total_minor);}catch{return null;}
 }
 return {paid,total,due:total-paid};
}
export function AgencyPreview({locale,data}:{locale:"fr"|"ar";data:LocalAgency}){
 const ar=locale==="ar",t=(fr:string,arabic:string)=>ar?arabic:fr,root="/"+locale+"/app",states=rentalMessages(locale).states;
 const [filter,setFilter]=useState("all");
 function showList(next:string){
  setFilter(next);
  requestAnimationFrame(()=>document.getElementById("sr-list")?.focus());
 }
 useEffect(()=>{
  const font=new FontFace("ReviewGeist",geist,{weight:"100 900"});
  document.fonts.add(font);void font.load().catch(()=>document.fonts.delete(font));
  const close=(event:Event)=>{
   const target=event.target as HTMLElement;
   document.querySelectorAll<HTMLDetailsElement>(".sr-preview header details[open]").forEach(d=>{
    if(event.type==="keydown"||!d.contains(target)){d.open=false;if(event.type==="keydown")d.querySelector("summary")?.focus();}
   });
  };
  const key=(e:KeyboardEvent)=>{if(e.key==="Escape")close(e)};
  document.addEventListener("click",close);document.addEventListener("keydown",key);
  return ()=>{document.fonts.delete(font);document.removeEventListener("click",close);document.removeEventListener("keydown",key)};
 },[]);
 const now=new Date(),today=day(now.toISOString());
 const date=(v:string,long=false)=>new Date(v).toLocaleDateString(ar?"ar-MA":"fr-FR",{day:"numeric",month:long?"long":"short",...(long?{weekday:"long",year:"numeric"}:{}),timeZone:zone});
 const rows=data.rentals,account=collection(rows);
 const pending=new Set(data.sessions.filter(s=>!["completed","expired","declined","cancelled","failed"].includes(s.state)).map(s=>s.rentalId));
 const groups={
  active:rows.filter(r=>r.state==="en_cours"),
  out:rows.filter(r=>r.state==="confirme"&&day(r.starts_at)===today),
  back:rows.filter(r=>r.state==="en_cours"&&day(r.ends_at)===today),
  pending:rows.filter(r=>pending.has(r.id)),
  due:rows.filter(r=>(collection([r])?.due??0n)>0n),
  all:rows
 };
 const available=data.vehicles.filter(v=>v.rentalStatus==="available"&&!rows.some(r=>r.vehicle_id===v.id&&(r.state==="en_cours"||r.state==="confirme"&&Date.parse(r.starts_at)<=+now&&Date.parse(r.ends_at)>+now))).length;
 const labels={active:t("En location","كراء جارٍ"),out:t("Départs du jour","تسليمات اليوم"),back:t("Retours du jour","استرجاعات اليوم"),pending:t("Signatures en attente","توقيعات معلقة"),due:t("À encaisser","المبالغ المتبقية"),all:t("Contrats récents","أحدث العقود")};
 const list=groups[filter as keyof typeof groups];
 const ratio=account?.total?Number(account.paid*100n/account.total):null;
 const header=<><WorkspaceSearch locale={locale}/><div className="sr-tools">
  <details><summary aria-label={t("Notifications","الإشعارات")}><Icon id="bell"/></summary><div className="sr-pop">{(["out","back","pending"] as const).map(k=><button key={k} onClick={e=>{setFilter(k);e.currentTarget.closest("details")!.open=false;document.getElementById("sr-list")?.focus();}}>{labels[k]} · {groups[k].length}</button>)}</div></details>
  <details className="sr-agency"><summary><strong>{data.profile.name}</strong><Icon id="down"/></summary><div className="sr-pop"><a href={root+"/profile"}>{t("Profil de l’agence","ملف الوكالة")}</a><a href={root+"/select"}>{t("Choisir une agence","اختيار وكالة")}</a></div></details>
  <nav aria-label={t("Langue","اللغة")}>{["fr","ar"].map(l=><a key={l} aria-current={l===locale?"page":undefined} href={"/"+l+"/app?ui=1"}>{l.toUpperCase()}</a>)}</nav>
  <details><summary className="sr-profile" aria-label={t("Mon profil","ملفي")}><Icon id="person"/></summary><div className="sr-pop"><a href={root+"/account"}>{t("Mon profil personnel","ملفي الشخصي")}</a><a href={root+"/settings"}>{t("Paramètres","الإعدادات")}</a></div></details>
 </div></>;
 return <div className="sr-preview"><ShellFrame area="agency" locale={locale} header={header} navigation={<AgencyNavigation locale={locale}/>}>
  <div className="sr-heading"><div><h1>{t("Tableau de bord","لوحة القيادة")}</h1><small><Icon id="calendar"/>{date(now.toISOString(),true)} · {t("Casablanca","الدار البيضاء")}</small></div>
  <a className="sr-new" href={root+"/rentals/new"}><Icon id="plus"/>{t("Nouveau contrat","عقد جديد")}</a></div>
  <section className="sr-stats" aria-label={t("Aujourd’hui","اليوم")}>
   <a href={root+"/vehicles"}><i><Icon id="car"/></i><span>{t("Disponibles","المركبات المتاحة")}</span><b>{available}<small> / {data.vehicles.length}</small></b></a>
   {(["active","out","back"] as const).map(k=><button key={k} aria-pressed={filter===k} onClick={()=>setFilter(filter===k?"all":k)}><i><Icon id={k==="active"?"key":k}/></i><span>{labels[k]}</span><b>{groups[k].length}</b></button>)}
  </section>
  <div className="sr-layout"><div className="sr-left">
   <section className="sr-panel" id="sr-list" tabIndex={-1}><div className="sr-title"><h2>{labels[filter as keyof typeof groups]}</h2>{filter==="all"?<a href={root+"/rentals"}>{t("Tout voir","عرض الكل")} <Icon id="arrow"/></a>:<button onClick={()=>setFilter("all")}>{t("Tous les contrats","كل العقود")}</button>}</div>
    {list.length===0?<p>{t("Aucun contrat pour cette sélection.","لا توجد عقود لهذا الاختيار.")}</p>:<><div className="sr-row sr-label"><span>{t("Client et contrat","العميل والعقد")}</span><span>{t("Véhicule","المركبة")}</span><span>{t("Période","الفترة")}</span><span>{t("Statut","الحالة")}</span></div>
    {list.slice(0,6).map(r=>{const c=data.clients.find(x=>x.id===r.client_id),v=data.vehicles.find(x=>x.id===r.vehicle_id);return <a className="sr-row" key={r.id} href={root+"/rentals/"+r.id}>
     <span><strong>{c?c.firstName+" "+c.lastName:"—"}</strong><small><bdi>{r.contract_number??states.brouillon}</bdi></small></span><span>{v?v.make+" "+v.model:"—"}</span>
     <span>{date(r.starts_at)} – {date(r.ends_at)}</span><span><em data-state={r.state}>{states[r.state]}</em></span></a>})}</>}
   </section>
   <section className="sr-panel"><div className="sr-title"><h2>{t("Activité récente","النشاط الأخير")}</h2><a href={root+"/archive"}>{t("Archives","الأرشيف")} <Icon id="arrow"/></a></div>
    {rows.length===0&&<p>{t("Aucune création enregistrée.","لم يُسجّل أي عقد.")}</p>}
    {[...rows].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,4).map(r=><a className="sr-event" key={r.id} href={root+"/rentals/"+r.id}><Icon id="pen"/><span>{t("Création du dossier","إنشاء الملف")} <bdi>{r.contract_number??states.brouillon}</bdi></span><small>{date(r.createdAt)}</small></a>)}
   </section>
  </div><div className="sr-right">
   <section className="sr-panel sr-finance"><h2>{t("Encaissements","التحصيل")}</h2>
    <div className="sr-balance"><div className="sr-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><circle cx="50" cy="50" r="43" pathLength="100" strokeDasharray={String(ratio??0)+" 100"}/></svg><b>{ratio===null?"—":ratio+"%"}</b></div>
    <div><small>{t("Encaissé","المحصّل")}</small><strong>{account?formatRentalMad(account.paid):"—"}</strong><small>{labels.due}</small><strong>{account?formatRentalMad(account.due):"—"}</strong></div></div>
    <small>{t("Loyers hors cautions · hors brouillons et annulations","الكراء دون الضمانات والمسودات والعقود الملغاة")}</small>
    <button onClick={()=>showList("due")} disabled={!account}>{t("Voir les soldes","عرض الأرصدة")} <Icon id="arrow"/></button>
   </section>
   <button className="sr-pending" onClick={()=>showList("pending")}><Icon id="pen"/>{labels.pending}<b>{groups.pending.length}</b><Icon id="arrow"/></button>
   <section className="sr-panel"><div className="sr-title"><h2>{t("Actions rapides","إجراءات سريعة")}</h2></div>
    <a className="sr-event" href={root+"/clients/new"}><Icon id="person"/>{t("Ajouter un client","إضافة عميل")}</a>
    <a className="sr-event" href={root+"/vehicles/new"}><Icon id="car"/>{t("Ajouter un véhicule","إضافة مركبة")}</a>
   </section>
  </div></div>
  <footer>{t("Démonstration locale · données fictives","عرض محلي · بيانات تجريبية")} · <a href={root}>{t("Comparer avec l’original","مقارنة بالواجهة الأصلية")}</a></footer>
 </ShellFrame></div>;
}
