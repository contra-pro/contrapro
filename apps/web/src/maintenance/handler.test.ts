import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { NextRequest } from "next/server";
vi.mock("server-only",()=>({}));
const m=vi.hoisted(()=>({subject:vi.fn(),proof:vi.fn(),rpc:vi.fn()}));
vi.mock("../auth/server",()=>({serverAuthClient:()=>({rpc:m.rpc})}));
vi.mock("../auth/identity",()=>({verifiedSubject:m.subject}));
vi.mock("../auth/platform-email",()=>({requirePlatformEmail:m.proof}));
import { handleMaintenance } from "./handler";
const origin="https://contratpro.example";
const request=(from=origin)=>new NextRequest(`${origin}/api/maintenance`,{method:"POST",headers:{origin:from,"Content-Type":"application/json"},body:JSON.stringify({action:"status",input:{}})});
beforeEach(()=>{vi.resetAllMocks();vi.stubEnv("CONTRATPRO_APP_ORIGIN",origin);vi.stubEnv("CONTRATPRO_A5_VERIFIED","true");m.subject.mockResolvedValue({subject:"synthetic"});m.proof.mockResolvedValue({subject:"synthetic"});m.rpc.mockResolvedValue({data:{ready:true},error:null});});
afterEach(()=>vi.unstubAllEnvs());
it("retains feature gate and origin protection before any privileged RPC",async()=>{
 vi.stubEnv("CONTRATPRO_A5_VERIFIED","false");expect((await handleMaintenance(request())).status).toBe(503);vi.stubEnv("CONTRATPRO_A5_VERIFIED","true");expect((await handleMaintenance(request("https://foreign.example"))).status).toBe(403);expect(m.rpc).not.toHaveBeenCalled();expect(m.proof).not.toHaveBeenCalled();
});
it("rejects an absent JWT or revoked/expired/missing email proof before dispatch",async()=>{
 m.subject.mockResolvedValueOnce(null);expect((await handleMaintenance(request())).status).toBe(403);expect(m.proof).not.toHaveBeenCalled();
 m.proof.mockRejectedValueOnce(Error("PRIVATE"));const denied=await handleMaintenance(request());expect(denied.status).toBe(403);expect(await denied.json()).toEqual({ok:false});expect(m.rpc).not.toHaveBeenCalled();
});
it("dispatches only after the proof guard and preserves independent database authorization",async()=>{
 expect((await handleMaintenance(request())).status).toBe(200);expect(m.proof).toHaveBeenCalledTimes(1);expect(m.rpc).toHaveBeenCalledExactlyOnceWith("contratpro_maintenance_platform",{action:"status",p:{}});
 m.rpc.mockResolvedValueOnce({data:null,error:{code:"42501",message:"PRIVATE"}});const denied=await handleMaintenance(request());expect(denied.status).toBe(403);expect(await denied.json()).toEqual({ok:false});expect(denied.headers.get("cache-control")).toContain("no-store");
});
