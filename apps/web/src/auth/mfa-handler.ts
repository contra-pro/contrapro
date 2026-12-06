import "server-only";
import { matchesAppOrigin } from "./request-origin";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CookieMethodsServer, CookieOptions } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { appOrigin } from "./config";
import { isLocale } from "../i18n/locales";
import { serverAuthClient } from "./server";
import { recoverySecret } from "./password";
import { inspectMfa, MfaFault, mfaProviderFault, mfaPublicState, mfaUuid, type MfaIdentity } from "./mfa";

export const mfaCookie = "contratpro-mfa-challenge";
const lifetime = 600000;
type Attempt = { subject: string; sessionId: string; factorId: string; challengeId: string | null;
  nonce: string; expiresAt: number; state: "pending" | "blocked" };
const sign = (value: string, secret: string) => createHmac("sha256", secret).update(`contratpro.mfa.v1:${value}`).digest("hex");
function encode(attempt: Attempt, secret: string) { const value = Buffer.from(JSON.stringify(attempt)).toString("base64url"); return `${value}.${sign(value, secret)}`; }
function decode(value: string | undefined, secret: string, now: number): Attempt | null {
  try {
    if (!value || value.length > 2048) return null;
    const [payload, signature, extra] = value.split(".");
    if (!payload || !signature || extra || !/^[a-f0-9]{64}$/.test(signature) || !timingSafeEqual(Buffer.from(signature), Buffer.from(sign(payload, secret)))) return null;
    const a = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Attempt;
    return mfaUuid(a.subject) && mfaUuid(a.sessionId) && mfaUuid(a.factorId) && (a.challengeId === null || mfaUuid(a.challengeId)) &&
      /^[a-f0-9]{64}$/.test(a.nonce) && ["pending", "blocked"].includes(a.state) && Number.isSafeInteger(a.expiresAt) && a.expiresAt > now && a.expiresAt <= now + lifetime ? a : null;
  } catch { return null; }
}
function matches(a: Attempt, identity: MfaIdentity) { return a.subject === identity.subject && a.sessionId === identity.sessionId && a.factorId === identity.factor.id; }

/** Bounded single-process abuse/replay protection. Supabase also enforces its own limits and one-use challenges.
 * Multi-instance public deployment requires a shared limiter; no claim of distributed protection here. */
export class MfaRateGuard {
  private entries = new Map<string, { until: number; challenges: number; verifies: number; last: number; used: Set<string>; blocked: boolean }>();
  private entry(subject: string, now: number) {
    for (const [key, entry] of this.entries) if (entry.until <= now) this.entries.delete(key);
    let e = this.entries.get(subject);
    if (!e) {
      if (this.entries.size >= 2048) throw new MfaFault("rate-limited", 429);
      e = { until: now + lifetime, challenges: 0, verifies: 0, last: 0, used: new Set(), blocked: false }; this.entries.set(subject, e);
    }
    return e;
  }
  take(subject: string, action: "challenge" | "verify", now: number, nonce?: string) {
    const e = this.entry(subject, now);
    if (e.blocked || (nonce && e.used.has(nonce))) throw new MfaFault("outcome-unknown", 409);
    if (action === "challenge") {
      if (e.challenges >= 5 || now - e.last < 30000) throw new MfaFault("rate-limited", 429);
      e.challenges++; e.last = now;
    } else {
      if (e.verifies >= 5) throw new MfaFault("rate-limited", 429);
      e.verifies++; if (nonce) e.used.add(nonce);
    }
  }
  block(subject: string, now: number) { this.entry(subject, now).blocked = true; }
}
type Dependencies = { origin: () => string; client: (cookies: CookieMethodsServer) => SupabaseClient;
  now: () => number; secret: () => string; nonce: () => string; guard: MfaRateGuard };
async function body(request: NextRequest): Promise<{ action: "challenge" } | { action: "verify"; code: string }> {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") throw new MfaFault("invalid-request", 422);
  const reader = request.body?.getReader(); if (!reader) throw new MfaFault("invalid-request", 422);
  const chunks: Uint8Array[] = []; let size = 0;
  try { while (true) { const part = await reader.read(); if (part.done) break; size += part.value.length;
    if (size > 1024) { await reader.cancel(); throw new MfaFault("invalid-request", 422); } chunks.push(part.value); }
    const v = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
    if (v && v.action === "challenge" && Object.keys(v).length === 1) return { action: "challenge" };
    if (v && v.action === "verify" && Object.keys(v).length === 2 && typeof v.code === "string" && /^[0-9]{6}$/.test(v.code)) return { action: "verify", code: v.code };
    throw new MfaFault("invalid-code", 422);
  } catch (e) { throw e instanceof MfaFault ? e : new MfaFault("invalid-request", 422); }
  finally { reader.releaseLock(); }
}

