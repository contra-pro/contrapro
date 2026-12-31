"use client";
import trip from "../rentals/handover.module.css";
import {ActionIcon} from "../signing/action-icon";
import { createPortal } from "react-dom";
import { money } from "../i18n/presentation";
import { useState } from "react";
import {UnsavedChanges} from "../components/unsaved-changes";
import type { Locale } from "../i18n/locales";
import { formatRentalMad } from "../rentals/form";
import type { RentalOperations, Payment } from "./model";
import {toCentimes,toDirhams,paymentLimit} from "./rental-money";
import {casablancaWall} from "../rentals/casablanca";
import { kinds, methods } from "./model";
import { operationsCopy } from "./copy";
import { useOperations } from "./client";
import styles from "../rentals/workspace.module.css";
export function RentalOperationsPanel({balanceHost,handoverHost,locale,rentalId,initial,onTermsChanged,plannedDeposit,settlementHost,openFinance}:{balanceHost?:HTMLDivElement|null;handoverHost?:HTMLDivElement|null;settlementHost?:HTMLDivElement|null;openFinance?:()=>void;locale:Locale;rentalId:string;initial?:RentalOperations;onTermsChanged?:()=>void;plannedDeposit?:string}) {
 const c=operationsCopy(locale),op=useOperations<RentalOperations>(locale,"rental",{rentalId},initial),[reversal,setReversal]=useState<Payment|null>(null);
 const d=op.data && op.data.depositPlannedMinor===undefined && plannedDeposit!==undefined
   ? {...op.data,depositPlannedMinor:plannedDeposit} : op.data;
 const [error,setError]=useState(false);
 const ar=locale==="ar";
 const rent=d?BigInt(d.paidMinor)+BigInt(d.remainingMinor):0n;
 const percent=d&&rent>0n?Number(BigInt(d.paidMinor)*100n/rent):null;
 const refunded=d&&d.depositHeldMinor==="0"&&d.payments.some(item=>item.kind==="deposit-out"&&!d.payments.some(x=>x.reverses===item.id));
 const paidAndClear=d?.status==="paid"&&d.remainingMinor==="0"&&d.depositHeldMinor==="0";
 const closed=paidAndClear&&d?.state==="termine";
 const nothingDue=paidAndClear&&d?.depositPlannedMinor==="0"&&(d.state==="en_cours"||d.state==="confirme");
 const settled=d?.state==="termine"&&!op.locked ? d : null;
 const due=settled && /^\d+$/.test(settled.remainingMinor) && BigInt(settled.remainingMinor)>0n;
 const held=settled && /^\d+$/.test(settled.depositHeldMinor) && BigInt(settled.depositHeldMinor)>0n;
 const suggestRefund=d?.state==="termine"&&d.canPay&&d.remainingMinor==="0"&&BigInt(d.depositHeldMinor)>0n;
 const invoke=(action:string,input:object)=>op.perform(action,{rentalId,revision:d!.revision,...input},()=>{setReversal(null);onTermsChanged?.();});
 return <section className={styles.root} dir={locale==="ar"?"rtl":"ltr"} aria-label={c.rental} aria-busy={op.busy}><UnsavedChanges when={op.uncertain} locale={locale}/><div className={trip.bar}><h2>{c.rental}</h2><button type="button" disabled={op.busy} onClick={op.refresh}><ActionIcon name="refresh"/>{c.refresh}</button></div>{op.feedback}
 {balanceHost&&d&&!op.locked&&createPortal(<section aria-label={c.rental}>
  <div className={trip.bar}><h3>{c.rental}</h3>{openFinance&&<button type="button" onClick={openFinance}><ActionIcon name="eye"/>{ar?"عرض الدفعات":"Voir les paiements"}</button>}</div>
  <dl className={trip.totals}>{([[c.paid,d.paidMinor],[c.remaining,d.remainingMinor],[c.held,d.depositHeldMinor]] as const).map(([label,n])=><div key={label} data-money={label===c.remaining?(BigInt(n)>0n?"due":"clear"):label===c.paid?"received":label===c.held?"deposit":"total"}><dt>{label}</dt><dd><bdi>{formatRentalMad(BigInt(n))}</bdi></dd></div>)}</dl>
 </section>,balanceHost)}
 {handoverHost&&d?.state==="en_cours"&&!op.locked&&createPortal(<dl className={styles.financeCards}>
   <div><dt>{c.remaining}</dt><dd>{formatRentalMad(BigInt(d.remainingMinor))}</dd></div>
   <div><dt>{c.held}</dt><dd>{formatRentalMad(BigInt(d.depositHeldMinor))}</dd></div>
 </dl>,handoverHost)}
 {settlementHost && openFinance && settled && createPortal(
   <section className={trip.finalStatus} data-clear={!due&&!held} data-next-step><div>
     <h3>{due||held?(ar?"الخطوة التالية":"Prochaine étape"):(ar?"ملخص الأداء":"Situation du règlement")}</h3>
     {due && <p>{ar?"المبلغ المتبقي":"Reste à encaisser"} · <bdi>{money(locale,settled.remainingMinor)}</bdi></p>}
     {held && <p>{ar?"الضمان المحتفظ به":"Caution détenue"} · <bdi>{money(locale,settled.depositHeldMinor)}</bdi></p>}
     {!due&&!held&&settled.remainingMinor==="0"&&settled.depositHeldMinor==="0"&&<p>{refunded?(ar?"تم سداد الكراء وإرجاع الضمان.":"Loyer réglé. Caution restituée."):ar?"تم سداد الكراء بالكامل. لا يوجد ضمان محتفظ به.":"Loyer réglé. Aucune caution détenue."}</p>}
     </div><button type="button" className={due||held?styles.next:undefined} onClick={openFinance}>
       {due&&settled.canPay&&!reversal?<>{ar?"تحصيل":"Encaisser"} <bdi>{money(locale,settled.remainingMinor)}</bdi></>:held?(ar?"مراجعة الضمان":"Vérifier la caution"):(ar?"عرض الدفعات":"Voir les paiements")}
     </button>
   </section>,settlementHost)}
 {d&&<> <dl className={styles.financeCards+" "+trip.totals}>{([[c.price,d.totalMinor??String(BigInt(d.paidMinor)+BigInt(d.remainingMinor))],[c.paid,d.paidMinor],[c.remaining,d.remainingMinor],[c.held,d.depositHeldMinor]] as const).map(([label,value])=><div key={label} data-money={label===c.remaining?(BigInt(value)>0n?"due":"clear"):label===c.paid?"received":label===c.held?"deposit":"total"}><dt>{label}</dt><dd><bdi>{formatRentalMad(BigInt(value))}</bdi></dd></div>)}<div data-money="planned"><dt>{c.plannedDeposit}</dt><dd>{d.depositPlannedMinor===undefined?"—":<bdi>{formatRentalMad(BigInt(d.depositPlannedMinor))}</bdi>}</dd></div></dl><div className={trip.collection} data-state={d.status}>
    <strong>{d.status==="paid"?c.complete:d.status==="partial"?c.partial:c.unpaid}</strong>
    {percent!==null&&<><progress aria-label={c.paid} value={percent} max={100}/><span>{c.paid} · <bdi>{percent}%</bdi></span></>}
  </div>{refunded&&<p><strong style={{color:"var(--success, #12815c)"}}>{ar?"تم إرجاع الضمان":"Caution restituée"}</strong></p>}
 {!reversal&&(closed||nothingDue)
   ? <p role="status">{closed
       ? (ar?"تمت تسوية الحساب":"Règlement clôturé")
       : (ar?"تم سداد الكراء بالكامل. لا يلزم دفع ضمان.":"Loyer réglé. Aucune caution prévue.")}</p>
   : <><div className={trip.entry}><form key={`payment:${reversal?.id??"new"}:${d.revision}`} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const amountMinor=reversal?.amountMinor??toCentimes(String(f.get("amount")));const limit=paymentLimit(d,String(f.get("kind")));if(!amountMinor||(!reversal&&limit!==null&&BigInt(amountMinor)>BigInt(limit))){setError(true);return;}setError(false);void invoke("payment",{payment:{kind:reversal?"reversal":f.get("kind"),amountMinor,method:f.get("method"),date:f.get("date"),reference:f.get("reference"),reason:f.get("reason"),reverses:reversal?.id??null}});}}><fieldset disabled={op.locked||!d.canPay||(!reversal&&d.remainingMinor==="0"&&d.depositHeldMinor==="0"&&d.depositPlannedMinor==="0")||d.state==="annule"&&d.depositHeldMinor==="0"&&!reversal}><legend>{reversal?c.reversal:(ar?"تسجيل عملية":"Enregistrer un mouvement")}</legend><div className={styles.grid}>
 {!reversal&&<label>{c.kind}<select name="kind" defaultValue={suggestRefund?"deposit-out":undefined} onChange={e=>{setError(false);const input=e.currentTarget.form?.elements.namedItem("amount");if(input instanceof HTMLInputElement)input.value=e.target.value==="deposit-out"&&d.depositHeldMinor!=="0"?toDirhams(d.depositHeldMinor):"";}}>{kinds.filter(k=>k!=="reversal"&&(d.remainingMinor!=="0"||(k!=="advance"&&k!=="payment"))&&(d.state!=="annule"||k==="deposit-out")).map(k=><option key={k} value={k}>{c[k]}</option>)}</select></label>}
 <div className={trip.amount}> <label>{c.amount}<input name="amount" inputMode="decimal" maxLength={19} onChange={()=>setError(false)} aria-invalid={error} required readOnly={!!reversal} defaultValue={reversal?toDirhams(reversal.amountMinor):suggestRefund?toDirhams(d.depositHeldMinor):""} dir="ltr"/></label> {!reversal&&<button type="button" onClick={e=>{
   const form=e.currentTarget.form;
   if(!form)return;
   const input=form.elements.namedItem("amount"),limit=paymentLimit(d,String(new FormData(form).get("kind")));
   if(input instanceof HTMLInputElement&&limit!==null&&BigInt(limit)>0n){input.value=toDirhams(limit);setError(false);input.focus();}
   else setError(true);
 }}>{ar?"تعبئة المبلغ المتاح":"Utiliser le montant disponible"}</button>}
</div>
 {error&&<p role="alert">{locale==="ar"?"تحقق من المبلغ والرصيد أو الضمان المتاح.":"Vérifiez le montant, le solde ou la caution disponible."}</p>}
 <label>{c.method}<select name="method" defaultValue={reversal?.method??"cash"}>{methods.map(m=><option key={m} value={m}>{c[m]}</option>)}</select></label>
 <label>{c.date}<input name="date" type="date" required defaultValue={casablancaWall(new Date().toISOString()).slice(0,10)} dir="ltr"/></label><label>{c.reference}<input name="reference" maxLength={120}/></label><label hidden={!reversal}>{c.reason}<input name="reason" required={!!reversal} maxLength={400}/></label></div>
 <button className={styles.next}><ActionIcon name="check"/>{c.save}</button>{reversal&&<button type="button" onClick={()=>setReversal(null)}>{c.revoke}</button>}</fieldset></form>
   <aside>
     <h4><ActionIcon name="card"/>{ar?"قبل التسجيل":"Avant d’enregistrer"}</h4>
     <p>{c.paymentHint}</p>
     <p><ActionIcon name="lock"/> {c.privacy}</p>
   </aside></div></>}
 <h3>{c.ledger}</h3>{!d.payments.length&&<p className={trip.empty}>{c.empty}</p>}<ol className={trip.ledger}>{d.payments.map(p=><li key={p.id} data-kind={p.kind}><div><strong>{c[p.kind]}</strong> · <bdi>{formatRentalMad(BigInt(p.amountMinor))}</bdi> · {c[p.method]} · <time dateTime={p.date}><bdi>{new Intl.DateTimeFormat(locale==="ar"?"ar-MA":"fr-MA",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(p.date))}</bdi></time><p><bdi>{p.reference}</bdi> {p.reason}</p></div>
 {d.canPay&&p.kind!=="reversal"&&!d.payments.some(x=>x.reverses===p.id)&&<button type="button" disabled={op.locked} onClick={()=>setReversal(p)}>{c.reverse}</button>}</li>)}</ol>
 <details><summary>{ar?"الأماكن والموقّع":"Lieux et signataire autorisé"}</summary><p>{c.locationsHint}</p><form key={`locations:${d.revision}`} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void invoke("locations",{locations:{pickup:f.get("pickup"),returnLocation:f.get("returnLocation")}});}}><fieldset disabled={op.locked||d.state!=="brouillon"}><legend>{c.terms}</legend><div className={styles.grid}>
 <label>{c.pickup}<input name="pickup" required maxLength={400} defaultValue={d.locations?.pickup??""}/></label><label>{c.returnLocation}<input name="returnLocation" required maxLength={400} defaultValue={d.locations?.returnLocation??""}/></label></div>
 <button className={styles.next}><ActionIcon name="check"/>{c.save}</button></fieldset></form>
 <form key={`signer:${d.revision}`} onSubmit={e=>{e.preventDefault();void invoke("signer-select",{membershipId:new FormData(e.currentTarget).get("signer")});}}><fieldset disabled={op.locked||!["brouillon","confirme"].includes(d.state)}><legend>{c.signer}</legend><label>{c.signer}<select name="signer" defaultValue={d.signerId??""} required><option value="">{c.none}</option>{d.eligibleSigners.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>{!d.eligibleSigners.length&&<p>{c.empty}</p>}<button disabled={!d.eligibleSigners.length}>{c.assign}</button></fieldset></form>
</details>
 </>}
 </section>;
}
