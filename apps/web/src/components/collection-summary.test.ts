import { expect, test } from "vitest";
import { collectionSummary } from "./collection-summary";

const asOf = "2026-12-21T12:00:00Z";
test("validates privileged server totals across pages without floating point", () => {
  const collections = { paid: 0, partial: 1, unpaid: 20, receivedMinor: "10000", dueMinor: "9007199254740993" };
  const page = { items: [], total: 21, asOf, collections };
  expect(collectionSummary(page)).toEqual(collections);
  expect(collectionSummary({ ...page, total: 20 })).toBeNull();
  expect(collectionSummary({ ...page, collections: {...collections,dueMinor: -1} })).toBeNull();
});
const items = ["paid", "partial", "unpaid", "paid", "unpaid"].map((payment, i) => ({
  id: "10000000-0000-4000-8000-00000000000" + i, payment,
  state: ["termine", "en_cours", "confirme", "annule", "brouillon"][i],
  reference: null, version: 1, createdAt: asOf, start: asOf, end: "2026-12-22T12:00:00Z",
  client: "A", vehicle: "B", archived: false, agencySigned: false, clientSigned: false, completed: false,
}));
test("counts rental payment states without drafts or cancellations", () => {
  expect(collectionSummary({ items, total: 5, asOf })).toEqual({ paid: 1, partial: 1, unpaid: 1 });
});
test("does not extrapolate or count ambiguous data", () => {
  expect(collectionSummary({ items, total: 6, asOf })).toBeNull();
  expect(() => collectionSummary({ items: [items[0], items[0]], total: 2, asOf })).toThrow();
  expect(() => collectionSummary({ items: [{ ...items[0], payment: "unknown" }], total: 1, asOf })).toThrow();
});
