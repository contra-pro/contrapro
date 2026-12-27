import {useState,useEffect,useRef,type ReactNode} from "react";
import {ShellFrame} from "../../apps/web/src/components/shell-frame";
import {NavigationIcon} from "../../apps/web/src/components/navigation-icon";
import {PremiumIcon as Icon} from "../../apps/web/src/components/premium-icon";
import {ClientForm} from "../../apps/web/src/components/client-form";
import {LocalTime} from "../../apps/web/src/rentals/local-time";
import {casablancaWall,resolveWall} from "../../apps/web/src/rentals/casablanca";
import {formatRentalMad as mad} from "../../apps/web/src/rentals/form";
import {sendRental} from "../../apps/web/src/rentals/workspace";
import {sendOperation} from "../../apps/web/src/operations/client";
import {validateRentalCreateInput} from "../../packages/domain/src/rentals/create-input";
import {due,shift,type Agency,type Trip} from "./premium-data";
import geist from "../../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2";
import "./ux5.css";

type Data=Agency & {templates:{id:string;name:string;archived:boolean;isDefault:boolean;versions:{id:string;revision:number}[]}[]};
type Props={locale:"fr"|"ar";data:Data;screen:string;record?:string;moduleBody:ReactNode};
type Text=(fr:string,ar:string)=>string;
const day=(iso:string)=>casablancaWall(iso).slice(0,10);
const clock=(iso:string)=>casablancaWall(iso).slice(11,16);
const pretty=(iso:string)=>day(iso).split("-").reverse().join("/")+" · "+clock(iso);
const name=(c:Agency["clients"][number])=>c.firstName+" "+c.lastName;
const car=(v:Agency["vehicles"][number])=>v.make+" "+v.model+" · "+v.registration;
const match=(a:string,b:string)=>a.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").includes(b.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""));
const blocked=(db:Data,id:string,start:string,end:string)=>db.rentals.some(r=>r.vehicle_id===id&&
 (r.state==="en_cours"||r.state==="confirme"&&Date.parse(r.starts_at)<Date.parse(end)&&Date.parse(r.ends_at)>Date.parse(start)));
