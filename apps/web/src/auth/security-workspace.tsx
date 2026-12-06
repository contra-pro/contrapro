"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Locale } from "../i18n/locales";
import { AuthField } from "../components/auth-form";
import { mfaCopy } from "./mfa-copy";
import { localQrImage } from "./local-qr";
import type { MfaCode } from "./mfa";
import styles from "./security.module.css";

export type SecurityState = { status: "ready" | "challenge-ready" | "verified" | "error";
  code?: MfaCode; stage?: string; expiresAt?: number };
export function SecurityWorkspace({ locale, initial }: { locale: Locale; initial: SecurityState }) {
  const c = mfaCopy(locale), [state, setState] = useState(initial), [busy, setBusy] = useState(false);
  const [code, setCode] = useState(""), [qr, setQr] = useState(""), [qrError, setQrError] = useState(false), [clock, setClock] = useState(0);
  const flight = useRef(false), feedback = useRef<HTMLDivElement>(null);
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => { const tick = () => setClock(Date.now()); tick(); const id = setInterval(tick, 1000); return () => clearInterval(id); }, []);
  const expired = state.status === "challenge-ready" && clock > 0 && (state.expiresAt ?? 0) <= clock;
  const locked = state.status === "error" && ["signed-out", "factor-missing", "factor-ambiguous", "outcome-unknown", "unavailable", "invalid-request"].includes(state.code ?? "");
  async function run(action: "state" | "challenge" | "verify") {
    if (flight.current) return;
    if (action === "verify" && !/^[0-9]{6}$/.test(code)) { setState(s => ({ ...s, code: "invalid-code" })); return; }
    flight.current = true; setBusy(true);
    const submitted = code; setCode("");
    try {
      const response = await fetch(`/${locale}/auth/security/action`, { method: action === "state" ? "GET" : "POST", credentials: "same-origin", cache: "no-store", redirect: "error",
        signal: AbortSignal.timeout(45000), ...(action === "state" ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(action === "verify" ? { action, code: submitted } : { action }) }) });
      const value = await response.json();
      if (response.ok && value.ok === true && ["ready", "challenge-ready", "verified"].includes(value.status) &&
        (value.status !== "verified" || (value.aal2 === true && value.factorStatus === "verified")) &&
        (value.status !== "challenge-ready" || (Number.isSafeInteger(value.expiresAt) && value.expiresAt > Date.now()))) {
        setState({ status: value.status, ...(value.status === "challenge-ready" ? { expiresAt: value.expiresAt } : {}) });
        if (value.status === "verified") setQr("");
        if (value.status === "challenge-ready") requestAnimationFrame(() => document.getElementById("auth-otp")?.focus());
      } else {
        const error: MfaCode = Object.hasOwn(c.errors, value.code) ? value.code : "outcome-unknown";
        if (response.status === 429) setCooldown(Date.now() + Math.max(60, Math.min(600, Number(response.headers.get("retry-after")) || 60)) * 1000);
        setState({ status: "error", code: error, stage: Object.hasOwn(c.stages, value.stage) ? value.stage : "request" });
      }
    } catch { setState({ status: "error", code: "outcome-unknown", stage: action === "state" ? "identity" : action }); }
    finally { flight.current = false; setBusy(false); requestAnimationFrame(() => feedback.current?.focus()); }
  }
  function submit(event: FormEvent) { event.preventDefault(); void run("verify"); }
  const error = state.code ? c.errors[state.code] : "";
  return <section className={styles.root} aria-busy={busy}>
    <div className="auth-feedback" ref={feedback} tabIndex={-1} role={error ? "alert" : "status"} aria-live="polite">
      {busy ? c.busy : error || (state.status === "verified" ? c.verified : expired ? c.expired : state.status === "challenge-ready" ? c.prepared : c.ready)}
      {!busy && state.stage && <p>{c.errorStage} : {c.stages[state.stage as keyof typeof c.stages] ?? c.stages.request}</p>}
    </div>
    <p className="auth-context-note">{state.status === "verified" ? c.next : c.scope}</p>
    {state.status === "verified" ? <Link className="auth-secondary" href={`/${locale}/auth/continue`} prefetch={false}>{c.continue}</Link> : <>
      {state.status === "challenge-ready" && !expired ? <form className="auth-forms" onSubmit={submit} noValidate>
        <AuthField name="otp" label={c.code} hint={c.hint} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} dir="ltr" value={code} onChange={e => setCode(e.target.value)} disabled={busy} required />
        <p className="auth-context-note">{c.expires} : <bdi>{Math.max(0, Math.ceil(((state.expiresAt ?? 0) - clock) / 1000))}</bdi></p>
        <button type="submit" disabled={busy}>{busy ? c.busy : c.verify}</button>
      </form> : !locked && <button type="button" disabled={busy || cooldown > clock} onClick={() => void run("challenge")}>{state.status === "ready" ? c.prepare : c.restart}</button>}
      <button type="button" className={`auth-secondary ${styles.secondary}`} disabled={busy} onClick={() => void run("state")}>{c.reload}</button>
      {state.code === "signed-out" && <Link className="auth-secondary" href={`/${locale}/sign-in`} prefetch={false}>{c.signIn}</Link>}
      {!locked && <details className="auth-alternatives"><summary>{c.qr}</summary><p className="auth-context-note">{c.qrHint}</p>
        <label htmlFor="existing-qr">{c.qrFile}</label><input id="existing-qr" type="file" accept=".html,.svg,text/html,image/svg+xml" disabled={busy} onChange={async e => {
          const file = e.target.files?.[0]; e.target.value = ""; setQr(""); setQrError(false);
          if (!file) return;
          try { if (file.size > 1048576) throw Error(); setQr(localQrImage(await file.text())); } catch { setQrError(true); }
        }} />
        {qrError && <p role="alert">{c.qrInvalid}</p>}
        {qr && <div className={styles.qr}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Local geometry-only data URI; never a remote asset. */}
          <img src={qr} width={320} height={320} alt={c.qrAlt} />
          <button type="button" className="auth-secondary" onClick={() => setQr("")}>{c.qrClear}</button>
        </div>}
      </details>}
    </>}
  </section>;
}
