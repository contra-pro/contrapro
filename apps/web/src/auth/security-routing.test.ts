import { afterEach, expect, it, vi } from "vitest";
import { createRequire } from "node:module";
import { NextRequest } from "next/server";
import type { CookieMethodsServer } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { unstable_doesMiddlewareMatch, unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
vi.mock("server-only", () => ({}));
vi.mock("./config", () => ({ validatePublicConfig: vi.fn() }));
vi.mock("./server", () => ({ serverAuthClient: vi.fn() }));
import nextConfig from "../../next.config";
import { proxy, config } from "../proxy";
import { serverAuthClient } from "./server";
afterEach(()=>vi.unstubAllEnvs());

it.each(["/fr/auth/security", "/ar/auth/security", "/fr/auth/security/action", "/ar/auth/security/action"])("%s: Next routes session refresh and security headers to the page and actions", async path => {
  const url = `http://localhost:3001${path}`;
  expect(unstable_doesMiddlewareMatch({ config, url, nextConfig })).toBe(true);
  const response = await unstable_getResponseFromNextConfig({ url, nextConfig });
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  expect(response.headers.get("x-frame-options")).toBe("DENY");
  expect(response.headers.get("content-security-policy")).toContain("connect-src 'self'");
  expect(response.headers.get("content-security-policy")).toContain("object-src 'none'");
});
it.each(["/en/auth/security", "/fr/auth/security-extra"])("%s: does not widen the security route matcher", path => {
  expect(unstable_doesMiddlewareMatch({ config, url: `http://localhost:3001${path}`, nextConfig })).toBe(false);
});
it("proxy persists refresh cookies without granting authentication or membership through a trusted header", async () => {
  vi.mocked(serverAuthClient).mockImplementation((cookies: CookieMethodsServer) => ({ auth: { getUser: async () => {
    await cookies.setAll!([{ name: "sb-synthetic-auth-token", value: "synthetic-refreshed", options: { path: "/", sameSite: "lax" } }], { "Cache-Control": "private, no-store" });
    return { data: { user: null }, error: null };
  } } }) as unknown as SupabaseClient);
  const r = await proxy(new NextRequest("http://localhost:3001/fr/auth/security"));
  expect(r.cookies.get("sb-synthetic-auth-token")?.value).toBe("synthetic-refreshed");
  expect(r.headers.get("cache-control")).toContain("no-store"); expect(r.headers.has("x-contratpro-user")).toBe(false);
});

it("the explicit development review removes only the real browser eval wrapper, keeping server and CSP protections",async()=>{
 vi.stubEnv("NODE_ENV","development");vi.stubEnv("CONTRATPRO_PLATFORM_EMAIL_REVIEW","1");vi.resetModules();
 const review=(await import("../../next.config")).default;
 const require=createRequire(import.meta.url);
 const EvalPlugin=require("next/dist/build/webpack/plugins/eval-source-map-dev-tool-plugin").default;
 const evalPlugin=new EvalPlugin({}),other={apply(){}};
 const client={devtool:false,plugins:[other,evalPlugin]};
 const hook=review.webpack!;
 const context={dev:true,isServer:false} as Parameters<typeof hook>[1];
 expect(hook(client,context)).toBe(client);expect(client.plugins).toEqual([other]);expect(client.devtool).toBe(false);
 const server={devtool:false,plugins:[evalPlugin]};hook(server,{...context,isServer:true});expect(server.plugins).toEqual([evalPlugin]);
 const response=await unstable_getResponseFromNextConfig({url:"http://localhost:3002/fr/auth/security",nextConfig:review});
 const csp=response.headers.get("content-security-policy")!;expect(csp).not.toContain("unsafe-eval");expect(csp).toContain("connect-src 'self'");
});
it.each(["production","test"])("review configuration is absent in %s",async mode=>{
 vi.stubEnv("NODE_ENV",mode);vi.stubEnv("CONTRATPRO_PLATFORM_EMAIL_REVIEW","1");vi.resetModules();
 expect((await import("../../next.config")).default.webpack).toBeUndefined();
});
it("ordinary development remains unchanged without the explicit review option",async()=>{
 vi.stubEnv("NODE_ENV","development");vi.stubEnv("CONTRATPRO_PLATFORM_EMAIL_REVIEW","0");vi.resetModules();
 expect((await import("../../next.config")).default.webpack).toBeUndefined();
});
