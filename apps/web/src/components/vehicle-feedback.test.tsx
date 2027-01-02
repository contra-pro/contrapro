// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { vehicleAttributeFields, type VehicleAttributes, type VehicleRecord } from "../../../../packages/application/src/vehicles";
import { vehicleMessages } from "../i18n/vehicles";
import { direction, type Locale } from "../i18n/locales";
import { VehicleDraftForm } from "./vehicle-draft";
import { VehicleArchive } from "./vehicle-archive";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("../agency/mutation-feedback", async importOriginal => ({
  ...await importOriginal<typeof import("../agency/mutation-feedback")>(),
  navigateAfterMutation: navigate,
}));

const id = "30000000-0000-4000-8000-000000000001";
const requestId = "30000000-0000-4000-8000-000000000002";
const permissions = { read: true, create: true, update: true, archive: true };
const values = { registration: "TEST-OFFLINE-01", make: "Dacia", model: "Sandero", year: "2023", mileage: "24000" };
const initial: VehicleRecord = { ...values, id, version: 2, category: "compact", fuelType: "petrol", transmission: "manual", rentalStatus: "available" };
const acceptanceAttributes: VehicleAttributes = { category: "economy", fuelType: "diesel", transmission: "manual", rentalStatus: "maintenance" };
let root: Root;
let host: HTMLDivElement;
const send = vi.fn<typeof fetch>();

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", send);
  send.mockReset();
  navigate.mockReset();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

function button(label: string) {
  const found = [...host.querySelectorAll("button")].find(element => element.textContent === label);
  if (!found) throw Error(`Missing button ${label}`);
  return found;
}
async function review(locale: Locale, record?: VehicleRecord, attributes?: VehicleAttributes) {
  host.dir = direction(locale);
  await act(async () => root.render(<VehicleDraftForm locale={locale} persistence={{ permissions, requestId, ...(record ? { initial: record } : {}) }} />));
  if (!record) await act(async () => {
    for (const [key, value] of Object.entries(values)) {
      const input = host.querySelector<HTMLInputElement>(`#vehicle-${key}`)!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  if (attributes) await act(async () => {
    for (const field of vehicleAttributeFields) {
      const value = attributes[field];
      const select = host.querySelector<HTMLSelectElement>(`#vehicle-${field}`)!;
      expect(select.querySelector(`option[value="${value}"]`)?.textContent).toBe(vehicleMessages(locale).options[value]);
      select.value = value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  await act(async () => button(vehicleMessages(locale).confirm).click());
}

it.each(["fr", "ar"] as const)("%s confirms only after the create response, remains visible if navigation stalls and sends one write", async locale => {
  const copy = vehicleMessages(locale);
  let resolve!: (response: Response) => void;
  send.mockReturnValue(new Promise<Response>(done => { resolve = done; }));
  await review(locale, undefined, acceptanceAttributes);
  const labels = locale === "fr" ? ["Économique", "Diesel", "Manuelle", "En maintenance"] : ["اقتصادية", "ديزل", "يدوي", "صيانة"];
  for (const label of labels) expect(host.textContent).toContain(label);
  const save = button(copy.save);
  await act(async () => { save.click(); save.click(); });
  expect(send).toHaveBeenCalledTimes(1);
  expect(JSON.parse(send.mock.calls[0]![1]!.body as string)).toEqual({ action: "create", requestId, data: { ...values, ...acceptanceAttributes } });
  expect(host.textContent).not.toContain(copy.created);
  expect(navigate).not.toHaveBeenCalled();
  expect(button(copy.busy).disabled).toBe(true);
  await act(async () => resolve(Response.json({ ok: true, id, version: 1 })));
  const notice = host.querySelector('[role="status"][aria-atomic="true"]');
  expect(notice?.textContent).toBe(copy.created);
  expect(document.activeElement).toBe(notice);
  expect(host.dir).toBe(locale === "ar" ? "rtl" : "ltr");
  expect(host.querySelector(`a[href="/${locale}/app/vehicles"]`)?.textContent).toBe(copy.backToList);
  expect(navigate).toHaveBeenCalledExactlyOnceWith(`/${locale}/app/vehicles`);
  await act(async () => button(copy.save).click());
  expect(send).toHaveBeenCalledTimes(1);
});

it("retains the creation key after a definite failure, without showing success or silently resending", async () => {
  const copy = vehicleMessages("fr");
  send.mockImplementation(() => Promise.resolve(Response.json({ ok: false, code: "forbidden" }, { status: 403 })));
  await review("fr");
  await act(async () => button(copy.save).click());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy.forbidden);
  expect(navigate).not.toHaveBeenCalled();
  expect(send).toHaveBeenCalledTimes(1);
  await act(async () => button(copy.save).click());
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[1]?.[1]?.body).toBe(send.mock.calls[0]?.[1]?.body);
});

it("locks the draft on an ambiguous response and shows no success", async () => {
  const copy = vehicleMessages("ar");
  send.mockResolvedValue(Response.json({ ok: true, version: 1 }));
  await review("ar");
  await act(async () => button(copy.save).click());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy.uncertain);
  expect(navigate).not.toHaveBeenCalled();
  expect(button(copy.save).disabled).toBe(true);
  expect(send).toHaveBeenCalledTimes(1);
});

it("navigates back to the updated record after confirming the next version", async () => {
  const copy = vehicleMessages("fr");
  send.mockResolvedValue(Response.json({ ok: true, id, version: 3 }));
  await review("fr", initial);
  await act(async () => button(copy.save).click());
  expect(JSON.parse(send.mock.calls[0]![1]!.body as string)).toMatchObject({ action: "update", id, version: 2 });
  expect(host.querySelector('[role="status"]')?.textContent).toBe(copy.saved);
  expect(navigate).toHaveBeenCalledExactlyOnceWith(`/fr/app/vehicles/${id}`);
});

it.each(["fr", "ar"] as const)("%s offers a reload after a confirmed obsolete draft without another write", async locale => {
  const copy = vehicleMessages(locale);
  send.mockResolvedValue(Response.json({ ok: false, code: "stale-version" }, { status: 409 }));
  await review(locale, initial);
  await act(async () => button(copy.save).click());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy["stale-version"]);
  expect(button(copy.reloadRecord).disabled).toBe(false);
  expect(button(copy.save).disabled).toBe(true);
  await act(async () => button(copy.save).click());
  expect(send).toHaveBeenCalledTimes(1);
  expect(navigate).not.toHaveBeenCalled();
});

it("retains the uncertain update message for a malformed conflict response", async () => {
  const copy = vehicleMessages("fr");
  send.mockResolvedValue(new Response("Gateway response", { status: 409 }));
  await review("fr", initial);
  await act(async () => button(copy.save).click());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy.uncertain);
  expect(host.textContent).not.toContain(copy.reloadRecord);
  expect(button(copy.save).disabled).toBe(true);
  expect(navigate).not.toHaveBeenCalled();
});

it.each([true, false])("only confirmed archive navigates and announces success (%s)", async confirmed => {
  const copy = vehicleMessages("ar");
  send.mockResolvedValue(Response.json(confirmed ? { ok: true, destination: "/ar/app/vehicles" } : { ok: false, code: "uncertain" }, { status: confirmed ? 200 : 503 }));
  await act(async () => root.render(<VehicleArchive locale="ar" id={id} version={2} disabled={false} />));
  await act(async () => button(copy.archive).click());
  await act(async () => { const save = button(copy.confirmArchive); save.click(); save.click(); });
  expect(send).toHaveBeenCalledTimes(1);
  if (confirmed) {
    expect(host.querySelector('[role="status"]')?.textContent).toBe(copy.archived);
    expect(navigate).toHaveBeenCalledExactlyOnceWith("/ar/app/vehicles");
  } else {
    expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy.archiveUncertain);
    expect(button(copy.confirmArchive).disabled).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  }
});

