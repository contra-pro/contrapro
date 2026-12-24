import { readArchivePage } from "../rentals/archive-model";

import { isRecord } from "../../../../packages/application/src/agency-management";

// Server totals cover all matching rows. Older RPCs only expose individual states.
export function collectionSummary(raw: unknown) {
  const { total, items } = readArchivePage(raw);
  const summary = isRecord(raw) ? raw.collections : null;
  if (!summary && total !== items.length) return null;
  const result = { paid: 0, partial: 0, unpaid: 0 };
  for (const item of items) {
    if (item.state === "annule" || item.state === "brouillon") continue;
    if (item.payment === "paid") result.paid++;
    else if (item.payment === "partial") result.partial++;
    else result.unpaid++;
  }
  if (summary == null) return result;
  if (!isRecord(summary)) return null;
  const { paid, partial, unpaid, receivedMinor, dueMinor } = summary;
  const count = (n: unknown, min: number): n is number =>
    typeof n === "number" && Number.isSafeInteger(n) && n >= min && n <= total;
  const amount = (n: unknown): n is string => typeof n === "string" && /^(0|[1-9]\d{0,34})$/.test(n);
  if (!count(paid,result.paid) || !count(partial,result.partial) || !count(unpaid,result.unpaid)
      || paid+partial+unpaid > total-items.length+result.paid+result.partial+result.unpaid
      || !amount(receivedMinor) || !amount(dueMinor)) return null;
  return { paid, partial, unpaid, receivedMinor, dueMinor };
}
export type CollectionSummary = {paid:number;partial:number;unpaid:number;receivedMinor?:string;dueMinor?:string} | null;
