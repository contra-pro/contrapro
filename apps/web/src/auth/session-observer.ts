// Passive E1 server diagnostics. No authorization result, token or cookie value is changed.
// This module is only activated by the server factory; no diagnostic endpoint or client flag exists.
type Event = "cookies-read" | "cookies-write" | "auth-fetch" | "get-user" | "get-claims";
type Fields = Record<string, boolean | number | string>;
export type SessionObserver = (event: Event, fields: Fields) => void;
const observers = new WeakMap<object, SessionObserver>();
let serial = 0, processBudget = 1000;
const events = new Set<Event>(["cookies-read", "cookies-write", "auth-fetch", "get-user", "get-claims"]);
const booleanFields = new Set(["mainPresent", "verifierPresent", "userPresent", "errorPresent", "claimsPresent", "subjectPresent", "subjectIsUuid", "subjectMatches", "issuerMatches", "audienceMatches", "expiryValid", "expTypeValid", "claimsAccepted"]);
const numericFields = new Set(["fragments", "removed", "stored"]);
const codes = new Set(["none", "unknown", "session_missing", "transport", "timeout", "jwt_invalid", "token_response_invalid", "bad_jwt", "session_expired", "session_not_found", "refresh_token_not_found", "refresh_token_already_used", "invalid_credentials", "unexpected_failure", "request_timeout", "over_request_rate_limit", "user_not_found", "user_banned"]);
const routes = new Set(["user", "jwks", "refresh", "password"]);