it("keeps the stale archive locked and offers an Arabic reload", async () => {
  const copy = vehicleMessages("ar");
  send.mockResolvedValue(Response.json({ ok: false, code: "stale-version" }, { status: 409 }));
  await act(async () => root.render(<VehicleArchive locale="ar" id={id} version={2} disabled={false} />));
  await act(async () => button(copy.archive).click());
  await act(async () => button(copy.confirmArchive).click());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy["stale-version"]);
  expect(button(copy.reloadRecord).disabled).toBe(false);
  expect(button(copy.confirmArchive).disabled).toBe(true);
  expect(send).toHaveBeenCalledTimes(1);
  expect(navigate).not.toHaveBeenCalled();
});

it.each(["fr", "ar"] as const)("%s cancels unsaved vehicle edits locally and restores recorded attributes", async locale => {
  await act(async () => root.render(<VehicleDraftForm locale={locale} persistence={{ permissions, requestId, initial }} />));
  const mileage = host.querySelector<HTMLInputElement>("#vehicle-mileage")!;
  const status = host.querySelector<HTMLSelectElement>("#vehicle-rentalStatus")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(mileage, "999");
    mileage.dispatchEvent(new Event("input", { bubbles: true }));
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!.call(status, "maintenance");
    status.dispatchEvent(new Event("change", { bubbles: true }));
  });
  expect(mileage.value).toBe("999");
  expect(status.value).toBe("maintenance");
  await act(async () => button(locale === "ar" ? "إلغاء التعديلات غير المحفوظة" : "Annuler les modifications non enregistrées").click());
  expect(mileage.value).toBe(initial.mileage);
  expect(status.value).toBe(initial.rentalStatus);
  expect(send).not.toHaveBeenCalled();
  expect(navigate).not.toHaveBeenCalled();
});
