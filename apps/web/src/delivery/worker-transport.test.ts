import { afterEach, expect, it, vi } from "vitest";
import { AUTH_PROJECT_URL } from "../auth/config";
import { sheetsServices } from "../sheets/runtime";
import { workerRepository } from "./runtime";

vi.mock("server-only", () => ({}));
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it.each(["delivery", "sheets"] as const)("binds the %s worker RPC to the configured project without redirect or retry", async (worker) => {
  for (const [name, value] of Object.entries({
    NEXT_PUBLIC_SUPABASE_URL: AUTH_PROJECT_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic",
    CONTRATPRO_APP_ORIGIN: "https://dev.example.invalid",
    CONTRATPRO_DELIVERY_VERIFIED: "true",
    CONTRATPRO_DELIVERY_GATEWAY_SECRET: "a".repeat(64),
    CONTRATPRO_DELIVERY_ENCRYPTION_KEY: "b".repeat(64),
    CONTRATPRO_DELIVERY_DERIVATION_KEY: "c".repeat(64),
    CONTRATPRO_DELIVERY_HISTORICAL_KEYS: "{}",
    CONTRATPRO_SHEETS_VERIFIED: "true",
    CONTRATPRO_SHEETS_GATEWAY_SECRET: "d".repeat(64),
    CONTRATPRO_SHEETS_ENCRYPTION_KEY: "e".repeat(64),
    CONTRATPRO_SHEETS_HISTORICAL_KEYS: "{}",
    CONTRATPRO_GOOGLE_CLIENT_ID: "synthetic-client",
    CONTRATPRO_GOOGLE_CLIENT_SECRET: "synthetic-secret",
  })) vi.stubEnv(name, value);
  const transport = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(async () => {
    throw new TypeError("synthetic redirect rejection");
  });
  vi.stubGlobal("fetch", transport);
  const repository = worker === "delivery" ? workerRepository().repo : sheetsServices().workerRepo;
  await expect(repository.call(null, "synthetic", {})).rejects.toThrow("unavailable");
  expect(transport).toHaveBeenCalledTimes(1);
  const [input, init] = transport.mock.calls[0]!;
  expect(String(input)).toBe(`${AUTH_PROJECT_URL}/rest/v1/rpc/contratpro_${worker}_worker`);
  expect(init).toMatchObject({ method: "POST", redirect: "error", cache: "no-store", signal: expect.any(AbortSignal) });
});