export function createMfaHandler(d: Dependencies) {
  return async (request: NextRequest, locale: string): Promise<NextResponse> => {
    const headers = { "Cache-Control": "private, no-store, max-age=0, must-revalidate", "Referrer-Policy": "no-referrer", Pragma: "no-cache" };
    const pending = new Map<string, { value: string; options: CookieOptions }>();
    let stage = "request", attempt: Attempt | null = null, secret = "", secure = true;
    const finish = (value: object, status = 200) => { const r = NextResponse.json(value, { status, headers });
      for (const [name, c] of pending) r.cookies.set(name, c.value, c.options);
      if (status === 429) r.headers.set("Retry-After", "60"); return r; };
    const cookie = (a: Attempt | null) => pending.set(mfaCookie, { value: a ? encode(a, secret) : "",
      options: { path: "/", httpOnly: true, secure, sameSite: "strict", maxAge: a ? Math.max(1, Math.ceil((a.expiresAt - d.now()) / 1000)) : 0 } });
    try {
      if (!isLocale(locale)) return finish({ ok: false, code: "invalid-request", stage }, 404);
      const origin = appOrigin(d.origin()); secure = origin.startsWith("https:");
      if (!matchesAppOrigin(request, origin) || request.nextUrl.search || !["GET", "POST"].includes(request.method) ||
        (request.method === "POST" && request.headers.get("origin") !== origin) || request.headers.get("sec-fetch-site") === "cross-site") return finish({ ok: false, code: "invalid-request", stage }, 403);
      const input = request.method === "POST" ? await body(request) : null;
      stage = "configuration"; secret = d.secret(); if (secret.length < 32 || secret.length > 512) throw new MfaFault("unavailable", 503);
      stage = "identity";
      const client = d.client({ getAll: () => request.cookies.getAll(), setAll: cookies => { for (const c of cookies) { request.cookies.set(c.name, c.value); pending.set(c.name, c); } } });
      const identity = await inspectMfa(client, d.now());
      const raw = request.cookies.get(mfaCookie)?.value;
      attempt = decode(raw, secret, d.now());
      if (!input) {
        if (identity.aal2 && identity.factor.status === "verified") { cookie(null); return finish(mfaPublicState(identity)); }
        if (attempt && matches(attempt, identity)) {
          if (attempt.state === "blocked") throw new MfaFault("outcome-unknown", 409);
          return finish({ ...mfaPublicState(identity), status: "challenge-ready", expiresAt: attempt.expiresAt });
        }
        return finish(mfaPublicState(identity));
      }
      if (input.action === "challenge") {
        if (identity.aal2 && identity.factor.status === "verified") return finish(mfaPublicState(identity));
        if (attempt && matches(attempt, identity)) throw new MfaFault(attempt.state === "pending" ? "challenge-active" : "outcome-unknown", 409);
        d.guard.take(identity.subject, "challenge", d.now());
        const nonce = d.nonce(); if (!/^[a-f0-9]{64}$/.test(nonce)) throw new MfaFault("unavailable", 503);
        attempt = { subject: identity.subject, sessionId: identity.sessionId, factorId: identity.factor.id, challengeId: null, nonce,
          expiresAt: Math.min(d.now() + lifetime, identity.expiresAt), state: "blocked" };
        stage = "challenge";
        const r = await client.auth.mfa.challenge({ factorId: identity.factor.id });
        if (r.error) throw mfaProviderFault(r.error);
        if (!mfaUuid(r.data.id) || typeof r.data.expires_at !== "number" || !Number.isSafeInteger(r.data.expires_at * 1000) || r.data.expires_at * 1000 <= d.now()) throw new MfaFault("outcome-unknown", 409);
        attempt.challengeId = r.data.id; attempt.expiresAt = Math.min(attempt.expiresAt, r.data.expires_at * 1000); attempt.state = "pending";
        cookie(attempt); return finish({ ok: true, status: "challenge-ready", factorStatus: identity.factor.status, aal2: false, expiresAt: attempt.expiresAt });
      }
      if (!attempt || !matches(attempt, identity) || attempt.state !== "pending" || !attempt.challengeId) throw new MfaFault(attempt?.state === "blocked" ? "outcome-unknown" : "challenge-expired", 409);
      d.guard.take(identity.subject, "verify", d.now(), attempt.nonce);
      attempt.state = "blocked";
      stage = "verify";
      const r = await client.auth.mfa.verify({ factorId: identity.factor.id, challengeId: attempt.challengeId, code: input.code });
      if (r.error) throw mfaProviderFault(r.error);
      stage = "postcheck";
      const after = await inspectMfa(client, d.now());
      if (!matches(attempt, after) || after.factor.status !== "verified" || !after.aal2) throw new MfaFault("outcome-unknown", 409);
      cookie(null); return finish(mfaPublicState(after));
    } catch (e) {
      const remote = ["challenge", "verify", "postcheck"].includes(stage);
      const fault = stage === "postcheck" ? new MfaFault("outcome-unknown", 409) : e instanceof MfaFault ? e : new MfaFault(remote ? "outcome-unknown" : "unavailable", remote ? 409 : 503);
      if (remote && attempt) {
        if (fault.code === "outcome-unknown") { attempt.state = "blocked"; d.guard.block(attempt.subject, d.now()); cookie(attempt); }
        else cookie(null);
      }
      return finish({ ok: false, code: fault.code, stage, ...(fault.providerStatus ? { providerStatus: fault.providerStatus } : {}), ...(fault.authCode ? { authCode: fault.authCode } : {}) }, fault.status);
    }
  };
}
export const handleMfa = createMfaHandler({ origin: () => appOrigin(process.env.CONTRATPRO_APP_ORIGIN), client: serverAuthClient,
  secret: recoverySecret, now: Date.now, nonce: () => randomBytes(32).toString("hex"), guard: new MfaRateGuard() });
