"use client";
import {InspectionReportButton} from "./inspection-report";
import trip from "./handover.module.css";
import {ActionIcon} from "../signing/action-icon";
import {createPortal} from "react-dom";
import { LocalTime } from "./local-time";
import { casablancaWall } from "./casablanca";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { isRecord, isUuid } from "../../../../packages/application/src/agency-management";
import { validOperationalInspection, isInspectionFailure, type InspectionHistory, type InspectionStage, type OperationalInspection } from "../../../../packages/application/src/rentals/operational-inspection";
import type { Locale } from "../i18n/locales";
import { rentalDateTime as dateTime } from "../i18n/presentation";
import { ConfirmAction } from "../components/confirm-action";
import { UnsavedChanges } from "../components/unsaved-changes";
import { inspectionCopy } from "./inspection-copy";
import { rentalMessages } from "./messages";
import { isDriverFailure } from "./driver-eligibility";
import type { RentalView } from "./data";
import styles from "./workspace.module.css";
type Sender = (locale: Locale, body: object) => Promise<unknown>;
export function readInspectionHistory(value: unknown): InspectionHistory {
  if (!isRecord(value) || !Array.isArray(value.items) || value.items.length > 2 || !isRecord(value.vehicle)
    || !Number.isInteger(value.vehicle.version) || Number(value.vehicle.version) < 1 || !Number.isInteger(value.vehicle.mileage)
    || typeof value.legacyDepartureMissing !== "boolean" || typeof value.physicallyOut !== "boolean" || !["active", "archived"].includes(String(value.vehicle.state))
    || !["unknown", "available", "rented", "maintenance", "unavailable"].includes(String(value.vehicle.rentalStatus))) throw Error("unavailable");
  const stages = new Set();
  for (const item of value.items) {
    if (!isRecord(item) || !["departure", "return"].includes(String(item.stage)) || stages.has(item.stage) || !validOperationalInspection(item.payload)
      || !isUuid(item.actorMembershipId) || typeof item.recordedAt !== "string" || !Number.isInteger(item.rentalVersion)
      || typeof item.legacyDepartureMissing !== "boolean") throw Error("unavailable");
    stages.add(item.stage);
  }
  return value as InspectionHistory;
}
export function RentalInspectionPanel({ reportLabels, departureHost, receiptOnly=false, returnHost, locale, rental, send, onSaved, onBusyChange }: { reportLabels?:{client:string;vehicle:string}|null; departureHost?:HTMLElement|null; receiptOnly?:boolean; returnHost?:HTMLElement|null; locale: Locale; rental: RentalView; send: Sender; onSaved: () => void; onBusyChange?: (busy: boolean) => void }) {
  const copy = inspectionCopy(locale), general = rentalMessages(locale);
  const [data, setData] = useState<InspectionHistory | null>(null), [failed, setFailed] = useState(false), [generation, reload] = useState(0);
  useEffect(() => { let alive = true; send(locale, { action: "inspections", id: rental.id }).then(value => {
    if (alive) { setData(readInspectionHistory(value)); setFailed(false); }
  }).catch(() => { if (alive) setFailed(true); }); return () => { alive = false; }; }, [locale, rental.id, rental.version, send, generation]);
  const departure=data?.items.find(item=>item.stage==="departure")?.payload;
  const ar=locale==="ar";
  const record=departure ? <div className={trip.readings} data-departure-record="">
    <div>{ar?"وقت التسليم الفعلي":"Départ effectif"}<strong><bdi>{dateTime(locale,departure.occurredAt)}</bdi></strong></div>
    <div>{ar?"العداد عند التسليم":"Kilométrage au départ"}<strong><bdi dir="ltr">{departure.mileage} km</bdi></strong></div>
    <div>{ar?"الوقود عند التسليم":"Carburant au départ"}<strong><bdi dir="ltr">{departure.fuelLevel}/4</bdi></strong></div>
  </div> : <p>{ar?"بيانات فحص التسليم غير متاحة":"Relevé de départ indisponible"}</p>;
  const destination=rental.state==="en_cours"?departureHost:null;
  const arrival=data?.items.find(item=>item.stage==="return")?.payload;
  const returned=arrival?.occurredAt;
  const summary=returnHost&&rental.state==="termine"?createPortal(<bdi>{failed?general.unavailable:!data?general.loading:returned?dateTime(locale,returned):"—"}</bdi>,returnHost):null;
  if (destination && (failed||!data)) return createPortal(failed
    ? <div role="alert"><p>{ar?"تعذر تحميل بيانات التسليم":"Impossible de charger le relevé de départ"}</p>
      <button type="button" onClick={()=>{setFailed(false);reload(x=>x+1);}}>{copy.reload}</button></div>
    : <p role="status">{general.loading}</p>,destination);
  if (failed) return <section role="alert">{summary}<p>{general.unavailable}</p><button onClick={() => { setFailed(false); reload(x => x + 1); }}>{copy.reload}</button></section>;
  if (!data) return <p role="status">{summary}{general.loading}</p>;
  if (receiptOnly && rental.state==="en_cours") return destination?createPortal(record,destination):record;
  const stage = rental.state === "confirme" ? "departure" : rental.state === "en_cours" ? "return" : null;
  const unavailable=stage==="departure"&&(rental.physicalUnavailable||data.physicallyOut||data.vehicle.state!=="active"||data.vehicle.rentalStatus!=="available");
  return <section className={styles.panel+" "+trip.inspection} dir={locale === "ar" ? "rtl" : "ltr"}>{summary}{destination&&createPortal(record,destination)}<h3><ActionIcon name="car"/>{stage?copy[stage]:copy.title}</h3>
    {stage==="return"&&data.items.some(i=>i.stage==="departure")&&<p>{locale==="ar"?"سُجّل التسليم. أكمل هذا الفحص عند استرجاع السيارة.":"Départ enregistré. Complétez cette inspection quand le client rend le véhicule."}</p>}
    {stage==="return"&&departure&&record}
    {unavailable&&<p role="alert">{copy.errors["vehicle-operationally-unavailable"]}</p>}
    <p className={trip.vehicle}>{copy.operational}: {copy.statuses[data.vehicle.rentalStatus as keyof typeof copy.statuses]}{data.vehicle.state === "archived" ? ` · ${copy.archived}` : ""} · {copy.physical}: {data.physicallyOut ? copy.occupied : copy.returned}</p>
    {rental.state==="termine"&&arrival&&<>
      <div className={trip.finalStatus} data-clear="true"><strong><ActionIcon name="check"/> {ar?"تم تسجيل إرجاع السيارة":"Retour du véhicule enregistré"}</strong><bdi>{dateTime(locale,arrival.occurredAt)}</bdi></div>
      {departure&&<TripComparison locale={locale} start={departure} end={arrival}/>}
    </>}
    {reportLabels&&rental.contract_number&&((rental.state==="termine"&&arrival)||(rental.state==="en_cours"&&departure))&&
      <InspectionReportButton locale={locale} info={{...reportLabels,reference:rental.contract_number}} start={departure} end={arrival}/>}
    {stage && !unavailable && <InspectionForm key={`${rental.id}:${rental.version}:${generation}`} locale={locale} rental={rental} data={data} stage={stage} send={send} onSaved={onSaved} {...(onBusyChange ? { onBusyChange } : {})} onReload={() => { setData(null); onSaved(); }} />}
    <details className={styles.optional}><summary>{copy.history} ({data.items.length})</summary>{!data.items.length && <p>{copy.missing}</p>}
    {data.items.map(item => <section key={item.stage}><h5>{copy[item.stage]}</h5>
      <InspectionSummary locale={locale} value={item.payload} />
      <p>{copy.recorded}: <bdi>{dateTime(locale,item.recordedAt)}</bdi></p>
      {item.legacyDepartureMissing && <p>{copy.legacy}</p>}
    </section>)}</details>
  </section>;
}
export function TripComparison({locale,start,end}:{locale:Locale;start:OperationalInspection;end:OperationalInspection}){
  const ar=locale==="ar",distance=end.mileage-start.mileage,delta=end.fuelLevel-start.fuelLevel;
  return <section className={trip.comparison}>
    <h4>{ar?"مقارنة التسليم والإرجاع":"Comparaison départ et retour"}</h4>
    <div className={trip.readings}>
      <div>{ar?"عند التسليم":"Au départ"}<strong><bdi dir="ltr">{start.mileage} km · {start.fuelLevel}/4</bdi></strong></div>
      <div>{ar?"عند الإرجاع":"Au retour"}<strong><bdi dir="ltr">{end.mileage} km · {end.fuelLevel}/4</bdi></strong></div>
      <div>{ar?"المسافة المقطوعة":"Distance parcourue"}<strong>{distance>=0?<bdi dir="ltr">{distance} km</bdi>:ar?"تحقق من العداد":"Vérifier le compteur"}</strong></div>
    </div>
    <p data-loss={delta<0}>{delta===0?(ar?"نفس مستوى الوقود":"Niveau de carburant inchangé"):<>{delta<0?(ar?"انخفاض الوقود":"Baisse de carburant"):(ar?"زيادة الوقود":"Hausse de carburant")} · <bdi dir="ltr">{Math.abs(delta)}/4</bdi> {ar?"من الخزان":"du réservoir"}</>}</p>
  </section>;
}

