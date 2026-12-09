import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgencyContext } from "../auth/identity";
import { handleOperations } from "./handler";

vi.mock("server-only", () => ({}));

// Only synthetic identifiers and injected transport. Raw numeric lexemes below
// deliberately do not pass through JSON.stringify or JSON.parse in the test.
const origin = "https://contratpro.example";
const subject = "94000000-0000-4000-8000-000000000001";
const agency = "94000000-0000-4000-8000-000000000002";
const member = "94000000-0000-4000-8000-000000000003";
const clientId = "94000000-0000-4000-8000-000000000004";
const vehicleId = "94000000-0000-4000-8000-000000000005";
const requestId = "94000000-0000-4000-8000-000000000006";
const context: AgencyContext = {
  canonical: { subject, userId: subject, expiresAt: 9999999999999 },
  access: { status: "authorized", userId: subject, agencyId: agency, membershipId: member, agencyName: "Synthetic E4" },
  choices: [],
};
const call = vi.fn();
const deps = {
  ready: () => true, secret: () => "a".repeat(64), origin: () => origin,
  client: () => ({ auth: {} }) as unknown as SupabaseClient,
  context: async () => context, repository: () => ({ call }),
};
const rawRequest = (raw: string) => new NextRequest(`${origin}/fr/app/operations-action`, {
  method: "POST", headers: { origin, "content-type": "application/json" }, body: raw,
});
const createRaw = (dailyRate = "35000", deposit = "100000") =>
  `{"action":"rental-create","input":{"requestId":"${requestId}","details":{"clientId":"${clientId}","vehicleId":"${vehicleId}","start":"2026-12-10T09:00:00Z","end":"2026-12-11T21:00:00Z","dailyRateMinor":${dailyRate},"depositMinor":${deposit}},"locations":{"pickup":"Synthetic pickup","returnLocation":"Synthetic return"}}}`;
const paymentRaw = (amount: string, revision = "0") =>
  `{"action":"payment","input":{"requestId":"${requestId}","rentalId":"${clientId}","revision":${revision},"payment":{"kind":"payment","amountMinor":${amount},"method":"cash","date":"2026-12-09","reference":"Synthetic","reason":"","reverses":null}}}`;

beforeEach(() => { vi.clearAllMocks(); call.mockImplementation(async (_agency, action, input) => action === "payment" ? { id: input.rentalId, revision: input.revision + 1 } : { id: requestId, version: 1, state: "brouillon", number: null }); });

async function rejected(raw: string) {
  const response = await handleOperations(rawRequest(raw), "fr", deps);
  expect(response.status).toBe(422);
  expect(await response.json()).toEqual({ ok: false, code: "invalid" });
  expect(call).not.toHaveBeenCalled();
}

describe("E4.3 raw A1 money boundary before JavaScript numeric decoding", () => {
  it.each(["dailyRateMinor", "depositMinor"] as const)("rejects nonintegral 1000.00000000000001 at %s before rounding", async field => {
    await rejected(field === "dailyRateMinor" ? createRaw("1000.00000000000001") : createRaw("35000", "1000.00000000000001"));
  });
  it.each(["1e-400", "-1e-400"])("does not accept nonzero %s as a zero deposit through underflow", async token => {
    await rejected(createRaw("35000", token));
  });
  it.each(["1000000000000.00000001", "999999999999.99999999"])("rejects %s before it rounds into the allowed money range", async token => {
    await rejected(createRaw(token));
  });
  it.each(["-1", "1000000000001", "9007199254740993", "1e1000000", '"1000"'])("preserves the existing rate type and limits for %s", async token => {
    await rejected(createRaw(token));
  });
  it.each(["0", "35000", "1000000000000", "1000.0", "1e3"])("preserves exactly integral existing numeric input %s", async token => {
    const response = await handleOperations(rawRequest(createRaw(token)), "fr", deps);
    expect(response.status).toBe(200);
    expect(call).toHaveBeenCalledExactlyOnceWith(agency, "rental-create", expect.objectContaining({
      details: expect.objectContaining({ dailyRateMinor: Number(token), depositMinor: 100000 }),
    }));
  });
  it("rejects duplicate monetary keys instead of choosing the last amount", async () => {
    await rejected(createRaw().replace('"dailyRateMinor":35000', '"dailyRateMinor":1000,"dailyRateMinor":35000'));
  });
  it("detects escaped duplicate monetary key spelling", async () => {
    await rejected(createRaw().replace('"depositMinor":100000', '"depositMinor":10,"deposit\\u004dinor":100000'));
  });
  it("rejects a duplicate action even when the selected financial command would otherwise be valid", async () => {
    await rejected(createRaw().replace('"action":"rental-create"', '"action":"rental-create","action":"rental-create"'));
  });
});

describe("E4.3 canonical payment strings and command numeric metadata", () => {
  it.each(['"1"', '"9007199254740993"', '"999999999999999999"'])("keeps positive centime string %s exact through HTTP forwarding", async amount => {
    const response = await handleOperations(rawRequest(paymentRaw(amount)), "ar", deps);
    expect(response.status).toBe(200);
    expect(call).toHaveBeenCalledExactlyOnceWith(agency, "payment", expect.objectContaining({
      payment: expect.objectContaining({ amountMinor: amount.slice(1, -1) }), revision: 0,
    }));
  });
  it.each(['"0"', '"-1"', '"+1"', '"01"', '" 1"', '"1.0"', '"1e3"', '"1,00"', '"1000.00000000000001"', '"1000000000000000000"', "1000", "1000.00000000000001"])("rejects noncanonical or non-string amount %s", async amount => {
    await rejected(paymentRaw(amount));
  });
  it("rejects duplicate canonical payment strings before loss of the original amount", async () => {
    await rejected(paymentRaw('"200"').replace('"amountMinor":"200"', '"amountMinor":"100","amountMinor":"200"'));
  });
  it("rejects a fractional revision that JavaScript would round to an integer", async () => {
    await rejected(paymentRaw('"200"', "1.00000000000000001"));
  });
});
