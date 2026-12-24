import { expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { rentalChoices } from "./data";

const item = { id: "aaaaaaaa-1111-4111-8111-111111111111", label: "سيارة" };
const agency = "bbbbbbbb-1111-4111-8111-111111111111";
function fixture(total: number, items: typeof item[]) {
  const rpc = vi.fn(async () => ({ data: { total, items }, error: null }));
  return { rpc, client: { rpc } as unknown as SupabaseClient };
}
it("preserves agency, kind, search and last page", async () => {
  const { client, rpc } = fixture(21, [item]);
  expect(await rentalChoices(client, agency, "vehicle", "سيارة", 2)).toEqual({ total: 21, items: [item] });
  expect(rpc).toHaveBeenCalledWith("contratpro_rental_choices", { p_agency_id: agency, p_kind: "vehicle", p_search: "سيارة", p_page: 2 });
});
it.each([
  [2, [item, { ...item, id: item.id.toUpperCase() }], 1],
  [1, [item], 2], [21, [], 2], [1, [{ ...item, label: "  " }], 1],
] as [number, typeof item[], number][])("rejects inconsistent choices %#", async (total, items, page) => {
  await expect(rentalChoices(fixture(total, items).client, agency, "client", "", page)).rejects.toMatchObject({ code: "unavailable" });
});
it("rejects out-of-range pages before the RPC", async () => {
  const { client, rpc } = fixture(0, []);
  await expect(rentalChoices(client, agency, "client", "", 10001)).rejects.toMatchObject({ code: "invalid" });
  expect(rpc).not.toHaveBeenCalled();
});
