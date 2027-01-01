"use client";
import type {BoardRow} from "./board-labels";
import {ActionIcon} from "../signing/action-icon";
import compact from "../signing/signed.module.css";
import board from "./delivery-board.module.css";
import downloadStyles from "./download.module.css";
import {rentalDateTime as displayInstant} from "../i18n/presentation";
import {manualAvailable,matchingManual} from "./manual-access";
import {pdfDownload} from "../documents/response";
import Link from "next/link";
import { useEffect,useRef,useState } from "react";
import type { Locale } from "../i18n/locales";
import type { Channel,DeliveryJob } from "./model";
import { deliveryCopy } from "./copy";
import styles from "../signing/workspace.module.css";
import { sendDelivery } from "./client";
export { sendDelivery } from "./client";
import { ReminderSettings,UncertainRecovery } from "./recovery-workspace";
/** Read inside click handlers only, never while rendering. */
const currentTime=()=>Date.now();
function useAction(locale:Locale){const c=deliveryCopy(locale),[busy,setBusy]=useState(false),[error,setError]=useState("");const flight=useRef(false),ids=useRef(new Map<string,string>());
  const request=(input:object)=>{const k=JSON.stringify(input);if(!ids.current.has(k))ids.current.set(k,crypto.randomUUID());return {...input,requestId:ids.current.get(k)!};};
  const run=async(work:()=>Promise<void>)=>{if(flight.current)return;flight.current=true;setBusy(true);setError("");try{await work();}catch(e){const code=e instanceof Error?e.message:"unavailable";setError(c.errors[code as keyof typeof c.errors]??c.errors.unavailable);}finally{flight.current=false;setBusy(false);}};return {busy,run,request,feedback:<p role="status" aria-live="polite">{busy?c.loading:error}</p>};}
