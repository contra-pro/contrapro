import {afterEach,expect,it,vi} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import type {SupabaseClient} from "@supabase/supabase-js";
import {rentalHistory} from "./rental-history";
vi.mock("server-only",()=>({}));
afterEach(()=>vi.unstubAllEnvs());
const id=(n:number)=>"11111111-1111-4111-8111-11111111111"+n;
const item={id:id(1),client_id:id(2),vehicle_id:id(3),contract_number:"CTR-2026-0001",state:"confirme",version:1,
 starts_at:"2026-12-10T10:00:00Z",ends_at:"2026-12-11T10:00:00Z"};
function fixture(denied=false){
 vi.stubEnv("CONTRATPRO_RENTALS_VERIFIED","true");
 const rpc=vi.fn(async(name:string,args:{p_agency_id:string})=>{
   expect(args.p_agency_id).toBe(id(4));
   return name==="contratpro_rental_capabilities"?{data:{contractVersion:2,read:true,write:true},error:denied?{code:"42501"}:null}:
    {data:{items:[item,{...item,id:id(5),client_id:id(6),vehicle_id:id(7),contract_number:"CTR-2026-0002"}],total:35},error:null};
 });
 return {rpc,scope:{permissions:{read:true},agencyId:id(4),client:{rpc} as unknown as SupabaseClient}};
}
for(const locale of ["fr","ar"] as const){
 it.each(["vehicle_id","client_id"] as const)(locale+" renders only matching %s records",async key=>{
  const {scope}=fixture();
  const html=renderToStaticMarkup(await rentalHistory(scope,locale,key,item[key]));
  expect(html).toContain("/"+locale+"/app/rentals/"+item.id);
  expect(html).not.toContain("CTR-2026-0002");
  expect(html).not.toContain(id(4));
  expect(html).toContain("2 / 35");
  const other=renderToStaticMarkup(await rentalHistory(scope,locale,key,key==="vehicle_id"?item.client_id:item.vehicle_id));
  expect(other).not.toContain("CTR-");
  expect(other).toContain(locale==="fr"?"sur cette page":"في هذه الصفحة");
 });
 it(locale+" never requests a list after permission denial or disabled module",async()=>{
  const {rpc,scope}=fixture(true);
  expect(await rentalHistory(scope,locale,"vehicle_id",item.vehicle_id)).toBeNull();
  vi.stubEnv("CONTRATPRO_RENTALS_VERIFIED","false");
  expect(await rentalHistory(scope,locale,"client_id",item.client_id)).toBeNull();
  expect(rpc).toHaveBeenCalledTimes(1);
 });
}
it("reads page two only on request and keeps the vehicle binding",async()=>{
 const {rpc,scope}=fixture();
 const html=renderToStaticMarkup(await rentalHistory(scope,"fr","vehicle_id",item.vehicle_id,"2"));
 expect(rpc).toHaveBeenCalledWith("contratpro_rental_list",{p_agency_id:id(4),p_page:2});
 expect(html).toContain("/vehicles/"+item.vehicle_id+"?historyPage=1#history");
 expect(html).not.toContain("historyPage=3");
 await rentalHistory(scope,"fr","vehicle_id",item.vehicle_id,["1","2"]);
 expect(rpc).toHaveBeenCalledTimes(2);
});