function Modal({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current!;el.showModal();el.querySelector<HTMLInputElement>("input[data-search]")?.focus();return()=>el.close()},[]);
 return <dialog ref={ref} className="u5-modal" aria-label={title} onCancel={close}><div className="u5-line"><h2>{title}</h2><button aria-label={document.dir==="rtl"?"إغلاق":"Fermer"} onClick={close}>×</button></div>{children}</dialog>
}
export function Ux5({locale,data:d,screen,moduleBody}:Props){
 const ar=locale==="ar",t:Text=(a,b)=>ar?b:a,root="/"+locale+"/app",url=(p:string)=>root+(p?"/"+p:"");
 const [panel,show]=useState(""),[q,search]=useState(""),[caps,allow]=useState<Record<string,boolean>>({});
 const [subscription,setSubscription]=useState("");
 useEffect(()=>{if(!caps.billing||d.rentals.length)return;void fetch(root+"/billing/action",{method:"POST",body:JSON.stringify({action:"dashboard"})}).then(r=>r.json()).then(x=>setSubscription(x.value?.subscription?.state??"")).catch(()=>{})},[caps.billing,d.rentals.length,root]);
 const [focus,pick]=useState("today"),[offset,move]=useState(0);
 useEffect(()=>{const font=new FontFace("ReviewGeist",geist,{weight:"100 900"});document.fonts.add(font);void font.load();
 fetch("/api/navigation").then(x=>x.json()).then(x=>{if(x.ok)allow({...x.capabilities,archive:x.features.archive})}).catch(()=>allow({}));
 const key=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key==="k"&&!document.querySelector("dialog[open]")){e.preventDefault();show("search")}};
 document.addEventListener("keydown",key);return()=>document.removeEventListener("keydown",key)},[]);
 const [now]=useState(()=>new Date().toISOString());const today=day(now),active=d.rentals.filter(r=>r.state==="en_cours"),waiting=d.rentals.filter(r=>r.state==="confirme");
 const late=active.filter(r=>Date.parse(r.ends_at)<Date.parse(now));
 const pending=d.rentals.filter(r=>d.sessions.some(s=>s.rentalId===r.id&&["awaiting_agency","awaiting_client","agency_signed"].includes(s.state))||(!d.sessions.some(s=>s.rentalId===r.id)&&["awaiting_agency","awaiting_client"].includes(r.demoStage??"")));
 const unpaid=d.rentals.filter(r=>(due(r)??0n)>0n),sum=unpaid.reduce((a,r)=>a+due(r)!,0n);
 const free=d.vehicles.filter(v=>v.rentalStatus==="available"&&!blocked(d,v.id,now,new Date(Date.parse(now)+1000).toISOString()));
 const events=(date:string)=>[...waiting.filter(r=>day(r.starts_at)===date).map(r=>({r,at:r.starts_at,out:true})),...active.filter(r=>day(r.ends_at)===date).map(r=>({r,at:r.ends_at,out:false}))].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
 const list=events(today),out=list.filter(e=>e.out).length;
 const nav:[string,string,ReactNode,string][]=[
 ["",t("Tableau de bord","لوحة التحكم"),<NavigationIcon key="47" index={0}/>,""],
 ["planning",t("Planning","الجدول"),<Icon key="48" n="date"/>,"rentals"],
 ["rentals",t("Locations","الكراء"),<Icon key="49" n="key"/>,"rentals"],
 ["vehicles",t("Véhicules","المركبات"),<Icon key="50" n="car"/>,"vehicles"],
 ["clients",t("Clients","العملاء"),<Icon key="51" n="users"/>,"clients"],
 ["archive",t("Archives","الأرشيف"),<NavigationIcon key="52" index={6}/>,"archive"],
 ["finances",t("Finances","المالية"),<Icon key="53" n="wallet"/>,"archive"]];
 const settings=[["profile",t("Informations de l’agence","معلومات الوكالة")],["settings",t("Préférences","التفضيلات")],["branding",t("Identité et marque","الهوية والعلامة"),"branding"],["templates",t("Modèles de contrat","نماذج العقود"),"templates"],["team",t("Équipe, permissions et signataires","الفريق والصلاحيات والموقّعون"),"team"],["billing",t("Abonnement et quotas","الاشتراك والحصص"),"billing"],["deliveries",t("Livraisons et rappels","التسليم والتذكيرات"),"delivery"],["sheets","Google Sheets","sheets"],["security",t("Sécurité","الأمان")],["onboarding",t("Créer une agence","إنشاء وكالة")]].filter(([, ,cap])=>!cap||caps[cap]);
 const current=location.pathname.split("/")[3]??"",links=nav.filter(x=>!x[3]||caps[x[3]]);
 const buttons=[t("Paramètres","الإعدادات"),t("Aide","المساعدة"),t("Profil","حسابي")];
 const drawer=["settings","help","account"],titles=[...buttons,t("Rechercher","بحث"),t("À suivre","للمتابعة")];
 const label=t("Nouvelle location","كراء جديد"),ref=(r:Trip)=>r.contract_number||t("Brouillon","مسودة");
 const person=(r:Trip)=>{const c=d.clients.find(c=>c.id===r.client_id);return c?name(c):ref(r)};
 const model=(r:Trip)=>{const v=d.vehicles.find(v=>v.id===r.vehicle_id);return v?v.make+" "+v.model:"—"};
 const row=(r:Trip,caption:string,end:string)=><a className="u5-row" key={r.id} href={url("rentals/"+r.id)}><span><strong>{person(r)}</strong><small>{model(r)} · {caption}</small></span><bdi>{end}</bdi></a>;
 const empty=<p>{t("Rien à traiter pour le moment.","لا توجد مهام حالياً.")}</p>;
 const create=caps.rentals&&<a className="u5-main" href={url("rentals/new")}><Icon n="add"/>{label}</a>;
 const schedule=(date:string)=>events(date).map(e=>row(e.r,e.out?t("Départ","تسليم"):t("Retour","إرجاع"),clock(e.at)));
 const tasks=[["today",t("Aujourd’hui","اليوم"),list.length],["late",t("Retards","المتأخرات"),late.length],["sign",t("Signatures","التوقيعات"),pending.length]] as const;
 const taskRows=focus==="today"?schedule(today):(focus==="late"?late:pending).map(r=>row(r,ref(r),pretty(focus==="late"?r.ends_at:r.starts_at)));
 const dayTitle=(date:string)=>new Intl.DateTimeFormat(ar?"ar-MA":"fr-FR",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"}).format(new Date(date));
 const plan=<section className="u5-card"><div className="u5-line"><h2>{t("Planning","الجدول")}</h2><div className="u5-actions"><button aria-label={t("Semaine précédente","الأسبوع السابق")} onClick={()=>move(offset-7)}><Icon n={ar?"right":"left"}/></button><button aria-label={t("Semaine suivante","الأسبوع التالي")} onClick={()=>move(offset+7)}><Icon n={ar?"left":"right"}/></button></div></div>
 {Array.from({length:7},(_,i)=>shift(today,i+offset)).map(date=><details key={date} open={screen==="planning"&&date===today}><summary>{dayTitle(date)} · {events(date).length}</summary>{schedule(date).length?schedule(date):empty}</details>)}</section>;
 const finance=<section className="u5-card"><h2>{t("Reste à encaisser","المتبقي للتحصيل")} · <bdi>{mad(sum)}</bdi></h2><p>{t("Loyers hors caution","مبالغ الكراء دون الضمان")}</p>{unpaid.length?unpaid.map(r=>row(r,ref(r),mad(due(r)!))):empty}</section>;
 const home=<><div className="u5-line"><div><h1>{t("Aujourd’hui","اليوم")}</h1><p>{dayTitle(today)} · {t("Casablanca","الدار البيضاء")}</p></div>{create}</div>
 {!d.rentals.length?<section className="u5-card u5-guide"><h2>{t("Premiers pas","الخطوات الأولى")}</h2><p>{d.profile.name} · {t("Agence créée","تم إنشاء الوكالة")}</p>{caps.billing&&<p><a href={url("billing")}>{subscription==="active"?t("Abonnement actif","الاشتراك نشط"):subscription==="trialing"?t("Essai actif","الفترة التجريبية نشطة"):t("Vérifier mon essai","التحقق من الفترة التجريبية")}</a></p>}
 {!d.vehicles.length&&caps.vehicles&&<a href={url("vehicles/new")}>{t("Ajouter un véhicule","إضافة مركبة")}</a>}{!d.clients.length&&caps.clients&&<a href={url("clients/new")}>{t("Ajouter un client","إضافة عميل")}</a>}{!!d.clients.length&&!!d.vehicles.length&&<p>{t("Créez votre première location pour préparer le contrat.","أنشئ أول كراء لتحضير العقد.")}</p>}</section>:<>
 <div className="u5-stats">{[[t("Départs","التسليم"),out,"planning","date"],[t("Retours","الإرجاع"),list.length-out,"planning","back"],[t("Disponibles","المتاحة"),free.length,"available","car"],[t("À encaisser","المتبقي"),mad(sum),"finances","wallet"]].map(([l,n,p,i])=><a className="u5-card" key={l} href={url(String(p))}><span><Icon n={i as "car"}/>{l}</span><strong><bdi>{n}</bdi></strong></a>)}</div>
 <div className="u5-cols"><div><section className="u5-card"><div className="u5-actions">{tasks.map(([id,l,n])=><button key={id} aria-pressed={id===focus} onClick={()=>pick(id)}>{l} · {n}</button>)}</div>{taskRows.length?taskRows:empty}</section>
 <section className="u5-card"><h2>{t("Contrats récents","أحدث العقود")}</h2>{d.rentals.slice(0,4).map(r=>row(r,ref(r),pretty(r.starts_at)))}</section></div>
 <div><section className="u5-card"><div className="u5-line"><h2>{t("Parc automobile","الأسطول")}</h2><a href={url("vehicles")}>{t("Tout voir","عرض الكل")}</a></div><p>{free.length} {t(free.length===1?"disponible":"disponibles","متاحة")} · {active.length} {t("en location","قيد الكراء")}</p>{free.slice(0,3).map(v=><a className="u5-row" key={v.id} href={url("vehicles/"+v.id)}>{car(v)}</a>)}</section>{plan}</div></div></>}</>;
 const searchable=[...links.map(([p,l])=>[p,l]),...settings,...d.clients.map(c=>["clients/"+c.id,name(c)]),...d.vehicles.map(v=>["vehicles/"+v.id,car(v)]),...d.rentals.map(r=>["rentals/"+r.id,ref(r)+" · "+person(r)])];
 return <div className="sr-preview mp ex atlas-global ux5"><ShellFrame locale={locale} area="agency" navigation={<nav className="u5-nav">{links.map(([p,l,i])=><a key={p} title={l} aria-current={current===p?"page":undefined} href={url(p)}>{i}<span className="sidebar-copy">{l}</span></a>)}</nav>}
 account={<div className="u5-nav">{buttons.map((l,i)=> <button key={l} title={l} onClick={()=>show(drawer[i]!)}>{i===0?<Icon n="settings"/>:i===1?<Icon n="help"/>:<NavigationIcon index={2}/>}<span className="sidebar-copy">{l}</span></button>)}</div>}
 header={<><a className="u5-agency" href={url("select")}>{d.profile.name}</a><span className="u5-demo">{t("Démo locale","عرض محلي")}</span><button title={titles[3]} aria-label={titles[3]} onClick={()=>show("search")}><Icon n="search"/></button><button aria-label={titles[4]} onClick={()=>show("alerts")}><Icon n="bell"/></button><a href={location.pathname.replace("/"+locale+"/",ar?"/fr/":"/ar/")}>{ar?"FR":"العربية"}</a></>}>
 <div className="u5-body">{screen==="rental-create"&&caps.rentals?<Wizard {...{d,locale,t,url}}/>:screen==="dashboard"?home:screen==="planning"?plan:screen==="finances"?finance:screen==="available"?<section className="u5-card"><h1>{t("Disponibles maintenant","المركبات المتاحة الآن")}</h1>{free.map(v=><a className="u5-row" key={v.id} href={url("vehicles/"+v.id)}>{car(v)}</a>)}{!free.length&&empty}</section>:moduleBody}</div>
 {panel&&<Modal title={titles[[...drawer,"search","alerts"].indexOf(panel)]!} close={()=>show("")}>
 {panel==="search"&&<input data-search aria-label={titles[3]} placeholder={t("Client, véhicule, contrat…","عميل أو مركبة أو عقد…")} value={q} onChange={e=>search(e.target.value)}/>}
 {panel==="help"?<p>{t("Créez une location, puis ouvrez le brouillon pour vérifier le PDF avant de confirmer. Ctrl + K ouvre la recherche.","أنشئ كراء ثم افتح المسودة لمراجعة المستند قبل التأكيد. Ctrl + K للبحث.")}</p>:panel==="alerts"?<>{late.map(r=>row(r,t("Retour en retard","تأخر الإرجاع"),pretty(r.ends_at)))}{pending.map(r=>row(r,t("Signature","توقيع"),ref(r)))}{!late.length&&!pending.length&&empty}</>:<>{(panel==="settings"?settings:panel==="account"?[["account",t("Mon profil","ملفي")]]:searchable.filter(([,l])=>match(l!,q))).map(([p,l])=><a className="u5-row" key={p} href={url(p!)}>{l}</a>)}</>}
 </Modal>}</ShellFrame></div>
}

