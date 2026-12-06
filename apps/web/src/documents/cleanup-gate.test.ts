import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {NextRequest} from "next/server";
vi.mock("server-only",()=>({}));
const f=vi.hoisted(()=>({auth:vi.fn(),context:vi.fn(),call:vi.fn(),cleanup:vi.fn(),list:vi.fn()}));
vi.mock("../auth/server",()=>({serverAuthClient:f.auth}));
vi.mock("../auth/identity",()=>({supabaseAgencyContext:f.context}));
vi.mock("./repository",()=>({SupabaseDocumentRepository:class {call=f.call;}}));
vi.mock("./storage",()=>({SupabasePrivateStorage:class {}}));
vi.mock("./service",()=>({Documents:class {cleanupOrphans=f.cleanup;list=f.list;}}));
import {handleDocuments} from "./handler";
import {DocumentFault} from "./model";
const aid="10000000-0000-4000-8000-000000000001",uid="20000000-0000-4000-8000-000000000001";
function request(action="cleanup",origin="http://localhost:3000") {return new NextRequest("http://localhost:3000/fr/app/document-action",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({action,input:{}})});}
beforeEach(()=>{
 vi.stubEnv("CONTRATPRO_APP_ORIGIN","http://localhost:3000");vi.stubEnv("CONTRATPRO_DOCUMENTS_VERIFIED","true");vi.stubEnv("CONTRATPRO_STORAGE_CLEANUP_VERIFIED","false");
 f.auth.mockReturnValue({});f.context.mockResolvedValue({access:{status:"authorized",agencyId:aid,userId:uid},canonical:{userId:uid}});
 f.call.mockResolvedValue({contractVersion:1,privateStorage:true});f.cleanup.mockResolvedValue({removed:0});f.list.mockResolvedValue([]);
});
afterEach(()=>{vi.unstubAllEnvs();vi.resetAllMocks();});
it.each([undefined,"","false","TRUE"])("manual cleanup rejects flag %j without calling destructive service",async value=>{
 vi.stubEnv("CONTRATPRO_STORAGE_CLEANUP_VERIFIED",value);
 const r=await handleDocuments(request(),"fr");expect(r.status).toBe(503);expect(await r.json()).toEqual({ok:false,code:"unavailable"});expect(f.cleanup).not.toHaveBeenCalled();
});
it("retains normal document reads while cleanup is disabled",async()=>{expect((await handleDocuments(request("list"),"fr")).status).toBe(200);expect(f.list).toHaveBeenCalledOnce();expect(f.cleanup).not.toHaveBeenCalled();});
it("an exact enabled gate retains repository/service authorization rather than bypassing it",async()=>{
 vi.stubEnv("CONTRATPRO_STORAGE_CLEANUP_VERIFIED","true");f.cleanup.mockRejectedValue(new DocumentFault("forbidden"));
 expect((await handleDocuments(request(),"fr")).status).toBe(403);expect(f.cleanup).toHaveBeenCalledOnce();
});
it("rejects a foreign or missing identity before cleanup even when its flag is true",async()=>{
 vi.stubEnv("CONTRATPRO_STORAGE_CLEANUP_VERIFIED","true");
 for(const context of [{access:{status:"signed-out"},canonical:null},{access:{status:"authorized",agencyId:aid,userId:uid},canonical:{userId:aid}}]){
  f.context.mockResolvedValue(context);expect((await handleDocuments(request(),"fr")).status).toBe(403);
 }expect(f.cleanup).not.toHaveBeenCalled();
});
it("rejects cross-origin cleanup before authentication",async()=>{vi.stubEnv("CONTRATPRO_STORAGE_CLEANUP_VERIFIED","true");expect((await handleDocuments(request("cleanup","https://foreign.invalid"),"fr")).status).toBe(403);expect(f.auth).not.toHaveBeenCalled();expect(f.cleanup).not.toHaveBeenCalled();});
