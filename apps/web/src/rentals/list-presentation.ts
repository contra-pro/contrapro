import type {RentalSummary} from './data';
export function visibleRentals(items:readonly RentalSummary[],query:string,state:string,sort:string):RentalSummary[]{
 const text=query.trim().toLocaleLowerCase();return items.filter(r=>(!state||r.state===state)&&(!text||(r.contract_number??'').toLocaleLowerCase().includes(text))).sort((a,b)=>sort==='start-asc'?Date.parse(a.starts_at)-Date.parse(b.starts_at):sort==='start-desc'?Date.parse(b.starts_at)-Date.parse(a.starts_at):sort==='end-asc'?Date.parse(a.ends_at)-Date.parse(b.ends_at):sort==='end-desc'?Date.parse(b.ends_at)-Date.parse(a.ends_at):sort==='reference'?(a.contract_number??'').localeCompare(b.contract_number??''):0);
}
