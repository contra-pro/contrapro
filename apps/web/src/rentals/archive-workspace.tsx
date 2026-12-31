"use client";
import {rentalDateTime} from "../i18n/presentation";
import {RentalRecordDetails} from "./record-details";
import Link from "next/link";
import { useEffect,useRef,useState } from "react";
import type { Locale } from "../i18n/locales";
import { sendRental } from "./workspace";
import { rentalMessages } from "./messages";
import { archiveQuery,readArchivePage,type ArchiveQuery,type ArchivePage } from "./archive-model";
import css from "./archive-list.module.css";
import {ActionIcon} from "../signing/action-icon";
import styles from "./workspace.module.css";
const initial:ArchiveQuery={page:1,query:"",state:"all",signature:"all",payment:"all",archived:"all",from:"",to:"",createdFrom:"",createdTo:""};
export function ContractArchive({locale}:{locale:Locale}){
  const ar=locale==="ar",c=rentalMessages(locale),[form,setForm]=useState(initial),[applied,setApplied]=useState(initial),[data,setData]=useState<ArchivePage|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),lock=useRef(false),request=useRef(0);
  useEffect(()=>{let live=true;const current=++request.current;sendRental(locale,{action:"archive",input:initial}).then(v=>{const page=readArchivePage(v);if(live&&current===request.current){setData(page);setApplied(initial);setError("");}}).catch(()=>{if(live&&current===request.current)setError(c.unavailable);});return()=>{live=false;};},[locale,c.unavailable]);
  async function load(input:ArchiveQuery){if(lock.current)return;lock.current=true;const current=++request.current;setBusy(true);setError("");try{const checked=archiveQuery(input);setApplied(checked);setData(null);const page=readArchivePage(await sendRental(locale,{action:"archive",input:checked}));if(current===request.current)setData(page);}catch{if(current===request.current)setError(c.unavailable);}finally{lock.current=false;setBusy(false);}}
  const archived=data?.items.filter(r=>r.archived).length??0;
  const countFilters=[form.state,form.payment,form.signature].filter(v=>v!=="all").length+[form.from,form.to,form.createdFrom,form.createdTo].filter(Boolean).length;
  return <section className={styles.root+" "+css.archive} dir={ar?"rtl":"ltr"} aria-busy={busy||!data&&!error}>
  <header className={css.head}>
    <div><h2>{ar?"كل العقود":"Tous les contrats"}</h2><p>{ar?"الأرشفة لا تحذف العقود أو الوثائق.":"Archiver conserve le contrat et ses documents."}</p></div>
    {data&&<div className={css.counts}><span>{ar?"في هذه الصفحة":"Sur cette page"}</span>
      <span data-archived="yes">{ar?"مؤرشفة":"Archivés"} <b>{archived}</b></span>
      <span data-archived="no">{ar?"غير مؤرشفة":"Non archivés"} <b>{data.items.length-archived}</b></span></div>}
  </header>
   {error&&<p role="alert">{error}<button type="button" disabled={busy} onClick={()=>void load(applied)}>{ar?"إعادة تحميل النتائج":"Recharger les résultats"}</button></p>}<form onSubmit={e=>{e.preventDefault();void load({...form,page:1});}}><fieldset disabled={busy}><legend className={css.sr}>{ar?"البحث":"Recherche"}</legend>
   <label>{ar?"المرجع، العميل، السائق، الاتصال، الهوية أو المركبة":"Contrat, client, conducteur, contact, identité ou véhicule"}<input placeholder={ar?"رقم العقد، الاسم أو الترقيم":"N° de contrat, nom ou immatriculation"} autoComplete="off" maxLength={120} value={form.query} onChange={e=>setForm({...form,query:e.target.value})}/></label>
   <label>{ar?"الأرشفة":"Archivage"}<select value={form.archived} onChange={e=>setForm({...form,archived:e.target.value})}>{["all","yes","no"].map((v,i)=><option key={v} value={v}>{(ar?["الكل","مؤرشف","غير مؤرشف"]:["Tous","Archivé","Non archivé"])[i]}</option>)}</select></label>
   <div className={css.actions}><button type="submit" className={styles.cta}><ActionIcon name="search"/>{ar?"بحث":"Rechercher"}</button><button type="button" onClick={()=>{setForm(initial);void load(initial);}}><ActionIcon name="reset"/>{ar?"إعادة الضبط":"Réinitialiser"}</button></div>
   <details><summary>{ar?"فلاتر إضافية":"Plus de filtres"}{countFilters>0&&<b> ({countFilters})</b>}</summary><div className={css.filters}>
   <label>{ar?"حالة الإيجار":"État de location"}<select value={form.state} onChange={e=>setForm({...form,state:e.target.value})}><option value="all">{ar?"الكل":"Tous"}</option>{Object.entries(c.states).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <label>{ar?"حالة المستند والتوقيع":"Document et signatures"}<select value={form.signature} onChange={e=>setForm({...form,signature:e.target.value})}>{["all","none","issued","agency","client","completed"].map((v,i)=><option key={v} value={v}>{(ar?["الكل","غير موقع","مستند صادر","توقيع الوكالة","توقيع العميل","مكتمل"]:["Tous","Sans signature","PDF émis","Agence signée","Client signé","Finalisé"])[i]}</option>)}</select></label>
   <label>{ar?"دفعات الإيجار":"Paiement du loyer"}<select value={form.payment} onChange={e=>setForm({...form,payment:e.target.value})}>{["all","unpaid","partial","paid"].map((v,i)=><option key={v} value={v}>{(ar?["الكل","غير مدفوع","جزئي","مدفوع"]:["Tous","Non payé","Partiel","Payé"])[i]}</option>)}</select></label>
   {(["from","to","createdFrom","createdTo"] as const).map((k,i)=><label key={k}>{(ar?["الإيجار من","الإيجار إلى","الإنشاء من","الإنشاء إلى"]:["Location depuis","Location jusqu’au","Création depuis","Création jusqu’au"])[i]}<input type="date" value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}
   </div></details>

  </fieldset></form>
   {!data?(!error&&<p role="status">{c.loading}</p>):<><div className={css.total} role="status">{ar?"النتائج":"Résultats"} <b>{data.total}</b>{applied.archived!=="all"&&<span>{applied.archived==="yes"?(ar?"المؤرشفة فقط":"Archivés uniquement"):(ar?"غير المؤرشفة فقط":"Non archivés uniquement")}</span>}</div>{!data.items.length&&<p>{ar?"لا عقود مطابقة.":"Aucun contrat correspondant."}</p>}{data.items.length>0&&<div className={css.results}>
    <div className={css.columns} aria-hidden="true"><span>{ar?"العقد":"Contrat"}</span><span>{ar?"العميل والسيارة":"Client et véhicule"}</span><span>{ar?"الفترة":"Période"}</span><span>{ar?"الأداء":"Paiement"}</span><span>{ar?"الأرشفة":"Archivage"}</span></div>
    <ul>{data.items.map(r=><li key={r.id} className={css.columns}>
     <div><Link href={`/${locale}/app/rentals/${r.id}`} prefetch={false}><ActionIcon name="file"/><bdi>{r.reference??c.draft}</bdi></Link><small className={css.badge} data-state={r.state}>{c.states[r.state as keyof typeof c.states]}</small>
       </div>
     <div><strong><bdi>{r.client}</bdi></strong><small><ActionIcon name="car"/> <bdi>{r.vehicle}</bdi></small></div>
     <div><bdi><time dateTime={r.start}>{rentalDateTime(locale,r.start).split(" · ")[0]}</time></bdi><small>{ar?"النهاية التعاقدية ":"Fin prévue "}<bdi><time dateTime={r.end}>{rentalDateTime(locale,r.end).split(" · ")[0]}</time></bdi></small></div>
     <div className={css.pay} data-paid={r.payment==="paid"&&!["annule","brouillon"].includes(r.state)} style={r.payment==="paid"&&r.state!=="annule"?{color:"var(--success, #12815c)",fontWeight:600}:undefined}>{["annule","brouillon"].includes(r.state)?"—":r.payment==="paid"?(ar?"مؤدى":"Payé"):r.payment==="partial"?(ar?"جزئي":"Partiel"):(ar?"غير مؤدى":"À régler")}</div>
     <div className={css.mark}><span data-marked={r.archived}>{r.archived?<><ActionIcon name="check"/>{ar?"مؤرشف":"Archivé"}</>:(ar?"غير مؤرشف":"Non archivé")}</span>
   {["termine","annule"].includes(r.state)&&<button type="button" aria-label={(r.archived?(ar?"إزالة علامة الأرشفة":"Retirer des archives"):(ar?"وضع علامة الأرشفة":"Marquer comme archivé"))+" · "+(r.reference??c.draft)} disabled={busy} onClick={()=>{if(lock.current)return;lock.current=true;setBusy(true);void sendRental(locale,{action:"archive-mark",input:{rentalId:r.id,archived:!r.archived,requestId:crypto.randomUUID()}}).then(()=>{lock.current=false;return load(applied);}).catch(()=>setError(c.unavailable)).finally(()=>{lock.current=false;setBusy(false);});}}>{r.archived?(ar?"إزالة علامة الأرشفة":"Retirer des archives"):(ar?"وضع علامة الأرشفة":"Marquer comme archivé")}</button>}
  </div>
  {r.state==="termine"&&<div className={css.archiveDetails}><RentalRecordDetails locale={locale} id={r.id} info={{reference:r.reference??"",client:r.client,vehicle:r.vehicle}} documents/></div>}</li>)}</ul></div>}
  {data.total>20&&<div className={css.pages}><button type="button" disabled={busy||applied.page<=1} onClick={()=>void load({...applied,page:applied.page-1,asOf:data.asOf})}>{c.previous}</button><span>{applied.page} / {Math.ceil(data.total/20)}</span><button type="button" disabled={busy||applied.page*20>=data.total} onClick={()=>void load({...applied,page:applied.page+1,asOf:data.asOf})}>{c.next}</button></div>}</>}
 </section>;
}
