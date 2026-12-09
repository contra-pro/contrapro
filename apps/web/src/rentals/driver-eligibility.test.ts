import { expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { rentalRpc } from "./data";

const codes = ["primary-licence-expired", "secondary-licence-expired", "primary-licence-incomplete", "secondary-licence-incomplete",
  "primary-licence-period", "secondary-licence-period", "primary-licence-extension", "secondary-licence-extension"];
it.each(codes.map((code, i) => [code, `P4L0${i + 1}`]))("maps %s to a known atomic business refusal", async (code, sqlState) => {
  const client = { rpc: async () => ({ data: null, error: { code: sqlState } }) } as unknown as SupabaseClient;
  await expect(rentalRpc(client, "contratpro_rental_confirm", {})).rejects.toMatchObject({ code });
});