function InspectionSummary({ locale, value }: { locale: Locale; value: OperationalInspection }) {
  const copy = inspectionCopy(locale);
  return <dl><dt>{copy.mileage}</dt><dd><bdi>{value.mileage}</bdi></dd><dt>{copy.fuel}</dt><dd><bdi>{value.fuelLevel}/4</bdi></dd>
    <dt>{copy.exterior}</dt><dd>{value.exterior === "good" ? copy.good : copy.attention}</dd><dt>{copy.interior}</dt><dd>{value.interior === "good" ? copy.good : copy.attention}</dd>
    <dt>{copy.damagePresent}</dt><dd>{value.damagePresent ? value.damage : copy.no}</dd><dt>{copy.notes}</dt><dd>{value.notes || "—"}</dd>
    <dt>{copy.occurredAt}</dt><dd><time dateTime={value.occurredAt} dir="ltr">{casablancaWall(value.occurredAt).replace(/^(....)-(..)-(..)T/, "$3/$2/$1 ")}</time></dd><dt>{locale==="ar"?"جاهزة للكراء":"Apte à la location"}</dt><dd>{value.roadworthy ? copy.yes : (locale === "ar" ? "لا" : "Non")}</dd></dl>;
}
function InspectionForm({ locale, rental, data, stage, send, onSaved, onReload, onBusyChange }: { locale: Locale; rental: RentalView; data: InspectionHistory; stage: InspectionStage; send: Sender; onSaved: () => void; onReload: () => void; onBusyChange?: (busy: boolean) => void }) {
  const copy = inspectionCopy(locale), general = rentalMessages(locale), id = useId(), flight = useRef(false), ref = useRef<HTMLParagraphElement>(null);
  const [mileage, setMileage] = useState(String(data.vehicle.mileage)), [fuel, setFuel] = useState(""), [exterior, setExterior] = useState(""), [interior, setInterior] = useState("");
  const [damagePresent, setDamagePresent] = useState(""), [damage, setDamage] = useState(""), [notes, setNotes] = useState("");
  const [manualTime,setManualTime]=useState(false);
  const [occurredAt, setOccurredAt] = useState(() => new Date().toISOString()), [fit, setFit] = useState(false), [legacy, setLegacy] = useState(false);
  const [returned, setReturned] = useState(false);
  const [review, setReview] = useState<OperationalInspection | null>(null), [pending, setPending] = useState(false), [locked, setLocked] = useState(false), [message, setMessage] = useState("");
  useEffect(() => { if (message) ref.current?.focus(); }, [message]);
  const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const attempt = useRef<object | null>(null);
  const actionLabel=stage==="departure"?copy.confirm:copy.confirmReturn;
  const startReading=data.items.find(i=>i.stage==="departure")?.payload;
  const departureFuel=startReading?.fuelLevel;
  const fuelLoss=stage==="return" && departureFuel!==undefined && fuel!=="" && Number(fuel)<departureFuel;
  const fuelNote=fuelLoss?<p role="status" className={styles.fuelNotice}>
    <strong>{locale==="ar"?"انخفض مستوى الوقود":"Niveau de carburant en baisse"}</strong>
    <span>{locale==="ar"?"عند التسليم":"Au départ"} <bdi dir="ltr">{departureFuel}/4</bdi> · {locale==="ar"?"عند الإرجاع":"Au retour"} <bdi dir="ltr">{fuel}/4</bdi></span>
    <span>{locale==="ar"?"تحقق من الفرق مع العميل. لا تُضاف رسوم تلقائياً.":"Vérifiez l’écart avec le client. Aucun frais automatique."}</span>
  </p>:null;
  const [dirty, setDirty] = useState(false);
  function prepare(event: FormEvent) {
    event.preventDefault(); if (flight.current || locked || review) return;
    const effective=manualTime?occurredAt:new Date().toISOString();
    if(Date.parse(effective)>Date.now()){setMessage(locale==="ar"?"اختر وقتاً غير مستقبلي.":"L’heure ne peut pas être dans le futur.");return;}
    if(!manualTime)setOccurredAt(effective);
    const value = { mileage: /^(0|[1-9][0-9]{0,6})$/.test(mileage) ? Number(mileage) : NaN, fuelLevel: fuel === "" ? NaN : Number(fuel), exterior, interior,
      damagePresent: damagePresent === "yes", damage: damagePresent === "yes" ? damage : "", notes, occurredAt:effective, roadworthy: fit, legacyAcknowledged: legacy };
    if (!validOperationalInspection(value) || !damagePresent) { setMessage(copy.errors["inspection-required"]); return; }
    if (stage === "return" && !returned) { setMessage(copy.errors["inspection-required"]); return; }
    if (value.mileage < data.vehicle.mileage) { setMessage(copy.errors["inspection-mileage"]); return; }
    if (data.legacyDepartureMissing && (!legacy || !notes.trim())) { setMessage(copy.errors["inspection-legacy"]); return; }
    if (stage === "departure" && (!fit || exterior !== "good" || interior !== "good")) { setMessage(copy.errors["vehicle-operationally-unavailable"]); return; }
    setMessage(""); setReview(value);
  }
  async function submit() {
    if (!review || flight.current || locked) return;
    flight.current = true; setPending(true); onBusyChange?.(true);
    attempt.current ??= { action: "inspect", id: rental.id, version: rental.version, requestId: crypto.randomUUID(), vehicleVersion: data.vehicle.version, stage, inspection: review };
    try {
      const result = await send(locale, attempt.current);
      if (!isRecord(result) || result.id !== rental.id || result.version !== rental.version + 1) throw Error("uncertain");
      if (alive.current) { setLocked(true); setMessage(copy.recorded); onSaved(); }
    } catch (error) {
      if (!alive.current) return;
      const code = error instanceof Error ? error.message : "uncertain";
      setMessage(isInspectionFailure(code) ? copy.errors[code] : isDriverFailure(code) ? general.licences[code] : code === "conflict" ? general.conflict : code === "forbidden" ? general.forbidden : general.uncertain);
      setLocked(true);
    } finally { flight.current = false; onBusyChange?.(false); if (alive.current) setPending(false); }
  }
  return <form onSubmit={prepare} onChange={() => setDirty(true)} noValidate aria-busy={pending}><UnsavedChanges when={dirty && !locked} locale={locale} />{stage === "return" && <p>{copy.financial}</p>}
    <fieldset className={styles.grid} hidden={!!review} aria-label={copy[stage]} disabled={pending || locked || !!review}>
      <label htmlFor={`${id}-mileage`}>{copy.mileage}<input id={`${id}-mileage`} dir="ltr" inputMode="numeric" maxLength={7} value={mileage} onChange={e => setMileage(e.target.value)} required /></label>
      <div className={trip.tank}>
        <span id={`${id}-fuel-title`}>{copy.fuel}</span>
        <div role="group" aria-labelledby={`${id}-fuel-title`} dir="ltr">
          {[0,1,2,3,4].map(n=><button key={n} type="button" aria-pressed={fuel===String(n)}
            onClick={()=>{setFuel(String(n));setDirty(true);}}>
            <span aria-hidden="true">{[1,2,3,4].map(q=><i key={q} data-filled={q<=n}/>)}</span>
            <bdi>{n}/4</bdi>
          </button>)}
        </div>
      </div>
      {!review&&fuelNote}
      {([["exterior",copy.exterior,exterior,setExterior],["interior",copy.interior,interior,setInterior]] as const).map(([key,label,value,set]) => <label key={key} htmlFor={`${id}-${key}`}>{label}<select id={`${id}-${key}`} required value={value} onChange={e => set(e.target.value)}><option value="">{copy.choose}</option><option value="good">{copy.good}</option><option value="needs-attention">{copy.attention}</option></select></label>)}
      <label htmlFor={`${id}-damage-present`}>{copy.damagePresent}<select id={`${id}-damage-present`} required value={damagePresent} onChange={e => setDamagePresent(e.target.value)}><option value="">{copy.choose}</option><option value="yes">{copy.yes}</option><option value="no">{copy.no}</option></select></label>
      {damagePresent === "yes" && <label htmlFor={`${id}-damage`}>{copy.damage}<input id={`${id}-damage`} required maxLength={2000} value={damage} onChange={e => setDamage(e.target.value)} /></label>}
      <label htmlFor={`${id}-notes`}>{copy.notes}<input id={`${id}-notes`} maxLength={2000} value={notes} onChange={e => setNotes(e.target.value)} /></label>
      <LocalTime key={review?"review":"entry"} initial={occurredAt} label={copy.occurredAt} locale={locale} change={v=>{setManualTime(true);setOccurredAt(v);}} />
      {!manualTime&&!review&&<small>{locale==="ar"?"يُحدّث الوقت عند عرض الملخص ما لم تعدّله.":"Heure actualisée au récapitulatif, sauf si vous la modifiez."}</small>}
      <label className={styles.check}><input type="checkbox" checked={fit} onChange={e => setFit(e.target.checked)} />{stage==="departure"?copy.fitDeparture:copy.fit}</label>
      {stage === "return" && <label className={styles.check}><input type="checkbox" checked={returned} onChange={e => setReturned(e.target.checked)} />{general.returnConfirmed}</label>}
      {data.legacyDepartureMissing && <label className={styles.check}><input type="checkbox" checked={legacy} onChange={e => setLegacy(e.target.checked)} />{copy.legacy}</label>}
    </fieldset>
    <p ref={ref} tabIndex={-1} role="status" aria-live="polite">{message}</p>
    {!review ? <button className={styles.next} disabled={locked || pending} type="submit"><ActionIcon name="eye"/>{copy.review}</button> : <section className={styles.inspectionReview}><h5>{copy.summary}</h5>{stage==="return"&&startReading&&<TripComparison locale={locale} start={startReading} end={review}/>}{fuelNote}<InspectionSummary locale={locale} value={review} />
      <button type="button" disabled={locked || pending} onClick={() => { attempt.current = null; setReview(null); }}>{copy.edit}</button>
      <ConfirmAction label={pending ? copy.pending : actionLabel} title={actionLabel} description={stage === "return" ? copy.financial : copy.operator} confirm={actionLabel} cancel={copy.cancel} disabled={locked || pending} onConfirm={() => void submit()}>{fuelNote}</ConfirmAction></section>}
    {locked && <button type="button" disabled={pending} onClick={onReload}>{copy.reload}</button>}
  </form>;
}
