import {expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {daySchedule,MorningBoard} from "./morning-board";
import type {RentalSummary} from "../rentals/data";
const at=Date.parse("2026-12-27T12:00:00Z");
const r:RentalSummary={id:"r1",version:1,vehicle_id:"v",client_id:"c",contract_number:"CTR-2026-0005",state:"confirme",starts_at:"2026-12-27T10:00:00Z",ends_at:"2026-12-27T17:00:00Z"};
it("distinguishes missing, partial and empty schedules",()=>{
 expect(daySchedule(null,at)).toBeNull();
 expect(daySchedule({items:[r],total:2},at)).toBeNull();
 expect(daySchedule({items:[r,r],total:2},at)).toBeNull();
 expect(daySchedule({items:[],total:0},at)?.rows).toEqual([]);
});
it("separates delayed pickups from returns and ignores completed contracts",()=>{
 const get=(state:RentalSummary["state"])=>daySchedule({items:[{...r,state}],total:1},at)?.rows;
 expect(get("confirme")?.map(x=>[x.pickup,x.late])).toEqual([[true,true],[false,false]]);
 expect(get("en_cours")?.map(x=>x.pickup)).toEqual([false]);
 for(const state of ["brouillon","termine","annule"] as const) expect(get(state)).toEqual([]);
});
it.each(["fr","ar"] as const)("shows real reference and no invented totals %s",locale=>{
 const off={status:"unavailable"} as const;
 const html=renderToStaticMarkup(<MorningBoard locale={locale} at={at} rentals={{items:[r],total:1}} data={{rentals:off,signing:off,delivery:off,sheets:off}} fleet={null} collections={null}/>);
 expect(html).toContain('/'+locale+'/app/rentals/r1');
 expect(html).toContain("CTR-2026-0005");
 expect(html).not.toContain("MAD");
 expect(html).toContain(locale==="fr"?"En retard":"متأخر");
});

it("keeps missed pickups out of today's action list",()=>{
 const off={status:"unavailable"} as const;
 const html=renderToStaticMarkup(<MorningBoard locale="fr" at={at+86400000} rentals={{items:[r],total:1}} data={{rentals:off,signing:off,delivery:off,sheets:off}} fleet={null} collections={null}/>);
 expect(html).toContain("Départs manqués");
 expect(html).toContain("CTR-2026-0005");
 expect(html).not.toContain("En retard");
});

it.each(["fr","ar"] as const)("shows a planning link only for a known empty agenda %s",locale=>{
 const off={status:"unavailable"} as const;
 const props={locale,at,data:{rentals:off,signing:off,delivery:off,sheets:off},fleet:null,collections:null};
 const empty=renderToStaticMarkup(<MorningBoard {...props} rentals={{items:[],total:0}}/>);
 expect(empty).toContain('href="#week-planning"');
 expect(empty).toContain(locale==="fr"?"Aucun départ ni retour à traiter.":"لا توجد عمليات تسليم أو إرجاع مطلوبة.");
 const partial=renderToStaticMarkup(<MorningBoard {...props} rentals={{items:[],total:1}}/>);
 expect(partial).not.toContain('href="#week-planning"');
 expect(partial).not.toContain(locale==="fr"?"Aucun départ ni retour à traiter.":"لا توجد عمليات تسليم أو إرجاع مطلوبة.");
});
