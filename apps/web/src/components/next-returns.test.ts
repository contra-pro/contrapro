import {it,expect} from "vitest";
import {nextReturns,nextDay} from "./next-returns";
import type {RentalSummary} from "../rentals/data";
const at=Date.parse("2026-12-28T23:00:00+01:00");
const row:RentalSummary={id:"a",version:1,contract_number:"CTR-2026-0001",state:"en_cours",starts_at:"2026-12-27T10:00:00Z",ends_at:"2026-12-29T23:30:00+01:00",client_id:"c",vehicle_id:"v"};
const check=(items:RentalSummary[])=>nextReturns(async()=>({items,total:items.length}),at);
it("uses the following calendar day, including late returns",async()=>{
 expect((await check([row])).items).toHaveLength(1);
 expect(nextDay(Date.parse("2026-12-31T10:00:00Z"))).toBe("2027-01-01");
});
it("excludes today and extended rentals outside tomorrow",async()=>{
 for(const ends_at of ["2026-12-28T22:30:00Z","2026-12-30T10:00:00Z"])
 expect((await check([{...row,ends_at}])).items).toEqual([]);
});
it.each(["brouillon","confirme","annule","termine"] as const)("excludes %s",async state=>{
 expect((await check([{...row,state}])).items).toEqual([]);
});
it("finds the last page and rejects incomplete results",async()=>{
 const first=Array.from({length:20},(_,i)=>({...row,id:String(i),state:"termine" as const}));
 expect((await nextReturns(async p=>({items:p===1?first:[row],total:21}),at)).items[0]?.id).toBe("a");
 await expect(nextReturns(async()=>({items:[],total:1}),at)).rejects.toThrow();
 await expect(check([row,row])).rejects.toThrow();
});
