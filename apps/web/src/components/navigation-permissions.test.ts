import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgencyContext } from "../auth/identity";

vi.mock("server-only", () => ({}));
vi.mock("../server/agency-access", () => ({ getAgencyContext: vi.fn() }));
vi.mock("../auth/server", () => ({ componentAuthClient: vi.fn() }));
import { getAgencyContext } from "../server/agency-access";
import { componentAuthClient } from "../auth/server";
import { GET } from "../app/api/navigation/route";
import { modules } from "./navigation-model";

const agencyId = "40000000-0000-4000-8000-000000000001";
const foreignAgency = "40000000-0000-4000-8000-000000000002";
const userId = "20000000-0000-4000-8000-000000000001";
const context: AgencyContext = {
  access: { status: "authorized", agencyId, userId, membershipId: "30000000-0000-4000-8000-000000000001", agencyName: "Synthetic agency" },
  canonical: { userId, subject: "10000000-0000-4000-8000-000000000001", expiresAt: Date.now() + 60000 }, choices: [],
};
const rawOwner = { clients: false, vehicles: false, rentals: true, templates: true, delivery: false, sheets: false, billing: false, team: true, branding: true };
const read = { read: true, create: false, update: false, archive: false };
const denied = { read: false, create: false, update: false, archive: false };
type Reply = { data: unknown; error: unknown };
function fixture(options: { raw?: unknown; clients?: Reply; vehicles?: Reply; navigation?: Reply; billing?:Reply } = {}) {
  const rpc = vi.fn(async (name: string, args: Record<string, unknown>) => {
    if (args.p_agency_id !== agencyId) return { data: null, error: { code: "42501" } };
    if (name === "contratpro_navigation") return options.navigation ?? { data: options.raw ?? rawOwner, error: null };
    if (name === "contratpro_billing_agency" && args.p_action==="history" && options.billing) return options.billing;
    if (name === "contratpro_clients_permissions") return options.clients ?? { data: read, error: null };
    if (name === "contratpro_vehicles_permissions") return options.vehicles ?? { data: { ...read, contractVersion: 2 }, error: null };
    throw Error("Unexpected RPC: no mutation or provider call permitted");
  });
  vi.mocked(getAgencyContext).mockResolvedValue(context);
  vi.mocked(componentAuthClient).mockResolvedValue({ rpc } as unknown as SupabaseClient);
  return rpc;
}
beforeEach(() => {
  vi.stubEnv("CONTRATPRO_CLIENTS_VERIFIED", "true");
  vi.stubEnv("CONTRATPRO_VEHICLES_VERIFIED", "true");
  for (const name of ["RENTALS", "DOCUMENTS", "DELIVERY", "SHEETS", "BILLING", "A1"]) vi.stubEnv(`CONTRATPRO_${name}_VERIFIED`, "false");
});
afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });
it("checks billing.view only when navigation is missing and returns no ledger data",async()=>{
 vi.stubEnv("CONTRATPRO_A4_VERIFIED","true");vi.stubEnv("CONTRATPRO_BILLING_VERIFIED","true");
 const navigation={data:null,error:{code:"PGRST202"}};
 fixture({navigation,billing:{data:{total:1,items:["private-ledger-row"]},error:null}});
 const result=await (await GET()).json();
 expect(result.capabilities.billing).toBe(true);
 expect(JSON.stringify(result)).not.toContain("private-ledger-row");
 fixture({navigation,billing:{data:null,error:{code:"42501"}}});
 expect((await (await GET()).json()).capabilities.billing).toBe(false);
});