const cents=(v:string)=>/^\d{1,10}([.,]\d{1,2})?$/.test(v)?Number(BigInt(v.split(/[.,]/)[0]!)*100n+BigInt((v.split(/[.,]/)[1]??"").padEnd(2,"0"))):null;
function Wizard({d,locale,t,url}:{d:Data;locale:"fr"|"ar";t:Text;url:(s:string)=>string}){
 const [step,set]=useState(0),[clients,update]=useState(d.clients),[add,adding]=useState(false),[clientKey,setClientKey]=useState(()=>crypto.randomUUID());
 const [clientId,client]=useState(""),[second,driver]=useState(""),[vehicleId,vehicle]=useState("");
 const [find,query]=useState(""),[filter,search]=useState("");
 const first=shift(day(new Date().toISOString()),1);
 const [start,from]=useState(resolveWall(first+"T09:00")[0]??""),[end,to]=useState(resolveWall(shift(first,1)+"T09:00")[0]??"");
 const [pickup,place]=useState("Casablanca"),[back,returnTo]=useState("");
 const [rate,price]=useState(""),[deposit,hold]=useState("0"),[advance,pay]=useState("");
 const [error,warn]=useState(""),[saved,done]=useState(""),[locked,lock]=useState(false);
 const guard=useRef(false),heading=useRef<HTMLHeadingElement>(null);
 const steps=[t("Client","العميل"),t("Véhicule","المركبة"),t("Tarification","التسعير"),t("Confirmation","التأكيد")];
 const [all,showAll]=useState(false);
 const lastRental=(id:string)=>d.rentals.reduce((m,r)=>r.client_id===id&&r.starts_at>m?r.starts_at:m,"");
 const found=find?clients.filter(c=>match(name(c),find)):[...clients].sort((a,b)=>lastRental(b.id).localeCompare(lastRental(a.id))).slice(0,6);
 const person=clients.find(c=>c.id===clientId),other=clients.find(c=>c.id===second),auto=d.vehicles.find(v=>v.id===vehicleId);
 const period=Date.parse(start)<Date.parse(end);
 const available=(v:Data["vehicles"][number])=>period&&v.rentalStatus==="available"&&!blocked(d,v.id,start,end);
 const choices=d.vehicles.filter(v=>match(car(v),filter)).sort((a,b)=>Number(available(b))-Number(available(a)));
 const hidden=choices.filter(v=>!available(v)).length;
 const shown=choices.filter(v=>all||available(v)||v.id===vehicleId);
 const details={clientId,vehicleId,start,end,dailyRateMinor:cents(rate),depositMinor:cents(deposit)};
 const validation=validateRentalCreateInput(details),amount=validation.ok?validation.value:null,paid=cents(advance||"0");
 const invalid=[!person||second!==""&&(!other||second===clientId)?t("Choisissez deux personnes distinctes ou un conducteur unique.","اختر شخصين مختلفين أو سائقاً واحداً."):null,
 !period?t("Le retour doit suivre le départ.","يجب أن يأتي الإرجاع بعد التسليم."):!pickup.trim()?t("Indiquez le lieu de départ.","أدخل مكان التسليم."):!auto||!available(auto)?t("Choisissez un véhicule disponible pour cette période.","اختر مركبة متاحة لهذه الفترة."):null,
 !amount||!details.dailyRateMinor?t("Vérifiez le tarif journalier et la caution.","تحقق من السعر والضمان."):paid===null||BigInt(paid)>amount.rentalTotalMinor?t("L’avance doit être comprise entre zéro et le loyer.","يجب ألا يتجاوز التسبيق مبلغ الكراء."):null];
 const tpl=d.templates.find(x=>x.isDefault&&!x.archived);
 function go(i:number){warn("");set(i);requestAnimationFrame(()=>{heading.current?.focus();window.scrollTo(0,0)})}
 async function next(){
  if(guard.current)return;
  if(step<3){const reason=invalid[step];if(reason){warn(reason);return}go(step+1);return}
  if(invalid.some(Boolean))return go(invalid.findIndex(Boolean));
  guard.current=true;lock(true);
  try{
   const r=await sendOperation<{id:string;version:number}>(locale,"rental-create",{requestId:crypto.randomUUID(),details,locations:{pickup:pickup.trim(),returnLocation:back.trim()||pickup.trim()}});
   if(!r?.id)throw Error();

   if(second)await sendRental(locale,{action:"driver",version:r.version,id:r.id,clientId:second,requestId:crypto.randomUUID()});
   done(r.id);
  }catch{warn(t("Vérifiez la fiche dans Locations avant toute autre action.","تحقق من الملف في قائمة الكراء قبل المتابعة."))}
 }
 function closeClient(){
  const fresh:Data=JSON.parse(sessionStorage.getItem(sessionStorage.getItem("ux5.mode")==="starter"?"ux5.starter":"contratpro.review.atlas.v2")!);
  const created=fresh.clients.find(c=>!clients.some(old=>old.id===c.id));
  if(created){update([created,...clients]);client(created.id);query(name(created))}
  setClientKey(crypto.randomUUID());adding(false)
 }
 const edit=(i:number)=><button className="u5-edit" disabled={locked} title={t("Modifier","تعديل")} aria-label={t("Modifier","تعديل")+" "+steps[i]} onClick={()=>go(i)}><Icon n="pen"/></button>;
 const totals=amount&&<div className="u5-totals"><span>{t("Loyer","الكراء")} · {amount.billableDays} × {mad(amount.dailyRateMinor)}<bdi>{mad(amount.rentalTotalMinor)}</bdi></span>
 <strong>{t("Solde prévu","المتبقي المتوقع")}<bdi>{paid!==null&&amount.rentalTotalMinor>=BigInt(paid)?mad(amount.rentalTotalMinor-BigInt(paid)):"—"}</bdi></strong>
 <span>{t("Caution distincte","ضمان منفصل")}<bdi>{mad(amount.depositMinor)}</bdi></span></div>;
 if(saved)return <section className="u5-card"><h1>{t("Brouillon enregistré","حُفظت المسودة")}</h1><p>{error||t("Vérifiez l’aperçu avant de confirmer. Aucun paiement enregistré.","راجع المعاينة قبل التأكيد. لم يُسجّل أي دفع.")}</p><a className="u5-main" href={url("rentals/"+saved)}>{t("Ouvrir le brouillon","فتح المسودة")}</a></section>;
 return <div className="u5-wizard"><h1>{t("Nouvelle location","كراء جديد")}</h1>
 <ol>{steps.map((s,i)=><li key={s} aria-current={i===step?"step":undefined}><b>{i+1}</b>{s}</li>)}</ol>
 <section className="u5-card"><h2 ref={heading} tabIndex={-1}>{[t("Qui loue le véhicule ?","من سيكتري المركبة؟"),t("Quand et avec quel véhicule ?","متى وبأي مركبة؟"),t("Quel est le tarif ?","ما هو السعر؟"),t("Vérifiez la location","مراجعة الكراء")][step]}</h2>
 {step===0&&<>
 <div className="u5-line"><label>{t("Client principal","العميل الرئيسي")}<input type="search" value={find} placeholder={t("Rechercher par nom…","البحث بالاسم…")} onChange={e=>{query(e.target.value);client("")}}/></label>
 <button onClick={()=>adding(true)}>+ {t("Nouveau client","عميل جديد")}</button></div>
 {!find&&clients.length>found.length&&<p>{t("Derniers clients. Tapez un nom pour chercher les autres.","آخر العملاء. اكتب اسماً للبحث عن الآخرين.")}</p>}
 <div className="u5-options">{found.map(c=><button key={c.id} aria-pressed={c.id===clientId} disabled={second===c.id} onClick={()=>{client(c.id);warn("")}}>{name(c)}</button>)}{!found.length&&<p>{t("Aucun client trouvé.","لا يوجد عميل.")}</p>}</div>
 {person&&<p>{t("Client sélectionné","العميل المختار")} · {name(person)}</p>}
 <details open={!!second||undefined}><summary>{t("Conducteur secondaire","سائق إضافي")}</summary><label>{t("Deuxième conducteur","السائق الثاني")}<select value={second} onChange={e=>driver(e.target.value)}><option value="">{t("Aucun","لا أحد")}</option>{clients.filter(c=>c.id!==clientId).map(c=><option key={c.id} value={c.id}>{name(c)}</option>)}</select></label></details>
 {add&&<Modal title={t("Nouveau client","عميل جديد")} close={closeClient}><div onClickCapture={e=>{if((e.target as HTMLElement).closest("a")){e.preventDefault();closeClient()}}}><ClientForm locale={locale} requestId={clientKey} permissions={{read:true,create:true,update:true,archive:true}}/></div></Modal>}</>}
 {step===1&&<>
 <div className="u5-pair"><LocalTime initial={start} label={t("Départ","التسليم")} locale={locale} change={from}/><LocalTime initial={end} label={t("Retour","الإرجاع")} locale={locale} change={to}/></div>
 <p>{t("Heure de Casablanca","توقيت الدار البيضاء")}</p>
 <details><summary>{t("Modifier les lieux","تعديل الأماكن")}</summary><div className="u5-pair"><label>{t("Départ","التسليم")}<input maxLength={400} value={pickup} onChange={e=>place(e.target.value)}/></label><label>{t("Retour","الإرجاع")}<input value={back} maxLength={400} placeholder={pickup} onChange={e=>returnTo(e.target.value)}/></label></div></details>
 <label>{t("Véhicule","المركبة")}<input type="search" value={filter} placeholder={t("Modèle ou immatriculation","الطراز أو رقم اللوحة")} onChange={e=>search(e.target.value)}/></label>
 {!d.vehicles.length&&<a href={url("vehicles/new")}>{t("Ajouter le premier véhicule","إضافة أول مركبة")}</a>}<p aria-live="polite">{period?choices.filter(available).length+" "+t(choices.filter(available).length===1?"disponible sur ce créneau":"disponibles sur ce créneau","متاحة لهذه الفترة"):invalid[1]}</p>
 <div className="u5-options">{shown.map(v=><button key={v.id} disabled={!available(v)} aria-pressed={vehicleId===v.id} onClick={()=>{vehicle(v.id);warn("");if(vehicleId!==v.id){const last=d.rentals.find(r=>r.vehicle_id===v.id) as (Trip&{daily_rate_minor?:string})|undefined;price(last?.daily_rate_minor?String(Number(last.daily_rate_minor)/100):"")}}}>{car(v)}{!available(v)&&<small>{v.rentalStatus==="maintenance"?t("Maintenance","صيانة"):v.rentalStatus==="rented"?t("En location","قيد الكراء"):period?t("Déjà réservé","محجوز"):"—"}</small>}</button>)}</div>
 {hidden>0&&<button type="button" aria-pressed={all} onClick={()=>showAll(!all)}>{all?t("Masquer les indisponibles","إخفاء غير المتاحة"):t("Voir les indisponibles","عرض غير المتاحة")+" ("+hidden+")"}</button>}
 {auto&&<p>{car(auto)} · {available(auto)?t("Disponible","متاحة"):invalid[1]}</p>}</>}
 {step===2&&<><div className="u5-pair">{([[t("Tarif journalier","سعر اليوم"),rate,price],[t("Caution","الضمان"),deposit,hold],[t("Avance prévue","التسبيق المتوقع"),advance,pay]] as const).map(([l,v,f])=><label key={l}>{l} · MAD<input inputMode="decimal" dir="ltr" value={v} placeholder="0" onChange={e=>f(e.target.value)}/></label>)}</div><details><summary>ⓘ {t("Comment est calculé le prix ?","كيف يُحسب السعر؟")}</summary><p>{t("Chaque 24 h commencée compte pour un jour. Vérifiez le dernier tarif utilisé. L’avance s’enregistre séparément.","كل 24 ساعة بدأت تُحتسب يوماً. راجع آخر سعر. يُسجّل التسبيق بشكل مستقل.")}</p></details>{totals}</>}
 {step===3&&person&&auto&&<>
 <div className="u5-row"><strong>{name(person)}{other&&" + "+name(other)}</strong>{edit(0)}</div>
 <div className="u5-row"><span>{car(auto)}<small><bdi>{pretty(start)} — {pretty(end)}</bdi> · {pickup} / {back||pickup}</small></span>{edit(1)}</div>
 <div className="u5-row">{t("Avance prévue","التسبيق المتوقع")} · {mad(BigInt(paid??0))}{edit(2)}</div>{totals}
 <p>{t("Modèle par défaut","النموذج الافتراضي")} · {tpl?tpl.name+" · v"+tpl.versions[0]?.revision:t("À choisir dans le brouillon","اختره في المسودة")}</p>
 <p>{t("Étape suivante : ouvrir le brouillon, vérifier le PDF, puis confirmer le contrat. Aucun encaissement automatique.","الخطوة التالية: فتح المسودة ومراجعة المستند ثم تأكيد العقد. لا يتم تحصيل أي مبلغ تلقائياً.")}</p></>}
 <footer>{error&&<p role="alert">{error}</p>}{step>0?<button disabled={locked} onClick={()=>go(step-1)}>{t("Retour","رجوع")}</button>:<a href={url("rentals")}>{t("Annuler","إلغاء")}</a>}<button className="u5-main" disabled={locked} onClick={next}>{step===3?t("Enregistrer le brouillon","حفظ المسودة"):t("Continuer","متابعة")}</button></footer>
 </section></div>
}