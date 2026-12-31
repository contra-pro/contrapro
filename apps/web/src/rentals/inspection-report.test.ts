import {expect,it} from "vitest";
import {reportRows} from "./inspection-report";
const info={reference:"CTR-2026-0003",client:"Test",vehicle:"TEST-001"};
const start={mileage:15005,fuelLevel:3,occurredAt:"2026-12-31T22:46:19Z",exterior:"good",interior:"good",damagePresent:false,damage:"",notes:"Départ",roadworthy:true,legacyAcknowledged:false} as const;
const end={...start,mileage:15025,fuelLevel:2,occurredAt:"2026-12-31T23:04:32Z",damagePresent:true,damage:"خدش",notes:"Retour"};
it.each(["fr","ar"] as const)("compares saved readings in %s",locale=>{
  const rows=reportRows({locale,info,start,end});
  expect(rows.flat()).toEqual(expect.arrayContaining(["20 km","-1/4","31/12/2026 22:46:19","31/12/2026 23:04:32","خدش","Départ","Retour",info.vehicle,info.client]));
  expect(rows[0]?.[0]).toBe(locale==="ar"?"العقد":"Contrat");
});
it.each(["fr","ar"] as const)("does not invent missing readings in %s",locale=>{
  for(const props of [{start,end:undefined},{start:undefined,end}]){
    const rows=reportRows({locale,info,...props});
    expect(rows.flat()).not.toContain("20 km");
    expect(rows.slice(3).every(row=>row[props.start?2:1]==="—")).toBe(true);
  }
  expect(()=>reportRows({locale,info,start:undefined,end:undefined})).toThrow();
});
