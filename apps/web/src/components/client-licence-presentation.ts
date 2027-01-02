import { licenceWindow } from "./licence-window";
import { casablancaDisplay } from "../rentals/casablanca-zone";
import type { ClientInput } from "../../../../packages/application/src/clients";

type LicenceFields = Pick<ClientInput,"licenceNumber"|"licenceIssueDate"|"licenceExpiryDate">;
function dateOnly(value:string):boolean {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<"1900-01-01"||value>"2199-12-31")return false;
  const t=Date.parse(value+"T00:00:00Z");
  return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===value;
}
/** A date indicator for an already recorded licence, not certification or rental eligibility. */
export function clientLicencePresentation(record: LicenceFields, at:number) {
  if(!record.licenceNumber&&!record.licenceIssueDate&&!record.licenceExpiryDate)return {level:"missing" as const};
  if(!Number.isFinite(at)||!record.licenceNumber||!dateOnly(record.licenceIssueDate)||!dateOnly(record.licenceExpiryDate)||
    record.licenceExpiryDate<record.licenceIssueDate||record.licenceIssueDate>casablancaDisplay(at).toISOString().slice(0,10))
    return {level:"unknown" as const};
  const end=record.licenceExpiryDate;
  const warning=licenceWindow(end,at);
  if(warning)return {level:warning.days<0?"expired" as const:warning.days===0?"today" as const:"soon" as const,days:warning.days,date:end};
  return {level:"later" as const,date:end};
}
