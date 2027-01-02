import { isRecord, isUuid } from "../../../../packages/application/src/agency-management";
import { clientLimits, type ClientListItem, type ClientPage, type ClientQuery } from "../../../../packages/application/src/clients";

/** The response is only the existing, deliberately minimized list projection. */
export function readClientListPage(value: unknown, query: ClientQuery): ClientPage | null {
  if (!isRecord(value) || !isRecord(value.query) || Object.keys(value.query).length !== 4 ||
    value.query.search !== query.search || value.query.identityType !== query.identityType ||
    value.query.page !== query.page || value.query.pageSize !== query.pageSize ||
    !Array.isArray(value.items) || value.items.length > query.pageSize || typeof value.total !== "number" ||
    !Number.isSafeInteger(value.total) || value.total < value.items.length ||
    (value.items.length > 0 && value.total < (query.page - 1) * query.pageSize + value.items.length)) return null;
  const items: ClientListItem[] = [], ids = new Set<string>();
  for (const item of value.items as unknown[]) {
    if (!isRecord(item) || !isUuid(item.id) || ids.has(item.id) ||
      Object.keys(item).sort().join() !== "city,email,firstName,id,identityType,lastName,phone" ||
      !(["firstName", "lastName", "phone", "email", "city"] as const).every(field => typeof item[field] === "string" &&
        (item[field] as string).length <= clientLimits[field]) ||
      !item.firstName || !item.lastName || typeof item.identityType !== "string" || !["none", "cin", "passport"].includes(item.identityType)) return null;
    ids.add(item.id);
    items.push({id:item.id,firstName:item.firstName as string,lastName:item.lastName as string,phone:item.phone as string,
      email:item.email as string,city:item.city as string,identityType:item.identityType as ClientListItem["identityType"]});
  }
  return { items, total: value.total, query };
}
export function sortClientPage(items: readonly ClientListItem[], sort: string, locale: string): ClientListItem[] {
  const rows = [...items];
  const collator = new Intl.Collator(locale, {numeric:true,sensitivity:"base"});
  const name = (a:ClientListItem,b:ClientListItem) => collator.compare(a.lastName,b.lastName)||collator.compare(a.firstName,b.firstName);
  if (sort === "name-asc") rows.sort(name);
  else if (sort === "name-desc") rows.sort((a,b)=>name(b,a));
  else if (sort === "city") rows.sort((a,b)=>Number(!a.city)-Number(!b.city)||collator.compare(a.city,b.city)||name(a,b));
  return rows;
}
