import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicAuthConfig } from "./config";
import { createSessionObserver, bindSessionObserver, observeCookies, observeAuthFetch } from "./session-observer";

export function serverAuthClient(cookieMethods: CookieMethodsServer, transport: typeof fetch = fetch, diagnosticScope: "route" | "proxy" | "component" = "route") {
  const { url, key } = publicAuthConfig();
  const observer = createSessionObserver(process.env, undefined, diagnosticScope);
  const writeCookies = cookieMethods.setAll;
  const observedCookies = observer ? { ...cookieMethods,
    getAll: async () => { const all = await cookieMethods.getAll(); observeCookies(observer, "cookies-read", all ?? []); return all; },
    ...(writeCookies ? { setAll: (...args: Parameters<NonNullable<CookieMethodsServer["setAll"]>>) => {
      observeCookies(observer, "cookies-write", args[0]); return writeCookies(...args);
    } } : {}),
  } : cookieMethods;
  const observedTransport = observeAuthFetch(transport, observer);
  const client = createServerClient(url, key, {
    cookies: observedCookies,
    cookieOptions: { path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production" },
    global: { fetch: (input, init) => observedTransport(input, { ...init, cache: "no-store",
      signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(7000)]) : AbortSignal.timeout(7000) }) },
  });
  bindSessionObserver(client, observer);
  return client;
}

// Server Components only read cookies. Proxy handles refresh writes before rendering.
export async function componentAuthClient() {
  const store = await cookies();
  return serverAuthClient({ getAll: () => store.getAll(), setAll: () => {} }, fetch, "component");
}
