import { renderToStaticMarkup } from "react-dom/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach,expect,it,vi } from "vitest";
vi.mock("server-only",()=>({}));
vi.mock("next/navigation",()=>({notFound:()=>{throw Error("NOT_FOUND");}}));
vi.mock("next/headers",()=>({cookies:async()=>({get:()=>undefined})}));
vi.mock("./server",()=>({componentAuthClient:vi.fn()}));
vi.mock("./config",async importOriginal=>({...await importOriginal<typeof import('./config')>(),publicAuthConfig:vi.fn(()=>({url:"https://gllsiklbvqpxzucvkehw.supabase.co",key:"sb_publishable_synthetic"})),appOrigin:()=>"http://localhost:3001"}));
vi.mock("./platform-email",async importOriginal=>({...await importOriginal<typeof import('./platform-email')>(),platformIssuerKey:vi.fn(()=>"synthetic-private-issuer-never-rendered")}));
import { componentAuthClient } from "./server";
import { platformIssuerKey } from "./platform-email";
import AccountSecurity from "../app/[locale]/auth/security/page";
import { AUTH_PROJECT_URL } from "./config";
import { platformEmailCopy } from "./platform-email-copy";
beforeEach(()=>vi.clearAllMocks());
function sdk(verified=true){return {auth:{getUser:vi.fn(async()=>({data:{user:{id:"10000000-0000-4000-8000-000000000001",email:"admin@example.invalid",email_confirmed_at:"2026-01-01"}},error:null})),getClaims:vi.fn(async()=>({data:{claims:{sub:"10000000-0000-4000-8000-000000000001",session_id:"20000000-0000-4000-8000-000000000001",iss:AUTH_PROJECT_URL+"/auth/v1",aud:"authenticated",role:"authenticated",aal:"aal1",exp:Math.floor(Date.now()/1000)+300}},error:null}))},rpc:vi.fn(async()=>({data:{verified,platformReady:false,expiresAt:Date.now()+600000},error:null}))};}
it.each(["fr","ar"]as const)("%s: renders the real AAL1 email proof without QR, TOTP or agency provisioning",async locale=>{
 const client=sdk();vi.mocked(componentAuthClient).mockResolvedValueOnce(client as unknown as SupabaseClient);
 const html=renderToStaticMarkup(await AccountSecurity({params:Promise.resolve({locale})}));
 expect(html).toContain(platformEmailCopy(locale).verified);expect(html).toContain(platformEmailCopy(locale).unmapped);expect(html).not.toMatch(/Authenticator|QR|TOTP|admin@example|synthetic-private-issuer/);
 expect(client.rpc).toHaveBeenCalledExactlyOnceWith("contratpro_platform_email_status");
});
it("signed-out SSR shows the dedicated password form, without redirecting to agency onboarding",async()=>{
 const client=sdk(false);client.auth.getUser.mockResolvedValueOnce({data:{user:null as never},error:null});vi.mocked(componentAuthClient).mockResolvedValueOnce(client as unknown as SupabaseClient);
 const html=renderToStaticMarkup(await AccountSecurity({params:Promise.resolve({locale:"fr"})}));
 expect(html).toContain('name="password"');expect(html).toContain(platformEmailCopy("fr").login);expect(client.rpc).not.toHaveBeenCalled();
});
it("missing backend configuration fails before Auth; unsupported locale is not found",async()=>{
 vi.mocked(platformIssuerKey).mockImplementationOnce(()=>{throw Error("PRIVATE");});
 const html=renderToStaticMarkup(await AccountSecurity({params:Promise.resolve({locale:"fr"})}));
 expect(html).toContain(platformEmailCopy("fr").errors.unavailable);expect(html).not.toContain("PRIVATE");expect(componentAuthClient).not.toHaveBeenCalled();
 await expect(AccountSecurity({params:Promise.resolve({locale:"en"})})).rejects.toThrow("NOT_FOUND");
});
it("SSR initialization exposes only an actionable sanitized RPC failure, not a fake signed-out or verified state",async()=>{
 const warning=vi.spyOn(console,"warn").mockImplementation(()=>{}),client=sdk(false);
 client.rpc.mockResolvedValueOnce({data:null,error:{code:"42501",message:"PRIVATE SQL email@example.invalid"},status:403} as never);vi.mocked(componentAuthClient).mockResolvedValueOnce(client as unknown as SupabaseClient);
 try{const html=renderToStaticMarkup(await AccountSecurity({params:Promise.resolve({locale:"fr"})}));expect(html).toContain("proof-status");expect(html).toContain("42501");expect(html).toContain("HTTP 403");expect(html).not.toMatch(/PRIVATE|example.invalid|name="password"/);expect(JSON.stringify(warning.mock.calls)).not.toMatch(/PRIVATE|example.invalid/);}finally{warning.mockRestore();}
});