export function createSessionObserver(env: Record<string, string | undefined> = process.env,
  sink: (line: string) => void = line => console.info("[contratpro-e1-session]", line), scope: "route" | "proxy" | "component" = "route"): SessionObserver | undefined {
  if (env.CONTRATPRO_E1_SESSION_DIAGNOSTICS !== "1" || env.CONTRATPRO_APP_ORIGIN !== "http://localhost:3000" ||
    env.NEXT_PUBLIC_SUPABASE_URL !== "https://gllsiklbvqpxzucvkehw.supabase.co" || !["production", "development"].includes(env.NODE_ENV ?? "")) return undefined;
  const client = ++serial; let budget = 200;
  return (event, fields) => {
    try {
      if (!events.has(event) || budget <= 0 || processBudget <= 0) return;
      const safe: Fields = {};
      for (const [key, value] of Object.entries(fields)) {
        if (booleanFields.has(key) && typeof value === "boolean") safe[key] = value;
        else if (numericFields.has(key) && typeof value === "number" && Number.isSafeInteger(value) && value >= 0) safe[key] = Math.min(value, 20);
        else if (key === "status" && typeof value === "number" && Number.isSafeInteger(value) && value >= 100 && value <= 599) safe[key] = value;
        else if (key === "code" && typeof value === "string") safe.code = codes.has(value) ? value : "unknown";
        else if (key === "route" && typeof value === "string" && routes.has(value)) safe.route = value;
      }
      budget--; processBudget--;
      sink(JSON.stringify({ event, client, scope, time: new Date().toISOString(), ...safe }));
    } catch { /* Diagnostics never affect session/authorization behaviour. */ }
  };
}
export function bindSessionObserver(client: object, observer: SessionObserver | undefined) { if (observer) observers.set(client, observer); }
export function sessionObserverFor(client: object) { return observers.get(client); }
function emit(observer: SessionObserver, event: Event, fields: Fields) { try { observer(event, fields); } catch { /* Observer failure cannot alter fetch. */ } }
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
function errorFields(error: unknown): Fields {
  if (!error) return { errorPresent: false, code: "none" };
  try {
    const e = record(error) ? error : {};
    const name = typeof e.name === "string" ? e.name : "";
    let code = typeof e.code === "string" && codes.has(e.code) ? e.code : "unknown";
    if (code === "unknown") code = name === "AuthSessionMissingError" ? "session_missing" : name === "AuthRetryableFetchError" ? "transport" :
      ["TimeoutError", "AbortError"].includes(name) ? "timeout" : name === "AuthInvalidJwtError" ? "jwt_invalid" : name === "AuthInvalidTokenResponseError" ? "token_response_invalid" : "unknown";
    return { errorPresent: true, code, ...(typeof e.status === "number" && Number.isSafeInteger(e.status) && e.status >= 100 && e.status <= 599 ? { status: e.status } : {}) };
  } catch { return { errorPresent: true, code: "unknown" }; }
}
export function observeCookies(observer: SessionObserver | undefined, event: "cookies-read" | "cookies-write", cookies: readonly { name: string; options?: { maxAge?: number } }[]) {
  if (!observer) return;
  try {
    const prefix = "sb-gllsiklbvqpxzucvkehw-auth-token";
    const relevant = cookies.filter(c => c.name === prefix || /^sb-gllsiklbvqpxzucvkehw-auth-token\.\d+$/.test(c.name));
    observer(event, { mainPresent: relevant.some(c => c.name === prefix), fragments: relevant.filter(c => c.name !== prefix).length,
      verifierPresent: cookies.some(c => c.name === prefix + "-code-verifier"),
      ...(event === "cookies-write" ? { removed: relevant.filter(c => c.options?.maxAge === 0).length, stored: relevant.filter(c => c.options?.maxAge !== 0).length } : {}) });
  } catch { /* Never read/serialize cookie values or modify the supplied array. */ }
}
export function observeUser(observer: SessionObserver | undefined, user: unknown, error: unknown) {
  if (!observer) return;
  try { observer("get-user", { userPresent: !!user, ...errorFields(error) }); } catch { /* Passive. */ }
}
export function observeClaims(observer: SessionObserver | undefined, claims: unknown, error: unknown, subject: string, now: number, expectedIssuer: string) {
  if (!observer) return;
  try {
    const present = record(claims), c = present ? claims : {};
    const subjectPresent = typeof c.sub === "string", subjectIsUuid = subjectPresent && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c.sub as string), subjectMatches = c.sub === subject;
    const issuerMatches = c.iss === expectedIssuer, audienceMatches = c.aud === "authenticated";
    const expTypeValid = typeof c.exp === "number" && Number.isSafeInteger(c.exp) && Number.isSafeInteger(c.exp * 1000);
    const expiryValid = expTypeValid && (c.exp as number) * 1000 > now;
    observer("get-claims", { claimsPresent: present, subjectPresent, subjectIsUuid, subjectMatches, issuerMatches, audienceMatches, expTypeValid, expiryValid,
      claimsAccepted: !error && present && subjectIsUuid && subjectMatches && issuerMatches && audienceMatches && expiryValid, ...errorFields(error) });
  } catch { /* Claim values never escape this function. */ }
}
function routeFor(input: Parameters<typeof fetch>[0], init?: RequestInit) {
  try {
    const u = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (u.origin !== "https://gllsiklbvqpxzucvkehw.supabase.co") return undefined;
    if (u.pathname === "/auth/v1/user" && method === "GET") return "user";
    if (u.pathname === "/auth/v1/.well-known/jwks.json" && method === "GET") return "jwks";
    if (u.pathname === "/auth/v1/token" && method === "POST") return u.searchParams.get("grant_type") === "refresh_token" ? "refresh" : u.searchParams.get("grant_type") === "password" ? "password" : undefined;
  } catch { /* Do not inspect headers, body or token arguments. */ }
  return undefined;
}
export function observeAuthFetch(transport: typeof fetch, observer: SessionObserver | undefined): typeof fetch {
  if (!observer) return transport;
  return async (input, init) => {
    const route = routeFor(input, init);
    try {
      const response = await transport(input, init);
      if (route) emit(observer, "auth-fetch", { route, status: response.status });
      return response;
    } catch (error) {
      if (route) emit(observer, "auth-fetch", { route, ...errorFields(error) });
      throw error;
    }
  };
}
