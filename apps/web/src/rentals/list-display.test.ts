import {it,expect} from "vitest";
import {displayRows,missed,type DisplayRow} from "./list-display";
const row:DisplayRow={id:"a",client_id:"c",vehicle_id:"v",version:1,contract_number:"CTR-2026-0005",state:"confirme",starts_at:"2026-12-25T09:00:00Z",ends_at:"2026-12-26T09:00:00Z",info:{customer:"Nadia",car:"Logan 12345"}};
const now=Date.parse(row.ends_at);
it("flags only confirmed bookings at the end of the handover period",()=>{
 expect(missed(row,now-1)).toBe(false);
 expect(missed(row,now)).toBe(true);
 for(const state of ["en_cours","termine","annule","brouillon"] as const)expect(missed({...row,state},now)).toBe(false);
});
it.each(["nadIA","12345","ctr-2026"])("matches the displayed contract by %s",q=>{
 expect(displayRows([row],q,"missed","",now)).toEqual([row]);
 expect(displayRows([row],q,"missed","",now-1)).toEqual([]);
});
it("keeps a contract readable without extra fields",()=>{
 expect(displayRows([{...row,info:{}}],"0005","","",now)).toHaveLength(1);
});
