import {useEffect,useRef,useState} from "react";
import {ShellFrame} from "../../apps/web/src/components/shell-frame";
import {AgencyNavigation} from "../../apps/web/src/components/agency-navigation";
import {rentalMessages} from "../../apps/web/src/rentals/messages";
import {dayKey,due,revenue,shift,type Agency,type Trip} from "./premium-data";
import geist from "../../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2";
import "./premium.css";
import {Agenda,Commands,Occupancy,initials} from "./premium-refined";
import "./premium-refined.css";

const paths={
 car:"M3 11l2-6h14l2 6v7H3zM3 11h18M6 15h2m8 0h2M5 18v2m14-2v2",
 search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
 add:"M12 5v14M5 12h14",left:"m14 6-6 6 6 6",right:"m10 6 6 6-6 6",
 bell:"M5 10a7 7 0 0 1 14 0l2 7H3zM10 20q2 2 4 0",
 home:"M4 21V5l10-3v19M2 21h20M14 9h6v12M8 8h2M8 12h2M8 16h2",
 key:"M14 14a6 6 0 1 0-4-4l-8 8v3h4v-3h3v-3h3zM16 7h.1",
 out:"M4 20 20 4M7 4h13v13",back:"M20 4 4 20M4 7v13h13",
 pen:"M3 21l4-1L21 6l-3-3L4 17zM15 6l3 3M13 21h8",
 wallet:"M20 8V5H4v15h16v-4M4 8h17v8h-6a3 3 0 0 1 0-6h6m-6 3h1",
 down:"m6 9 6 6 6-6",date:"M3 5h18v16H3zM3 10h18M7 3v4m10-4v4",
 help:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.1",
};
function I({n}:{n:keyof typeof paths}){return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[n]}/></svg>}
const cash=(n:bigint)=>new Intl.NumberFormat("fr-FR").format(n/100n)+(n%100n?","+String((n<0n?-n:n)%100n).padStart(2,"0"):"")+" MAD";
const label=(d:string,ar:boolean,month=false)=>new Date(d+"T12:00Z").toLocaleDateString(ar?"ar-MA":"fr-FR",month?{month:"short"}:{day:"numeric",month:"short"});
function Revenue({rows,today,ar}:{rows:Trip[];today:string;ar:boolean}){
 const [period,change]=useState(30),[point,hover]=useState<number|null>(null);
 const series=revenue(rows,today,period);
 const values=series?.amounts.map(n=>Number(n)/100)??[];
 const step=Math.max(1,Math.ceil((Math.max(0,...values)-Math.min(0,...values))/400)*100);
 const low=Math.floor(Math.min(0,...values)/step)*step,high=Math.max(low+4*step,Math.ceil(Math.max(...values)/step)*step);
 const x=(i:number)=>100*(ar?1-i/(period-1):i/(period-1)),y=(n:number)=>100*(high-n)/(high-low);
 const line=values.map((n,i)=>(i?"L":"M")+x(i)+" "+y(n)).join(" ");
 const tick=(i:number)=>label(series!.dates[i]!+(period===12?"-01":""),ar,period===12);
 return <section className="mp-box mp-chart"><div className="mp-title"><h2>{ar?"المداخيل المحصلة":"Encaissements"}</h2>
 <select aria-label={ar?"الفترة":"Période"} value={period} onChange={e=>{change(+e.target.value);hover(null)}}>{[7,30,12].map(n=><option value={n} key={n}>{n} {n===12?(ar?"شهرًا":"mois"):(ar?"أيام":"jours")}</option>)}</select></div>
 <strong dir="ltr">{series?cash(series.total):"—"}</strong>
 {!series||!values.some(Boolean)?<p>{!series?(ar?"البيانات غير متاحة":"Données indisponibles"):(ar?"لا توجد دفعات خلال هذه الفترة":"Aucun encaissement sur cette période")}</p>:
 <div className="mp-plot">
 {[0,1,2,3,4].map(i=><span className="mp-grid" key={i} style={{top:i*25+"%"}}><bdi>{(high-(high-low)*i/4).toLocaleString("fr-FR")}</bdi></span>)}
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
 <path d={line+" L"+x(period-1)+" 100 L"+x(0)+" 100 Z"} fill="var(--blue)" opacity=".075"/>
 <path d={line} fill="none" stroke="var(--blue)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/></svg>
 {values.map((_,i)=>[0,Math.round(period/3),Math.round(2*period/3),period-1].includes(i)&&<span key={i} className="mp-axis" style={{left:x(i)+"%"}}>{tick(i)}</span>)}
 <input type="range" aria-label={ar?"تفاصيل المداخيل":"Détail des encaissements"} min={0} max={period-1} value={point??period-1}
 aria-valuetext={tick(point??period-1)+" · "+cash(series.amounts[point??period-1]!)}
 onChange={e=>hover(+e.target.value)} onFocus={()=>hover(period-1)} onBlur={()=>hover(null)} onPointerLeave={()=>hover(null)}
 onPointerMove={e=>{const rect=e.currentTarget.getBoundingClientRect();const f=(e.clientX-rect.left)/rect.width;hover(Math.max(0,Math.min(period-1,Math.round((ar?1-f:f)*(period-1)))));}}/>
 {point!==null&&<><span className="ex-cross" style={{left:x(point)+"%"}}/><i style={{left:x(point)+"%",top:y(values[point]!)+"%"}}/><output style={{left:"clamp(60px,"+x(point)+"%,100% - 60px)"}}>{tick(point)} · <bdi>{cash(series.amounts[point]!)}</bdi></output></>}
 </div>}</section>;
}

