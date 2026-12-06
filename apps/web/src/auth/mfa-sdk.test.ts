import { generateKeyPairSync, sign } from "node:crypto";
import { expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
vi.mock("server-only", () => ({}));
import { serverAuthClient } from "./server";
import { createMfaHandler, MfaRateGuard, mfaCookie } from "./mfa-handler";
import { AUTH_PROJECT_URL } from "./config";

it("actual SSR SDK verifies signed JWT/JWKS, upgrades fragmented cookies, and a fresh request validates AAL2 without any network", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", AUTH_PROJECT_URL); vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_synthetic_test_only");
  vi.stubEnv("CONTRATPRO_E1_SESSION_DIAGNOSTICS", "0");
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const subject = "10000000-0000-4000-8000-000000000001", session = "20000000-0000-4000-8000-000000000001";
  const factor = "30000000-0000-4000-8000-000000000001", challenge = "40000000-0000-4000-8000-000000000001";
  const exp = Math.floor(Date.now() / 1000) + 3600;
  let verified = false;
  const user = () => ({ id: subject, aud: "authenticated", role: "authenticated", factors: [{ id: factor, factor_type: "totp", status: verified ? "verified" : "unverified" }] });
  const jwt = (aal: string) => { const value = [Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT", kid: "offline-mfa-key" })).toString("base64url"),
    Buffer.from(JSON.stringify({ sub: subject, session_id: session, exp, iat: exp - 3600, iss: `${AUTH_PROJECT_URL}/auth/v1`, aud: "authenticated", role: "authenticated", aal })).toString("base64url")].join(".");
    return `${value}.${sign("RSA-SHA256", Buffer.from(value), privateKey).toString("base64url")}`; };
  const sessionData = (aal: string) => ({ access_token: jwt(aal), token_type: "bearer", refresh_token: "synthetic-refresh-not-a-secret", expires_at: exp, expires_in: 3600, user: user() });
  const requests: string[] = [];
  const transport: typeof fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    expect(url.origin).toBe(AUTH_PROJECT_URL); requests.push(`${init?.method ?? "GET"} ${url.pathname}`);
    const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
    if (url.pathname === "/auth/v1/user") return json(user());
    if (url.pathname === "/auth/v1/.well-known/jwks.json") return json({ keys: [{ ...publicKey.export({ format: "jwk" }), kid: "offline-mfa-key", alg: "RS256", use: "sig" }] });
    if (url.pathname === `/auth/v1/factors/${factor}/challenge`) return json({ id: challenge, expires_at: Math.floor(Date.now() / 1000) + 120 });
    if (url.pathname === `/auth/v1/factors/${factor}/verify`) { expect(JSON.parse(String(init?.body))).toEqual({ challenge_id: challenge, code: "012345" }); verified = true; return json(sessionData("aal2")); }
    throw new Error("UNEXPECTED_OFFLINE_SDK_REQUEST");
  };
  const handler = createMfaHandler({ origin: () => "http://localhost:3001", client: cookies => serverAuthClient(cookies, transport), secret: () => "synthetic-existing-flow-secret".repeat(3), now: Date.now, nonce: () => "a".repeat(64), guard: new MfaRateGuard() });
  const jar = new Map<string, string>();
  const encoded = `base64-${Buffer.from(JSON.stringify(sessionData("aal1"))).toString("base64url")}`;
  // Deliberate initial chunks exercise SSR reconstruction and cleanup after the upgrade.
  const cookieName = "sb-gllsiklbvqpxzucvkehw-auth-token";
  jar.set(cookieName + ".0", encoded.slice(0, 700)); jar.set(cookieName + ".1", encoded.slice(700));
  const request = (body?: object) => new NextRequest("http://localhost:3001/fr/auth/security/action", { method: body ? "POST" : "GET", headers: {
    origin: "http://localhost:3001", cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), ...(body ? { "Content-Type": "application/json" } : {}),
  }, ...(body ? { body: JSON.stringify(body) } : {}) });
  try {
    const issued = await handler(request({ action: "challenge" }), "fr"); expect(issued.status).toBe(200);
    for (const c of issued.cookies.getAll()) if (c.value) jar.set(c.name, c.value); else jar.delete(c.name);
    const result = await handler(request({ action: "verify", code: "012345" }), "fr");
    expect(result.status).toBe(200); expect(await result.json()).toMatchObject({ status: "verified", aal2: true });
    expect(result.cookies.getAll().some(c => c.name.startsWith(cookieName) && c.value)).toBe(true);
    for (const c of result.cookies.getAll()) if (c.value) jar.set(c.name, c.value); else jar.delete(c.name);
    expect(jar.has(mfaCookie)).toBe(false);
    const fresh = await handler(request(), "fr"); expect(await fresh.json()).toMatchObject({ status: "verified", aal2: true });
    const bad = sessionData("aal2"), parts = bad.access_token.split(".");
    parts[2] = (parts[2]!.startsWith("A") ? "B" : "A") + parts[2]!.slice(1); bad.access_token = parts.join(".");
    jar.clear(); jar.set(cookieName, `base64-${Buffer.from(JSON.stringify(bad)).toString("base64url")}`);
    const rejected = await handler(request({ action: "challenge" }), "fr");
    expect(rejected.status).not.toBe(200); expect(await rejected.text()).not.toContain(bad.access_token);
    expect(requests.filter(r => r.endsWith("/challenge"))).toHaveLength(1); expect(requests.filter(r => r.endsWith("/verify"))).toHaveLength(1);
    expect(requests.some(r => /enroll|admin|token|rpc/.test(r))).toBe(false);
  } finally { vi.unstubAllEnvs(); }
});
