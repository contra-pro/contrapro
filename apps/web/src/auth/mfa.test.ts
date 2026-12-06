import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { CookieMethodsServer } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
vi.mock("server-only", () => ({}));
import { createMfaHandler, MfaRateGuard, mfaCookie } from "./mfa-handler";
import { inspectMfa } from "./mfa";
import { AUTH_PROJECT_URL } from "./config";

const origin = "https://contratpro.example";
const subject = "10000000-0000-4000-8000-000000000001";
const session = "20000000-0000-4000-8000-000000000001";
const factor = "30000000-0000-4000-8000-000000000001";
const challenge = "40000000-0000-4000-8000-000000000001";
const now = 1800000000000;
function fixture() {
  const factors = [{ id: factor, factor_type: "totp", status: "unverified" }];
  const claims = { sub: subject, session_id: session, exp: now / 1000 + 3600,
    iss: `${AUTH_PROJECT_URL}/auth/v1`, aud: "authenticated", role: "authenticated", aal: "aal1" };
  let cookies: CookieMethodsServer;
  const auth = {
    getUser: vi.fn(async () => ({ data: { user: { id: subject, factors } }, error: null as unknown })),
    getClaims: vi.fn(async () => ({ data: { claims }, error: null as unknown })),
    mfa: {
      challenge: vi.fn(async () => ({ data: { id: challenge, expires_at: now / 1000 + 120 }, error: null as unknown })),
      verify: vi.fn(async () => {
        factors[0]!.status = "verified"; claims.aal = "aal2";
        await cookies.setAll!([{ name: "sb-synthetic-auth-token", value: "synthetic-upgraded-session", options: { path: "/", sameSite: "lax", secure: true } }], {});
        return { data: {}, error: null as unknown };
      }),
    },
  };
  const client = { auth } as unknown as SupabaseClient;
  let clock = now;
  const handler = createMfaHandler({ origin: () => origin, client: c => { cookies = c; return client; },
    now: () => clock, secret: () => "synthetic-test-only-secret".repeat(3), nonce: () => "a".repeat(64), guard: new MfaRateGuard() });
  const request = (body?: object, cookie = "", locale = "fr", requestOrigin = origin) => new NextRequest(`${origin}/${locale}/auth/security/action`, {
    method: body ? "POST" : "GET", headers: { origin: requestOrigin, cookie, ...(body ? { "content-type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const issue = async () => { const r = await handler(request({ action: "challenge" }), "fr"); return { r, cookie: `${mfaCookie}=${r.cookies.get(mfaCookie)?.value}` }; };
  return { auth, claims, factors, client, handler, request, issue, advance: (ms: number) => { clock += ms; } };
}

describe("existing-factor MFA, current user's SDK and server-verified claims only", () => {
  beforeEach(() => vi.restoreAllMocks());
  it("completes challenge then verify, persists upgraded cookies, and exposes no identity or tokens", async () => {
    const f = fixture(), { r, cookie } = await f.issue();
    expect(r.status).toBe(200); expect(await r.json()).toMatchObject({ status: "challenge-ready" });
    expect(f.auth.mfa.verify).not.toHaveBeenCalled();
    const verified = await f.handler(f.request({ action: "verify", code: "012345" }, cookie), "fr");
    expect(verified.status).toBe(200); expect(await verified.json()).toEqual({ ok: true, status: "verified", factorStatus: "verified", aal2: true });
    expect(verified.cookies.get("sb-synthetic-auth-token")?.value).toBe("synthetic-upgraded-session");
    expect(verified.cookies.get(mfaCookie)?.value).toBe("");
    expect(r.headers.get("set-cookie")).toContain("HttpOnly");
    expect(r.headers.get("set-cookie")).toContain("Secure");
    expect(r.headers.get("cache-control")).toContain("no-store");
    expect(f.auth.mfa.challenge).toHaveBeenCalledExactlyOnceWith({ factorId: factor });
    expect(f.auth.mfa.verify).toHaveBeenCalledExactlyOnceWith({ factorId: factor, challengeId: challenge, code: "012345" });
    const replay = await f.handler(f.request({ action: "verify", code: "012345" }, cookie), "fr");
    expect(replay.status).toBe(409); expect(f.auth.mfa.verify).toHaveBeenCalledTimes(1);
  });
  it("allows an authenticated identity with no application mapping, agency, or platform role", async () => {
    const f = fixture(); expect((await inspectMfa(f.client, now)).subject).toBe(subject);
    const r = await f.handler(f.request(), "ar"); expect(r.status).toBe(200);
    const text = await r.text(); expect(text).not.toMatch(new RegExp([subject, factor, session, "token", "email"].join("|")));
  });
  it.each(["sub", "iss", "aud", "role", "exp", "session_id", "aal"])("rejects invalid JWT %s before any challenge", async key => {
    const f = fixture(); Object.assign(f.claims, { [key]: key === "exp" ? now / 1000 : "invalid" });
    const r = await f.handler(f.request({ action: "challenge" }), "fr"); expect(r.status).toBe(401); expect(f.auth.mfa.challenge).not.toHaveBeenCalled();
  });
  it("rejects absent sessions and invalid cryptographic verification", async () => {
    for (const method of ["getUser", "getClaims"] as const) {
      const f = fixture(); f.auth[method].mockResolvedValueOnce({ data: {} as never, error: { message: "PRIVATE" } });
      expect((await f.handler(f.request(), "fr")).status).toBe(401);
    }
  });
  it.each([[], [{ id: factor, factor_type: "phone", status: "verified" }],
    [{ id: factor, factor_type: "totp", status: "unverified" }, { id: challenge, factor_type: "totp", status: "verified" }]].map(factors => ({ factors })))("fails closed on missing or ambiguous factors", async ({ factors }) => {
    const f = fixture(); f.factors.splice(0, f.factors.length, ...factors);
    expect((await f.handler(f.request({ action: "challenge" }), "fr")).status).toBe(409); expect(f.auth.mfa.challenge).not.toHaveBeenCalled();
  });
  it("supports a previously verified factor in an AAL1 session without enrolling", async () => {
    const f = fixture(); f.factors[0]!.status = "verified";
    expect((await f.issue()).r.status).toBe(200);
  });
  it("never treats password plus an email-OTP authentication method as a real AAL2 elevation", async () => {
    const f = fixture(); f.factors[0]!.status = "verified";
    Object.assign(f.claims, { amr: [{ method: "password", timestamp: now / 1000 }, { method: "otp", timestamp: now / 1000 }] });
    const response = await f.handler(f.request(), "fr");
    expect(await response.json()).toMatchObject({ status: "ready", aal2: false });
    expect(f.auth.mfa.challenge).not.toHaveBeenCalled(); expect(f.auth.mfa.verify).not.toHaveBeenCalled();
  });
  it.each(["http://localhost:3000", "https://foreign.example", "null", ""])("rejects foreign/missing origin %s", async other => {
    const f = fixture(); const r = await f.handler(f.request({ action: "challenge" }, "", "fr", other), "fr");
    expect(r.status).toBe(403); expect(f.auth.getUser).not.toHaveBeenCalled();
  });
  it("rejects arbitrary factor IDs, actions, large bodies, bad locales and malformed OTP locally", async () => {
    for (const body of [{ action: "enroll" }, { action: "challenge", factorId: factor }, { action: "verify", code: "1" }, { action: "verify", code: "١٢٣٤٥٦" }, { action: "verify", code: "x".repeat(1500) }]) {
      const f = fixture(); expect((await f.handler(f.request(body), "fr")).status).toBe(422); expect(f.auth.mfa.challenge).not.toHaveBeenCalled(); expect(f.auth.mfa.verify).not.toHaveBeenCalled();
    }
    const f = fixture(); expect((await f.handler(f.request(), "en")).status).toBe(404);
  });
  it("binds a signed challenge to the exact user, session and factor, rejects tampering and expiry", async () => {
    for (const change of ["user", "session", "factor", "tamper", "expiry"] as const) {
      const f = fixture(); let { cookie } = await f.issue();
      if (change === "user") { f.auth.getUser.mockResolvedValue({ data: { user: { id: challenge, factors: f.factors } }, error: null }); f.claims.sub = challenge; }
      if (change === "session") f.claims.session_id = challenge;
      if (change === "factor") f.factors[0]!.id = challenge;
      if (change === "tamper") cookie += "x";
      if (change === "expiry") f.advance(121000);
      const r = await f.handler(f.request({ action: "verify", code: "012345" }, cookie), "fr");
      expect(r.status).toBe(409); expect(f.auth.mfa.verify).not.toHaveBeenCalled();
    }
  });
  it("retains the challenge on a local format error, without consuming a verification", async () => {
    const f = fixture(), { cookie } = await f.issue();
    expect((await f.handler(f.request({ action: "verify", code: "abc" }, cookie), "fr")).status).toBe(422);
    expect((await f.handler(f.request({ action: "verify", code: "012345" }, cookie), "fr")).status).toBe(200);
  });
  it("separates provider errors and sanitizes messages, codes and HTTP status", async () => {
    const f = fixture(); f.auth.mfa.challenge.mockResolvedValue({ data: {} as never, error: { status: 429, code: "over_request_rate_limit", message: "PRIVATE secret" } });
    const r = await f.handler(f.request({ action: "challenge" }), "fr");
    expect(r.status).toBe(429); expect(await r.text()).not.toMatch(/PRIVATE|secret/); expect(r.headers.get("retry-after")).toBeTruthy();
    expect(f.auth.mfa.challenge).toHaveBeenCalledTimes(1);
  });
  it("never repeats an ambiguous verify and preserves upgraded session cookies if the postcheck fails", async () => {
    const f = fixture(), { cookie } = await f.issue();
    f.auth.mfa.verify.mockImplementation(async () => { throw new Error("PRIVATE network error"); });
    const r = await f.handler(f.request({ action: "verify", code: "012345" }, cookie), "fr");
    expect(r.status).toBe(409); expect(await r.json()).toMatchObject({ code: "outcome-unknown", stage: "verify" });
    const duplicate = await f.handler(f.request({ action: "verify", code: "012345" }, cookie), "fr");
    expect(duplicate.status).toBe(409); expect(f.auth.mfa.verify).toHaveBeenCalledTimes(1);
  });
  it("requires the full server postcheck, never infers success from verify acknowledgement", async () => {
    for (const defect of ["aal1", "unverified", "identity"] as const) {
      const f = fixture(), { cookie } = await f.issue();
      const verify = f.auth.mfa.verify.getMockImplementation()!;
      f.auth.mfa.verify.mockImplementation(async () => { const r = await verify(); if (defect === "aal1") f.claims.aal = "aal1"; if (defect === "unverified") f.factors[0]!.status = "unverified"; if (defect === "identity") f.claims.session_id = challenge; return r; });
      const r = await f.handler(f.request({ action: "verify", code: "012345" }, cookie), "fr");
      expect(r.status).toBe(409); expect(await r.json()).toMatchObject({ code: "outcome-unknown", stage: "postcheck" });
      expect(r.cookies.has("sb-synthetic-auth-token")).toBe(true);
    }
  });
  it("rate limits repeated challenges and refuses replacement of an active challenge", async () => {
    const f = fixture(), { cookie } = await f.issue();
    expect((await f.handler(f.request({ action: "challenge" }, cookie), "fr")).status).toBe(409);
    expect((await f.handler(f.request({ action: "challenge" }), "fr")).status).toBe(429);
    expect(f.auth.mfa.challenge).toHaveBeenCalledTimes(1);
  });
  it("fails closed without the existing server flow secret before contacting Auth", async () => {
    const f = fixture(), h = createMfaHandler({ origin: () => origin, client: () => f.client, now: () => now, secret: () => { throw Error(); }, nonce: () => "a".repeat(64), guard: new MfaRateGuard() });
    expect((await h(f.request({ action: "challenge" }), "fr")).status).toBe(503); expect(f.auth.getUser).not.toHaveBeenCalled();
  });
});
