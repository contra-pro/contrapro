"use client";
import { useRef, useState } from "react";
import type { Locale } from "../i18n/locales";
import { vehicleMessages, vehicleFailureCodes, type VehicleMessageCode } from "../i18n/vehicles";
import { navigateAfterMutation, recordPagePath } from "../agency/mutation-feedback";
import { MutationFeedbackNotice } from "./mutation-feedback";
import { isRecord } from "../../../../packages/application/src/agency-management";
export function VehicleArchive({ locale, id, version, disabled }: { locale: Locale; id: string; version: number; disabled: boolean }) {
  const copy = vehicleMessages(locale), flight = useRef(false);
  const [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false), [failure, setFailure] = useState<VehicleMessageCode | null>(null);
  const [archived, setArchived] = useState(false);
  const destination = recordPagePath("vehicles", locale);
  const frozen = busy || archived || failure === "uncertain" || failure === "conflict" || failure === "stale-version";
  async function archive() {
    if (disabled || !confirm || flight.current) return;
    flight.current = true; setBusy(true); setFailure(null);
    try {
      const response = await fetch(`/${locale}/app/vehicle-action`, { method: "POST", credentials: "same-origin", cache: "no-store", redirect: "error",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "archive", id, version }) });
      const result: unknown = await response.json();
      if (isRecord(result) && !response.redirected && !response.ok && result.ok === false && vehicleFailureCodes.includes(result.code as VehicleMessageCode)) {
        const code = result.code === "stale-version" && response.status !== 409 ? "uncertain" : result.code as VehicleMessageCode;
        setFailure(code); setBusy(false);
        if (code !== "uncertain" && code !== "conflict" && code !== "stale-version") flight.current = false;
        return;
      }
      if (response.status !== 200 || response.redirected || !isRecord(result) || result.ok !== true || result.destination !== destination) throw new Error();
      setArchived(true); setBusy(false);
      navigateAfterMutation(destination);
    } catch { setFailure("uncertain"); setBusy(false); }
  }
  if (archived) return <section aria-label={copy.archive}><MutationFeedbackNotice message={copy.archived} /><p><a href={destination}>{copy.list}</a></p></section>;
  return <section aria-label={copy.archive}>
    {!confirm ? <button type="button" disabled={disabled || busy} onClick={() => setConfirm(true)}>{copy.archive}</button> :
      <div role="group" aria-labelledby="vehicle-archive-question"><h2 id="vehicle-archive-question">{copy.archiveQuestion}</h2><p>{copy.archiveHint}</p>
        <button type="button" disabled={disabled || frozen} onClick={() => void archive()}>{busy ? copy.busy : copy.confirmArchive}</button>
        <button type="button" disabled={frozen} onClick={() => { setConfirm(false); setFailure(null); }}>{copy.cancel}</button></div>}
    {failure && <p role="alert">{failure === "uncertain" ? copy.archiveUncertain : failure === "conflict" ? copy.archiveConflict : copy[failure]}</p>}
    {failure === "stale-version" && <button type="button" onClick={() => window.location.reload()}>{copy.reloadRecord}</button>}
  </section>;
}
