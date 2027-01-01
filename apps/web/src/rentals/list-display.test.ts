import {it,expect} from "vitest";
import {displayRows,missed,overdueReturn,paymentState,type DisplayRow} from "./list-display";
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

it("recognizes a late return only on an active rental, strictly after its scheduled end",()=>{
 const active={...row,state:"en_cours" as const};
 expect(overdueReturn(active,now)).toBe(false);
 expect(overdueReturn(active,now+1)).toBe(true);
 expect(overdueReturn({...active,state:"termine"},now+1)).toBe(false);
 expect(displayRows([row,active],"","overdue","",now+1)).toEqual([active]);
});
it("combines local text, state and payment without treating unknown as unpaid",()=>{
 const paid={...row,info:{customer:"Nádia Atlas",car:"Logan 12345",payment:"paid"}};
 const partial={...paid,id:"b",info:{...paid.info,payment:"partial"}};
 const unknown={...row,id:"c",info:{customer:"Nadia Atlas"}};
 const draft={...paid,id:"d",state:"brouillon" as const};
 expect(displayRows([paid,partial,unknown,draft],"nadia 12345","confirme","",now,"paid")).toEqual([paid]);
 expect(displayRows([paid,partial,unknown,draft],"","","",now,"unknown")).toEqual([unknown]);
 expect(displayRows([paid,partial,unknown,draft],"","","",now,"unpaid")).toEqual([]);
 expect(paymentState(draft)).toBe("not-applicable");
});
it("sorts scheduled returns without mutating the page",()=>{
 const later={...row,id:"b",ends_at:"2027-01-01T10:00:00Z"};
 const rows=[later,row];
 expect(displayRows(rows,"","","end-asc",now)).toEqual([row,later]);
 expect(displayRows(rows,"","","end-desc",now)).toEqual(rows);
 expect(rows[0]).toBe(later);
});
