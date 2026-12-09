import { expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { inspectionFailures, validOperationalInspection } from "../../../../packages/application/src/rentals/operational-inspection";
import { rentalRpc } from "./data";
import { vehicleRpc } from "../vehicles/data";
vi.mock("server-only", () => ({}));
const valid = { mileage: 10010, fuelLevel: 4, exterior: "good", interior: "good", damagePresent: false, damage: "", notes: "", occurredAt: "2026-12-08T10:00:00Z", roadworthy: true, legacyAcknowledged: false };
it("validates the inspection contract without allowing identity/version injection", () => {
  expect(validOperationalInspection(valid)).toBe(true);
  for (const value of [{}, { ...valid, operator: "injected" }, { ...valid, mileage: -1 }, { ...valid, mileage: 1.5 }, { ...valid, fuelLevel: 5 }, { ...valid, damagePresent: true }, { ...valid, occurredAt: "tomorrow" }, { ...valid, notes: "\u202e" }]) expect(validOperationalInspection(value)).toBe(false);
});
it.each(Object.entries(inspectionFailures))("preserves atomic business refusal %s", async (sqlState, code) => {
  const client = { rpc: async () => ({ data: null, error: { code: sqlState } }) } as unknown as SupabaseClient;
  await expect(rentalRpc(client, "contratpro_rental_inspect", {})).rejects.toMatchObject({ code });
});
it("keeps the new odometer refusal definite in the existing Vehicles module", async () => {
  const client={rpc:async()=>({data:null,error:{code:"P4V02"}})} as unknown as SupabaseClient;
  await expect(vehicleRpc(client,"contratpro_vehicle_update",{})).rejects.toMatchObject({code:"invalid"});
});
