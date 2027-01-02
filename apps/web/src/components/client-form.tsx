"use client";
import {clientLicencePresentation} from "./client-licence-presentation";
import styles from "./client-workspace.module.css";
import Link from "next/link";
import licenceStyles from "./client-permis.module.css";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Locale } from "../i18n/locales";
import { clientMessages, clientFailureCodes, type ClientMessageCode } from "../i18n/clients";
import { clientFields, clientLimits, emptyClient, validateClient, type ClientRecord, type ClientPermissions, type ClientErrors, type ClientField } from "../../../../packages/application/src/clients";
import { isRecord, isUuid } from "../../../../packages/application/src/agency-management";
import { navigateAfterMutation, recordPagePath, type MutationFeedback } from "../agency/mutation-feedback";
import { MutationFeedbackNotice } from "./mutation-feedback";

export function ClientForm({ locale, permissions, initial, requestId, onCreated }: {
  locale: Locale; permissions: ClientPermissions; initial?: ClientRecord; requestId: string; onCreated?:(id:string,label:string)=>void;
}) {
  const copy = clientMessages(locale);
  // Server refreshes generate a new prop, but retries belong to this same draft.
  const newLabel=useRef(""); const [creationKey] = useState(requestId);
  const [busy, setBusy] = useState(false); const [errors, setErrors] = useState<ClientErrors>({});
  const [status, setStatus] = useState<ClientMessageCode | "archiveUncertain" | null>(null);
  const [confirmed, setConfirmed] = useState<{ kind: MutationFeedback; path: string } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [at, setAt] = useState(() => Date.now());
  useEffect(() => {
    if (!initial?.id) return;
    const update = () => setAt(Date.now());
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    const timer = window.setInterval(update, 60000);
    return () => { window.removeEventListener("focus", update); document.removeEventListener("visibilitychange", update); window.clearInterval(timer); };
  }, [initial?.id]);
  const licence = initial ? clientLicencePresentation(initial, at) : null;
  const ar = locale === "ar";
  const flight = useRef(false);
  const version = initial?.version ?? 1;
  const frozen = busy || confirmed !== null || (initial !== undefined && status === "uncertain") || status === "archiveUncertain" || status === "conflict";
  const editable = initial ? permissions.update : permissions.create;
  const values = initial ?? emptyClient;
  const clientId = initial?.id;
  useEffect(() => {
    if (!clientId) return;
    const reveal = () => {
      if (window.location.hash !== "#client-permis") return;
      const section = document.getElementById("client-permis");
      section?.focus({ preventScroll: true });
      section?.scrollIntoView?.({ block: "start" });
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [clientId, editable]);
  const licenceTarget = initial ? { id: "client-permis", tabIndex: -1, className: licenceStyles.target } : {};
  async function mutate(body: object, kind: MutationFeedback) {
    flight.current = true;
    setBusy(true); setStatus(null); setErrors({});
    const ambiguous = kind === "archived" ? "archiveUncertain" : "uncertain";
    // Only the creation RPC can reconcile an ambiguous result with the original receipt and key.
    const canReconcileCreation = kind === "created";
    let release = canReconcileCreation;
    try {
      const response = await fetch(`/${locale}/app/client-action`, { method: "POST", credentials: "same-origin", redirect: "error", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result: unknown = await response.json();
      if (response.redirected || !isRecord(result)) { setStatus(ambiguous); return; }
      if (!response.ok && result.ok === false && clientFailureCodes.includes(result.code as ClientMessageCode)) {
        const code = result.code as ClientMessageCode;
        setStatus(code === "uncertain" ? ambiguous : code);
        release = code !== "conflict" && (canReconcileCreation || code !== "uncertain");
        if (isRecord(result.errors)) {
          const safe: ClientErrors = {};
          for (const key of [...clientFields, "form"] as const) {
            const fieldCode = result.errors[key];
            if (fieldCode === "required" || fieldCode === "invalid" || fieldCode === "too-long" || fieldCode === "date-order" || fieldCode === "future-date") safe[key] = fieldCode;
          }
          setErrors(safe);
        }
        return;
      }
      if (response.status !== 200 || result.ok !== true) { setStatus(ambiguous); return; }
      const list = recordPagePath("clients", locale);
      let path: string;
      if (kind === "archived") {
        if (result.destination !== list) { setStatus(ambiguous); return; }
        path = list;
      } else {
        if (!isUuid(result.id) || typeof result.version !== "number" || !Number.isSafeInteger(result.version) || result.version < 1 ||
          (initial && (result.id !== initial.id || result.version !== version + 1))) { setStatus(ambiguous); return; }
        path = kind === "created" ? list : recordPagePath("clients", locale, result.id);
      }
      release = false;
      setConfirmed({ kind, path });
      if(!initial&&kind==="created"&&onCreated&&isUuid(result.id)){onCreated(result.id,newLabel.current);return;}
      navigateAfterMutation(path);
    } catch { setStatus(ambiguous); }
    finally {
      if (release) flight.current = false;
      setBusy(false);
    }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (frozen || flight.current || !editable) return;
    const parsed = validateClient(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.ok) { setErrors(parsed.errors); setStatus("invalid"); return; }
    newLabel.current=[parsed.value.firstName,parsed.value.lastName].join(" ").trim();
    await mutate(initial ? { action: "update", id: initial.id, version, data: parsed.value } : { action: "create", requestId: creationKey, data: parsed.value }, initial ? "saved" : "created");
  }
  async function archive() {
    if (frozen || flight.current || !initial || !permissions.archive || !confirm) return;
    await mutate({ action: "archive", id: initial.id, version }, "archived");
  }
  if (confirmed) return <><MutationFeedbackNotice message={copy[confirmed.kind]} />
    <p><a href={confirmed.path}>{confirmed.kind === "saved" ? copy.openSaved : copy.back}</a></p></>;
  const groups: { title: string; fields: ClientField[]; hint?: string }[] = [
    { title: copy.contact, fields: ["firstName", "lastName", "phone", "email", "nationality"] },
    { title: copy.identity, fields: ["identityType", "identityNumber"], hint: copy.documentHint },
    { title: copy.licence, fields: ["licenceNumber", "licenceIssueDate", "licenceExpiryDate"], hint: initial && !initial.licenceNumber && !initial.licenceIssueDate && !initial.licenceExpiryDate
      ? (locale === "ar" ? "لإضافة رخصة السياقة، أدخل رقمها وتاريخ الإصدار وتاريخ انتهاء الصلاحية، ثم احفظ التغييرات." : "Pour ajouter le permis, renseignez le numéro, la date de délivrance et la date d’expiration, puis enregistrez.")
      : copy.licenceHint },
    { title: copy.additional, fields: ["address", "city", "notes"] },
  ];
  const licenceStatus = licence ? ({
    missing: ar?"الرخصة غير مسجلة":"Permis non renseigné",
    unknown: ar?"بيانات الرخصة تتطلب المراجعة":"Informations du permis à vérifier",
    expired: copy.expired,
    today: ar?"تنتهي صلاحية الرخصة المسجلة اليوم.":"Le permis enregistré expire aujourd’hui.",
    soon: ar?"رخصة تنتهي قريباً":"Échéance du permis à surveiller",
    later: ar?"تاريخ الانتهاء المسجل يتجاوز 30 يوماً":"Échéance enregistrée à plus de 30 jours"
  })[licence.level] : null;
  return <div className={styles.formBody}>
    {status && <p role="alert" className="form-feedback">{copy[status]}</p>}
    {licence && <div className={styles.licenceStatus} data-level={licence.level}>
      <div><small>{ar?"رخصة السياقة المسجلة":"Permis de conduire enregistré"}</small><strong>{licenceStatus}</strong>
        {"date" in licence && licence.date && <span>{copy.fields.licenceExpiryDate} : <bdi>{new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(licence.date+"T00:00:00Z"))}</bdi>
          {licence.level==="soon"&&<> · <bdi>{new Intl.NumberFormat(locale).format(licence.days!)}</bdi> {ar?"يوماً متبقياً":"jours restants"}</>}
        </span>}
        <small>{ar?"المؤشر مبني على المعلومات المسجلة، وليس إثباتاً لصلاحية الرخصة.":"Indicateur basé sur les données enregistrées, sans vérification de l’authenticité du permis."}</small>
      </div>
      <a href="#client-permis">{copy.licence}</a>
    </div>}
    {!editable ? <section><p>{copy.readOnly}</p><dl className="client-details">{clientFields.map(field => <div key={field} {...(field === "licenceNumber" ? licenceTarget : {})}>
      <dt>{copy.fields[field]}</dt><dd dir="auto">{field === "identityType" ? copy[values.identityType] : values[field] || "—"}</dd>
    </div>)}</dl></section> : <form onSubmit={save} noValidate className={`agency-form client-form ${styles.form}`} aria-busy={busy}>
      {errors.form && <p role="alert">{copy.errors[errors.form]}</p>}
      {groups.map((group, index) => <fieldset key={group.title} disabled={frozen} {...(group.fields[0] === "licenceNumber" ? licenceTarget : {})}>
        <legend>{group.title}</legend>{group.hint && <p id={`client-hint-${index}`}>{group.hint}</p>}
        <div className={styles.fieldGrid}>{group.fields.map(field => {
          const required = ["firstName", "lastName", "phone"].includes(field);
          const properties = { id: `client-${field}`, name: field, defaultValue: values[field], required,
            "aria-invalid": !!errors[field], "aria-describedby": errors[field] ? `client-error-${field}` : group.hint ? `client-hint-${index}` : undefined };
          return <div key={field} className={field === "notes" || field === "address" ? "wide-field" : undefined}>
            <label htmlFor={properties.id}>{copy.fields[field]} <span className="field-hint">({required ? copy.required : copy.optional})</span></label>
            {field === "identityType" ? <select {...properties}><option value="none">{copy.none}</option><option value="cin">{copy.cin}</option><option value="passport">{copy.passport}</option></select> :
              field === "notes" ? <textarea {...properties} rows={4} maxLength={clientLimits[field]} dir="auto" /> :
                <input {...properties} type={field === "email" ? "email" : field === "phone" ? "tel" : field === "licenceIssueDate" || field === "licenceExpiryDate" ? "date" : "text"}
                  maxLength={clientLimits[field]} dir={["phone", "email", "identityNumber", "licenceNumber", "licenceIssueDate", "licenceExpiryDate"].includes(field) ? "ltr" : "auto"}
                  autoComplete={field === "email" ? "email" : field === "phone" ? "tel" : field === "firstName" ? "given-name" : field === "lastName" ? "family-name" : "off"} />}
            {errors[field] && <p id={`client-error-${field}`} className="field-error">{copy.errors[errors[field]!]}</p>}
          </div>;
        })}</div>
      </fieldset>)}
      <div className={styles.formActions}>
        <button type="submit" disabled={frozen}>{busy ? copy.busy : initial ? copy.save : status === "uncertain" ? copy.retryCreate : copy.create}</button>
        {initial && <button type="reset" disabled={frozen} onClick={()=>{setStatus(null);setErrors({});}}>{ar?"إلغاء التعديلات غير المحفوظة":"Annuler les modifications non enregistrées"}</button>}
      </div>
    </form>}
    {initial && permissions.archive && <section className={`client-archive ${styles.archive}`} aria-label={copy.archive}>
      {!confirm ? <button type="button" disabled={frozen} onClick={() => setConfirm(true)}>{copy.archive}</button> :
        <div role="group" aria-labelledby="archive-question"><h2 id="archive-question">{copy.archiveQuestion}</h2><p>{copy.archiveHint}</p>
          <button type="button" disabled={frozen} onClick={() => void archive()}>{busy ? copy.busy : copy.confirmArchive}</button>{" "}
          <button type="button" disabled={frozen} onClick={() => setConfirm(false)}>{copy.cancel}</button>
        </div>}
    </section>}
    <p><Link href={`/${locale}/app/clients`} prefetch={false}>{copy.back}</Link></p>
  </div>;
}