type History={jobs:DeliveryJob[];events:{id:string;state:string}[];downloads:{id:string;expiresAt:string;revoked:boolean}[];recoveries?:{jobId:string;reference:string;disposition:string;at:string}[]};
type Manual={job:DeliveryJob;message:string;link:string|null;code:string|null;whatsappUrl:string|null};
export function DeliveryPanel(props:{locale:Locale;sessionId:string}){
  return <SessionDelivery key={props.locale+":"+props.sessionId} {...props}/>;
}
function SessionDelivery({locale,sessionId}:{locale:Locale;sessionId:string}){const c=deliveryCopy(locale),op=useAction(locale),[value,setValue]=useState<History|null>(null),[context,setContext]=useState<{state:string;clientEmail:string;clientPhone:string;hasFinal:boolean;invitationExpiresAt?:string|null;a3Enabled?:boolean}|null>(null),[material,setMaterial]=useState<Manual|null>(null),[linkChannel,setLinkChannel]=useState<Channel>("email"),[codeChannel,setCodeChannel]=useState<Channel>("manual-whatsapp"),[loadError,setLoadError]=useState("");
  const ar=locale==="ar";
  const [notice,setNotice]=useState("");
  const panel=useRef<HTMLElement>(null);
  const finalPolicy=ar?"شارك رابط تحميل النسخة الموقعة مع العميل فقط. فتح واتساب لا يرسل الرسالة تلقائيًا.":"Partagez le lien du PDF signé uniquement avec le client. Ouvrir WhatsApp n’envoie pas le message.";
  const policy=context?.hasFinal?finalPolicy:c.policy;
  useEffect(()=>{
    if(material&&panel.current&&!panel.current.closest("[hidden]")){
      panel.current.focus({preventScroll:true});
      panel.current.scrollIntoView?.({block:"nearest"});
    }
  },[material]);
  const [now,setNow]=useState(()=>Date.now());
  const refresh=async()=>{try{const [h,ctx]=await Promise.all([sendDelivery(locale,"list",{sessionId}),sendDelivery(locale,"context",{sessionId})]);setValue(h as History);setContext(ctx as typeof context);setLoadError("");}
    catch(error){setMaterial(null);setContext(null);setValue(null);setLoadError("unavailable");throw error;}
  };
  useEffect(()=>{let live=true;Promise.all([sendDelivery(locale,"list",{sessionId}),sendDelivery(locale,"context",{sessionId})]).then(([h,ctx])=>{if(live){setValue(h as History);setContext(ctx as typeof context);setLoadError("");}}).catch(e=>{if(live)setLoadError(e instanceof Error?e.message:"unavailable");});return()=>{live=false;};},[locale,sessionId]);
  const listed=material?value?.jobs.find(j=>j.id===material.job.id):undefined;
  const validAt=(time:number)=>!!material&&!loadError&&matchingManual(material.job,listed,sessionId,context,time);
  const visible=validAt(now);
  useEffect(()=>{
    if(!value)return;
    const deadlines=value.jobs.filter(j=>j.channel!=="email").map(j=>Date.parse(j.expiresAt));
    for(const job of value.jobs){
      if(job.purpose==="reminder"&&job.channel!=="email")deadlines.push(Date.parse(job.notBefore));
    }
    if(material)deadlines.push(Date.parse(material.job.expiresAt));
    if(context?.invitationExpiresAt)deadlines.push(Date.parse(context.invitationExpiresAt));
    let timer:number|undefined;
    const check=()=>{
      window.clearTimeout(timer);
      const time=Date.now();
      setNow(time);
      if(material&&!matchingManual(material.job,listed,sessionId,context,time))setMaterial(null);
      const next=deadlines.reduce((min,x)=>x>time?Math.min(min,x):min,Infinity);
      if(Number.isFinite(next))timer=window.setTimeout(check,Math.min(2147483647,next-time+1));
    };
    check();
    window.addEventListener("focus",check);
    document.addEventListener("visibilitychange",check);
    return()=>{window.clearTimeout(timer);window.removeEventListener("focus",check);document.removeEventListener("visibilitychange",check);};
  },[value,material,listed,sessionId,context]);
  const prepare=async(job:DeliveryJob)=>{
    setNotice("");
    setMaterial(null);
    if(!manualAvailable(job,sessionId,context,currentTime()))throw Error("expired");
    const result=await sendDelivery(locale,"material",{jobId:job.id}) as Manual;
    if(!result?.job||!matchingManual(result.job,job,sessionId,context,currentTime()))throw Error("unavailable");
    setMaterial(result);
  };
  const requireCurrent=()=>{if(!validAt(Date.now())){setMaterial(null);throw Error("expired");}};
  const observe=async(action:string)=>{if(material)await sendDelivery(locale,"manual",{jobId:material.job.id,observed:action});await refresh();};
  const verification=material?.job.purpose==="verification-code"&&material.code&&/^[0-9]{8}$/.test(material.code)?material.code:null;
  const copy=async(kind:"code"|"link"|"message")=>{
    setNotice("");
    requireCurrent();
    if(!material)return;
    const text=kind==="code"?verification:kind==="link"?material.link:material.message;
    if(!text)throw Error("invalid");
    try{await navigator.clipboard.writeText(text);}
    catch{
      setNotice(ar?"تعذّر النسخ. حدّد النص وانسخه يدويًا.":"Copie impossible. Sélectionnez le texte et copiez-le manuellement.");
      return;
    }
    requireCurrent();
    setNotice(kind==="code"?(ar?"تم نسخ الرمز":"Code copié"):kind==="link"?(ar?"تم نسخ الرابط":"Lien copié"):(ar?"تم نسخ الرسالة":"Message copié"));
    // A code-only copy is neither a message copy nor an assertion of delivery.
    if(kind!=="code")await observe(kind==="link"?"copied-link":"copied-message");
  };
  const current=value?.jobs.filter(j=>j.state!=="cancelled")??[];
  const cancelled=value?.jobs.filter(j=>j.state==="cancelled")??[];
  const revoked=value?.downloads.filter(d=>d.revoked)??[];
  const foldForm=context?.hasFinal&&current.some(j=>j.purpose==="final-document"&&!j.obsolete&&Date.parse(j.expiresAt)>now&&["queued","processing","accepted","delivered"].includes(j.state));
  const controls=context&&(<fieldset disabled={op.busy}><legend>{context.hasFinal?(ar?"إرسال العقد الموقّع":"Envoi du PDF signé"):c.title}</legend><p><bdi>{context.clientEmail}</bdi> · <bdi>{context.clientPhone}</bdi></p>
      <label>{c.linkChannel}<select value={linkChannel} onChange={e=>{const v=e.target.value as Channel;setLinkChannel(v);if(v==="manual-whatsapp")setCodeChannel("manual-out-of-band");}}><option value="email">{c.email}</option><option value="manual-whatsapp">{c.whatsapp}</option></select></label>
      {context.state==="awaiting_client"&&<><label>{c.codeChannel}<select value={codeChannel} onChange={e=>setCodeChannel(e.target.value as Channel)}><option value="manual-whatsapp" disabled={linkChannel==="manual-whatsapp"}>{c.whatsapp}</option><option value="manual-out-of-band">{c.separate}</option></select></label>
        {(["invitation","reminder"] as const).map(action=><button key={action} onClick={()=>void op.run(async()=>{await sendDelivery(locale,action,op.request({sessionId,linkChannel,codeChannel,action}));await refresh();})}>{action==="reminder"&&context.a3Enabled?(locale==="ar"?"طلب تذكير وفق السياسة":"Demander un rappel selon la politique"):c[action]}</button>)}</>}
      {context.hasFinal&&<button onClick={()=>void op.run(async()=>{await sendDelivery(locale,"final",op.request({sessionId,channel:linkChannel}));await refresh();})}>{c.final}</button>}
      {context.hasFinal&&context.a3Enabled&&<button onClick={()=>void op.run(async()=>{await sendDelivery(locale,"recover-final-event",{sessionId});await refresh();})}>{locale==="ar"?"إعادة تجهيز إشعار المستند النهائي":"Reprendre la préparation de livraison finale"}</button>}
    </fieldset>);
  const renderJobs=(jobs:DeliveryJob[])=>jobs.length>0?(<ul className={compact.jobs}>{jobs.map(j=><li key={j.id}><div className={compact.line}><span><b>{c.purpose[j.purpose]}</b> · {j.channel==="email"||j.state==="cancelled"||j.state==="failed"||j.state==="uncertain"?c.states[j.state]:Date.parse(j.expiresAt)<=now?(ar?"منتهي الصلاحية":"Expiré"):c.manual[j.manualStatus]}</span><span>{j.channel==="email"?c.email:j.channel==="manual-whatsapp"?c.whatsapp:c.separate}</span></div><p className={compact.date}><ActionIcon name="clock"/>{c.expires}: <bdi>{displayInstant(locale,j.expiresAt)}</bdi></p>{j.obsolete&&<p>{c.obsolete}</p>}{j.state==="uncertain"&&<p>{c.uncertain}</p>}
      {j.purpose==="reminder"&&j.channel!=="email"&&!j.obsolete&&j.state!=="cancelled"&&
        context?.state==="awaiting_client"&&Date.parse(j.expiresAt)>now&&
        (context.invitationExpiresAt===undefined||Date.parse(context.invitationExpiresAt??"")>now)&&
        (!Number.isFinite(Date.parse(j.notBefore))||Date.parse(j.notBefore)>=Math.min(Date.parse(j.expiresAt),context.invitationExpiresAt?Date.parse(context.invitationExpiresAt):Infinity)
          ?<p>{ar?"لا يوجد موعد صالح لهذا التذكير. تحقّق من الدعوة.":"Aucun horaire valide pour ce rappel. Vérifiez l’invitation."}</p>
          :Date.parse(j.notBefore)>now&&<p>{ar?"يمكن مشاركة التذكير يدويًا ابتداءً من":"Partage manuel disponible à partir du"} <bdi>{displayInstant(locale,j.notBefore)}</bdi></p>)}
      {manualAvailable(j,sessionId,context,now)&&<button data-action="share" data-emphasis="true" className={styles.primary} disabled={op.busy} onClick={()=>void op.run(()=>prepare(j))}><ActionIcon name="share"/>{c.prepare}</button>}
      {j.errorCode&&<p>{locale==="ar"?"تعذر الإرسال أو تأكيد نتيجته. راجع الحالة قبل المحاولة.":"Échec d’envoi ou résultat non confirmé. Vérifiez la disposition avant toute reprise."}</p>}
      {context?.a3Enabled&&j.state==="uncertain"&&<UncertainRecovery locale={locale} jobId={j.id} refresh={refresh}/>}
      {context?.a3Enabled&&j.providerId&&["uncertain","accepted"].includes(j.state)&&<button type="button" disabled={op.busy} onClick={()=>void op.run(async()=>{await sendDelivery(locale,"reconcile",{jobId:j.id});await refresh();})}>{locale==="ar"?"التحقق من الحالة لدى المزود":"Vérifier l’état auprès du fournisseur"}</button>}
      {value?.recoveries?.filter(r=>r.jobId===j.id).map((r,i)=><p key={i}>{locale==="ar"?"مراجعة بشرية غير مؤكدة":"Revue manuelle, livraison non confirmée"} · <bdi>{r.reference}</bdi> · <bdi>{r.at}</bdi></p>)}
      {j.retryable&&j.state==="failed"&&<button disabled={op.busy} onClick={()=>void op.run(async()=>{await sendDelivery(locale,"retry",{jobId:j.id});await refresh();})}>{c.retry}</button>}
      {["queued","failed","processing"].includes(j.state)&&<button className={compact.danger} disabled={op.busy} onClick={()=>void op.run(async()=>{await sendDelivery(locale,"cancel",{jobId:j.id});setMaterial(null);await refresh();})}><ActionIcon name="stop"/>{c.cancel}</button>}
    </li>)}</ul>):null;
  const renderAccess=(downloads:History["downloads"])=>(<>{downloads.map(d=><p className={compact.line} key={d.id}><span>{d.revoked?(ar?"تاريخ الانتهاء الأصلي":"Échéance initiale"):ar?"الوصول إلى الملف حتى":"Accès PDF jusqu’au"} <bdi>{displayInstant(locale,d.expiresAt)}</bdi></span>  {d.revoked?c.obsolete:<button className={compact.danger} disabled={op.busy} onClick={()=>void op.run(async()=>{await sendDelivery(locale,"revoke",{sessionId,grantId:d.id});setMaterial(null);await refresh();})}><ActionIcon name="lock"/>{c.revoke}</button>}</p>)}</>);
  return <section className={styles.root+" "+compact.delivery} dir={ar?"rtl":"ltr"}>
    <div className={compact.bar}><h3>{c.title}</h3><button disabled={op.busy} onClick={()=>void op.run(refresh)}><ActionIcon name="refresh"/>{c.refresh}</button></div>
    {op.feedback}
    {context?.a3Enabled&&<ReminderSettings locale={locale} sessionId={sessionId}/>}
    <p className={compact.policy}>{policy}</p>{!foldForm&&controls}
    {loadError?<p role="alert">{c.errors[loadError as keyof typeof c.errors]??c.errors.unavailable}</p>:!value?<p role="status">{c.loading}</p>:<>{!value.jobs.length&&<p>{c.empty}</p>}
      {renderJobs(current)}
      {foldForm&&<><details><summary>{ar?"إعداد إرسال جديد":"Préparer un nouvel envoi"}</summary>{controls}</details></>}
      {value.events.map(e=><p className={compact.event} key={e.id}>{e.state==="materialized"?c.materialized:e.state==="failed"?c.eventFailed:c.pending}</p>)}

      {renderAccess(value.downloads.filter(d=>!d.revoked))}
      {(cancelled.length>0||revoked.length>0)&&<details className={compact.history}>
        <summary>{ar?"السجل":"Historique"} · {ar?"عمليات ملغاة":"Envois annulés"} ({cancelled.length}) · {ar?"روابط ملغاة":"Accès révoqués"} ({revoked.length})</summary>
        {renderJobs(cancelled)}
        {renderAccess(revoked)}
      </details>}
    </>}
    {material&&visible&&<section ref={panel} tabIndex={-1} aria-label={c.purpose[material.job.purpose]} style={{display:"grid",gap:"0.75rem",minWidth:0}}>
      <h4 style={{margin:0}}>{c.purpose[material.job.purpose]}</h4>
      {verification&&<div style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:"0.75rem"}}>
        <strong dir="ltr" style={{fontSize:"1.5rem",fontVariantNumeric:"tabular-nums",letterSpacing:"0.12em",userSelect:"all"}}>{verification}</strong>
        <button type="button" data-emphasis="true" className={styles.primary} disabled={op.busy} onClick={()=>void op.run(()=>copy("code"))}>{ar?"نسخ الرمز":"Copier le code"}</button>
      </div>}
      <label>{ar?"نص الرسالة":"Texte du message"}<textarea dir="auto" rows={6} style={{minHeight:"9rem",resize:"vertical",boxSizing:"border-box"}} readOnly value={material.message}/></label>
      <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"0.5rem"}}>
        {material.link&&<button type="button" data-emphasis="true" className={styles.primary} disabled={op.busy} onClick={()=>void op.run(()=>copy("link"))}>{c.copyLink}</button>}
        <button type="button" disabled={op.busy} onClick={()=>void op.run(()=>copy("message"))}>{c.copyMessage}</button>
      {material.whatsappUrl&&<a href={material.whatsappUrl} target="_blank" rel="noopener noreferrer" onClick={e=>{
        if(op.busy||!validAt(Date.now())){e.preventDefault();if(!op.busy)setMaterial(null);return;}
        void op.run(()=>observe("whatsapp-open-requested"));
      }}>{c.open}</a>}
      </div>
      <div role="status" aria-live="polite">{notice}</div>
      <button disabled={op.busy} onClick={()=>void op.run(async()=>{requireCurrent();await observe("reported-sent");})}>{c.reported}</button><p>{policy}</p></section>}
  </section>;
}
export function DeliveryDashboard({locale}:{locale:Locale}){const c=deliveryCopy(locale),[page,setPage]=useState(1),[filter,setFilter]=useState("all"),[value,setValue]=useState<{items:BoardRow[];total:number}|null>(null),[selected,setSelected]=useState(""),[loadError,setLoadError]=useState(false);
  const [refreshCount,refresh]=useState(0);
  const [query,setQuery]=useState("");
  const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0640]/g,"").toLowerCase().trim().replace(/\s+/g," ");
  const term=normalize(query);
  const rows=(value?.items??[]).filter(j=>!term||normalize([j.contractNumber,j.customerName].join(" ")).includes(term));
  function clearPage(){setSelected("");setLoadError(false);setValue(null);}
  useEffect(()=>{let live=true;sendDelivery(locale,"dashboard",{page,filter}).then(v=>{if(live){const result=v as NonNullable<typeof value>;if(!result||!Array.isArray(result.items)||!Number.isSafeInteger(result.total)||result.total<result.items.length||result.items.some(j=>!j||!j.id||typeof j.purpose!=="string"))throw Error("unavailable");setValue(result);setLoadError(false);}}).catch(()=>{if(live)setLoadError(true);});return()=>{live=false;};},[locale,page,filter,refreshCount]);
  const ar=locale==="ar";
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{
    if(!value)return;
    let timer:number|undefined;
    const check=()=>{
      window.clearTimeout(timer);
      const time=Date.now();
      setNow(time);
      const next=value.items.flatMap(j=>[Date.parse(j.notBefore),Date.parse(j.expiresAt)])
        .reduce((min,t)=>t>time?Math.min(min,t):min,Infinity);
      if(Number.isFinite(next))timer=window.setTimeout(check,Math.min(2147483647,next-time+1));
    };
    check();
    window.addEventListener("focus",check);
    return()=>{window.removeEventListener("focus",check);window.clearTimeout(timer);};
  },[value]);
  return <div className={board.root} dir={ar?"rtl":"ltr"}>
    <div className={board.tools}>
      <label>{ar?"بحث في هذه الصفحة":"Rechercher sur cette page"}
        <input type="search" dir="auto" placeholder={ar?"رقم العقد أو اسم الزبون":"N° de contrat ou nom du client"}
          value={query} onChange={e=>{setSelected("");setQuery(e.target.value);}}/>
      </label>
      <label>{ar?"تصفية حسب الحالة":"Filtrer par état"}<select value={filter} onChange={e=>{clearPage();setFilter(e.target.value);setPage(1);}}>
        <option value="all">{c.all}</option>
        {Object.entries(c.states).map(([key,text])=><option key={key} value={key}>{text}</option>)}
      </select></label>
      <button type="button" onClick={()=>{clearPage();refresh(n=>n+1);}}>{c.refresh}</button>
    </div>
    {loadError?<p role="alert">{c.errors.unavailable}</p>:!value?<p role="status">{c.loading}</p>:<>
      <div className={board.summary} role="status">
        <strong>{ar?"عدد النتائج":"Résultats"} · {term?rows.length:value.total}{term&&(ar?" في هذه الصفحة":" sur cette page")}</strong>
        <span>{ar?"نسخ الرابط لا يؤكد استلامه.":"La copie d’un lien ne confirme pas sa réception."}</span>
      </div>
      {!rows.length?<p>{term?(ar?"لا توجد نتيجة في هذه الصفحة.":"Aucun résultat sur cette page."):c.empty}</p>:<ul className={board.list}>
        {rows.map(j=>{
          const manual=j.channel!=="email";
          const state=(["cancelled","failed","bounced","uncertain","processing","delivered","accepted"] as string[]).includes(j.state)||!manual
            ?c.states[j.state]:c.manual[j.manualStatus]??c.states[j.state];
          const scheduled=j.purpose==="reminder"&&j.state==="queued"&&!j.obsolete&&Date.parse(j.notBefore)>now&&Date.parse(j.notBefore)<Date.parse(j.expiresAt);
          const expired=Date.parse(j.expiresAt)<=now;
          const blocked=j.state==="cancelled"||j.obsolete||expired;
          const hint=blocked||scheduled||j.state!=="queued"||!manual?null:
            j.manualStatus==="not-shared"?(ar?"افتح التفاصيل لتحضير المشاركة.":"Ouvrez les détails pour préparer le partage."):
            j.manualStatus==="reported-sent"?null:(ar?"تحقق من الإرسال قبل التصريح به.":"Vérifiez l’envoi avant de le déclarer.");
          const channel=j.channel==="email"?c.email:j.channel==="manual-whatsapp"?c.whatsapp:c.separate;
          const tone=j.state==="cancelled"||j.obsolete||expired?board.inactive:
            ["failed","bounced","uncertain"].includes(j.state)?board.warning:board.normal;
          const open=selected===j.id;
          const ref=j.rentalId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(j.rentalId)?j.rentalId:null;
          return <li key={j.id}>
            <div className={board.row}>
              <div className={board.info}>
                <strong>{c.purpose[j.purpose]??(ar?"دعوة الفريق":"Invitation équipe")}</strong>
                {(j.contractNumber||j.customerName)&&<span className={board.who}>
                  <bdi dir="ltr">{j.contractNumber}</bdi>{j.contractNumber&&j.customerName?" · ":""}<bdi>{j.customerName}</bdi>
                </span>}
                <span>{channel}</span>
                {scheduled&&<span>{ar?"موعد التذكير":"Rappel prévu"} · <bdi>{displayInstant(locale,j.notBefore)}</bdi></span>}
                {j.state!=="cancelled"&&j.obsolete?<span>{c.obsolete}</span>:
                  j.state!=="cancelled"&&Number.isFinite(Date.parse(j.expiresAt))&&<span>{expired?(ar?"انتهت الصلاحية":"Expiré le"):c.expires} · <bdi>{displayInstant(locale,j.expiresAt)}</bdi></span>}
                {hint&&j.sessionId&&<span className={board.hint}>{hint}</span>}
              </div>
              <span className={tone}>{manual&&j.state==="queued"&&expired?(ar?"منتهي الصلاحية":"Expiré"):
                manual&&j.state==="queued"&&j.obsolete?(ar?"غير متاح":"Indisponible"):scheduled?(ar?"مجدول":"Programmé"):state}</span>
              <div className={board.actions}>
                {j.rentalId&&<Link href={`/${locale}/app/rentals/${j.rentalId}#documents`} prefetch={false}>{ar?"فتح العقد":"Voir le contrat"}{ref&&<> · <bdi>{ref}</bdi></>}</Link>}
                {j.sessionId&&<button type="button" aria-expanded={open} onClick={()=>setSelected(open?"":j.id)}>
                  {open?(ar?"إغلاق التفاصيل":"Fermer"):(ar?"التفاصيل":"Détails")}
                </button>}
              </div>
            </div>
            {open&&j.sessionId&&<DeliveryPanel key={j.sessionId} locale={locale} sessionId={j.sessionId}/>}
          </li>;
        })}
      </ul>}
      {(value.total>20||page>1)&&<div className={board.pages}>
        <button type="button" disabled={page===1} onClick={()=>{clearPage();setPage(page-1);}}>{c.previous}</button>
        <span>{ar?"الصفحة":"Page"} {page}</span>
        <button type="button" disabled={page*20>=value.total} onClick={()=>{clearPage();setPage(page+1);}}>{c.next}</button>
      </div>}
    </>}
  </div>;
}
export function FinalContractAccess({locale}:{locale:Locale}){
  const [grant,setGrant]=useState({token:"",sequence:0});
  useEffect(()=>{
    function read(){
      const values=new URLSearchParams(window.location.hash.slice(1)).getAll("access");
      window.history.replaceState(null,"",window.location.pathname);
      const token=values.length===1&&/^[a-f0-9]{64}$/.test(values[0]??"")?values[0]!:"";
      setGrant(previous=>({token,sequence:previous.sequence+1}));
    }
    if(window.location.hash)read();
    window.addEventListener("hashchange",read);
    return()=>window.removeEventListener("hashchange",read);
  },[]);
  // Each grant owns its request and PDF URL, including late responses.
  return <FinalDownload key={grant.sequence} locale={locale} token={grant.token}/>;
}
function FinalDownload({locale,token}:{locale:Locale;token:string}){
  const ar=locale==="ar", ui=downloadStyles;
  const [phase,setPhase]=useState<"idle"|"busy"|"ready"|"invalid"|"limited"|"error">("idle");
  const [file,setFile]=useState<Blob|null>(null);
  const anchor=useRef<HTMLAnchorElement>(null);
  const flight=useRef<AbortController|null>(null);
  useEffect(()=>()=>{flight.current?.abort();},[]);
  useEffect(()=>{
    if(!file||!anchor.current)return;
    const url=URL.createObjectURL(file);
    anchor.current.href=url;
    // A manual fallback remains available if the browser suppresses the click.
    try{anchor.current.click();}catch{/* The same link remains usable. */}
    return()=>URL.revokeObjectURL(url);
  },[file]);
  async function download(){
    if(!token||flight.current||file||window.location.hash)return;
    const controller=new AbortController();
    flight.current=controller;
    setPhase("busy");
    try{
      const response=await fetch(`/${locale}/contract/action`,{
        method:"POST",redirect:"error",credentials:"omit",cache:"no-store",
        referrerPolicy:"no-referrer",signal:controller.signal,
        headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"download",input:{token}})
      });
      if(!response.ok){
        const body=await response.json().catch(()=>null);
        if(!controller.signal.aborted)setPhase(
          response.status===429||body?.code==="rate-limited"?"limited":
          [403,404,410].includes(response.status)||["expired","not-found","forbidden"].includes(body?.code)?"invalid":"error");
        return;
      }
      const pdf=await pdfDownload(response);
      if(controller.signal.aborted||window.location.hash)return;
      setFile(pdf);
      setPhase("ready");
    }catch{
      if(!controller.signal.aborted)setPhase("error");
    }finally{flight.current=null;}
  }
  const blocked=!token||phase==="invalid", busy=phase==="busy";
  const label=blocked?(ar?"تعذّر فتح الرابط":"Lien indisponible"):(ar?"عقدك الموقّع":"Votre contrat signé");
  const message=!token?(ar?"افتح الرابط الأصلي الذي أرسلته لك الوكالة.":"Rouvrez le lien reçu de votre agence."):
    phase==="invalid"?(ar?"قد تكون صلاحية الرابط قد انتهت أو أُلغي الوصول. اطلب رابطًا جديدًا من الوكالة.":"Ce lien a peut-être expiré ou été révoqué. Demandez un nouveau lien à votre agence."):
    phase==="limited"?(ar?"طلبات كثيرة. انتظر قليلًا قبل إعادة المحاولة.":"Trop de demandes. Patientez avant de réessayer."):
    phase==="error"?(ar?"تعذّر تحميل الملف. تحقّق من الاتصال وحاول مجددًا.":"Téléchargement impossible. Vérifiez votre connexion et réessayez."):
    busy?(ar?"جارٍ تحضير ملف PDF…":"Préparation du PDF…"):
    file?(ar?"الملف جاهز. إذا لم يبدأ التنزيل، استخدم الرابط أدناه.":"PDF prêt. Si le téléchargement ne démarre pas, utilisez le lien ci-dessous."):
    (ar?"نزّل نسخة من عقد الإيجار واحتفظ بها.":"Téléchargez votre contrat de location au format PDF et conservez-en une copie.");
  return <main id="main" className={ui.shell} lang={locale} dir={ar?"rtl":"ltr"}>
    <div className={ui.brand} dir="ltr">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="8" fill="#2156df"/><path d="M25 5H10L8 13h14l-2 8H5" fill="none" stroke="white" strokeWidth="3.2"/></svg>
      SmartRentSign
    </div>
    <section className={ui.card} aria-labelledby="download-title">
      <div className={ui.icon} aria-hidden="true">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6v6h6"/>
          <path d={blocked?"M12 11v3m0 3h.01":file?"m8 15 2.5 2.5L16 12":"M8 12h6m-6 4h4"}/>
        </svg>
      </div>
      <h1 id="download-title">{label}</h1>
      <p role="status" aria-live="polite">{message}</p>
      {file?<a className={ui.action} ref={anchor} download="contrat-signe.pdf">{ar?"تنزيل الملف مجددًا":"Relancer le téléchargement"}</a>:
        !blocked&&<button className={ui.action} type="button" disabled={busy} aria-busy={busy} onClick={()=>void download()}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>
          {busy?(ar?"جارٍ التحضير…":"Préparation…"):phase==="idle"?(ar?"تنزيل العقد بصيغة PDF":"Télécharger le PDF"):(ar?"إعادة المحاولة":"Réessayer")}
        </button>}
      {!blocked&&<footer>{ar?"رابط شخصي. لا تشاركه مع الآخرين.":"Ce lien est personnel. Ne le partagez pas."}</footer>}
    </section>
  </main>;
}
