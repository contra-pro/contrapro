import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { NextRequest, type NextResponse } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { AUTH_PROJECT_URL } from "./config";
import { handlePasswordAuth, recoveryCookie } from "./password";
import { serverAuthClient } from "./server";

vi.mock("server-only", () => ({}));
afterEach(() => vi.unstubAllEnvs());

const origin = "https://dev.smartrentsign.com";
const attestation = "e".repeat(64);
const flow = "a".repeat(64);
const sdkVerifier = "sb-gllsiklbvqpxzucvkehw-auth-token-code-verifier";
const subject = "10000000-0000-4000-8000-000000000001";
const code = "synthetic-single-use-code";

function fixture(locale: "fr" | "ar") {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", AUTH_PROJECT_URL);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_synthetic");
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("CONTRATPRO_DEV_INGRESS_KEY", attestation);
  vi.stubEnv("CONTRATPRO_E1_SESSION_DIAGNOSTICS", "0");

  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const kid = `offline-password-${locale}`;
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const claims = { sub: subject, session_id: "20000000-0000-4000-8000-000000000001", exp: expires,
    iat: expires - 3600, iss: `${AUTH_PROJECT_URL}/auth/v1`, aud: "authenticated", role: "authenticated" };
  const encoded = [{ alg: "RS256", kid }, claims].map(value => Buffer.from(JSON.stringify(value)).toString("base64url")).join(".");
  const jwt = `${encoded}.${sign("RSA-SHA256", Buffer.from(encoded), privateKey).toString("base64url")}`;
  const user = { id: subject, email_confirmed_at: "2026-01-01", aud: "authenticated", role: "authenticated" };
  const callbackPath = `/${locale}/auth/password-callback`;
  const flowCookie = `contratpro-password-flow-${locale}`;
  let challenge = "";
  let mailError = false;
  const transport = vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    expect(url.origin).toBe(AUTH_PROJECT_URL);
    if (url.pathname === "/auth/v1/recover") {
      expect(init?.method).toBe("POST");
      expect(url.searchParams.get("redirect_to")).toBe(`${origin}${callbackPath}?flow=${flow}`);
      const body = JSON.parse(String(init?.body));
      expect(body.code_challenge_method).toBe("s256");
      if (mailError) return Response.json({ error_code: "over_email_send_rate_limit", msg: "PRIVATE MESSAGE" }, { status: 429 });
      challenge = body.code_challenge;
      return Response.json({});
    }
    if (url.pathname === "/auth/v1/token") {
      expect(url.searchParams.get("grant_type")).toBe("pkce");
      const body = JSON.parse(String(init?.body));
      expect(body.auth_code).toBe(code);
      expect(createHash("sha256").update(body.code_verifier).digest("base64url")).toBe(challenge);
      return Response.json({ user, access_token: jwt, refresh_token: "offline-refresh",
        token_type: "bearer", expires_in: 3600, expires_at: expires });
    }
    if (url.pathname === "/auth/v1/user") {
      expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${jwt}`);
      return Response.json(user);
    }
    if (url.pathname === "/auth/v1/.well-known/jwks.json") {
      return Response.json({ keys: [{ ...publicKey.export({ format: "jwk" }), kid, alg: "RS256", use: "sig" }] });
    }
    throw new Error("UNEXPECTED_PASSWORD_TEST_REQUEST");
  });
  const cookies = new Map<string, string>();
  const collect = (response: NextResponse) => {
    for (const cookie of response.cookies.getAll()) {
      if (cookie.maxAge === 0) cookies.delete(cookie.name);
      else cookies.set(cookie.name, cookie.value);
    }
  };
  const diagnostic = vi.fn();
  const deps = { origin: () => origin, client: (methods: Parameters<typeof serverAuthClient>[0]) => serverAuthClient(methods, transport),
    nonce: () => flow, now: Date.now, secret: () => "offline-recovery-secret".repeat(3), diagnostic };
  const request = (path: string, body?: URLSearchParams) => new NextRequest(`http://localhost:3010${path}`, {
    headers: { host: "dev.smartrentsign.com", "x-forwarded-proto": "https", "x-contratpro-dev-ingress": attestation,
      cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join("; "),
      ...(body ? { origin, "content-type": "application/x-www-form-urlencoded" } : {}) },
    method: body ? "POST" : "GET", ...(body ? { body } : {}),
  });
  const start = () => handlePasswordAuth(request(`/${locale}/auth/forgot-password`,
    new URLSearchParams({ email: "recovery@example.invalid" })), locale, "forgot-password", deps);
  const finish = (query = `flow=${flow}&code=${code}`) =>
    handlePasswordAuth(request(`${callbackPath}?${query}`), locale, "password-callback", deps);
  const exchanges = () => transport.mock.calls.filter(([input]) => String(input).includes("/auth/v1/token")).length;
  return { start, finish, exchanges, collect, cookies, flowCookie, callbackPath, diagnostic, rejectMail: () => { mailError = true; } };
}

