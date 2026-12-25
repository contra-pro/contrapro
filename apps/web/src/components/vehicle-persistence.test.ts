import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getVehicleScope } from "../vehicles/server";
import { VehicleDraftForm } from "./vehicle-draft";
import { vehicleMessages } from "../i18n/vehicles";
import { mutationFeedbackValue } from "../agency/mutation-feedback";
import NewVehicle from "../app/[locale]/app/vehicles/new/page";
import VehicleDetails from "../app/[locale]/app/vehicles/[vehicleId]/page";
import VehiclesPage from "../app/[locale]/app/vehicles/page";
import Loading from "../app/[locale]/app/vehicles/loading";
import Missing from "../app/[locale]/app/vehicles/not-found";
vi.mock("server-only", () => ({}));
vi.mock("../vehicles/server", () => ({ getVehicleScope: vi.fn() }));
vi.mock("../auth/session-sync", () => ({ SessionSync: () => null }));
const { cookie } = vi.hoisted(() => ({ cookie: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: cookie }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }), useParams: () => ({ locale: "ar" }), notFound: () => { throw Error("NOT_FOUND"); } }));
const id = "30000000-0000-4000-8000-000000000001", agencyId = "10000000-0000-4000-8000-000000000001";
const workspace = { agencyName: "Synthetic agency", agencyScope: `${agencyId}:${id}` };
const record = { category: "unspecified" as const, fuelType: "unspecified" as const, transmission: "unspecified" as const, rentalStatus: "unknown" as const, state: "active", id, version: 2, registration: "AB-123", make: "Dacia", model: "<script>unsafe</script>", year: "2026", mileage: "300" };
const permissions = { read: true, create: true, update: true, archive: false, contractVersion: 2 };
const rpc = vi.fn(); const client = { rpc } as unknown as SupabaseClient;
describe("vehicle persistence FR/AR screens — injected server scope only", () => {
  beforeEach(() => { vi.resetAllMocks(); vi.mocked(getVehicleScope).mockResolvedValue({ status: "ready", ...workspace, client, agencyId, permissions }); });
  for (const locale of ["fr", "ar"] as const) {
    const params = Promise.resolve({ locale });
    it(`${locale}: available creation reuses validated draft inputs without unsaved or premature success claims`, async () => {
      const html = renderToStaticMarkup(await NewVehicle({ params }));
      expect(html).toContain('id="vehicle-registration"'); expect(html).toContain(vehicleMessages(locale).confirm);
      expect(html).not.toContain(vehicleMessages(locale).notice); expect(html).not.toContain(vehicleMessages(locale).saved);
      expect(html).not.toContain(vehicleMessages(locale).reviewTitle);
    });
    it(`${locale}: denied create renders no editable fields`, async () => {
      vi.mocked(getVehicleScope).mockResolvedValue({ status: "ready", ...workspace, client, agencyId, permissions: { ...permissions, create: false } });
      const html = renderToStaticMarkup(await NewVehicle({ params }));
      expect(html).toContain(vehicleMessages(locale).forbidden); expect(html).not.toContain('id="vehicle-registration"');
    });
    it(`${locale}: detail/edit uses current record and read-only viewers cannot mutate`, async () => {
      rpc.mockResolvedValue({ data: { ...record, agencyId }, error: null });
      const html = renderToStaticMarkup(await VehicleDetails({ params: Promise.resolve({ locale, vehicleId: id }) }));
      expect(html).toContain('value="AB-123"'); expect(html).toContain("&lt;script&gt;"); expect(html).not.toContain("<script>unsafe");
      expect(rpc).toHaveBeenCalledWith("contratpro_vehicle_detail", { p_agency_id: agencyId, p_id: id });
      const readonly = renderToStaticMarkup(createElement(VehicleDraftForm, { locale, persistence: { permissions: { ...permissions, update: false }, initial: record, requestId: id } }));
      expect(readonly).toContain("AB-123"); expect(readonly).not.toContain("<input"); expect(readonly).not.toContain("<button");
    });
    it(`${locale}: only the confirmed actor, agency, locale and revision can see the detail success`, async () => {
      rpc.mockResolvedValue({ data: { ...record, agencyId }, error: null });
      const args = { params: Promise.resolve({ locale, vehicleId: id }) };
      const copy = vehicleMessages(locale);
      cookie.mockReturnValue({ value: mutationFeedbackValue("saved", locale, workspace.agencyScope, record) });
      expect(renderToStaticMarkup(await VehicleDetails(args))).toContain(`aria-atomic="true" tabindex="-1">${copy.saved}`);
      for (const value of [mutationFeedbackValue("created", locale, workspace.agencyScope, record),
        mutationFeedbackValue("saved", locale, `${agencyId}:other-user`, record),
        mutationFeedbackValue("saved", locale === "fr" ? "ar" : "fr", workspace.agencyScope, record),
        mutationFeedbackValue("saved", locale, workspace.agencyScope, { ...record, version: 1 })]) {
        cookie.mockReturnValue({ value });
        expect(renderToStaticMarkup(await VehicleDetails(args))).not.toContain(copy.saved);
      }
    });
    it(`${locale}: list announces creation and places the verified record first without duplicates`, async () => {
      const prior = { ...record, agencyId, id: "30000000-0000-4000-8000-000000000020" };
      let included = false, detailAgency = agencyId;
      rpc.mockImplementation(async name => ({ data: name === "contratpro_vehicles_list"
        ? { total: 21, items: [prior, ...(included ? [{ ...record, agencyId }] : [])] }
        : { ...record, agencyId: detailAgency }, error: null }));
      const link = `href="/${locale}/app/vehicles/${id}"`;
      cookie.mockReturnValue({ value: mutationFeedbackValue("created", locale, workspace.agencyScope, { ...record, version: 1 }) });
      for (included of [false, true]) {
        const page = await VehiclesPage({ params });
        const html = renderToStaticMarkup(page);
        expect(html).toContain(vehicleMessages(locale).created);
        expect(page.props.children[1].key).toBe(workspace.agencyScope);
        expect(html.split(link)).toHaveLength(2);
        expect(html.indexOf(link)).toBeLessThan(html.indexOf(`href="/${locale}/app/vehicles/${prior.id}"`));
      }
      detailAgency = prior.id; included = false;
      const html = renderToStaticMarkup(await VehiclesPage({ params }));
      expect(html).not.toContain(vehicleMessages(locale).created);
      expect(html).not.toContain(link);
    });
    it(`${locale}: list links scoped records, escapes labels, paginates and hides disallowed create`, async () => {
      rpc.mockResolvedValue({ data: { total: 21, items: [{ ...record, agencyId }] }, error: null });
      vi.mocked(getVehicleScope).mockResolvedValue({ status: "ready", ...workspace, client, agencyId, permissions: { ...permissions, create: false } });
      const html = renderToStaticMarkup(await VehiclesPage({ params }));
      expect(html).toContain(`/${locale}/app/vehicles/${id}`); expect(html).toContain(vehicleMessages(locale).next);
      expect(html).not.toContain(`/${locale}/app/vehicles/new`); expect(html).not.toContain("<script>unsafe");
    });
    it(`${locale}: archive confirmation stays visible on the authorized list`, async () => {
      rpc.mockResolvedValue({ data: { total: 0, items: [] }, error: null });
      cookie.mockReturnValue({ value: mutationFeedbackValue("archived", locale, workspace.agencyScope) });
      expect(renderToStaticMarkup(await VehiclesPage({ params }))).toContain(vehicleMessages(locale).archived);
      cookie.mockReturnValue({ value: mutationFeedbackValue("archived", locale, "other-agency:other-user") });
      expect(renderToStaticMarkup(await VehiclesPage({ params }))).not.toContain(vehicleMessages(locale).archived);
    });
    it(`${locale}: database failure and unavailable capability cannot masquerade as empty/success`, async () => {
      rpc.mockRejectedValue(Error("PRIVATE")); const html = renderToStaticMarkup(await VehiclesPage({ params }));
      expect(html).toContain(vehicleMessages(locale).unavailable); expect(html).not.toContain("PRIVATE"); expect(html).not.toContain(vehicleMessages(locale).empty);
      vi.mocked(getVehicleScope).mockResolvedValue({ status: "unavailable" });
      expect(renderToStaticMarkup(await NewVehicle({ params }))).toContain(vehicleMessages(locale).unavailable);
    });
    it(`${locale}: missing/cross-tenant details and invalid IDs share not-found behavior`, async () => {
      rpc.mockResolvedValue({ data: null, error: null });
      for (const vehicleId of [id, "invalid"]) await expect(VehicleDetails({ params: Promise.resolve({ locale, vehicleId }) })).rejects.toThrow("NOT_FOUND");
    });
  }
  it("localized loading and not-found views provide navigation without vehicle data", () => {
    expect(renderToStaticMarkup(createElement(Loading))).toContain(vehicleMessages("ar").loading);
    const html = renderToStaticMarkup(createElement(Missing)); expect(html).toContain(vehicleMessages("ar")["not-found"]); expect(html).toContain("/ar/app/vehicles");
  });
});
