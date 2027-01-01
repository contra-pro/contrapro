import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {verifiedRoleLabel} from "./verified-role";
const fake=vi.hoisted(()=>({context:vi.fn(),client:vi.fn(),call:vi.fn()}));
vi.mock("../server/agency-access",()=>({getAgencyContext:fake.context}));
vi.mock("../auth/server",()=>({componentAuthClient:fake.client}));
vi.mock("../operations/repository",()=>({SupabaseOperationsRepository:class {call=fake.call;}}));
const context={access:{status:"authorized",agencyId:"a",userId:"u",membershipId:"m"},canonical:{userId:"u"}};
const member={id:"m",userId:"u",state:"active",roles:["r"],signer:false,eligible:true};
const team={members:[member],roles:[{id:"r",key:"owner",name:"Owner"}]};
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv("CONTRATPRO_A1_VERIFIED","true");
 fake.context.mockResolvedValue(context);fake.call.mockResolvedValue(team);
});
afterEach(()=>vi.unstubAllEnvs());
it("reads the current verified role with the authorized agency only",async()=>{
 expect(await verifiedRoleLabel("a:u","fr")).toBe("Propriétaire");
 expect(await verifiedRoleLabel("a:u","ar")).toBe("مالك الوكالة");
 expect(fake.call).toHaveBeenCalledWith("a","team",{});
});
it("rejects disabled, absent and mismatched agency or user scope before querying team",async()=>{
 expect(await verifiedRoleLabel("b:u","fr")).toBeNull();
 expect(await verifiedRoleLabel("a:v","fr")).toBeNull();
 fake.context.mockResolvedValue({...context,canonical:{userId:"v"}});
 expect(await verifiedRoleLabel("a:u","fr")).toBeNull();
 vi.stubEnv("CONTRATPRO_A1_VERIFIED","false");
 expect(await verifiedRoleLabel("a:u","fr")).toBeNull();
 expect(fake.call).not.toHaveBeenCalled();
});
it("has a safe fallback for a denied or inactive membership",async()=>{
 fake.call.mockRejectedValueOnce(Error("denied"));
 expect(await verifiedRoleLabel("a:u","fr")).toBeNull();
 fake.call.mockResolvedValueOnce({...team,members:[{...member,state:"revoked"}]});
 expect(await verifiedRoleLabel("a:u","fr")).toBeNull();
 fake.call.mockResolvedValueOnce({...team,members:[{...member,id:"other"}]});
 expect(await verifiedRoleLabel("a:u","fr")).toBeNull();
});
