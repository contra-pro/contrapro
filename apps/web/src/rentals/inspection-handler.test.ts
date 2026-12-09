import { expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgencyContext } from "../auth/identity";
import { handleRentals } from "./handler";
import { inspectionFailures } from "../../../../packages/application/src/rentals/operational-inspection";
vi.mock("server-only", () => ({}));
const origin="https://contratpro.example",id="93000000-0000-4000-8000-000000000001",agency="93000000-0000-4000-8000-000000000002",user="93000000-0000-4000-8000-000000000003";
const input={action:"inspect",id,version:2,requestId:id,vehicleVersion:1,stage:"departure",inspection:{mileage:10000,fuelLevel:4,exterior:"good",interior:"good",damagePresent:false,damage:"",notes:"",occurredAt:"2026-12-08T10:00:00Z",roadworthy:true,legacyAcknowledged:false}};
function fixture(code="P4I01") {
  const rpc=vi.fn<(name:string,args:Record<string,unknown>)=>Promise<{data:unknown;error:unknown}>>(async name => name==="contratpro_rental_capabilities"?{data:{contractVersion:2,read:true,write:true},error:null}:{data:null,error:{code,message:"PRIVATE_MARKER"}});
  const context:AgencyContext={access:{status:"authorized",userId:user,agencyId:agency,membershipId:id,agencyName:"Synthetic"},canonical:{userId:user,subject:id,expiresAt:9999999999999},choices:[]};
  return {rpc,deps:{origin:()=>origin,client:()=>({rpc} as unknown as SupabaseClient),context:async()=>context,ready:()=>true,inspectionsReady:()=>true}};
}
const request=(body:object)=>new NextRequest(`${origin}/fr/app/rental-action`,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)});
it.each(Object.entries(inspectionFailures))("maps inspected transition %s to HTTP 422 with canonical agency",async(code,safe)=>{
  const f=fixture(code),response=await handleRentals(request(input),"ar",f.deps);
  expect(response.status).toBe(422);expect(await response.json()).toEqual({ok:false,code:safe});
  expect(f.rpc).toHaveBeenCalledTimes(2);expect(f.rpc.mock.calls[1]?.[0]).toBe("contratpro_rental_inspect");
  expect(f.rpc.mock.calls[1]?.[1]).toMatchObject({p_agency_id:agency,p_vehicle_version:1,p_stage:"departure",p_inspection:input.inspection});
});
it.each([{...input,agencyId:agency},{...input,vehicleVersion:0},{...input,inspection:{}},{...input,stage:"injected"}])("rejects malformed inspection %# without mutation",async body=>{
  const f=fixture();expect((await handleRentals(request(body),"fr",f.deps)).status).toBe(400);
  expect(f.rpc.mock.calls.every(([name])=>name==="contratpro_rental_capabilities")).toBe(true);
});
it("keeps the inspection entry closed before coordinated activation",async()=>{
  const f=fixture();f.deps.inspectionsReady=()=>false;
  expect((await handleRentals(request(input),"fr",f.deps)).status).toBe(503);expect(f.rpc).toHaveBeenCalledTimes(1);
});
it("returns HTTP 200 only after the inspected transition and matching independent detail",async()=>{
  const f=fixture(),start="2026-12-08T09:00:00Z",end="2026-12-09T09:00:00Z";
  f.rpc.mockResolvedValueOnce({data:{contractVersion:2,read:true,write:true},error:null})
    .mockResolvedValueOnce({data:{id,version:3,state:"en_cours",number:"CTR-2026-0001"},error:null})
    .mockResolvedValueOnce({data:{id,agency_id:agency,client_id:id,vehicle_id:id,state:"en_cours",starts_at:start,ends_at:end,daily_rate_minor:"10000",deposit_minor:"0",billable_days:1,total_minor:"10000",currency:"MAD",number_year:2026,number_serial:"1",contract_number:"CTR-2026-0001",confirmed_at:start,returned_at:null,version:3,created_at:start,updated_at:start,physicalUnavailable:false,overdueConflict:false,secondaryClientId:null},error:null});
  const response=await handleRentals(request(input),"fr",f.deps);expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ok:true,value:{id,version:3,state:"en_cours"}});expect(f.rpc).toHaveBeenCalledTimes(3);
});