export function Premium({locale,data,refined=false,global=false,children,title}:{global?:boolean;children?:React.ReactNode;title?:string;refined?:boolean;locale:"fr"|"ar";data:Agency}){
 const ar=locale==="ar",t=(fr:string,arabic:string)=>ar?arabic:fr,root="/"+locale+"/app",now=new Date(),today=dayKey(now);
 const [filter,select]=useState(()=>global&&["pen","late"].includes(new URLSearchParams(location.search).get("filter")??"")?new URLSearchParams(location.search).get("filter")!:"all"),[week,move]=useState(0),[start,scroll]=useState(0),[page,setPage]=useState(0),[query,search]=useState("");
 const dialog=useRef<HTMLDialogElement>(null);
 const rows=data.rentals,vehicles=data.vehicles;
 const person=(r:Trip)=>{const c=data.clients.find(c=>c.id===r.client_id);return c?c.firstName+" "+c.lastName:"—"};
 const car=(r:Trip)=>{const v=vehicles.find(v=>v.id===r.vehicle_id);return v?v.make+" "+v.model:"—"};
 const link=(r:Trip)=>root+"/rentals/"+r.id;
 const signature=(r:Trip)=>data.sessions.find(s=>s.rentalId===r.id)?.state??r.demoStage;
 const active=rows.filter(r=>r.state==="en_cours"),booked=rows.filter(r=>r.state==="confirme");
 const late=active.filter(r=>Date.parse(r.ends_at)<+now);
 const busy=vehicles.filter(v=>active.some(r=>r.vehicle_id===v.id));
 const maintenance=vehicles.filter(v=>v.rentalStatus==="maintenance");
 const free=vehicles.filter(v=>v.rentalStatus==="available"&&!busy.includes(v)&&!booked.some(r=>r.vehicle_id===v.id&&Date.parse(r.starts_at)<=+now&&Date.parse(r.ends_at)>+now));
 const amounts=rows.filter(r=>["en_cours","confirme","termine"].includes(r.state)).map(due);
 const balance=amounts.includes(null)?null:amounts.reduce<bigint>((a,b)=>a+b!,0n);
 const sets:Record<string,Trip[]>={all:rows,key:active,out:booked.filter(r=>dayKey(r.starts_at)===today),back:active.filter(r=>dayKey(r.ends_at)===today),
  wallet:rows.filter(r=>(due(r)??0n)>0n),pen:rows.filter(r=>["awaiting_client","awaiting_agency","agency_signed"].includes(signature(r)??"")),late};
 const metrics=[["car",t("Disponibles","المتاحة")],["key",t("En location","قيد الكراء")],["out",t("Départs du jour","تسليمات اليوم")],["back",t("Retours du jour","استرجاعات اليوم")],["wallet",t("À encaisser","للتحصيل")],["pen",t("À signer","للتوقيع")]] as const;
 const visible=sets[filter]!,days=Array.from({length:7},(_,i)=>shift(today,week*7+i));
 const states=rentalMessages(locale).states;
 function apply(k:string){select(k);setPage(0);document.querySelectorAll<HTMLDetailsElement>(".mp header details").forEach(d=>d.open=false);document.getElementById("mp-table")?.focus()}
 useEffect(()=>{
  const font=new FontFace("ReviewGeist",geist,{weight:"100 900"});document.fonts.add(font);void font.load().catch(()=>document.fonts.delete(font));
  const close=(e:Event)=>document.querySelectorAll<HTMLDetailsElement>(".mp :is(.mp-office,.mp-alerts,.mp-help)[open]").forEach(d=>{if(e.type==="keydown"||!d.contains(e.target as Node)){d.open=false;if(e.type==="keydown")d.querySelector("summary")?.focus()}});
  const key=(e:KeyboardEvent)=>{if(e.key==="Escape")close(e);if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();dialog.current?.showModal()}};
  document.addEventListener("keydown",key);document.addEventListener("click",close);
  return ()=>{document.fonts.delete(font);document.removeEventListener("keydown",key);document.removeEventListener("click",close)};
 },[]);
 const ui=global?"?ui=4":refined?"?ui=3":"?ui=2";
 const header=<><nav className="mp-crumb" aria-label={t("Fil d’Ariane","مسار الصفحة")}><a href={root+ui}>{t("Agence","الوكالة")}</a><I n="right"/><strong>{title??t("Vue d’ensemble","نظرة عامة")}</strong></nav>
 <button className="mp-search" aria-label={t("Rechercher","بحث")} onClick={()=>dialog.current?.showModal()}><I n="search"/><span>{t("Rechercher…","بحث…")}</span><kbd>Ctrl K</kbd></button>
 <details className="mp-alerts"><summary aria-label={t("Notifications","الإشعارات")}><I n="bell"/>{(late.length>0||sets.pen!.length>0)&&<i/>}</summary><div className="sr-pop">{children?<a href={root+"?ui=4&filter=late#mp-table"}>{t("Retours en retard","استرجاعات متأخرة")} · {late.length}</a>:<button onClick={()=>apply("late")}>{t("Retours en retard","استرجاعات متأخرة")} · {late.length}</button>}{children?<a href={root+"?ui=4&filter=pen#mp-table"}>{t("À signer","للتوقيع")} · {sets.pen!.length}</a>:<button onClick={()=>apply("pen")}>{t("À signer","للتوقيع")} · {sets.pen!.length}</button>}</div></details>
 <a className="mp-lang" href={global?location.pathname.replace(/^\/(fr|ar)/,ar?"/fr":"/ar")+ui:(ar?"/fr":"/ar")+"/app"+ui}>{ar?"FR":"العربية"}</a></>;
 const navigation=<><details className="mp-office"><summary aria-label={data.profile.name}><I n="home"/><span>{data.profile.name}<small>{t("Casablanca · Démo","الدار البيضاء · تجريبي")}</small></span><I n="down"/></summary>
 <a href={root+"/select"}>{t("Choisir une agence","اختيار وكالة")}</a><a href={root+"?ui=1"}>{t("Mes données locales","بياناتي المحلية")}</a></details><AgencyNavigation locale={locale}/></>;
 const account=<>{global&&<a className="atlas-security" href={"/"+locale+"/auth/security"} aria-label={t("Sécurité","الأمان")}><I n="key"/><span className="sidebar-copy">{t("Sécurité","الأمان")}</span></a>}<details className="mp-help"><summary aria-label={t("Aide","مساعدة")}><I n="help"/><span>{t("Aide et raccourcis","المساعدة والاختصارات")}</span></summary><p>{t("Ctrl K pour rechercher. Échap pour fermer. Les données Atlas sont fictives et isolées dans cet onglet.","للبحث Ctrl K وللإغلاق Esc. بيانات أطلس تجريبية ومعزولة في علامة التبويب.")}</p></details>
 <a className="mp-user" href={root+(refined&&!global?"/settings":"/account")} aria-label={t("Mon profil","ملفي")}><b>YA</b><span>Yasmine Alaoui<small>{t("Responsable d’agence","مسؤولة الوكالة")}</small></span></a></>;
 const results=[...rows.map(r=>[person(r)+" · "+car(r)+" · "+(r.contract_number??states.brouillon),link(r)] as const),...data.clients.map(c=>[c.firstName+" "+c.lastName,root+"/clients/"+c.id] as const),...vehicles.map(v=>[v.make+" "+v.model+" · "+v.registration,root+"/vehicles/"+v.id] as const)].filter(([text])=>text.toLowerCase().includes(query.toLowerCase().trim()));
 const hour=Number(now.toLocaleTimeString("en-GB",{hour:"2-digit",timeZone:"Africa/Casablanca"}));
 const fleet=[[t("En location","قيد الكراء"),busy.length],[t("Disponibles","المتاحة"),free.length],[t("Maintenance","الصيانة"),maintenance.length],[t("Réservés / indisponibles","محجوزة أو غير متاحة"),vehicles.length-busy.length-free.length-maintenance.length]] as const;

 const reserved=vehicles.filter(v=>!busy.includes(v)&&!maintenance.includes(v)&&!free.includes(v)&&booked.some(r=>r.vehicle_id===v.id));
 const remaining=vehicles.filter(v=>![...busy,...free,...maintenance,...reserved].includes(v));
 const [available,showFree]=useState(false);
 const next=booked.filter(r=>Date.parse(r.starts_at)>+now).sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at))[0];
 const priorities=[
  [late[0],t("Retour en retard","تأخر الإرجاع"),"red"],
  [sets.wallet![0],t("Paiement","الدفع"),"amber"],
  [sets.pen![0],t("Signature","التوقيع"),"purple"],
  [next,t("Prochain départ","التسليم المقبل"),"blue"]
 ] as const;
 let offset=0;
 return <div className={global?"sr-preview mp ex atlas-global":refined?"sr-preview mp ex":"sr-preview mp"}><ShellFrame locale={locale} area="agency" navigation={navigation} account={account} header={header}>
 {refined?<Commands dialog={dialog} t={t} groups={[
 [t("Contrats","العقود"),rows.map(r=>[person(r)+" · "+car(r)+" · "+(r.contract_number??states.brouillon),link(r)])],
 [t("Clients","العملاء"),data.clients.map(c=>[c.firstName+" "+c.lastName,root+"/clients/"+c.id])],
 [t("Véhicules","المركبات"),vehicles.map(v=>[v.make+" "+v.model+" · "+v.registration,root+"/vehicles/"+v.id])],
 [t("Navigation","التنقل"),[[t("Nouveau contrat","عقد جديد"),root+"/rentals/new"],[t("Planning","الجدول"),children?root+ui+"#mp-plan":"#mp-plan"],[t("Archives","الأرشيف"),root+"/archive"],[t("Modèles de contrat","نماذج العقود"),root+"/templates"],[t("Paramètres","الإعدادات"),root+"/settings"]]]
 ]}/>:<dialog ref={dialog} aria-label={t("Recherche globale","بحث شامل")}><form method="dialog"><input type="search" aria-label={t("Rechercher","بحث")} placeholder={t("Client, véhicule, contrat…","عميل، مركبة، عقد…")} value={query} onChange={e=>search(e.target.value)}/><button aria-label={t("Fermer","إغلاق")}>×</button></form>
 {!results.length&&<p>{t("Aucun résultat","لا نتائج")}</p>}{results.map(([text,href])=><a key={href} href={href}>{text}</a>)}</dialog>}
 {children?<article className="atlas-page"><h1>{title}</h1>{children}</article>:<>
 <div className="sr-heading"><div><h1>{hour>=18?t("Bonsoir","مساء الخير"):t("Bonjour","صباح الخير")}{t(", Yasmine","، ياسمين")}</h1>
 <small>{now.toLocaleDateString(ar?"ar-MA":"fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"Africa/Casablanca"})} · {t("Casablanca","الدار البيضاء")}</small></div>
 <div className="mp-actions"><a href="#mp-plan"><I n="date"/>{t("Planning","الجدول")}</a><a className="sr-new" href={root+"/rentals/new"}><I n="add"/>{t("Nouveau contrat","عقد جديد")}</a></div></div>
 <section className="mp-stats mp-box">{metrics.map(([k,title])=>{
  const contents=<><span><I n={k}/>{title}</span><strong dir="ltr">{k==="car"?free.length:k==="wallet"?balance===null?"—":cash(balance):sets[k]!.length}</strong></>;
  return k==="car"&&refined?<button key={k} aria-expanded={available} onClick={()=>showFree(!available)}>{contents}</button>:k==="car"?<a key={k} href={root+"/vehicles"}>{contents}</a>:<button key={k} disabled={k==="wallet"&&balance===null} onClick={()=>apply(k)}>{contents}</button>})}</section>
 {refined&&available&&<div className="ex-free">{free.length?free.map(v=><a key={v.id} href={root+"/vehicles/"+v.id}>{v.make} {v.model} · <bdi>{v.registration}</bdi></a>):t("Aucun véhicule disponible","لا مركبات متاحة")}</div>}
 {refined&&<div className="ex-next">{priorities.map(([r,name,tone])=>r&&<a href={link(r)} key={name}><i style={{background:"var(--"+tone+")"}}/><span>{name}</span><bdi>{tone==="red"||tone==="blue"?car(r):person(r)}</bdi></a>)}</div>}
 <div className="mp-panels"><Revenue rows={rows} today={today} ar={ar}/>
 <section className="mp-box mp-fleet"><div className="mp-title"><h2>{t("Occupation du parc","إشغال الأسطول")}</h2><a href={root+"/vehicles"} aria-label={t("Véhicules","المركبات")}><I n="out"/></a></div>
 {refined?<Occupancy root={root} t={t} items={[
 [t("En location","قيد الكراء"),"blue",busy],[t("Disponibles","المتاحة"),"green",free],[t("Réservés","محجوزة"),"purple",reserved],[t("Maintenance","الصيانة"),"amber",maintenance.filter(v=>!busy.includes(v))],[t("Indisponibles","غير متاحة"),"muted",remaining]
 ]}/>:<><div className="mp-wheel"><svg aria-hidden="true" viewBox="0 0 100 100">{fleet.map(([s,n])=>{const percent=n*100/vehicles.length,from=offset;offset+=percent;return n>0?<circle key={s} cx="50" cy="50" r="42" strokeDasharray={Math.max(.1,percent-1)+" 100"} strokeDashoffset={-from} pathLength="100"/>:null})}</svg>
 <strong>{vehicles.length?Math.round(busy.length*100/vehicles.length)+"%":"—"}</strong><small>{vehicles.length} {t("véhicules","مركبة")}</small></div>
 {fleet.map(([s,n],i)=>i===3&&!n?null:<div key={s} className={"mp-legend tone"+i}><i/>{s}<b>{n}</b></div>)}</>}</section></div>
 <section className="mp-box mp-plan" id="mp-plan"><div className="mp-title"><h2>{t("Planning des véhicules","جدول المركبات")}</h2>
 <div><button aria-label={t("Semaine précédente","الأسبوع السابق")} onClick={()=>move(week-1)}><I n="left"/></button><button onClick={()=>move(0)}>{week?label(days[0]!,ar):t("Aujourd’hui","اليوم")}</button><button aria-label={t("Semaine suivante","الأسبوع التالي")} onClick={()=>move(week+1)}><I n="right"/></button></div></div>
 <div className="mp-schedule"><div>{t("Véhicule","المركبة")}</div>{days.map(d=><div key={d} data-today={d===today} title={label(d,ar)}><span>{new Date(d+"T12:00Z").toLocaleDateString(ar?"ar-MA":"fr-FR",{weekday:"short"})}</span>{Number(d.slice(-2))}</div>)}</div>
 {refined?<Agenda days={days} data={{...data,vehicles:vehicles.slice(start,start+5)}} t={t} root={root} person={person} link={link} late={late} ar={ar} today={today}/>:vehicles.slice(start,start+5).map(v=>{
 const trips=[...active,...booked,...rows.filter(r=>r.state==="termine")].filter(r=>r.vehicle_id===v.id);
 return <div className="mp-schedule" key={v.id}><a href={root+"/vehicles/"+v.id}>{v.make} {v.model}</a>
 {days.map((d,i)=><div key={d} style={{gridColumn:i+2}} data-today={d===today}/>)}
 {v.rentalStatus==="maintenance"?<span className="mp-bar repair" style={{gridColumn:"2/9"}}>{t("Maintenance","الصيانة")}</span>:trips.map(r=>{
 const first=days.findIndex(d=>d>=dayKey(r.starts_at)),end=days.filter(d=>d<dayKey(r.ends_at)||(r.state==="en_cours"&&d<=today)||d===dayKey(r.starts_at)).length;
 if(first<0||end<=first)return null;
 return <a title={person(r)+" · "+label(dayKey(r.starts_at),ar)+" – "+label(dayKey(r.ends_at),ar)} key={r.id} className={"mp-bar "+(late.includes(r)?"late":r.state)} style={{gridColumn:(first+2)+"/"+(end+2)}} href={link(r)}><bdi>{person(r)}</bdi><small aria-hidden="true">{person(r).split(" ").map(w=>w[0]).join("")}</small></a>})}</div>})}
 <div className="mp-foot"><span className="mp-guide"><i/>{t("En location","قيد الكراء")}<i/>{t("Réservé","محجوز")}<i/>{t("En retard","متأخر")}</span><div><button disabled={!start} onClick={()=>scroll(start-5)} aria-label={t("Précédents","السابق")}><I n="left"/></button><bdi dir="ltr">{start+1}–{Math.min(start+5,vehicles.length)} / {vehicles.length}</bdi><button disabled={start+5>=vehicles.length} onClick={()=>scroll(start+5)} aria-label={t("Suivants","التالي")}><I n="right"/></button></div></div>
 </section>
 <section className="mp-box mp-table" id="mp-table" tabIndex={-1}><div className="mp-title"><h2>{filter==="all"?t("Contrats récents","أحدث العقود"):filter==="late"?t("Retards","التأخر"):metrics.find(m=>m[0]===filter)?.[1]}</h2>
 {filter==="all"?<a href={root+"/rentals"}>{t("Tout voir","عرض الكل")}</a>:<button onClick={()=>apply("all")}>{t("Tous","الكل")}</button>}</div>
 <table><thead><tr>{[t("Client","العميل"),t("Véhicule","المركبة"),t("Période","المدة"),t("Montant","المبلغ"),t("Paiement","الدفع"),t("Signature","التوقيع"),""].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>
 {visible.slice(page,page+5).map(r=>{const left=due(r),signed=signature(r);return <tr key={r.id}>
 <td>{refined&&<b className="ex-avatar" aria-hidden="true">{initials(person(r))}</b>}<a href={link(r)}>{person(r)}</a><small>{r.contract_number??states.brouillon}</small></td><td>{car(r)}{refined&&<small><bdi>{vehicles.find(v=>v.id===r.vehicle_id)?.registration}</bdi></small>}</td><td>{label(dayKey(r.starts_at),ar)} – {label(dayKey(r.ends_at),ar)}</td>
 <td><bdi>{cash(BigInt(r.total_minor))}</bdi></td><td><span data-tone={left===0n?"ok":left===null?"none":"warn"}>{left===null?"—":left===0n?t("Payé","مدفوع"):left===BigInt(r.total_minor)?t("À régler","غير مدفوع"):t("Partiel","جزئي")}</span></td>
 <td><span className={refined?"ex-sign":"ex-legacy"} data-signed={signed==="completed"}>{signed==="completed"?t("Signé","موقّع"):signed==="awaiting_client"?t("Client attendu","بانتظار العميل"):signed==="awaiting_agency"?t("Agence attendue","بانتظار الوكالة"):"—"}</span></td>
 <td><a aria-label={t("Ouvrir","فتح")+" "+person(r)} href={link(r)}><I n="right"/></a></td></tr>})}</tbody></table>
 {!visible.length&&<p>{t("Aucun contrat correspondant","لا توجد عقود مطابقة")}</p>}
 <div className="mp-foot"><span>{visible.length} {t("contrats","عقدًا")}</span><div><button disabled={!page} onClick={()=>setPage(page-5)} aria-label={t("Contrats précédents","العقود السابقة")}><I n="left"/></button><button disabled={page+5>=visible.length} onClick={()=>setPage(page+5)} aria-label={t("Contrats suivants","العقود التالية")}><I n="right"/></button></div></div></section>
 </>}
 <footer>{global&&<><a href="?ui=3">UI 3</a> · </>}{refined&&<><a href="?ui=2">UI 2</a> · </>}{t("Atlas · Simulation locale","أطلس · محاكاة محلية")} · <a href={root+"?ui=0"}>{t("Original","الأصلي")}</a> · <a href={root+"?ui=1"}>{t("Version 1","الإصدار 1")}</a></footer>
 </ShellFrame></div>
}
