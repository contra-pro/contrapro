import {afterEach,beforeEach,expect,it,vi} from "vitest";
import type {SupabaseClient} from "@supabase/supabase-js";
vi.mock("server-only",()=>({}));
vi.mock("next/navigation",()=>({notFound:()=>{throw Error("not-found");}}));
vi.mock("../clients/server",()=>({getClientScope:vi.fn()}));
vi.mock("../vehicles/server",()=>({getVehicleScope:vi.fn()}));
vi.mock("../clients/data",()=>({listClients:vi.fn(),clientDetail:vi.fn()}));
vi.mock("../vehicles/data",()=>({listVehicles:vi.fn(),vehicleDetail:vi.fn()}));
import {getClientScope} from "../clients/server";
import {getVehicleScope} from "../vehicles/server";
import {listClients,clientDetail} from "../clients/data";
import {listVehicles,vehicleDetail} from "../vehicles/data";
import Clients from "../app/[locale]/app/clients/page";
import NewClient from "../app/[locale]/app/clients/new/page";
import ClientDetail from "../app/[locale]/app/clients/[clientId]/page";
import Vehicles from "../app/[locale]/app/vehicles/page";
import NewVehicle from "../app/[locale]/app/vehicles/new/page";
import VehicleDetail from "../app/[locale]/app/vehicles/[vehicleId]/page";
import {AgencyWorkspace} from "./agency-workspace";
const agencyId="10000000-0000-4000-8000-000000000001",userId="20000000-0000-4000-8000-000000000001";
const client={} as SupabaseClient;
const scope={status:"ready" as const,agencyId,agencyName:"Agence synthétique",agencyScope:`${agencyId}:${userId}`,client,permissions:{read:true,create:false,update:false,archive:false}};
beforeEach(()=>{
 vi.mocked(getClientScope).mockResolvedValue(scope);vi.mocked(getVehicleScope).mockResolvedValue(scope);
 // A failed business read must still show the correct, verified workspace context.
 for(const fn of [listClients,clientDetail,listVehicles,vehicleDetail])vi.mocked(fn).mockRejectedValue(Error("synthetic unavailable"));
});
afterEach(()=>vi.resetAllMocks());
const pages=[
 ["Clients list",()=>Clients({params:Promise.resolve({locale:"fr"})})],
 ["Clients new",()=>NewClient({params:Promise.resolve({locale:"fr"})})],
 ["Clients detail",()=>ClientDetail({params:Promise.resolve({locale:"fr",clientId:agencyId})})],
 ["Vehicles list",()=>Vehicles({params:Promise.resolve({locale:"ar"})})],
 ["Vehicles new",()=>NewVehicle({params:Promise.resolve({locale:"ar"})})],
 ["Vehicles detail",()=>VehicleDetail({params:Promise.resolve({locale:"ar",vehicleId:agencyId})})],
] as const;
it.each(pages)("%s passes verified agency name and user/agency scope even on unavailable/denied action",async(_label,page)=>{
 const tree=await page();expect(tree.type).toBe(AgencyWorkspace);expect(tree.props).toMatchObject({agencyName:scope.agencyName,agencyScope:scope.agencyScope});
});
it.each(pages)("%s does not render a ready workspace or read data when scope is denied",async(_label,page)=>{
 vi.mocked(getClientScope).mockResolvedValue({status:"forbidden"});vi.mocked(getVehicleScope).mockResolvedValue({status:"forbidden"});
 const tree=await page();expect(tree.type).not.toBe(AgencyWorkspace);
 for(const fn of [listClients,clientDetail,listVehicles,vehicleDetail])expect(fn).not.toHaveBeenCalled();
});
it("list reads use the server's agency only",async()=>{
 await Clients({params:Promise.resolve({locale:"fr"})});await Vehicles({params:Promise.resolve({locale:"fr"})});
 expect(vi.mocked(listClients).mock.calls[0]?.slice(0,2)).toEqual([client,agencyId]);expect(vi.mocked(listVehicles).mock.calls[0]?.slice(0,2)).toEqual([client,agencyId]);
});
