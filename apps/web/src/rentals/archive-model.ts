import { isRecord,isUuid } from "../../../../packages/application/src/agency-management";
import { RentalFault,validPage,rentalStates } from "./data";
export type ArchiveQuery={page:number;query:string;state:string;signature:string;payment:string;archived:string;from:string;to:string;createdFrom:string;createdTo:string;asOf?:string};
export type ArchiveItem={id:string;reference:string|null;state:string;version:number;createdAt:string;start:string;end:string;client:string;vehicle:string;archived:boolean;agencySigned:boolean;clientSigned:boolean;completed:boolean;payment:string};
export type ArchivePage={items:ArchiveItem[];total:number;asOf:string};
export function readArchivePage(value:unknown):ArchivePage{
 if(!isRecord(value)||!Array.isArray(value.items)||value.items.length>20||!Number.isSafeInteger(value.total)||Number(value.total)<value.items.length||typeof value.asOf!=="string"||!Number.isFinite(Date.parse(value.asOf)))throw new RentalFault("unavailable");
 const seen=new Set<string>();
 for(const item of value.items){
  if(!isRecord(item)||!isUuid(item.id)||seen.has(item.id)||!(item.reference===null||typeof item.reference==="string")||typeof item.state!=="string"||!rentalStates.includes(item.state as typeof rentalStates[number])||!Number.isSafeInteger(item.version)||Number(item.version)<1||!["createdAt","start","end"].every(k=>typeof item[k]==="string"&&Number.isFinite(Date.parse(item[k] as string)))||!["client","vehicle"].every(k=>typeof item[k]==="string")||!["archived","agencySigned","clientSigned","completed"].every(k=>typeof item[k]==="boolean")||typeof item.payment!=="string"||!["unpaid","partial","paid"].includes(item.payment))throw new RentalFault("unavailable");
  seen.add(item.id);
 }
 return value as ArchivePage;
}
export function archiveQuery(v:unknown):ArchiveQuery{
 if(!isRecord(v)||!validPage(v.page)||typeof v.query!=="string"||v.query.length>120||/[\u0000-\u001f\u007f]/.test(v.query))throw new RentalFault("invalid");
 const r={page:v.page,query:v.query.trim(),state:v.state??"all",signature:v.signature??"all",payment:v.payment??"all",archived:v.archived??"all",from:v.from??"",to:v.to??"",createdFrom:v.createdFrom??"",createdTo:v.createdTo??"",...(v.asOf?{asOf:v.asOf}:{})};
 if(typeof r.state!=="string"||typeof r.signature!=="string"||typeof r.payment!=="string"||typeof r.archived!=="string")throw new RentalFault("invalid");
 if(!["all",...rentalStates].includes(r.state)||!["all","none","agency","client","completed","issued"].includes(r.signature)||!["all","unpaid","partial","paid"].includes(r.payment)||!["all","yes","no"].includes(r.archived))throw new RentalFault("invalid");
 for(const k of ["from","to","createdFrom","createdTo"] as const){const s=r[k];if(typeof s!=="string"||s!==""&&(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s))throw new RentalFault("invalid");}
 if(r.from&&r.to&&String(r.from)>String(r.to)||r.createdFrom&&r.createdTo&&String(r.createdFrom)>String(r.createdTo))throw new RentalFault("invalid");
 if(r.asOf&&(typeof r.asOf!=="string"||r.asOf.length>40||!Number.isFinite(Date.parse(r.asOf))))throw new RentalFault("invalid");
 return r as ArchiveQuery;
}
