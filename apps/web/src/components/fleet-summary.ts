import type { VehiclePage } from "../../../../packages/application/src/vehicles";
import type { RentalPage } from "../rentals/data";
import { casablancaDisplay } from "../rentals/casablanca-zone";

export function fleetSummary(page: VehiclePage, bookings?:RentalPage|null, at=Date.now()) {
  if (page.page !== 1 || page.search || page.total !== page.items.length ||
      new Set(page.items.map(v => v.id)).size !== page.total) return null;
  if(bookings && bookings.total===bookings.items.length){
    const active=new Set(bookings.items.filter(r=>r.state==="en_cours").map(r=>r.vehicle_id));
    const booked=new Set(bookings.items.filter(r=>r.state==="confirme" && Date.parse(r.ends_at)>at).map(r=>r.vehicle_id));
    const occupied=new Set(bookings.items.filter(r=>r.state==="confirme" && Date.parse(r.starts_at)<=at && at<Date.parse(r.ends_at)).map(r=>r.vehicle_id));
    const countBy=(f:(id:string,status:string)=>boolean)=>page.items.filter(v=>f(v.id,v.rentalStatus)).length;
    return {total:page.total,maintenance:countBy((_,s)=>s==="maintenance"),
      available:countBy((id,s)=>s==="available"&&!active.has(id)&&!occupied.has(id)),
      rented:countBy((id,s)=>active.has(id)||s==="rented"),
      reserved:countBy(id=>booked.has(id)),
      overdue:bookings.items.filter(r=>r.state==="en_cours"&&Date.parse(r.ends_at)<=at).length};
  }
  const count = (status: string) => page.items.filter(v => v.rentalStatus === status).length;
  return { total: page.total, available: count("available"), rented: count("rented"), maintenance: count("maintenance") };
}
export type FleetSummary = ReturnType<typeof fleetSummary>;

export function rentalWeek(page: RentalPage | null, at: number) {
  if (!page || page.items.length !== page.total) return null;
  const day = (ms: number) => casablancaDisplay(ms).toISOString().slice(0,10);
  const today = Date.parse(day(at) + "T00:00:00Z");
  return Array.from({length:7}, (_, i) => {
    const date = new Date(today + i * 86400000).toISOString().slice(0,10);
    return {
      date,
      pickups: page.items.filter(r => r.state === "confirme" && day(Date.parse(r.starts_at)) === date).length,
      returns: page.items.filter(r => (r.state === "confirme" || r.state === "en_cours") && day(Date.parse(r.ends_at)) === date).length,
    };
  });
}