it.each(["fr", "ar"] as const)("%s completes canonical HTTPS recovery with the installed PKCE SDK", async locale => {
  const f = fixture(locale);
  const sent = await f.start();
  expect(sent.headers.get("location")).toBe(`${origin}/${locale}/forgot-password?status=recovery-sent`);
  expect(sent.cookies.get(sdkVerifier)).toMatchObject({ path: "/", sameSite: "lax", secure: true });
  expect(sent.cookies.get(sdkVerifier)?.domain).toBeUndefined();
  expect(sent.cookies.get(f.flowCookie)).toMatchObject({
    path: f.callbackPath, sameSite: "lax", secure: true, httpOnly: true, maxAge: 3600,
  });
  expect(sent.cookies.get(f.flowCookie)?.domain).toBeUndefined();
  f.collect(sent);

  const stale = await f.finish(`flow=${"b".repeat(64)}&code=stale-code`);
  expect(stale.headers.get("location")).toContain("status=expired-link");
  expect(f.exchanges()).toBe(0);
  expect(stale.cookies.get(f.flowCookie)).toBeUndefined();
  expect(f.diagnostic).toHaveBeenCalledWith(expect.objectContaining({ code: "callback_flow_mismatch" }));
  f.collect(stale);

  const invalid = await f.finish(`flow=${flow}&error=access_denied&error_code=otp_expired&error_description=PRIVATE`);
  expect(invalid.headers.get("location")).toContain("status=expired-link");
  expect(invalid.cookies.get(f.flowCookie)).toBeUndefined();
  expect(f.diagnostic).toHaveBeenCalledWith(expect.objectContaining({ code: "callback_link_expired" }));
  expect(JSON.stringify(f.diagnostic.mock.calls)).not.toMatch(/PRIVATE|stale-code|synthetic-single-use-code/);

  const verified = await f.finish();
  expect(verified.headers.get("location")).toBe(`${origin}/${locale}/reset-password`);
  expect(verified.headers.get("referrer-policy")).toBe("no-referrer");
  expect(verified.cookies.get(recoveryCookie)).toMatchObject({ path: "/", sameSite: "lax", secure: true, httpOnly: true, maxAge: 600 });
  expect(verified.cookies.get(f.flowCookie)?.maxAge).toBe(0);
  f.collect(verified);
  const replay = await f.finish();
  expect(replay.headers.get("location")).toContain("status=expired-link");
  expect(f.exchanges()).toBe(1);
});

it.each(["fr", "ar"] as const)("%s identifies a missing verifier without contacting the token endpoint", async locale => {
  const f = fixture(locale);
  f.collect(await f.start());
  f.cookies.delete(sdkVerifier);
  const rejected = await f.finish();
  expect(f.exchanges()).toBe(0);
  expect(rejected.headers.get("location")).toContain("status=expired-link");
  expect(f.diagnostic).toHaveBeenCalledWith(expect.objectContaining({ code: "pkce_code_verifier_not_found" }));
});

it.each(["fr", "ar"] as const)("%s preserves a pending request if the replacement send is refused", async locale => {
  const f = fixture(locale);
  f.collect(await f.start());
  const originalVerifier = f.cookies.get(sdkVerifier);
  f.rejectMail();
  const refused = await f.start();
  expect(refused.headers.get("location")).toBe(`${origin}/${locale}/forgot-password?status=recovery-sent`);
  expect(refused.cookies.get(f.flowCookie)).toBeUndefined();
  f.collect(refused);
  expect(f.cookies.get(sdkVerifier)).toBe(originalVerifier);
  expect(f.diagnostic).toHaveBeenCalledWith(expect.objectContaining({
    code: "over_email_send_rate_limit", httpStatus: 429, stage: "recovery-request",
  }));
  expect((await f.finish()).headers.get("location")).toBe(`${origin}/${locale}/reset-password`);
});