describe("current-JWT navigation permissions — isolated synthetic RPC boundary", () => {
  it.each(["false", "true", "TRUE", ""])("Archives requires rentals permission plus exact A4 flag %j", async flag => {
    fixture(); vi.stubEnv("CONTRATPRO_RENTALS_VERIFIED", "true"); vi.stubEnv("CONTRATPRO_A4_VERIFIED", flag);
    expect((await (await GET()).json()).features).toEqual({ archive: flag === "true" });
  });
  it("never enables Archives merely because A4 is enabled", async () => {
    fixture(); vi.stubEnv("CONTRATPRO_A4_VERIFIED", "true");
    expect((await (await GET()).json()).features).toEqual({ archive: false });
    vi.stubEnv("CONTRATPRO_RENTALS_VERIFIED", "true"); fixture({ raw: { ...rawOwner, rentals: false } });
    expect((await (await GET()).json()).features).toEqual({ archive: false });
  });
  it("projects the owner's actual own-agency read permissions despite absent explicit navigation keys", async () => {
    fixture();
    const response = await GET();
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.capabilities.clients).toBe(true);
    expect(result.capabilities.vehicles).toBe(true);
    expect(modules.filter(key => result.capabilities[key])).toEqual(["clients", "vehicles"]);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });
  it("preserves delegated explicit read access without any owner proof", async () => {
    fixture({ raw: { ...rawOwner, clients: true, vehicles: true, team: false, branding: false } });
    expect((await (await GET()).json()).capabilities).toMatchObject({ clients: true, vehicles: true, team: false, branding: false });
  });
  it("does not treat a true raw navigation bit or team owner bit as business authorization", async () => {
    fixture({ raw: { ...rawOwner, clients: true, vehicles: true }, clients: { data: denied, error: null }, vehicles: { data: { ...denied, contractVersion: 2 }, error: null } });
    expect((await (await GET()).json()).capabilities).toMatchObject({ clients: false, vehicles: false });
  });
  it("ignores a foreign agency supplied in the URL and uses only the verified server context", async () => {
    const rpc = fixture();
    await Reflect.apply(GET, undefined, [new Request(`http://localhost:3000/api/navigation?agencyId=${foreignAgency}&owner=true`)]);
    expect(rpc.mock.calls.length).toBe(3);
    for (const [, args] of rpc.mock.calls) expect(args).toEqual({ p_agency_id: agencyId });
  });
  it("keeps permission denials fail-closed instead of substituting owner access", async () => {
    fixture({ clients: { data: read, error: { code: "42501" } }, vehicles: { data: { ...read, contractVersion: 2 }, error: { code: "42501" } } });
    expect((await (await GET()).json()).capabilities).toMatchObject({ clients: false, vehicles: false });
  });
  it.each(["signed-out", "unavailable", "unmapped", "onboarding", "forbidden"] as const)("rejects %s context before any permission query", async status => {
    const rpc = fixture(); vi.mocked(getAgencyContext).mockResolvedValue({ access: { status }, canonical: null, choices: [] });
    const response = await GET(); expect(response.status).toBe(403); expect(await response.json()).toEqual({ ok: false }); expect(rpc).not.toHaveBeenCalled();
  });
  it("rejects inconsistent canonical and membership identities", async () => {
    const rpc = fixture(); vi.mocked(getAgencyContext).mockResolvedValue({ ...context, canonical: { ...context.canonical!, userId: "20000000-0000-4000-8000-000000000002" } });
    expect((await GET()).status).toBe(403); expect(rpc).not.toHaveBeenCalled();
  });
  it("fails closed when session-context validation throws", async () => {
    const rpc = fixture(); vi.mocked(getAgencyContext).mockRejectedValue(Error("synthetic invalid session"));
    const response = await GET(); expect(response.status).toBe(503); expect(await response.json()).toEqual({ ok: false }); expect(rpc).not.toHaveBeenCalled();
  });
  it.each(["false", "", "TRUE"])("does not query or enable a module whose flag is %j", async flag => {
    const rpc = fixture({ raw: { ...rawOwner, clients: true, vehicles: true } });
    vi.stubEnv("CONTRATPRO_CLIENTS_VERIFIED", flag); vi.stubEnv("CONTRATPRO_VEHICLES_VERIFIED", flag);
    const result = await (await GET()).json();
    expect(result.capabilities).toMatchObject({ clients: false, vehicles: false });
    expect(rpc.mock.calls.map(([name]) => name)).toEqual(["contratpro_navigation"]);
  });
  it("does not query the disabled sibling module", async () => {
    const rpc = fixture(); vi.stubEnv("CONTRATPRO_VEHICLES_VERIFIED", "false");
    expect((await (await GET()).json()).capabilities).toMatchObject({ clients: true, vehicles: false });
    expect(rpc.mock.calls.map(([name]) => name)).not.toContain("contratpro_vehicles_permissions");
  });
  it.each([null, {}, { ...read, read: "true" }, { ...denied, create: true }, { ...read, owner: true }])("rejects malformed clients permission results: %j", async data => {
    fixture({ clients: { data, error: null } });
    expect((await (await GET()).json()).capabilities).toMatchObject({ clients: false, vehicles: true });
  });
  it.each([null, {}, read, { ...read, contractVersion: 1 }, { ...denied, create: true, contractVersion: 2 }])("rejects malformed vehicle permission results: %j", async data => {
    fixture({ vehicles: { data, error: null } });
    expect((await (await GET()).json()).capabilities).toMatchObject({ clients: true, vehicles: false });
  });
  it("isolates one transport failure without widening authority or hiding the healthy module", async () => {
    const rpc = fixture();
    rpc.mockImplementation(async (name) => { if (name === "contratpro_clients_permissions") throw Error("synthetic transport"); return { data: name === "contratpro_navigation" ? rawOwner : { ...read, contractVersion: 2 }, error: null }; });
    expect((await (await GET()).json()).capabilities).toMatchObject({ clients: false, vehicles: true });
  });
  it("retains the other seven capability rules without an owner-wide upgrade", async () => {
    const raw = { ...rawOwner, delivery: false, sheets: false, billing: false };
    fixture({ raw }); for (const key of ["RENTALS", "DOCUMENTS", "DELIVERY", "SHEETS", "BILLING", "A1"]) vi.stubEnv(`CONTRATPRO_${key}_VERIFIED`, "true");
    const result = (await (await GET()).json()).capabilities;
    expect(result).toMatchObject({ rentals: true, templates: true, delivery: false, sheets: false, billing: false, team: true, branding: true });
  });
  it("uses only independent verified reads when the projection is absent", async () => {
    fixture({ navigation: { data: null, error: { code: "PGRST202" } }, clients: { data: denied, error: null } });
    vi.stubEnv("CONTRATPRO_RENTALS_VERIFIED", "true");
    const result = await (await GET()).json();
    expect(result.capabilities).toEqual(Object.fromEntries(modules.map(k => [k, k === "vehicles"])));
    expect(result.features.archive).toBe(false);
  });
  it("retains navigation RPC error handling before any enrichment", async () => {
    const rpc = fixture({ navigation: { data: rawOwner, error: { code: "42501" } } });
    expect((await GET()).status).toBe(503); expect(rpc.mock.calls).toHaveLength(1);
  });
  it("retains strict complete raw navigation shape validation", async () => {
    const rpc = fixture({ raw: { ...rawOwner, platform: true } });
    expect((await GET()).status).toBe(503); expect(rpc.mock.calls).toHaveLength(1);
  });
});
