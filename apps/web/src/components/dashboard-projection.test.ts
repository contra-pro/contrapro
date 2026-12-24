import { fleetSummary, rentalWeek } from './fleet-summary';
import {describe,it,expect} from 'vitest';import {daysFor,projectDashboard,operationalKpis,latestActivity} from './dashboard-projection';import type {Overview} from './operational-model';import type {RentalSummary} from '../rentals/data';import {visibleRentals} from '../rentals/list-presentation';
const missing:Overview={rentals:{status:'unavailable'},signing:{status:'restricted'},delivery:{status:'error'},sheets:{status:'unavailable'}};
const period={from:'2026-11-26',to:'2026-11-27'};
const base:RentalSummary={id:'10000000-0000-4000-8000-000000000001',client_id:'10000000-0000-4000-8000-000000000002',vehicle_id:'10000000-0000-4000-8000-000000000003',version:1,state:'confirme',contract_number:'CTR-2026-0042',starts_at:'2026-11-26T09:00:00Z',ends_at:'2026-11-27T09:00:00Z'};
describe('bounded authorized data projections',()=>{
 it('rejects invalid dates and unbounded ranges',()=>{for(const p of [{from:'2026-02-30',to:'2026-03-01'},{from:'2026-11-27',to:'2026-11-26'},{from:'2026-01-01',to:'2026-12-31'},{from:'',to:''}])expect(daysFor(p)).toEqual([]);expect(daysFor(period)).toHaveLength(2);});
 it('never turns unavailable modules into successful zero counts',()=>{const v=projectDashboard(null,missing,period);expect(v.rentalKnown).toBe(false);expect(v.signingKnown).toBe(false);expect(v.activity).toEqual([null,null]);expect(operationalKpis(missing)).toEqual(Array(6).fill(null));expect(projectDashboard([],missing,period).rentalKnown).toBe(true);});
 it('excludes drafts/cancellations from scheduled movements and deduplicates vehicles',()=>{const rows=[base,{...base,id:'2',state:'en_cours' as const},{...base,id:'3',state:'annule' as const},{...base,id:'4',state:'brouillon' as const}];const v=projectDashboard(rows,missing,period);expect(v.departures).toEqual([2,0]);expect(v.returns).toEqual([0,2]);expect(v.vehicleCount).toBe(1);expect(v.vehicles.find(x=>x.key==='en_cours')?.value).toBe(1);expect(v.lifecycle.reduce((n,x)=>n+x.value,0)).toBe(4);expect(rows[0]).toBe(base);});
 it('counts actual follow-up states and last modifications without inventing creation events',()=>{const task={id:base.id,reference:base.contract_number,state:'awaiting_client',at:'2026-11-26T09:00:00Z'};const data:Overview={...missing,rentals:{status:'ready',groups:{active:[task],pickups:[],returns:[],drafts:[],activity:[{...task,id:'2',at:'2026-11-27T10:00:00Z'},task]}},signing:{status:'ready',groups:{signing:[task,{...task,state:'client_signed'}]}}};const v=projectDashboard([base],data,period);expect(v.activity).toEqual([1,1]);expect(v.signingCount).toBe(2);expect(operationalKpis(data)).toEqual([1,0,0,1,0,1]);expect(latestActivity(data)[0]?.id).toBe('2');});
 it('filters and sorts only supplied rental rows without changing them',()=>{const rows=[base,{...base,id:'2',state:'brouillon' as const,contract_number:null}];expect(visibleRentals(rows,'0042','confirme','reference')).toEqual([base]);expect(visibleRentals(rows,'missing','','')).toEqual([]);expect(rows).toHaveLength(2);});
});

it("groups local midnight and orders by instant across offsets",()=>{
 const late={...base,starts_at:"2026-06-01T23:30:00Z",ends_at:"2026-06-02T23:00:00Z"};
 const early={...base,starts_at:"2026-06-02T00:05:00+01:00"};
 const view=projectDashboard([late],missing,{from:"2026-06-02",to:"2026-06-03"});
 expect(view.departures).toEqual([1,0]);expect(view.returns).toEqual([0,1]);
 expect(visibleRentals([late,early],"","","start-asc")).toEqual([early,late]);
});

it("keeps incomplete fleet and planning unknown and zero separate",()=>{
 expect(fleetSummary({page:1,total:1,items:[]})).toBeNull();
 expect(fleetSummary({page:1,total:0,items:[]})).toEqual({total:0,available:0,rented:0,maintenance:0});
 expect(rentalWeek({total:2,items:[base]},0)).toBeNull();
 const week=rentalWeek({total:1,items:[base]},Date.parse(base.starts_at));
 expect(week).toHaveLength(7);
 expect(week?.[0]).toEqual({date:"2026-11-26",pickups:1,returns:0});
 expect(week?.[1]?.returns).toBe(1);
});

it("counts occupied cars once and preserves future bookings",()=>{
 const fleet={page:1,total:1,items:[{id:base.vehicle_id,rentalStatus:"available"}]} as Parameters<typeof fleetSummary>[0];
 const at=Date.parse(base.starts_at);
 const active={...base,state:"en_cours" as const};
 expect(fleetSummary(fleet,{items:[base],total:1},at-1)).toMatchObject({available:1,reserved:1});
 expect(fleetSummary(fleet,{items:[base],total:1},at)).toMatchObject({available:0,reserved:1});
 expect(fleetSummary(fleet,{items:[active],total:1},Date.parse(base.ends_at))).toMatchObject({available:0,rented:1,overdue:1});
});
